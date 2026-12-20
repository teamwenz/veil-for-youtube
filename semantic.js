// Meaning analysis engine (Content Recognition → "Meaning analysis (AI)").
// A small multilingual transformer (multilingual-e5-small, fine-tuned for Veil's topics, vocabulary pruned
// to the nine languages, int8) runs on ONNX Runtime Web (WebAssembly) inside the extension's background.
// It reads a title (+ channel) and returns how likely it is about each global topic and each specific topic.
// Nothing leaves the device; the model files ship with the extension.
import * as ort from "./vendor/ort.wasm.bundle.min.mjs";
import "./sem-tokenizer.js";

const api = globalThis.browser ?? globalThis.chrome;
const url = (p) => api.runtime.getURL(p);
const DIR = "models/veil-sem/";

let ready = null;      // Promise<{session, tok, meta}>
let metaP = null;      // the small meta.json alone: titles answered from the disk cache need no model
const metaOnly = () => metaP || (metaP = fetch(url(DIR + "meta.json")).then((r) => r.json()).catch((e) => { metaP = null; throw e; }));
let lastUse = 0;
const memo = new Map(); // text → result (this background's lifetime)

export function status() {
  return { loaded: !!ready && ready.done === true, failed: ready && ready.failed ? String(ready.failed) : null, lastUse };
}

// ONNX Runtime set-up, shared by the text model and the picture model (the WebAssembly binary is fetched once).
let rt = null;
function runtime() {
  if (rt) return rt;
  rt = (async () => {
    ort.env.wasm.numThreads = 1;     // no SharedArrayBuffer needed
    ort.env.wasm.proxy = false;
    // No wasmPaths: the bundle then uses its built-in loader (service workers forbid import()); the
    // WebAssembly binary is handed over directly.
    ort.env.wasm.wasmBinary = await fetch(url("vendor/ort-wasm-simd-threaded.wasm")).then((r) => r.arrayBuffer());
    return ort;
  })();
  rt.catch(() => { rt = null; });
  return rt;
}

export function warm() {
  if (ready) return ready;
  const p = (async () => {
    const [meta, vocab, model] = await Promise.all([
      metaOnly(),
      fetch(url(DIR + "vocab.json")).then((r) => r.json()),
      fetch(url(DIR + "model.onnx")).then((r) => r.arrayBuffer()),
      runtime(),
    ]);
    const session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    const tok = new globalThis.YTVSemTokenizer(vocab, meta.special);
    p.done = true;
    return { session, tok, meta };
  })();
  p.catch((e) => { p.failed = e; ready = null; });
  ready = p;
  return p;
}

