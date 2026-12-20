// Background of Veil for YouTube (an ES module: Chrome service worker, Safari background page).
// 1) Meaning analysis (AI): runs the topic model (semantic.js) for the content scripts.
// 2) Thumbnail analysis (Content Recognition → thumbnail switch), including the picture model (semantic.js),
//    asked by the content script only for cards whose title already leans towards a topic.
// The content script asks for a video's preview; this worker fetches it (host permission, no CORS
// trouble), shrinks it to two difference hashes (64 and 256 bits, plus masks of their reliable bits) and, where the browser can read text in images
// (TextDetector, or Apple Vision through the Safari app), also returns the words in it and what is in the
// picture. Nothing leaves the device.
// 3) The pause control's toolbar icon, timer and shortcut, the first-run welcome, and the Data page (counts,
//    deleting the stored caches now or on a schedule).
import * as sem from "./semantic.js";

(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const cache = new Map(); // video id → Promise<{h:[hi,lo], bits, text} | null>
  const queue = [];
  let active = 0;

  // Safari: the Veil app next to the extension runs Apple's Vision framework (text in the picture in
  // many scripts, ~1,300 object/scene labels, faces) — built into macOS, on-device, nothing to download.
  const NATIVE = typeof browser !== "undefined" && typeof browser.runtime?.sendNativeMessage === "function"
    && /Safari\//.test(navigator.userAgent) && !/Chrom|Edg|Firefox/.test(navigator.userAgent);
  let nativeFails = 0;
  const b64 = (buf) => {
    const u = new Uint8Array(buf);
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  async function vision(buf) {
    if (!NATIVE || nativeFails >= 3) return null;
    try {
      const r = await browser.runtime.sendNativeMessage("com.ytveil.app", { type: "vision", image: b64(buf) });
      if (r && r.ok) { nativeFails = 0; return r; }
      nativeFails++;
    } catch { nativeFails++; }
    return null;
  }

  // Counters for the Content Recognition status card (this browser session).
  const stats = { checked: 0, text: new Set(), thumb: new Set(), sem: new Set() };
  api.runtime.onMessage.addListener((msg, sender, send) => {
    // Private (incognito) windows, if the user allows the extension there: their answers are never written to disk.
    const keep = !(sender && sender.tab && sender.tab.incognito);
    if (msg && msg.type === "ytv-stat") { (stats[msg.kind] || stats.thumb).add(String(msg.key)); return false; }
    // Meaning analysis: warm-up, keep-awake pings and batches of titles
    if (msg && msg.type === "ytv-sem-warm") { sem.warm().catch(() => {}); return false; }
    if (msg && msg.type === "ytv-sem-ping") return false;
    if (msg && msg.type === "ytv-sem" && Array.isArray(msg.texts)) {
      const texts = msg.texts.filter((t) => typeof t === "string").slice(0, 64).map((t) => t.slice(0, 400));
      sem.classify(texts, { keep })
        .then(async (results) => send({ results, meta: await sem.meta().then((m) => ({ globals: m.globals, specifics: m.specifics })) }))
        .catch((e) => send({ error: String(e && e.message || e) }));
      return true;
    }
    if (msg && msg.type === "ytv-status") {
      const st = sem.status(), ps = sem.pictureStatus();
      const base = { worker: true, checked: stats.checked, text: stats.text.size, thumb: stats.thumb.size, semCount: stats.sem.size,
        semLoaded: st.loaded, semFailed: st.failed, picLoaded: ps.loaded, picFailed: ps.failed, native: NATIVE, textDetector: typeof TextDetector === "function" };
      if (!NATIVE) { send(base); return false; }
      browser.runtime.sendNativeMessage("com.ytveil.app", { type: "ping" })
        .then((r) => send({ ...base, vision: !!(r && r.ok && r.vision) }), () => send({ ...base, vision: false }));
      return true;
    }
    if (msg && msg.type === "ytv-data") { dataCounts().then(send, () => send(null)); return true; }
    if (msg && msg.type === "ytv-clear") { clearAll().then(() => send(true), () => send(false)); return true; }
    if (msg && msg.type === "ytv-thumb-cls" && /^[\w-]{11}$/.test(msg.id)) {
      pictureOf(msg.id, keep).then(send, () => send(null));
      return true;
    }
    if (!msg || msg.type !== "ytv-thumb" || !/^[\w-]{11}$/.test(msg.id)) return false;
    analyse(msg.id, keep).then(send, () => send(null));
    return true; // answer asynchronously
  });

  // Results are kept on disk (IndexedDB) for a week, so a page you come back to needs no fetching at all.
  // Older entries are of no use (ignored below): they are swept out, at most once a day.
  const WEEK = 7 * 864e5, DAY = 864e5;
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res) => {
    try {
      const r = indexedDB.open("ytv-thumbs", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("h");
      r.onsuccess = () => { res(r.result); setTimeout(() => sweep(r.result), 5000); };
      r.onerror = () => res(null);
    } catch { res(null); }
  }));
  function sweep(d) {
    try {
      const st = d.transaction("h", "readwrite").objectStore("h"), now = Date.now();
      const last = st.get("~swept");
      last.onsuccess = () => {
        if (last.result && now - last.result.t < DAY) return;
        st.put({ t: now }, "~swept");
        st.openCursor().onsuccess = (e) => {
          const c = e.target.result;
          if (!c) return;
          if (c.key !== "~swept" && !(c.value && now - c.value.t < WEEK)) c.delete();
          c.continue();
        };
      };
    } catch { /* next time */ }
  }
  const idb = async (mode, fn) => {
    const d = await db();
    if (!d) return undefined;
    return new Promise((res) => {
      try { const q = fn(d.transaction("h", mode).objectStore("h")); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch { res(undefined); }
    });
  };
  function analyse(id, keep) {
    if (cache.has(id)) return cache.get(id);
    const p = idb("readonly", (st) => st.get(id)).then((hit) => {
      // entries from before 0.14 lack the 256-bit hash and the picture model's answer: compute them again
      if (hit && Date.now() - hit.t < WEEK && hit.v && hit.v.h16 && (!NATIVE || "vis" in hit.v)) { stats.checked++; return hit.v; }
      return new Promise((res, rej) => { queue.push([id, res, rej]); pump(); })
        .then((v) => { if (v && keep) idb("readwrite", (st) => st.put({ v, t: Date.now() }, id)); return v; });
    });
    cache.set(id, p);
    if (cache.size > 3000) cache.delete(cache.keys().next().value);
    return p;
  }
  function pump() {
    while (active < 8 && queue.length) {
      const [id, res, rej] = queue.shift();
      active++;
      work(id).then((v) => { stats.checked++; res(v); }, rej).finally(() => { active--; pump(); });
    }
  }

  // dHash: grey 9×8, each bit = "left pixel brighter than its right neighbour". Robust to resizing,
  // recompression, small text/badge changes and colour shifts; different pictures differ in ~half the bits.
  async function work(id) {
    const r = await fetch(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const blob = await r.blob();
    const seen = vision(await blob.arrayBuffer()); // runs while the hash is computed
    const bmp = await createImageBitmap(blob);
    const crop = bars(bmp);
    // Two hashes of the same bar-free picture; a match needs both (content.js thumbMatch): 64 bits tolerate
    // small crops, 256 bits rule out coincidences (19× fewer matches between unrelated videos than the
    // 64-bit hash alone, with as many re-uploads found; measured on real thumbnails, see content.js).
    const h8 = dhash(bmp, crop, 8, 3), h16 = dhash(bmp, crop, 16, 2);
    const [hi, lo] = h8.h, [mhi, mlo] = h8.m, bits = h8.bits;
    let text = "";
    if (typeof TextDetector === "function") {
      try { text = (await new TextDetector().detect(bmp)).map((t) => t.rawValue).join(" ").trim(); } catch { /* not supported here */ }
    }
    bmp.close?.();
    const v = await seen;
    if (v && v.text) text = [text, v.text].filter(Boolean).join(" · ");
    const vis = v ? { labels: (v.labels || []).filter((l) => Array.isArray(l) && l.length === 2), faces: v.faces | 0 } : null;
    return { h: [hi >>> 0, lo >>> 0], m: [mhi >>> 0, mlo >>> 0], bits, h16: h16.h, m16: h16.m, bits16: h16.bits, text, vis };
  }

  // What the picture shows (picture model), asked by the content script only for cards whose title already
  // leans towards a topic. Same small preview (mqdefault) as the hashes; YouTube's own pages load other sizes.
  const picMem = new Map();
  function pictureOf(id, keep) {
    if (picMem.has(id)) return picMem.get(id);
    const key = "c:" + id;
    const p = idb("readonly", (st) => st.get(key)).then(async (hit) => {
      if (hit && Date.now() - hit.t < WEEK && Array.isArray(hit.v)) return hit.v;
      const r = await fetch(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return null;
      const bmp = await createImageBitmap(await r.blob());
      try {
        const v = await sem.picture(bmp);
        if (keep) idb("readwrite", (st) => st.put({ v, t: Date.now() }, key));
        return v;
      } finally { bmp.close?.(); }
    }).catch(() => null);
    picMem.set(id, p);
    if (picMem.size > 3000) picMem.delete(picMem.keys().next().value);
    return p;
  }

  // Black or flat bars (vertical videos, letterboxed films) make unrelated pictures look alike: cut them off.
  function bars(bmp) {
    const W = 80, H = 45, c = new OffscreenCanvas(W, H), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(bmp, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data;
    const grey = (x, y) => { const i = (y * W + x) * 4; return px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114; };
    const flat = (vals) => {
      let s = 0, q = 0;
      for (const v of vals) { s += v; q += v * v; }
      const m = s / vals.length;
      return m < 40 && Math.sqrt(Math.max(0, q / vals.length - m * m)) < 8;
    };
    const col = (x) => Array.from({ length: H }, (_, y) => grey(x, y)), row = (y) => Array.from({ length: W }, (_, x) => grey(x, y));
    let l = 0, r = W, t = 0, b = H;
    while (l < 30 && flat(col(l))) l++;
    while (r > 50 && flat(col(r - 1))) r--;
    while (t < 15 && flat(row(t))) t++;
    while (b > 30 && flat(row(b - 1))) b--;
    const sx = bmp.width / W, sy = bmp.height / H;
    return [l * sx, t * sy, (r - l) * sx, (b - t) * sy];
  }

  // dHash on a (gw+1)×gw grey grid: each bit = "left cell brighter than its right neighbour". Two steps down
  // so the grid averages the picture instead of sampling it. m marks the strong bits (|diff| > mt): on flat
  // areas (walls, sky) the comparison is noise and must not count. Bits are packed into 32-bit words.
  function dhash(bmp, [sx, sy, sw, sh], gw, mt) {
    const gh = gw, mid = new OffscreenCanvas((gw + 1) * 8, gh * 8), mg = mid.getContext("2d");
    mg.imageSmoothingQuality = "high";
    mg.drawImage(bmp, sx, sy, sw, sh, 0, 0, (gw + 1) * 8, gh * 8);
    const c = new OffscreenCanvas(gw + 1, gh), g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high";
    g.drawImage(mid, 0, 0, gw + 1, gh);
    const px = g.getImageData(0, 0, gw + 1, gh).data;
    const grey = (x, y) => { const i = (y * (gw + 1) + x) * 4; return px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114; };
    const words = (gw * gh) / 32, h = new Array(words).fill(0), m = new Array(words).fill(0);
    let bits = 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const d = grey(x, y) - grey(x + 1, y), n = y * gw + x, w = n >> 5, bit = 1 << (n & 31);
      if (d > 0) h[w] |= bit;
      if (Math.abs(d) > mt) { m[w] |= bit; bits++; }
    }
    return { h: h.map((x) => x >>> 0), m: m.map((x) => x >>> 0), bits };
  }

  // ---------------------------------------------------------------- on / paused
  // The toolbar icon follows the theme (iconTheme, reported by the panel and the YouTube tabs: this worker can't
  // see it) and turns grey while Veil is paused; set again at every start, Chrome forgets it. A timed pause ends
  // with an alarm (pausedUntil); Alt+Shift+V pauses until resumed, or resumes.
  const ICONS = (p) => ({ 16: `icons/${p}-16.png`, 32: `icons/${p}-32.png`, 48: `icons/${p}-48.png` });
  async function paintAction() {
    try {
      const s = await api.storage.local.get({ enabled: true, pausedUntil: 0, iconTheme: "light" });
      const on = s.enabled !== false || (s.pausedUntil > 0 && Date.now() >= s.pausedUntil);
      const dark = s.iconTheme === "dark" ? "-dark" : "";
      await api.action.setIcon({ path: ICONS((on ? "icon" : "off") + dark) });
    } catch { /* no toolbar */ }
  }
  async function syncPause() {
    try {
      const { enabled, pausedUntil } = await api.storage.local.get({ enabled: true, pausedUntil: 0 });
      if (enabled === false && pausedUntil > 0 && Date.now() >= pausedUntil - 1000) { await api.storage.local.set({ enabled: true, pausedUntil: 0 }); return; }
      await api.alarms?.clear("ytv-resume");
      if (enabled === false && pausedUntil > 0) api.alarms?.create("ytv-resume", { when: pausedUntil });
    } catch { /* next start */ }
  }
  api.alarms?.onAlarm?.addListener((a) => { if (a.name === "ytv-resume") syncPause(); });
  paintAction(); syncPause();
  api.storage.onChanged.addListener((ch, area) => {
    if (area !== "local") return;
    if (ch.enabled || ch.pausedUntil) syncPause();
    if (ch.enabled || ch.pausedUntil || ch.iconTheme) paintAction();
  });
  api.commands?.onCommand?.addListener(async (cmd) => {
    if (cmd !== "toggle") return;
    const s = await api.storage.local.get({ enabled: true, pausedUntil: 0 });
    const on = s.enabled !== false || (s.pausedUntil > 0 && Date.now() >= s.pausedUntil);
    api.storage.local.set(on ? { enabled: false, pausedUntil: 0 } : { enabled: true, pausedUntil: 0 });
  });

  // ---------------------------------------------------------------- first run
  // A new install starts in the browser's language when Veil speaks it (English stays as a second language,
  // because so much of YouTube is in English), then opens the settings panel in a tab with a short welcome.
  const SPOKEN = ["en", "de", "fr", "es", "pt", "it", "pl", "uk", "ru"];
  // the broken-selectors verdicts (YTV.LAYOUT_KEYS in shared.js, which the worker doesn't load)
  const LAYOUT_KEYS = ["ytvLayout:home", "ytvLayout:search", "ytvLayout:watch", "ytvLayout:subscriptions", "ytvLayout:history"];
  api.runtime.onInstalled?.addListener(async ({ reason }) => {
    // a new version may know YouTube's new layout: the "layout not recognised" line waits for a fresh check
    if (reason === "update") { try { await api.storage.local.remove(LAYOUT_KEYS); } catch { /* next check */ } return; }
    if (reason !== "install") return;
    try { // settings already there (an unpacked copy loaded again): not a first run
      if (Object.keys(await api.storage.local.get(["languages", "keywords", "folders", "channels"])).length) return;
    } catch { /* go on */ }
    try {
      const l = String(navigator.language || "en").toLowerCase().split("-")[0];
      if (l !== "en" && SPOKEN.includes(l)) await api.storage.local.set({ languages: [l, "en"] });
    } catch { /* keep English */ }
    try { Promise.resolve(api.tabs.create({ url: api.runtime.getURL("popup.html#welcome") })).catch(() => {}); } catch { /* no tabs */ }
  });

  // ---------------------------------------------------------------- Data page
  async function dataCounts() {
    const keys = (await idb("readonly", (st) => st.getAllKeys())) || [];
    let thumbs = 0;
    for (const k of keys) if (k !== "~swept" && !String(k).startsWith("c:")) thumbs++;
    return { thumbs, titles: await sem.cacheCount() };
  }
  // Everything this extension stores about videos: thumbnail fingerprints and picture results, the meaning
  // model's results, and the fingerprints learned from veiled videos. Settings are not touched.
  async function clearAll() {
    cache.clear(); picMem.clear();
    await idb("readwrite", (st) => st.clear());
    await sem.clearCache();
    await api.storage.local.remove("thumbSeeds");
    await api.storage.local.set({ dataClearedAt: Date.now() });
  }
  // Delete automatically (Data page: weekly, monthly or never), checked whenever the background starts.
  const PERIOD = { week: 7 * DAY, month: 30 * DAY };
  async function autoClear() {
    try {
      const { dataAutoClear, dataClearedAt } = await api.storage.local.get({ dataAutoClear: "month", dataClearedAt: 0 });
      if (!dataClearedAt) { await api.storage.local.set({ dataClearedAt: Date.now() }); return; } // counting starts now
      const p = PERIOD[dataAutoClear];
      if (p && Date.now() - dataClearedAt >= p) await clearAll();
    } catch { /* next start */ }
  }
  setTimeout(autoClear, 2000);
})();
