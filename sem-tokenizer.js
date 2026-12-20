// SentencePiece Unigram tokenizer (XLM-R vocabulary, pruned to Veil's nine languages) for the meaning
// model. Mirrors Hugging Face `tokenizers`: NFKC-style normalisation, Metaspace ("▁") pre-tokenisation,
// Viterbi over piece log-probabilities, unknown characters fused into one <unk>. ids are the pruned ids.
(() => {
  const SPACE = "▁";
  class Tokenizer {
    // vocab: [[piece, score], ...] in id order; special: {bos, eos, unk, pad}
    constructor(vocab, special) {
      this.map = new Map();
      this.maxLen = 1;
      let min = 0;
      vocab.forEach(([p, s], id) => {
        if (id <= 3) return; // <s> <pad> </s> <unk>
        this.map.set(p, [id, s]);
        if (p.length > this.maxLen) this.maxLen = p.length;
        if (s < min) min = s;
      });
      this.unkScore = min - 10;
      this.sp = special;
    }
    normalize(text) {
      return String(text)
        .normalize("NFKC")
        .replace(/[\u0000-\u0008\u000B\u000E-\u001F\u007F\u200B\u200C\u200E\u200F\u2060\uFEFF]/g, "")
        .replace(/\u200D/g, " ") // zero-width joiner splits like a space (as in the reference tokenizer)
        .replace(/[\s\u00A0\u2000-\u200A\u202F\u205F\u3000]+/g, " ")
        .trim();
    }
    // one word ("▁word") → piece ids, best segmentation by total log-probability
    word(w) {
      const chars = Array.from(w); // code points, so emoji count as one character
      const n = chars.length;
      const best = new Float64Array(n + 1).fill(-Infinity);
      const from = new Int32Array(n + 1).fill(-1);
      const tokId = new Int32Array(n + 1).fill(-1);
      best[0] = 0;
      for (let i = 0; i < n; i++) {
        if (best[i] === -Infinity) continue;
        let piece = "";
        let matched = false;
        for (let j = i; j < n && piece.length < this.maxLen; j++) {
          piece += chars[j];
          const hit = this.map.get(piece);
          if (hit) {
            matched = matched || j === i;
            const sc = best[i] + hit[1];
            if (sc > best[j + 1]) { best[j + 1] = sc; from[j + 1] = i; tokId[j + 1] = hit[0]; }
          }
        }
        if (!matched) { // this character has no piece of its own: <unk>
          const sc = best[i] + this.unkScore;
          if (sc > best[i + 1]) { best[i + 1] = sc; from[i + 1] = i; tokId[i + 1] = this.sp.unk; }
        }
      }
      const out = [];
      for (let k = n; k > 0; k = from[k]) out.push(tokId[k]);
      out.reverse();
      // fuse consecutive <unk>
      return out.filter((id, i) => !(id === this.sp.unk && out[i - 1] === this.sp.unk));
    }
    encode(text, maxLen = 64) {
      const t = this.normalize(text);
      const ids = [this.sp.bos];
      if (t) for (const w of t.split(" ")) {
        for (const id of this.word(SPACE + w)) { ids.push(id); if (ids.length >= maxLen - 1) break; }
        if (ids.length >= maxLen - 1) break;
      }
      ids.push(this.sp.eos);
      return ids;
    }
  }
  const root = typeof globalThis !== "undefined" ? globalThis : self;
  root.YTVSemTokenizer = Tokenizer;
  if (typeof module !== "undefined" && module.exports) module.exports = Tokenizer;
})();