// Results are also kept on disk (IndexedDB, keyed by model version), so titles seen before need no model run.
let dbp = null;
const db = () => dbp || (dbp = new Promise((res) => {
  try {
    const r = indexedDB.open("ytv-sem", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("r");
    r.onsuccess = () => {
      const d = r.result;
      try { // keep it small: start over past 20,000 titles
        const st = d.transaction("r", "readwrite").objectStore("r");
        const c = st.count();
        c.onsuccess = () => { if (c.result > 20000) st.clear(); };
      } catch { /* ignore */ }
      res(d);
    };
    r.onerror = () => res(null);
  } catch { res(null); }
}));
async function diskGet(keys) {
  const d = await db();
  if (!d) return keys.map(() => undefined);
  return new Promise((res) => {
    try {
      const st = d.transaction("r", "readonly").objectStore("r");
      const out = new Array(keys.length);
      let left = keys.length;
      if (!left) return res(out);
      keys.forEach((k, i) => {
        const q = st.get(k);
        q.onsuccess = () => { out[i] = q.result; if (!--left) res(out); };
        q.onerror = () => { if (!--left) res(out); };
      });
    } catch { res(keys.map(() => undefined)); }
  });
}
async function diskPut(entries) {
  const d = await db();
  if (!d || !entries.length) return;
  try {
    const st = d.transaction("r", "readwrite").objectStore("r");
    for (const [k, v] of entries) st.put(v, k);
  } catch { /* full or unavailable: fine */ }
}

// texts → [{g: [globals], s: [specifics]}]
export async function classify(texts, { keep = true } = {}) {
  lastUse = Date.now();
  const out = new Array(texts.length);
  let todo = [];
  texts.forEach((t, i) => { const m = memo.get(t); if (m) out[i] = m; else todo.push(i); });
  if (!todo.length) return out;
  // titles seen before come from the disk cache, without waiting for the model to load
  const meta = await metaOnly();
  const key = (t) => meta.version + "\u0001" + t;
  const disk = await diskGet(todo.map((i) => key(texts[i])));
  todo = todo.filter((i, k) => {
    if (!disk[k]) return true;
    out[i] = disk[k]; memo.set(texts[i], disk[k]);
    return false;
  });
  if (!todo.length) return out;
  const { session, tok } = await warm();
  const fresh = [];
  await modelTurn(async () => {
    for (let k = 0; k < todo.length; k += 16) {
      const chunk = todo.slice(k, k + 16);
      const enc = chunk.map((i) => tok.encode(meta.prefix + texts[i], meta.maxLen));
      const L = Math.max(...enc.map((e) => e.length));
      const B = enc.length;
      const ids = new BigInt64Array(B * L), am = new BigInt64Array(B * L);
      enc.forEach((e, b) => e.forEach((id, j) => { ids[b * L + j] = BigInt(id); am[b * L + j] = 1n; }));
      const res = await session.run({
        input_ids: new ort.Tensor("int64", ids, [B, L]),
        attention_mask: new ort.Tensor("int64", am, [B, L]),
      });
      const G = res.globals.data, S = res.specifics.data;
      const ng = meta.globals.length, ns = meta.specifics.length;
      chunk.forEach((i, b) => {
        const r = { g: Array.from(G.slice(b * ng, (b + 1) * ng)), s: Array.from(S.slice(b * ns, (b + 1) * ns)) };
        out[i] = r;
        memo.set(texts[i], r);
        fresh.push([key(texts[i]), r]);
      });
    }
  });
  if (keep) diskPut(fresh); // not for private windows
  if (memo.size > 5000) memo.clear();
  return out;
}

// Data page: how many titles are kept on disk, and deleting them (with this session's memory of them).
export async function cacheCount() {
  const d = await db();
  if (!d) return 0;
  return new Promise((res) => {
    try { const q = d.transaction("r", "readonly").objectStore("r").count(); q.onsuccess = () => res(q.result); q.onerror = () => res(0); } catch { res(0); }
  });
}
export async function clearCache() {
  memo.clear();
  const d = await db();
  if (!d) return;
  await new Promise((res) => {
    try { const tx = d.transaction("r", "readwrite"); tx.objectStore("r").clear(); tx.oncomplete = tx.onerror = tx.onabort = () => res(); } catch { res(); }
  });
}

// One batch at a time on the model, in the order they came, each answered before the next one runs (the
// short pause lets the previous answer go out): the cards on screen, asked first, come back first.
let turn = Promise.resolve();
function modelTurn(fn) {
  const r = turn.then(() => new Promise((res) => setTimeout(res, 0))).then(fn);
  turn = r.catch(() => {});
  return r;
}

export function meta() {
  return metaOnly();
}

// Picture model (Content Recognition → thumbnail switch): MobileNetV3 fine-tuned on real YouTube thumbnails
// of the nine languages; 13 classes (12 topic classes + neutral). Asked only for cards whose title already
// leans towards a topic (content.js), so it runs for a small share of a feed. One image at a time.
const PDIR = "models/veil-img/";
let pic = null, picReady = false, picFailed = null, picChain = Promise.resolve();
function pictureModel() {
  if (picFailed) return Promise.reject(picFailed);
  if (pic) return pic;
  pic = (async () => {
    const [meta, model] = await Promise.all([
      fetch(url(PDIR + "meta.json")).then((r) => r.json()),
      fetch(url(PDIR + "model.onnx")).then((r) => r.arrayBuffer()),
      runtime(),
    ]);
    const session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    picReady = true;
    return { session, meta };
  })();
  pic.catch((e) => { picFailed = e; pic = null; });
  return pic;
}
// ImageBitmap → [[class, p], ...] for topic classes with p ≥ 0.3 ([] = nothing topical)
export function picture(bmp) {
  const run = picChain.then(async () => {
    const { session, meta } = await pictureModel();
    const W = meta.width, H = meta.height, c = new OffscreenCanvas(W, H), g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high";
    g.drawImage(bmp, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data, n = W * H, x = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[k * n + i] = (px[i * 4 + k] / 255 - meta.mean[k]) / meta.std[k];
    const out = await session.run({ [meta.input]: new ort.Tensor("float32", x, [1, 3, H, W]) });
    const p = out[meta.output].data;
    return meta.classes.map((cl, i) => [cl, Math.round(p[i] * 1000) / 1000]).filter(([cl, v]) => cl !== "neutral" && v >= 0.3);
  });
  picChain = run.catch(() => {});
  return run;
}
export function pictureStatus() { return { loaded: picReady, failed: picFailed ? String(picFailed) : null }; }
