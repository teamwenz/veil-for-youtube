(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const { DEFAULTS, COLORS, LANGUAGES, LIBRARY } = YTV;
  const t = (k, v) => YTV.t(k, v);
  const ui = () => YTV.uiLang();
  let S = { ...DEFAULTS };

  // ------------------------------------------------------------------ helpers
  // h("div", { class: "x", onclick: fn }, child, [children]...)  ("html" only for static SVG)
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
  };

  const svg = (inner) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const ICONS = {
    customisation: svg('<path d="M4 8h9M17 8h3M4 16h3M11 16h9" stroke-width="1.9"/><circle cx="15" cy="8" r="2.4" fill="#fff"/><circle cx="9" cy="16" r="2.4" fill="#fff"/>'),
    languages: svg('<circle cx="12" cy="12" r="8.2" stroke-width="1.8"/><path d="M3.9 12h16.2M12 3.8c2.2 2.3 3.3 5 3.3 8.2s-1.1 5.9-3.3 8.2M12 3.8C9.8 6.1 8.7 8.8 8.7 12s1.1 5.9 3.3 8.2" stroke-width="1.6"/>'),
    keywords: svg('<path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9h15.5M4 15h15.5" stroke-width="1.9"/>'),
    channels: svg('<rect x="3" y="5" width="18" height="14" rx="3.6" stroke-width="1.8"/><path d="M10.2 9.4v5.2l4.4-2.6z" fill="#fff" stroke-width="1"/>'),
    recognition: svg('<path d="M4 8.5V6.6C4 5.2 5.2 4 6.6 4h1.9M15.5 4h1.9C18.8 4 20 5.2 20 6.6v1.9M20 15.5v1.9c0 1.4-1.2 2.6-2.6 2.6h-1.9M8.5 20H6.6C5.2 20 4 18.8 4 17.4v-1.9" stroke-width="1.8"/><path d="M12 7.6l1.15 2.95 2.95 1.15-2.95 1.15L12 15.8l-1.15-2.95L7.9 11.7l2.95-1.15z" fill="#fff" stroke-width="1"/>'),
    data: svg('<ellipse cx="12" cy="6.4" rx="7" ry="2.7" stroke-width="1.8"/><path d="M5 6.4v11.2c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6.4" stroke-width="1.8"/><path d="M5 12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7" stroke-width="1.8"/>'),
    topics: svg('<rect x="4" y="4" width="7" height="7" rx="2" fill="#fff" stroke="none"/><rect x="13" y="4" width="7" height="7" rx="2" fill="#fff" stroke="none"/><rect x="4" y="13" width="7" height="7" rx="2" fill="#fff" stroke="none"/><rect x="13" y="13" width="7" height="7" rx="2" fill="#fff" stroke="none" opacity=".72"/>'),
  };
  // Finder-style glyphs for the lists
  const FOLDER = '<svg viewBox="0 0 20 16"><path d="M1.5 3.1c0-.9.7-1.6 1.6-1.6h4.4c.5 0 .9.2 1.2.5l1.1 1.1c.3.3.7.5 1.2.5h5.9c.9 0 1.6.7 1.6 1.6v8.2c0 .9-.7 1.6-1.6 1.6H3.1c-.9 0-1.6-.7-1.6-1.6z" fill="#3a8ae4"/><path d="M1.5 5.7h17v7.7c0 .9-.7 1.6-1.6 1.6H3.1c-.9 0-1.6-.7-1.6-1.6z" fill="#5eacf6"/></svg>';
  const DOC = '<svg viewBox="0 0 14 16"><path d="M2.2 1.5h6l3.6 3.7v8.6c0 .4-.3.7-.7.7H2.9c-.4 0-.7-.3-.7-.7z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-opacity=".38" stroke-width=".8"/><path d="M8.2 1.5v3.7h3.6" fill="none" stroke="currentColor" stroke-opacity=".38" stroke-width=".8"/><path d="M4.4 8.1h5.2M4.4 10.3h5.2M4.4 12.5h3.3" stroke="currentColor" stroke-opacity=".5" stroke-width=".9" stroke-linecap="round"/></svg>';
  const CHEV = '<svg viewBox="0 0 10 10"><path d="M3.6 1.9 6.7 5 3.6 8.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHEV_DOWN = '<svg viewBox="0 0 10 10"><path d="M2.3 3.8 5 6.5l2.7-2.7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="i-ring" cx="12" cy="12" r="10.8"/><circle class="i-dot" cx="12" cy="7.2" r="1.35"/><path class="i-stem" d="M12 12v4.7"/></svg>';
  const PIN = '<svg viewBox="0 0 16 16"><path d="M10 1.6l4.4 4.4-1.5.6-2.4 2.4.4 3.1-1.3 1.3-2.8-2.8-3.6 3.6H2.4v-.8L6 9.8 3.2 7l1.3-1.3 3.1.4L10 3.7z" fill="currentColor"/></svg>';
  const CHECK = '<svg viewBox="0 0 12 12"><path d="M2.6 6.3l2.2 2.2 4.6-4.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ------------------------------------------------------------------ storage
  async function load() {
    S = { ...DEFAULTS, ...(await api.storage.local.get(DEFAULTS)) };
    if (S.scheme === "light" || S.scheme === "dark") applyScheme(S.scheme);
    if (!Array.isArray(S.languages) || !S.languages.length) S.languages = ["en"];
    if (!S.folders || typeof S.folders !== "object") S.folders = {};
    const joined = YTV.joinLoneNumbers(S.keywords);
    if (joined.length !== S.keywords.length) save({ keywords: joined });
    YTV.setUiLang(S.languages[0]);
  }
  const schemeNow = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function applyScheme(v) {
    document.documentElement.dataset.theme = v;
    try { localStorage.setItem("ytv-theme", v); } catch { /* optional */ }
    themed();
  }
  // Light theme: the red → magenta icon; dark theme: the dark one. In this window (welcome, first steps) and in
  // the toolbar: the background can't see the theme, so it is told through storage (iconTheme).
  const iconSrc = (size) => `icons/${schemeNow() === "dark" ? "icon-dark" : "icon"}-${size}.png`;
  function themed() {
    for (const img of document.querySelectorAll("img[data-icon]")) img.src = iconSrc(img.dataset.icon);
    // the tab's icon too, when this window is open in a tab (the welcome)
    let fav = document.querySelector('link[rel="icon"]');
    if (!fav) { fav = document.createElement("link"); fav.rel = "icon"; document.head.append(fav); }
    fav.href = iconSrc(32);
    const theme = schemeNow();
    Promise.resolve(api.storage.local.get({ iconTheme: "" })).then((x) => { if (x.iconTheme !== theme) api.storage.local.set({ iconTheme: theme }); }, () => {});
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", themed);
  function save(patch) {
    Object.assign(S, patch);
    api.storage.local.set(patch);
  }
  // Per-viewer memory of which folders are open (nothing important: may be empty).
  const memo = (key) => {
    let s;
    try { s = new Set(JSON.parse(localStorage.getItem(key) || "[]")); } catch { s = new Set(); }
    return {
      has: (x) => s.has(x),
      set: (x, on) => { if (on) s.add(x); else s.delete(x); try { localStorage.setItem(key, JSON.stringify([...s])); } catch { /* private window */ } },
    };
  };
  const OPEN_KW = memo("ytv-open-keywords"), OPEN_TP = memo("ytv-open-topics");

  // ------------------------------------------------------------- library data
  const K = (w) => YTV.libKey(w);
  const langs = () => S.languages;
  const topicWords = (id) => { const x = YTV.libTopic(id); return x ? YTV.libWords(x.t, langs()) : []; };
  const looseKeys = () => new Set(S.keywords.map(K));
  const folderKeys = (id) => new Set((S.folders[id]?.words || []).map(K));
  const isAdded = (id, w) => folderKeys(id).has(K(w)) || looseKeys().has(K(w));
  const topicState = (id) => {
    const words = topicWords(id);
    const n = words.filter((x) => isAdded(id, x.word)).length;
    return n === 0 ? "none" : n === words.length ? "all" : "some";
  };
  const globalState = (g) => (g.topics.every((tp) => topicState(tp.id) === "all") ? "all" : "some");

  // All changes to folders go through here: one save, and a typed copy of a word leaves the loose list.
  function editFolders(fn) {
    const F = structuredClone(S.folders);
    const moved = new Set();
    fn(F, moved);
    for (const [id, f] of Object.entries(F)) if (!f.words.length) delete F[id];
    const kw = moved.size ? S.keywords.filter((w) => !moved.has(K(w))) : S.keywords;
    save({ folders: F, ...(kw !== S.keywords ? { keywords: kw } : {}) });
  }
  function addWords(F, moved, id, words, whole) {
    const f = F[id] || (F[id] = { words: [], whole: false, removed: [] });
    const have = new Set(f.words.map(K));
    for (const w of words) {
      const k = K(w);
      if (!have.has(k)) { have.add(k); f.words.push(w); }
      moved.add(k);
    }
    const ks = new Set(words.map(K));
    f.removed = (f.removed || []).filter((w) => !ks.has(K(w)));
    if (whole) f.whole = true;
  }
  const addTopic = (F, moved, id) => addWords(F, moved, id, topicWords(id).map((x) => x.word), true);
  // A topic added whole follows the language list: added languages bring their words, removed ones take them away.
  function syncWholeFolders() {
    editFolders((F) => {
      for (const [id, f] of Object.entries(F)) {
        if (!f.whole) continue;
        const removed = new Set((f.removed || []).map(K));
        f.words = topicWords(id).map((x) => x.word).filter((w) => !removed.has(K(w)));
      }
    });
  }

  // --------------------------------------------------------------- components
  // Options that don't apply right now stay visible but greyed out and inert.
  const dep = (d, el) => { el.dataset.dep = d; return el; };
  const dimRow = (d, r) => dep(d, r);
  const card = (...rows) => h("div", { class: "card" }, rows);
  const note = (text) => h("p", { class: "note" }, text);
  // Round "i" button (outlined; filled while its bubble is open). The bubble stays while the pointer is on the
  // button or on the bubble itself (to read it) and goes a moment after it has left both, when the button loses
  // focus elsewhere, or on a click anywhere else.
  let tipTimer = 0;
  const tipLater = () => { clearTimeout(tipTimer); tipTimer = setTimeout(() => { if (bubble?._for) hideSure(); }, 300); };
  const tipStay = () => clearTimeout(tipTimer);
  const info = (text) => {
    const b = h("button", { class: "info", type: "button", "aria-label": t("info"), "aria-expanded": "false", html: INFO });
    b._tip = text;
    b.addEventListener("click", (e) => { e.stopPropagation(); if (bubble && bubble._for === b) hideSure(); else showInfo(b); });
    b.addEventListener("pointerenter", () => { if (bubble && bubble._for === b) tipStay(); });
    b.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch" && bubble && bubble._for === b) tipLater(); });
    b.addEventListener("blur", () => { if (bubble && bubble._for === b && !bubble.matches(":hover")) hideSure(); });
    return b;
  };
  const row = (label, desc, control, tall) =>
    h("div", { class: "row" + (tall ? " tall" : "") },
      h("div", { class: "row-text" },
        h("div", { class: "row-label" }, label, desc && info(desc))),
      control && h("div", { class: "row-ctl" }, control));

  // Controls update in place (no page rebuild), so their CSS transitions can play.
  const pickIn = (box, btn) => box.querySelectorAll('[role="radio"]').forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
  const refreshDim = () => {
    for (const el of document.querySelectorAll("[data-dep]")) {
      const d = el.dataset.dep;
      const off = d === "hide" ? S.mode === "hide"
        : d === "blur" ? S.mode !== "veil"
        : !S.labelShow || S.mode === "hide";
      el.classList.toggle("off", off);
      el.inert = off;
    }
  };

  const seg = (items, value, onPick) => {
    const box = h("div", { class: "seg", role: "radiogroup" },
      h("span", { class: "seg-thumb" }),
      items.map(([v, text]) =>
        h("button", { type: "button", role: "radio", "aria-checked": String(v === value), "data-label": text,
          onclick: (e) => { box.style.setProperty("--i", String(items.findIndex(([x]) => x === v))); pickIn(box, e.currentTarget); onPick(v); } }, text)));
    box.style.setProperty("--n", String(items.length));
    box.style.setProperty("--i", String(Math.max(0, items.findIndex(([v]) => v === value))));
    return box;
  };

  const toggle = (on, onChange) => {
    const b = h("button", { class: "switch", type: "button", role: "switch", "aria-checked": String(!!on),
      onclick: () => { const v = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(v)); onChange(v); } });
    return b;
  };

  const swatches = (value, onPick) => {
    const box = h("div", { class: "swatches", role: "radiogroup" },
      Object.entries(COLORS).map(([id, c]) =>
        h("button", {
          type: "button", class: "swatch", role: "radio", title: t("col_" + id), "data-id": id,
          "aria-checked": String(id === YTV.COLOR_ALIASES[value] || id === value), style: `--c:${c.hex ?? "#8e8e93"}`,
          onclick: (e) => { pickIn(box, e.currentTarget); onPick(id); },
        }, h("span", { class: "dot" }), h("span", { class: "nm" }, t("col_" + id)))));
    return box;
  };

  // Rows grow in and shrink out; the rows below slide up or down with them.
  const SLIDE = 240;
  const PAD = (el, v) => { el.style.paddingTop = el.style.paddingBottom = v; el.style.borderTopWidth = v; };
  function slideIn(el) {
    el.classList.add("slide");
    const full = el.offsetHeight;
    el.style.height = "0px"; el.style.opacity = "0"; PAD(el, "0px");
    el.offsetHeight; // force layout so the transition starts from 0
    el.style.height = full + "px"; el.style.opacity = "1"; PAD(el, "");
    setTimeout(() => { el.classList.remove("slide"); el.removeAttribute("style"); }, SLIDE + 30);
  }
  function slideOut(el, done) {
    el.classList.add("slide");
    el.style.height = el.offsetHeight + "px";
    el.offsetHeight;
    el.style.height = "0px"; el.style.opacity = "0"; PAD(el, "0px");
    setTimeout(() => { el.remove(); done && done(); }, SLIDE + 30);
  }
  // A whole branch (folder row + its contents) shrinks away.
  function collapseOut(el, done) {
    el.classList.add("out");
    el.style.height = el.offsetHeight + "px";
    el.offsetHeight;
    el.style.height = "0px"; el.style.opacity = "0";
    setTimeout(() => { el.remove(); done && done(); }, SLIDE + 30);
  }
  // Folding: the contents' height animates, so everything below moves smoothly.
  const FOLD = 260;
  function fold(box, open, animate = true) {
    clearTimeout(box._fold);
    if (!animate) { box.hidden = !open; box.style.height = ""; return; }
    if (open) {
      box.hidden = false;
      const full = box.scrollHeight;
      box.style.height = "0px"; box.offsetHeight;
      box.style.height = full + "px";
      box._fold = setTimeout(() => { box.style.height = ""; }, FOLD + 30);
    } else {
      box.style.height = box.scrollHeight + "px"; box.offsetHeight;
      box.style.height = "0px";
      box._fold = setTimeout(() => { box.hidden = true; box.style.height = ""; }, FOLD + 30);
    }
  }

  // "Sure?" bubble over a remove button (Dock-tooltip look): in 0.175 s, out 0.35 s.
  let bubble = null;
  function showSure(btn) {
    hideSure();
    const r = btn.getBoundingClientRect();
    const below = r.top < 44;
    const b = h("div", { class: "sure" + (below ? " below" : ""), role: "status" }, t("sure"));
    b.style.left = `${Math.round(r.left + r.width / 2)}px`;
    b.style.top = `${Math.round(below ? r.bottom + 7 : r.top - 7)}px`;
    document.body.append(b);
    b.offsetHeight;
    b.classList.add("on");
    bubble = b;
  }
  function showInfo(btn) {
    hideSure();
    const r = btn.getBoundingClientRect();
    const b = h("div", { class: "sure tip", role: "status" }, String(btn._tip).split("\n\n").map((p) => h("p", {}, p)));
    b.style.visibility = "hidden";
    document.body.append(b);
    const w = b.offsetWidth, ht = b.offsetHeight, cx = r.left + r.width / 2;
    const left = Math.max(8, Math.min(cx - w / 2, innerWidth - 8 - w));
    const below = r.top < ht + 16;
    b.style.left = `${Math.round(left)}px`;
    b.style.top = `${Math.round(below ? r.bottom + 7 : r.top - 7)}px`;
    b.style.setProperty("--ax", `${Math.round(Math.max(12, Math.min(cx - left, w - 12)))}px`);
    if (below) b.classList.add("below");
    b.style.visibility = "";
    b.offsetHeight;
    b.classList.add("on");
    b.addEventListener("pointerenter", tipStay);
    b.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") tipLater(); });
    b._for = btn;
    btn.setAttribute("aria-expanded", "true");
    bubble = b;
  }
  document.addEventListener("pointerdown", (e) => { if (bubble && bubble._for && !e.target.closest?.(".info, .sure.tip")) hideSure(); }, true);
  function hideSure() {
    clearTimeout(tipTimer);
    if (!bubble) return;
    const b = bubble;
    bubble = null;
    b._for?.setAttribute("aria-expanded", "false");
    b.classList.remove("on");
    b.classList.add("off");
    setTimeout(() => b.remove(), 360);
  }
  // Folders and topics: press − twice within a second.
  function confirmRemove(btn, doRemove) {
    if (btn._armed) { clearTimeout(btn._armed); btn._armed = 0; hideSure(); doRemove(); return; }
    showSure(btn);
    btn._armed = setTimeout(() => { btn._armed = 0; hideSure(); }, 1000);
  }

  const removeBtn = (name, onclick) => h("button", { class: "remove", type: "button", "aria-label": t("remove_item", { x: name }), onclick }, "−");

  // A row of a Finder-like list: disclosure, icon, name (+ grey preview line), count, control.
  function trow(level, { twist, open, icon, name, sub, count, ctl, kind }) {
    const tw = twist
      ? h("button", { class: "twist", type: "button", "aria-expanded": String(!!open), "aria-label": t(open ? "close" : "open"), html: CHEV })
      : h("span", { class: "twist-sp" });
    return h("div", { class: "trow" + (kind ? " " + kind : ""), style: `--lvl:${level}` },
      tw,
      h("span", { class: "ticon", html: icon }),
      h("span", { class: "tlabel" }, h("span", { class: "tname" }, name), sub && h("span", { class: "tsub" }, sub)),
      count != null && h("span", { class: "tcount" }, String(count)),
      ctl);
  }
  // Click anywhere on a folder row (not its buttons) to fold or unfold it.
  function foldable(rowEl, kids, memoSet, id, onFirstOpen) {
    const tw = rowEl.querySelector(".twist");
    const set = (open) => {
      if (open && onFirstOpen && !kids.childElementCount) onFirstOpen();
      tw.setAttribute("aria-expanded", String(open));
      tw.setAttribute("aria-label", t(open ? "close" : "open"));
      memoSet.set(id, open);
      fold(kids, open);
    };
    rowEl.addEventListener("click", (e) => {
      if (e.target.closest(".remove, .add, .added")) return;
      set(tw.getAttribute("aria-expanded") !== "true");
    });
  }

  // Channel links → the channel's name. Video links ask YouTube's oEmbed (no page needed); channel pages
  // are read for their title (with the user's YouTube cookies, so the EU consent page doesn't get in the way).
  const isChannelLink = (x) => /^@[\w.\-·]{3,}$/u.test(x) || /^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com|youtu\.be)\/\S+$/i.test(x);
  async function resolveChannel(raw) {
    let x = raw.trim();
    if (x.startsWith("@")) x = "https://www.youtube.com/" + x;
    if (!/^https?:/i.test(x)) x = "https://" + x;
    let u;
    try { u = new URL(x); } catch { return null; }
    u.hostname = u.hostname.replace(/^(m|music)\./, "www.");
    const vid = u.hostname === "youtu.be" ? u.pathname.slice(1, 12) : u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|live)\/([\w-]{11})/) || [])[1];
    const target = vid
      ? "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + vid.slice(0, 11))
      : "https://www.youtube.com" + u.pathname.replace(/\/(videos|shorts|streams|featured|about|playlists|community)\/?$/, "");
    // 1) through an open YouTube tab: same origin, so the user's cookies (and EU consent) come along.
    //    Safari doesn't send them with the panel's own requests, which is why links failed there.
    const viaTab = await askTab(target);
    if (viaTab !== undefined) return viaTab;
    // 2) the panel's own request (works in Chrome; in Safari only without a consent wall)
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch(target, { credentials: "include", signal: ctl.signal });
      if (r.status === 404) return ""; // no such channel
      if (!r.ok) return null;
      if (vid) return (await r.json()).author_name || null;
      return YTV.channelFromHtml(await r.text());
    } catch { return null; } finally { clearTimeout(timer); }
  }
  async function askTab(url) {
    try {
      const tabs = await api.tabs.query({ url: ["*://www.youtube.com/*", "*://m.youtube.com/*"] });
      for (const tab of tabs) {
        const r = await Promise.race([
          Promise.resolve(api.tabs.sendMessage(tab.id, { type: "ytv-resolve", url })).catch(() => undefined),
          new Promise((ok) => setTimeout(() => ok(undefined), 7000)),
        ]);
        if (r && "name" in r) return r.name; // string, "" (no such channel) or null (unreadable)
      }
    } catch { /* no tabs API or no YouTube tab */ }
    return undefined;
  }
  // The link blurs away slowly while the name is looked up, then the name comes into focus in its place.
  const BLUR_OUT = 620, BLUR_IN = 420;
  function blurTo(el, text, cls) {
    return new Promise((done) => {
      el.style.transition = `filter ${BLUR_IN}ms ease, opacity ${BLUR_IN}ms ease`;
      el.textContent = text;
      if (cls) el.classList.add(cls);
      requestAnimationFrame(() => { el.classList.remove("blurring"); setTimeout(() => { el.style.transition = ""; done(); }, BLUR_IN + 20); });
    });
  }

  function listEditor({ get, set, placeholder, empty, split = "words", resolve = false, tip = "" }) {
    let list = [...get()];
    const input = h("input", { class: "field", type: "text", placeholder, "aria-label": placeholder, spellcheck: "false", autocomplete: "off" });
    const addBtn = h("button", { class: "add", type: "button", "aria-label": placeholder, disabled: true }, "+");
    const emptyRow = () => h("div", { class: "row empty" }, h("div", { class: "row-desc" }, empty));
    const box = card(h("div", { class: "row add-row" }, input, tip && info(tip), addBtn));

    const itemRow = (it) => {
      const r = h("div", { class: "row item" },
        h("div", { class: "row-label mono" }, it),
        removeBtn(it, () => {
          if (r.classList.contains("slide")) return;
          if (r._pending) { slideOut(r); return; }
          list = list.filter((x) => x !== r._it); set(list);
          slideOut(r, () => { if (!list.length) { const e = emptyRow(); box.append(e); slideIn(e); } });
        }));
      r._it = it;
      return r;
    };

    // A pasted link: its row shows the link, which blurs out while the name is fetched.
    const linkRow = (link) => {
      const r = itemRow(link);
      r._pending = true;
      const label = r.querySelector(".row-label");
      box.append(r); slideIn(r);
      r.scrollIntoView({ block: "nearest", behavior: "smooth" });
      const shown = new Promise((ok) => setTimeout(() => {
        label.style.transition = `filter ${BLUR_OUT}ms ease, opacity ${BLUR_OUT}ms ease`;
        label.classList.add("blurring");
        setTimeout(ok, BLUR_OUT);
      }, 260));
      Promise.all([resolveChannel(link), shown]).then(async ([name]) => {
        if (!r.isConnected) return;
        if (name === null && link.startsWith("@")) name = link.slice(1); // YouTube unreachable: the handle as a last resort
        if (!name) {
          await blurTo(label, t("ch_fail"), "fail");
          setTimeout(() => r.isConnected && slideOut(r, () => { if (!list.length && !box.querySelector(".item")) { const e = emptyRow(); box.append(e); slideIn(e); } }), 1600);
          return;
        }
        const dup = list.some((x) => x.toLowerCase() === name.toLowerCase());
        if (!dup) { list = YTV.mergeTerms(list, [name]); set(list); }
        r._it = name; r._pending = false;
        await blurTo(label, name);
        if (dup) setTimeout(() => r.isConnected && slideOut(r), 700);
      });
    };

    list.forEach((it) => box.append(itemRow(it)));
    if (!list.length) box.append(emptyRow());

    const add = () => {
      let terms = YTV.parseTerms(input.value, split);
      if (!terms.length) return;
      if (resolve) {
        const links = terms.filter(isChannelLink);
        terms = terms.filter((x) => !isChannelLink(x));
        if (links.length) {
          input.value = ""; addBtn.disabled = true; input.focus();
          const e = box.querySelector(".empty"); if (e) slideOut(e);
          links.forEach(linkRow);
        }
        if (!terms.length) return;
      }
      const merged = YTV.mergeTerms(list, terms);
      const added = merged.slice(list.length);
      list = merged; set(list);
      input.value = ""; addBtn.disabled = true; input.focus();
      const e = box.querySelector(".empty"); if (e) slideOut(e);
      for (const it of added) {
        const r = itemRow(it); box.append(r); slideIn(r);
        r.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    };
    input.addEventListener("input", () => { addBtn.disabled = !input.value.trim(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
    addBtn.addEventListener("click", add);
    return box;
  }

  // ---------------------------------------------------------- Customisation
  const MODES = [["veil", "blur"], ["dim", "grey"], ["hide", "hide"]];
  function pageGeneral() {
    return [
      card(h("div", { class: "tiles", role: "radiogroup", "aria-label": t("h_mode") },
        MODES.map(([v, cls]) =>
          h("button", {
            class: "tile", type: "button", role: "radio", "aria-checked": String(S.mode === v),
            onclick: (e) => { pickIn(e.currentTarget.parentNode, e.currentTarget); save({ mode: v }); refreshDim(); },
          }, h("div", { class: `thumb ${cls}` }), h("div", { class: "nm" }, t("mode_" + v)))))),
    ];
  }
  const SPEEDS = ["snappy", "normal", "turtle"];
  function pageAnimation() {
    const speedRow = (key, label) => row(label, null, seg(SPEEDS.map((s) => [s, t("speed_" + s)]), S[key], (v) => save({ [key]: v })));
    return [
      dep("hide", card(speedRow("openSpeed", t("deblur")), speedRow("closeSpeed", t("reblur")))),
    ];
  }
  // Nine places, in reading order (the picker is a 3 × 3 grid): corners, edge middles and the centre.
  const POS = ["tl", "t", "tr", "l", "c", "r", "bl", "b", "br"];
  function posPicker() {
    return h("div", { class: "posbox", role: "radiogroup", "aria-label": t("label_pos") },
      POS.map((p) =>
        h("button", {
          class: "pos", type: "button", "data-p": p, role: "radio", title: t("pos_" + p),
          "aria-checked": String(S.labelPos === p),
          onclick: (e) => { pickIn(e.currentTarget.parentNode, e.currentTarget); save({ labelPos: p }); },
        })));
  }
  const SIZES = ["small", "medium", "huge"];
  function pageLabel() {
    return [
      card(
        dimRow("hide", row(t("show_label"), t("show_label_d"), toggle(S.labelShow, (v) => { save({ labelShow: v }); refreshDim(); }))),
        dimRow("label", row(t("autohide"), t("autohide_d"), toggle(S.labelHover, (v) => save({ labelHover: v })))),
        dimRow("label", row(t("label_pos"), null, posPicker())),
        dimRow("label", row(t("label_size"), null, seg(SIZES.map((s) => [s, t("size_" + s)]), S.labelSize, (v) => save({ labelSize: v })))),
        dimRow("label", row(t("bold"), null, toggle(S.labelBold, (v) => save({ labelBold: v })))),
        dimRow("label", row(t("italic"), null, toggle(S.labelItalic, (v) => save({ labelItalic: v }))))),
    ];
  }
  function pageColours() {
    return [
      card(
        dimRow("blur", row(t("blur_tint"), null, swatches(S.blurColor, (id) => save({ blurColor: id })))),
        dimRow("label", row(t("label_colour"), null, swatches(S.labelColor, (id) => save({ labelColor: id }))))),
    ];
  }
  function pageCustom() {
    return [
      h("h2", {}, t("h_scheme")),
      card(row(t("scheme_row"), null, seg([["light", t("scheme_light")], ["dark", t("scheme_dark")]], schemeNow(), (v) => { applyScheme(v); save({ scheme: v }); }))),
      h("h2", {}, t("h_mode")), ...pageGeneral(),
      dep("hide", h("h2", {}, t("h_animation"), info(t("anim_note")))), ...pageAnimation(),
      dep("hide", h("h2", {}, t("h_label"))), ...pageLabel(),
      dep("hide", h("h2", {}, t("h_theme"))), ...pageColours(),
    ];
  }

  // -------------------------------------------------------------- Languages
  const langInfo = (id) => LANGUAGES.find((x) => x.id === id) || LANGUAGES[0];
  let menu = null;
  function closeMenu() {
    if (!menu) return;
    const m = menu;
    menu = null;
    m.classList.remove("on");
    document.removeEventListener("pointerdown", m._outside, true);
    document.removeEventListener("keydown", m._key, true);
    setTimeout(() => m.remove(), 160);
  }
  function openMenu(anchor, i) {
    closeMenu();
    const cur = S.languages[i];
    const m = h("div", { class: "menu", role: "listbox", "aria-label": t("languages") },
      LANGUAGES.map((L) => {
        const at = S.languages.indexOf(L.id);
        return h("button", {
          class: "menu-item" + (at >= 0 && at !== i ? " used" : ""), type: "button", role: "option",
          "aria-selected": String(L.id === cur),
          onclick: () => { closeMenu(); pickLanguage(i, L.id); },
        }, h("span", { class: "flag" }, L.flag), h("span", { class: "menu-name" }, L.name),
        h("span", { class: "menu-check", html: L.id === cur ? CHECK : "" }));
      }));
    document.body.append(m);
    const r = anchor.getBoundingClientRect(), mh = m.offsetHeight, vh = window.innerHeight;
    const up = r.bottom + 4 + mh > vh - 6 && r.top - 4 - mh > 6;
    m.style.left = `${Math.round(Math.min(r.left + 6, window.innerWidth - m.offsetWidth - 8))}px`;
    m.style.top = `${Math.round(up ? r.top - 4 - mh : Math.min(r.bottom + 4, vh - mh - 6))}px`;
    m.classList.toggle("up", up);
    m.offsetHeight;
    m.classList.add("on");
    m._outside = (e) => { if (!m.contains(e.target) && !anchor.contains(e.target)) closeMenu(); };
    m._key = (e) => { if (e.key === "Escape") { e.preventDefault(); closeMenu(); } };
    document.addEventListener("pointerdown", m._outside, true);
    document.addEventListener("keydown", m._key, true);
    menu = m;
    m.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  }
  function setLanguages(next) {
    const primaryChanged = next[0] !== S.languages[0];
    save({ languages: next });
    syncWholeFolders();
    if (primaryChanged) { YTV.setUiLang(next[0]); buildNav(); }
    render();
  }
  function pickLanguage(i, id) {
    const next = [...S.languages];
    const j = next.indexOf(id);
    if (j === i) return;
    if (j >= 0) [next[i], next[j]] = [next[j], next[i]];   // already in another slot: swap
    else next[i] = id;
    setLanguages(next);
  }
  function nextLanguage() {
    const wanted = (navigator.languages || []).map((x) => String(x).toLowerCase().split("-")[0]);
    return [...wanted, ...LANGUAGES.map((x) => x.id)].find((id) => LANGUAGES.some((x) => x.id === id) && !S.languages.includes(id));
  }
  function pageLanguages() {
    const box = h("div", { class: "card langs" });
    const addRow = h("div", { class: "row add-lang", role: "button", tabindex: "0" },
      h("span", { class: "add", "aria-hidden": "true" }, "+"), h("span", { class: "add-label" }, t("add_language")));
    const langRow = (id, i) => {
      const L = langInfo(id);
      const r = h("div", { class: "row lang-row", role: "button", tabindex: "0", "aria-haspopup": "listbox", "data-i": String(i) },
        h("span", { class: "flag" }, L.flag),
        h("span", { class: "lang-name" }, L.name),
        h("span", { class: "chev-down", html: CHEV_DOWN }),
        h("span", { class: "spacer" }),
        i === 0 ? h("span", { class: "tag" }, t("primary"))
          : removeBtn(L.name, (e) => {
            e.stopPropagation();
            if (r.classList.contains("slide")) return;
            const next = S.languages.filter((x) => x !== id);
            save({ languages: next });
            syncWholeFolders();
            slideOut(r, render);
          }));
      const open = () => openMenu(r, Number(r.dataset.i));
      r.addEventListener("click", (e) => { if (!e.target.closest(".remove")) open(); });
      r.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      return r;
    };
    S.languages.forEach((id, i) => box.append(langRow(id, i)));
    const add = () => {
      const id = nextLanguage();
      if (!id) return;
      const next = [...S.languages, id];
      save({ languages: next });
      syncWholeFolders();
      const r = langRow(id, next.length - 1);
      box.insertBefore(r, addRow);
      slideIn(r);
      if (next.length >= LANGUAGES.length) slideOut(addRow);
      setTimeout(() => openMenu(r, next.length - 1), SLIDE);
    };
    addRow.addEventListener("click", add);
    addRow.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); add(); } });
    if (S.languages.length < LANGUAGES.length) box.append(addRow);
    return [box, note(t("lang_note"))];
  }

  // --------------------------------------------------------------- Keywords
  const topicName = (id) => { const x = YTV.libTopic(id); return x ? x.t.name[ui()] : id; };

  // The Keywords list: library words sit in their topic's folder; two or more topics of the same global
  // topic share a folder named after it. Words typed by hand stay loose below the folders.
  function keywordTree() {
    const box = h("div", { class: "card tree kwtree" });
    const empty = () => h("div", { class: "row empty" }, h("div", { class: "row-desc" }, t("kw_empty")));

    function wordNode(w, level, onRemove) {
      const r = trow(level, {
        icon: DOC, name: w, kind: "word",
        ctl: removeBtn(w, () => {
          if (r.classList.contains("slide")) return;
          onRemove();
          slideOut(r, after);
        }),
      });
      return r;
    }
    function folderNode(tp, level) {
      const f = S.folders[tp.id];
      const open = OPEN_KW.has(tp.id);
      const kids = h("div", { class: "tkids" });
      const name = tp.name[ui()];
      const node = h("div", { class: "tn" });
      const rm = removeBtn(name, (e) => {
        e.stopPropagation();
        confirmRemove(rm, () => { editFolders((F) => { delete F[tp.id]; }); collapseOut(node, after); });
      });
      const r = trow(level, { twist: true, open, icon: FOLDER, name, count: f.words.length, ctl: rm });
      for (const w of f.words) {
        kids.append(wordNode(w, level + 1, () => {
          editFolders((F) => {
            const x = F[tp.id];
            if (!x) return;
            x.words = x.words.filter((y) => K(y) !== K(w));
            if (x.whole) x.removed = [...(x.removed || []), w];
          });
          const c = r.querySelector(".tcount");
          if (c) c.textContent = String(S.folders[tp.id]?.words.length || 0);
        }));
      }
      kids.hidden = !open;
      foldable(r, kids, OPEN_KW, tp.id);
      node.append(r, kids);
      return node;
    }
    function groupNode(g, specs) {
      const id = "g:" + g.id;
      const open = OPEN_KW.has(id);
      const kids = h("div", { class: "tkids" }, specs.map((tp) => folderNode(tp, 1)));
      const name = g.name[ui()];
      const node = h("div", { class: "tn" });
      const total = specs.reduce((n, tp) => n + S.folders[tp.id].words.length, 0);
      const rm = removeBtn(name, (e) => {
        e.stopPropagation();
        confirmRemove(rm, () => { editFolders((F) => { for (const tp of g.topics) delete F[tp.id]; }); collapseOut(node, after); });
      });
      const r = trow(0, { twist: true, open, icon: FOLDER, name, count: total, ctl: rm });
      kids.hidden = !open;
      foldable(r, kids, OPEN_KW, id);
      node.append(r, kids);
      return node;
    }
    // After a removal: empty folders and one-topic groups are rebuilt; totals refreshed.
    let shape = "";
    const shapeOf = () => LIBRARY.map((g) => g.topics.filter((tp) => S.folders[tp.id]?.words.length).map((tp) => tp.id).join("+")).join("|") + "#" + S.keywords.length;
    function after() {
      if (shapeOf() !== shape) build();
      else for (const node of box.querySelectorAll(":scope > .tn")) {
        const c = node.querySelector(":scope > .trow .tcount");
        const n = node.querySelectorAll(".trow.word").length;
        if (c) c.textContent = String(n);
      }
    }
    function build() {
      shape = shapeOf();
      const out = [];
      for (const g of LIBRARY) {
        const specs = g.topics.filter((tp) => S.folders[tp.id]?.words.length);
        if (specs.length === 1) out.push(folderNode(specs[0], 0));
        else if (specs.length > 1) out.push(groupNode(g, specs));
      }
      for (const w of S.keywords) {
        out.push(wordNode(w, 0, () => save({ keywords: S.keywords.filter((x) => x !== w) })));
      }
      box.replaceChildren(...(out.length ? out : [empty()]));
    }
    build();
    box.rebuild = build;
    return box;
  }

  // "2 words recognised — organise them into their topic folders?"
  function recogniseDialog(known, done) {
    const ov = h("div", { class: "sheet-ov" });
    let closed = false;
    const close = (ok) => {
      if (closed) return;
      closed = true;
      ov.classList.remove("on");
      document.removeEventListener("keydown", key, true);
      setTimeout(() => ov.remove(), 220);
      done(ok);
    };
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(false); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); close(document.activeElement !== keepBtn); }
    };
    const okBtn = h("button", { class: "btn primary", type: "button", onclick: () => close(true) }, t("recog_ok"));
    const keepBtn = h("button", { class: "btn", type: "button", onclick: () => close(false) }, t("recog_keep"));
    const folders = new Set(known.map((x) => x.id)).size;
    ov.append(h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": t("recog_title", { n: known.length }) },
      h("div", { class: "sheet-title" }, t("recog_title", { n: known.length })),
      h("div", { class: "sheet-body" }, t(known.length === 1 ? "recog_body1" : folders === 1 ? "recog_body_f1" : "recog_body")),
      h("div", { class: "sheet-list" },
        known.map(({ term, id }) =>
          h("div", { class: "sheet-item" },
            h("span", { class: "sheet-word" }, term),
            h("span", { class: "sheet-arrow" }, "→"),
            h("span", { class: "sheet-folder", html: FOLDER }),
            h("span", { class: "sheet-fname" }, topicName(id))))),
      h("div", { class: "sheet-btns" }, keepBtn, okBtn)));
    ov.addEventListener("pointerdown", (e) => { if (e.target === ov) close(false); });
    document.body.append(ov);
    document.addEventListener("keydown", key, true);
    ov.offsetHeight;
    ov.classList.add("on");
    // Not at once: the Enter that added the words would otherwise press the button straight away.
    setTimeout(() => { if (!closed) okBtn.focus({ preventScroll: true }); }, 80);
  }

  function pageKeywords() {
    const tree = keywordTree();
    const input = h("input", { class: "field", type: "text", placeholder: t("kw_placeholder"), "aria-label": t("kw_placeholder"), spellcheck: "false", autocomplete: "off" });
    const addBtn = h("button", { class: "add", type: "button", "aria-label": t("kw_placeholder"), disabled: true }, "+");
    const add = () => {
      const terms = YTV.parseTerms(input.value, "words");
      if (!terms.length) return;
      input.value = ""; addBtn.disabled = true;
      const known = [], loose = [];
      for (const term of terms) {
        const id = /^[-−/"'“„«]/.test(term) ? null : YTV.libTopicOf(term);
        if (id && !folderKeys(id).has(K(term))) known.push({ term, id }); else if (!id) loose.push(term);
      }
      const finish = (organise) => {
        const typed = [...loose, ...(organise ? [] : known.map((x) => x.term))];
        if (organise && known.length) {
          editFolders((F, moved) => { for (const { term, id } of known) addWords(F, moved, id, [term], false); });
          for (const { id } of known) { OPEN_KW.set(id, true); OPEN_KW.set("g:" + YTV.libTopic(id).g.id, true); }
        }
        if (typed.length) save({ keywords: YTV.mergeTerms(S.keywords, typed) });
        if (start?.isConnected) { tree.hidden = false; slideOut(start); }
        tree.rebuild();
        input.focus();
      };
      if (known.length) recogniseDialog(known, finish); else finish(false);
    };
    input.addEventListener("input", () => { addBtn.disabled = !input.value.trim(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
    addBtn.addEventListener("click", add);
    // First steps: while nothing at all is chosen, a short card says how to start (instead of "No keywords yet")
    const nothing = !S.keywords.length && !Object.keys(S.folders || {}).length && !S.channels.length;
    const start = nothing ? startCard() : null;
    if (start) tree.hidden = true;
    return [
      card(h("div", { class: "row add-row" }, input, info(t("kw_note1") + "\n\n" + t("kw_note2")), addBtn)),
      tree,
      start,
    ];
  }

  function startCard() {
    return h("div", { class: "card start" },
      h("img", { class: "start-ico", src: iconSrc(64), "data-icon": "64", alt: "" }),
      h("div", { class: "start-text" },
        h("div", { class: "start-title" }, t("start_title")),
        h("div", { class: "start-body" }, t("start_text")),
        h("button", { class: "btn", type: "button", onclick: () => { location.hash = "topics"; } }, t("start_topics"))));
  }

  // --------------------------------------------------------------- Channels
  function pageChannels() {
    return [
      listEditor({ get: () => S.channels, set: (v) => save({ channels: v }), placeholder: t("ch_placeholder"), empty: t("ch_empty"), split: "list", resolve: true, tip: t("ch_note") }),
    ];
  }

  // ---------------------------------------------------- Content Recognition
  function pageRecognition() {
    // Status: so "it doesn't work" can be told apart from "nothing to find yet"
    const followed = new Set(Object.keys(S.folders || {}));
    for (const w of S.keywords || []) { const id = YTV.libTopicOf(String(w).replace(/^"|"$/g, "")); if (id) followed.add(id); }
    const val = (text, warn) => h("span", { class: "row-value" + (warn ? " warn" : "") }, text);
    const topicsV = val(followed.size ? t("st_topics_n", { n: followed.size }) : t("st_topics_none"), !followed.size);
    const workerV = val("…"), veiledV = val("…"), visionV = val("…"), modelV = val("…"), picV = val("…");
    const modelRow = row(t("st_model"), null, modelV);
    if (!S.recSem) modelRow.style.display = "none";
    const picRow = row(t("st_pic"), null, picV);
    if (!S.recThumb) picRow.style.display = "none";
    const visionRow = row(t("st_vision"), null, visionV);
    visionRow.style.display = "none";
    // Broken selectors: a YouTube tab saw video thumbnails but none in a card Veil knows (content.js, checkLayout)
    const status = card(row(t("st_topics"), null, topicsV), modelRow, row(t("st_worker"), null, workerV), picRow, visionRow, row(t("st_veiled"), null, veiledV));
    Promise.resolve(api.storage.local.get(Object.values(YTV.LAYOUT_KEYS))).then((x) => {
      if (Object.values(x || {}).includes(false)) status.prepend(row(t("st_layout"), t("st_layout_d"), val(t("st_layout_bad"), true)));
    }, () => {});
    Promise.race([
      (async () => { try { return await api.runtime.sendMessage({ type: "ytv-status" }); } catch { return null; } })(),
      new Promise((ok) => setTimeout(() => ok(null), 2500)),
    ]).then((st) => {
      if (!st || !st.worker) { workerV.textContent = t("st_worker_off"); workerV.classList.add("warn"); modelV.textContent = "—"; picV.textContent = "—"; veiledV.textContent = "—"; return; }
      workerV.textContent = t("st_worker_ok", { n: st.checked });
      veiledV.textContent = t("st_veiled_v", { a: st.text, b: st.thumb, c: st.semCount ?? 0 });
      modelV.textContent = st.semFailed ? t("st_model_fail") : st.semLoaded ? t("st_model_ok") : t("st_model_idle");
      modelV.classList.toggle("warn", !!st.semFailed);
      picV.textContent = st.picFailed ? t("st_model_fail") : st.picLoaded ? t("st_model_ok") : t("st_model_idle");
      picV.classList.toggle("warn", !!st.picFailed);
      if (st.native) {
        visionRow.style.display = "";
        visionV.textContent = st.vision ? t("st_vision_ok") : t("st_vision_off");
        visionV.classList.toggle("warn", !st.vision);
      }
    });
    return [
      card(
        row(t("rec_text"), t("rec_text_d"), toggle(S.recText, (v) => save({ recText: v })), true),
        row(t("rec_sem"), t("rec_sem_d"), toggle(S.recSem, (v) => { save({ recSem: v }); modelRow.style.display = v ? "" : "none"; }), true),
        row(t("rec_thumb"), t("rec_thumb_d"), toggle(S.recThumb, (v) => save({ recThumb: v })), true)),
      h("h2", {}, t("rec_status"), info(t("rec_note"))),
      status,
    ];
  }

  // ------------------------------------------------------------------- Data
  // What is stored about videos on this device (caches and learned fingerprints, never the settings): how much,
  // delete now (press twice, "Sure?"), and delete automatically every week, every month or never.
  function pageData() {
    const val = (text) => h("span", { class: "row-value" }, text);
    const thumbsV = val("…"), titlesV = val("…"), learnedV = val("…"), nextV = val("…");
    const loc = ui() === "en" ? "en-GB" : ui(); // the English interface is British English
    const nf = new Intl.NumberFormat(loc);
    const ask = (type) => Promise.race([
      (async () => { try { return await api.runtime.sendMessage({ type }); } catch { return null; } })(),
      new Promise((ok) => setTimeout(() => ok(null), 3000)),
    ]);
    let clearedAt = 0;
    const DAYS = { week: 7, month: 30 };
    const paintNext = () => {
      const days = DAYS[S.dataAutoClear];
      if (!days) { nextV.textContent = t("data_never"); return; }
      const at = Math.max((clearedAt || Date.now()) + days * 864e5, Date.now());
      nextV.textContent = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric" }).format(new Date(at));
    };
    async function refresh() {
      const [d, st] = await Promise.all([ask("ytv-data"), api.storage.local.get({ thumbSeeds: [], dataClearedAt: 0 })]);
      thumbsV.textContent = d ? nf.format(d.thumbs) : "—";
      titlesV.textContent = d ? nf.format(d.titles) : "—";
      learnedV.textContent = nf.format((st.thumbSeeds || []).length);
      clearedAt = st.dataClearedAt || 0;
      paintNext();
    }
    // "Delete" and "Deleted" share the button (see .btn.swap): it keeps its width while the text changes
    const del = h("button", { class: "btn swap", type: "button" },
      h("span", { class: "swap-a" }, t("data_delete_btn")), h("span", { class: "swap-b" }, t("data_deleted")));
    del.addEventListener("click", () => confirmRemove(del, async () => {
      del.disabled = true;
      await ask("ytv-clear");
      del.classList.add("done");
      await refresh();
      setTimeout(() => { del.classList.remove("done"); del.disabled = false; }, 1600);
    }));
    refresh();
    return [
      note(t("data_note")),
      h("h2", {}, t("data_h_stored")),
      card(
        row(t("data_thumbs"), null, thumbsV),
        row(t("data_titles"), null, titlesV),
        row(t("data_learned"), t("data_learned_d"), learnedV),
        row(t("data_delete"), t("data_delete_d"), del)),
      h("h2", {}, t("data_h_auto"), info(t("data_auto_d"))),
      card(
        h("div", { class: "row seg-row" }, seg([["week", t("data_week")], ["month", t("data_month")], ["never", t("data_never")]], S.dataAutoClear,
          (v) => { save({ dataAutoClear: v }); paintNext(); })),
        row(t("data_next"), null, nextV)),
    ];
  }

  // ----------------------------------------------------------------- Topics
  // The library: global topics fold open to their topics, topics fold open to their words.
  // + adds (a word, a whole topic, or a whole global topic); added things show a tick.
  function pageTopics() {
    const box = h("div", { class: "card tree topics" });
    const buttons = [];
    const addCtl = (name, state, onAdd) => {
      const b = h("button", { type: "button" });
      const paint = () => {
        const done = state() === "all";
        b.className = done ? "added" : "add";
        b.disabled = done;
        b.innerHTML = done ? CHECK : "+";
        b.setAttribute("aria-label", done ? t("added") : t("add", { x: name }));
      };
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        if (b.disabled) return;
        onAdd();
        for (const p of buttons) p();
        b.classList.add("pop");
      });
      buttons.push(paint);
      paint();
      return b;
    };
    const flagOf = (l) => (l === langs()[0] ? null : langInfo(l).flag);
    const preview = (items) => items.slice(0, 6).join(", ") + (items.length > 6 ? ", …" : "");

    for (const g of LIBRARY) {
      const gid = "g:" + g.id;
      const gOpen = OPEN_TP.has(gid);
      const gKids = h("div", { class: "tkids" });
      const gRow = trow(0, {
        twist: true, open: gOpen, icon: FOLDER, name: g.name[ui()],
        sub: preview(g.topics.map((tp) => tp.name[ui()])),
        ctl: addCtl(g.name[ui()], () => globalState(g), () => editFolders((F, moved) => { for (const tp of g.topics) addTopic(F, moved, tp.id); })),
      });
      for (const tp of g.topics) {
        const tOpen = OPEN_TP.has(tp.id);
        const words = topicWords(tp.id);
        const tKids = h("div", { class: "tkids" });
        const tRow = trow(1, {
          twist: true, open: tOpen, icon: FOLDER, name: tp.name[ui()],
          sub: preview(words.map((x) => x.word)),
          ctl: addCtl(tp.name[ui()], () => topicState(tp.id), () => editFolders((F, moved) => addTopic(F, moved, tp.id))),
        });
        const fillWords = () => {
          for (const { word, lang } of words) {
            const fl = flagOf(lang);
            tKids.append(trow(2, {
              icon: DOC, kind: "word", name: fl ? [h("span", { class: "wflag" }, fl), word] : word,
              ctl: addCtl(word, () => (isAdded(tp.id, word) ? "all" : "none"),
                () => editFolders((F, moved) => addWords(F, moved, tp.id, [word], false))),
            }));
          }
        };
        if (tOpen) fillWords();
        tKids.hidden = !tOpen;
        foldable(tRow, tKids, OPEN_TP, tp.id, fillWords);
        gKids.append(h("div", { class: "tn" }, tRow, tKids));
      }
      gKids.hidden = !gOpen;
      foldable(gRow, gKids, OPEN_TP, gid);
      box.append(h("div", { class: "tn" }, gRow, gKids));
    }
    return [note(t("topics_note")), box];
  }

  // ------------------------------------------------------------------ shell
  const PAGES = {
    // icon colours (ui.css): a = YouTube's magenta (what to veil), b = indigo (how it works and looks), d = blue (Data)
    customisation: { tone: "b", render: pageCustom },
    languages: { tone: "b", render: pageLanguages },
    keywords: { tone: "a", render: pageKeywords },
    channels: { tone: "a", render: pageChannels },
    recognition: { tone: "b", render: pageRecognition },
    topics: { tone: "a", render: pageTopics },
    data: { tone: "d", render: pageData },
  };
  // three groups: what to veil; how Veil finds and shows it, and in which language; the data it keeps
  const NAV = [["keywords", "topics", "channels"], ["recognition", "customisation", "languages"], ["data"]];

  function buildNav() {
    document.getElementById("nav").replaceChildren(
      ...NAV.map((ids) =>
        h("div", { class: "nav-group" },
          ids.map((id) =>
            h("button", { class: "nav-item", type: "button", "data-id": id, title: YTV.tOwn("nav_" + id) ? t(id) : null, onclick: () => { location.hash = id; } },
              h("span", { class: "nav-ico", "data-tone": PAGES[id].tone, html: ICONS[id] }),
              h("span", { class: "nav-name" }, YTV.tOwn("nav_" + id) ?? t(id)))))));
    requestAnimationFrame(() => document.querySelectorAll(".nav-name").forEach(tighten));
    paintWelcome();
    const about = document.getElementById("about");
    if (about) {
      let v = "";
      try { const m = api.runtime.getManifest(); v = m.version_name || m.version; } catch { /* no manifest here */ }
      // Status: a dot beside the name, green = on, yellow = paused; a click opens the pause menu
      const dot = h("button", { class: "pdot", type: "button", "aria-haspopup": "menu", "aria-expanded": "false" }, h("span", { class: "pdot-c" }));
      dot.addEventListener("click", (e) => { e.stopPropagation(); if (pmenu) closePause(); else openPause(dot); });
      dot.addEventListener("keydown", (e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); openPause(dot); } });
      about.replaceChildren(
        h("div", { class: "about-head" }, h("div", { class: "about-name" }, "Veil for YouTube"), h("div", { class: "pdot-slot" }, dot)),
        h("div", { class: "about-sub" }, "\u00A9 2026 Team WENZ"),
        h("div", { class: "about-sub" }, v));
      paintPower();
    }
  }
  let shortcut = ""; // Alt+Shift+V unless the user changed it (chrome://extensions/shortcuts)
  try { Promise.resolve(api.commands?.getAll?.()).then((cs) => { shortcut = (cs || []).find((c) => c.name === "toggle")?.shortcut || ""; paintPower(); }, () => {}); } catch { /* no commands */ }

  // ------------------------------------------------------------------ pause
  // On, or paused for an hour, until tomorrow morning (06:00, at least three hours away) or until resumed.
  // A timed pause ends by itself: the background's alarm, and every YouTube tab's own timer (content.js).
  const GLYPH = {
    on: '<span class="pm-dot"></span>',
    hour: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9" r="5.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 5.9V9l2 1.4M6.4 1.9h3.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    tomorrow: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 10.2A5.6 5.6 0 0 1 5.8 2.8a5.6 5.6 0 1 0 7.4 7.4z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    resume: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.2" y="3.2" width="2.4" height="9.6" rx=".8" fill="currentColor"/><rect x="9.4" y="3.2" width="2.4" height="9.6" rx=".8" fill="currentColor"/></svg>',
  };
  // the first choice names the state while Veil is on ("On") and the action while it is paused ("Turn on")
  const PAUSES = [["on", (on) => (on ? "power_on" : "power_turn_on")], ["hour", () => "pause_hour"], ["tomorrow", () => "pause_tomorrow"], ["resume", () => "pause_resume"]];
  const nextMorning = (now = Date.now()) => {
    const d = new Date(now); d.setHours(6, 0, 0, 0);
    if (d.getTime() - now < 3 * 3600e3) d.setDate(d.getDate() + 1);
    return d.getTime();
  };
  const pauseNow = () => (YTV.isOn(S) ? "on" : S.pausedUntil > 0 ? (S.pauseKind === "tomorrow" ? "tomorrow" : "hour") : "resume");
  const clock = (ms) => new Intl.DateTimeFormat(ui() === "en" ? "en-GB" : ui(), { hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
  function setPause(kind) {
    const now = Date.now();
    save(kind === "on" ? { enabled: true, pausedUntil: 0, pauseKind: "" }
      : kind === "hour" ? { enabled: false, pausedUntil: now + 3600e3, pauseKind: "hour" }
      : kind === "tomorrow" ? { enabled: false, pausedUntil: nextMorning(now), pauseKind: "tomorrow" }
      : { enabled: false, pausedUntil: 0, pauseKind: "" });
    paintPower();
  }
  let pmenu = null, pauseT = 0;
  function closePause(focusDot) {
    if (!pmenu) return;
    const m = pmenu;
    pmenu = null;
    m.classList.remove("on");
    document.removeEventListener("pointerdown", m._outside, true);
    document.removeEventListener("keydown", m._key, true);
    document.querySelector(".pdot")?.setAttribute("aria-expanded", "false");
    if (focusDot) document.querySelector(".pdot")?.focus();
    setTimeout(() => m.remove(), 160);
  }
  function openPause(anchor) {
    closeMenu(); hideSure(); closePause();
    const cur = pauseNow();
    const m = h("div", { class: "menu up pmenu", role: "menu", "aria-label": "Veil for YouTube" },
      PAUSES.map(([kind, key]) => {
        const on = kind === cur;
        return h("button", {
          class: "menu-item pm-item", type: "button", role: "menuitemradio", "aria-checked": String(on), "data-kind": kind,
          onclick: () => { closePause(true); setPause(kind); },
        }, h("span", { class: "pm-ico", html: GLYPH[kind] }), h("span", { class: "menu-name" }, t(key(cur === "on"))),
        on && kind !== "on" && kind !== "resume" ? h("span", { class: "pm-time" }, clock(S.pausedUntil)) : null,
        h("span", { class: "menu-check", html: on ? CHECK : "" }));
      }));
    document.body.append(m);
    const r = anchor.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
    m.style.left = `${Math.round(Math.max(8, Math.min(r.right + 6 - mw, innerWidth - mw - 8)))}px`;
    m.style.top = `${Math.round(Math.max(6, r.top - 6 - mh))}px`;
    m.style.transformOrigin = `${Math.round(r.left + r.width / 2 - parseFloat(m.style.left))}px 100%`;
    m.offsetHeight;
    m.classList.add("on");
    anchor.setAttribute("aria-expanded", "true");
    const items = () => [...m.querySelectorAll(".pm-item")];
    m._outside = (e) => { if (!m.contains(e.target) && !anchor.contains(e.target)) closePause(); };
    m._key = (e) => {
      const list = items(), i = list.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); closePause(true); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length].focus(); }
      else if (e.key === "Tab") closePause();
    };
    document.addEventListener("pointerdown", m._outside, true);
    document.addEventListener("keydown", m._key, true);
    pmenu = m;
    (m.querySelector('[aria-checked="true"]') || items()[0]).focus({ preventScroll: true });
  }
  function paintPower() {
    const dot = document.querySelector(".pdot");
    if (!dot) return;
    const kind = pauseNow(), on = kind === "on";
    dot.classList.toggle("paused", !on);
    const state = on ? t("power_on") : S.pausedUntil > 0 ? t("paused_until", { t: clock(S.pausedUntil) }) : t("paused");
    dot.setAttribute("aria-label", "Veil for YouTube: " + state);
    dot.title = state + (shortcut ? "  " + shortcut : "");
    // the dot turns green again by itself when a timed pause runs out
    clearTimeout(pauseT);
    if (!on && S.pausedUntil > Date.now()) pauseT = setTimeout(paintPower, Math.min(S.pausedUntil - Date.now() + 100, 2 ** 31 - 1));
  }

  // Like AppKit's tightening before truncation: a name a hair too long for the sidebar
  // gets slightly closer letters before it would ever be cut with "…".
  function tighten(el) {
    el.style.letterSpacing = "";
    const over = () => {
      const r = document.createRange(); r.selectNodeContents(el);
      return r.getBoundingClientRect().width > el.getBoundingClientRect().width + 0.01;
    };
    for (const ls of [-0.15, -0.3, -0.45]) { if (!over()) return; el.style.letterSpacing = ls + "px"; }
  }

  function render() {
    closeMenu();
    hideSure();
    // after installing (popup.html#welcome) the language comes first; otherwise Your keywords
    const id = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : location.hash === "#welcome" ? "languages" : "keywords";
    for (const b of document.querySelectorAll(".nav-item")) {
      if (b.dataset.id === id) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    const main = document.querySelector(".main");
    const keep = main && main.dataset.page === id ? main.scrollTop : 0;
    const nodes = PAGES[id].render().filter(Boolean), tips = nodes.filter((n) => n.classList?.contains("note"));
    const head = h("h1", {}, t(id), tips.length ? info(tips.map((n) => n.textContent).join("\n\n")) : null);
    document.getElementById("wrap").replaceChildren(head, ...nodes.filter((n) => !tips.includes(n)));
    if (main) { main.dataset.page = id; main.scrollTop = keep; }
    refreshDim();
    alignSegs();
    document.title = `${t(id)} — Veil for YouTube`;
  }
  // The segmented controls of a page's rows (Appearance, Deblur, Re-blur, Label size) share one width, so their left
  // edges line up as well as their right ones: the widest one's natural width, or less when a row's label needs the
  // room (a long label such as Ukrainian "Розкриття", a scroll bar when a mouse is used). Then their segments get
  // less padding, and only if the text still doesn't fit, a slightly smaller font. A label is never run into.
  function alignSegs() {
    const wrap = document.getElementById("wrap");
    const segs = [...wrap.querySelectorAll(".row-ctl > .seg")].filter((x) => x.getClientRects().length);
    for (const x of segs) { x.style.width = ""; x.classList.remove("tight", "tighter"); }
    if (!segs.length) return;
    const natural = Math.max(...segs.map((x) => x.getBoundingClientRect().width));
    wrap.classList.add("measure"); // labels on one line while they are measured
    const room = Math.min(...segs.map((x) => {
      const row = x.closest(".row"), cs = getComputedStyle(row), label = row.querySelector(".row-label");
      const inner = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return inner - (label ? label.scrollWidth : 0) - (parseFloat(cs.columnGap) || 12);
    }));
    wrap.classList.remove("measure");
    const w = Math.floor(Math.min(natural, room));
    for (const x of segs) { x.style.width = w + "px"; x.classList.toggle("tight", w < natural); }
    const clipped = () => segs.some((x) => [...x.querySelectorAll("button")].some((b) => b.scrollWidth > b.clientWidth + 0.5));
    if (w < natural && clipped()) for (const x of segs) x.classList.add("tighter");
  }
  // again when the room changes (a scroll bar comes or goes, the window is resized)
  let alignRaf = 0, alignW = 0;
  new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width);
    if (w === alignW) return;
    alignW = w;
    cancelAnimationFrame(alignRaf);
    alignRaf = requestAnimationFrame(alignSegs);
  }).observe(document.getElementById("wrap"));

  window.addEventListener("hashchange", render);
  // The popup can change settings while this page is open.
  api.storage.onChanged.addListener((changes, area) => {
    if (area && area !== "local") return;
    let changed = false;
    for (const [k, c] of Object.entries(changes)) {
      if (!(k in DEFAULTS)) continue; // e.g. the thumbnail fingerprints YouTube tabs save while browsing
      const v = "newValue" in c ? c.newValue : DEFAULTS[k];
      if (JSON.stringify(S[k]) !== JSON.stringify(v)) { S[k] = v; changed = true; }
    }
    if (!changed) return; // our own save: the controls already show it, and a rebuild would cut their animation
    if ("enabled" in changes || "pausedUntil" in changes) paintPower();
    if (YTV.uiLang() !== S.languages[0]) { YTV.setUiLang(S.languages[0]); buildNav(); }
    const el = document.activeElement;
    // never wipe what is being typed; everything else re-renders to match the popup
    if (!(el?.matches?.("input, textarea") && el.value)) render();
  });

  // Opened in a tab (the first-run welcome, popup.html#welcome) rather than as the toolbar panel: the panel
  // floats as a window under a short welcome, with the pin tip below (Chromium browsers hide new icons).
  // Its texts follow the interface language: buildNav() (run whenever the primary language changes) repaints them.
  let welcomeText = null;
  function welcome() {
    if (innerWidth <= 640) return;
    document.body.classList.add("in-tab");
    const title = h("div", { class: "welcome-title" }), sub = h("div", { class: "welcome-sub" });
    document.body.prepend(h("div", { class: "welcome" }, h("img", { class: "welcome-ico", src: iconSrc(128), "data-icon": "128", alt: "" }), title, sub));
    let pin = null;
    if (/Chrome\//.test(navigator.userAgent)) {
      pin = h("span", { class: "welcome-tip-text" });
      document.querySelector(".window").after(h("div", { class: "welcome-tip" }, h("span", { class: "welcome-pin", html: PIN }), pin));
    }
    welcomeText = { title, sub, pin };
  }
  function paintWelcome() {
    if (!welcomeText) return;
    welcomeText.title.textContent = t("welcome_title");
    welcomeText.sub.textContent = t("welcome_sub");
    if (welcomeText.pin) welcomeText.pin.textContent = t("welcome_pin");
  }

  load().then(() => { document.body.append(YTV.buildDefs()); welcome(); buildNav(); render(); themed(); });
})();
