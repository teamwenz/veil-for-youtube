// Veil: keyword matching, filter block 1.1. Offline, no dictionaries.
//
// A keyword matches whole words and their forms, not text inside other words:
//   war    → war, wars, war's, warring             not: warm, award, software, Warsaw
//   війна  → війни, війні, війною, війн             not: воїн
//   Krieg  → Kriege, Krieges, Ukrainekrieg, Kriegsgebiet
// Inflection rules for English, German, French, Spanish, Portuguese (Brazil), Italian, Polish,
// Ukrainian and Russian. Accents are optional on both sides. Keywords in other scripts match as plain text.
//
// How a title is checked:
//   1. normalise: fancy Unicode letters (𝗪𝗔𝗥), zero-width characters, apostrophes, Latin letters
//      hidden in Cyrillic words (вiйна with a Latin i), w4r-style digits, stretched letters (waaar)
//   2. split into words: hyphens, #CamelCase hashtags and French elisions (l'armée, d'Ukraine)
//   3. guess the title's language(s) from function words and special letters
//   4. a keyword word matches a title word if the title word is its stem plus a valid ending of
//      that language (with the usual sound changes: Америка → в Америці, Polska → w Polsce,
//      Київ → Києва, día → días), German compounds included
//   5. a function word of the title's language never counts (German "war" = was, "die" = the),
//      and exceptions ("-star wars") cancel a hit that lies inside them
//
// Keyword syntax (one term per list entry):
//   war            the word and its forms           civil war   both words, next to each other
//   "war"          only this exact word             crypto*     any word starting with crypto
//   -star wars     exception: hits inside it don't count
//   /regex/flags   regular expression on the title (as before)
(() => {
  "use strict";

  const LATIN = ["en", "de", "fr", "es", "pt", "it", "pl"];
  const CYRIL = ["uk", "ru"];
  const ALL = [...LATIN, ...CYRIL];

  // ------------------------------------------------------------ characters
  // Zero-width and invisible characters, apostrophe look-alikes.
  const ZW = /[­͏؜ᅟᅠ᠎​-‏‪-‮⁠-⁤ㅤ︀-️﻿]/g;
  const APOS = /[‘’‛ʼʻʹ`´′＇]/g;
  const prep = (s) =>
    String(s ?? "").normalize("NFKC").replace(ZW, "").replace(APOS, "'").replace(/[‐‑]/g, "-");

  const LAT_EXTRA = { "ł": "l", "ø": "o", "đ": "d", "ð": "d", "þ": "th", "ß": "ss", "œ": "oe", "æ": "ae", "ı": "i", "ŀ": "l", "ħ": "h" };
  const foldLatin = (w) =>
    w.normalize("NFD").replace(/\p{M}+/gu, "").replace(/[łøđðþßœæıŀħ]/g, (c) => LAT_EXTRA[c]);
  // Cyrillic keeps й, ї, є, і (they are different letters); ё = е, ґ = г, apostrophes dropped (м'ясо = мясо).
  const foldCyr = (w) => w.replace(/ё/g, "е").replace(/ґ/g, "г").replace(/'/g, "");
  const foldMixed = (s) => foldCyr(s.replace(/\p{Script=Latin}+/gu, foldLatin));

  // Look-alike letters, for words that mix both scripts (вiйна typed with a Latin i, Ukrаine with a Cyrillic а).
  const L2C = { a: "а", b: "в", c: "с", e: "е", h: "н", i: "і", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у" };
  const C2L = { "а": "a", "в": "b", "с": "c", "е": "e", "н": "h", "і": "i", "к": "k", "м": "m", "о": "o", "р": "p", "т": "t", "х": "x", "у": "y", "ѕ": "s", "ј": "j" };
  const count = (w, re) => (w.match(re) || []).length;
  const RE_CYR = /\p{Script=Cyrillic}/gu;
  const RE_LAT = /\p{Script=Latin}/gu;
  function fixMixed(w) {
    const c = count(w, RE_CYR), l = count(w, RE_LAT);
    if (!c || !l) return w;
    return c > l ? w.replace(/[a-z]/g, (ch) => L2C[ch] || ch) : w.replace(RE_CYR, (ch) => C2L[ch] || ch);
  }
  function scriptOf(w) {
    const c = count(w, RE_CYR), l = count(w, RE_LAT);
    if (c || l) return c > l ? "cyr" : "lat";
    return /\p{L}/u.test(w) ? "oth" : "num";
  }
  const LEET_L = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", "$": "s" };
  const LEET_C = { 0: "о", 3: "з", 4: "ч", 6: "б", "@": "а" };

  function mkForm(w) {
    const sc = scriptOf(w);
    return { raw: w, sc, f: sc === "cyr" ? foldCyr(w) : sc === "lat" ? foldLatin(w) : w };
  }
  const ELISION = /^(?:qu|jusqu|lorsqu|puisqu|dell|dall|nell|sull|all|coll|quest|quell|tutt|gl|un|[ldjmnstcv])'(?=\p{L}{2})/u;   // l'armée, d'Ukraine, dell'Ucraina
  // One title word → its forms: the word itself, plus repaired spellings (w4r → war, waaar → war).
  function formsOf(piece) {
    const w = fixMixed(piece.toLowerCase().replace(ELISION, ""));
    const main = mkForm(w);
    const out = [main];
    if (/\p{L}[0-9@$]+\p{L}/u.test(w)) {
      const map = main.sc === "cyr" ? LEET_C : LEET_L;
      const v = w.replace(/[0-9@$]/g, (c) => map[c] ?? c);
      if (v !== w) out.push(mkForm(fixMixed(v)));
    }
    if (/(\p{L})\1\1/u.test(w)) {
      out.push(mkForm(w.replace(/(\p{L})\1{2,}/gu, "$1")));
      out.push(mkForm(w.replace(/(\p{L})\1{2,}/gu, "$1$1")));
    }
    return out;
  }
  function camelSplit(p) {
    const res = [];
    let cur = "", prevLower = false;
    for (const ch of p) {
      const up = /\p{Lu}/u.test(ch);
      if (cur && up && prevLower) { res.push(cur); cur = ""; }
      cur += ch;
      prevLower = /\p{Ll}/u.test(ch);
    }
    if (cur) res.push(cur);
    return res;
  }

  // Words of a text, in order. A slot is one word (with its forms); clause breaks at punctuation, so a
  // phrase never spans "Star | Wars". Hyphenated words and hashtags are split into parts, and the joined
  // spelling is kept as well (Ukraine-Krieg → ukraine, krieg, ukrainekrieg).
  const WORD = /[\p{L}\p{M}\p{N}'@$]+(?:-[\p{L}\p{M}\p{N}'@$]+)*/gu;
  const PUNCT = String.raw`[-.,:;!?|/\\()[\]{}"«»„“”‹›–—•·…]`;
  let BREAK;   // emoji break a phrase too; older Safari lacks \p{Extended_Pictographic}, so fall back to emoji ranges
  try { BREAK = new RegExp(PUNCT + "|\\p{Extended_Pictographic}", "u"); }
  catch { BREAK = new RegExp(PUNCT + "|[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{27BF}]", "u"); }
  function analyzeText(text, camel = true) {
    const s = prep(text);
    const slots = [], joins = [];
    let clause = 0, last = 0;
    for (const m of s.matchAll(WORD)) {
      if (slots.length && BREAK.test(s.slice(last, m.index))) clause++;
      last = m.index + m[0].length;
      const chunk = m[0].replace(/^['@$]+|['@$]+$/g, "");
      if (!chunk) continue;
      const pieces = [];
      for (const part of chunk.split("-")) if (part) for (const p of camel ? camelSplit(part) : [part]) pieces.push(p);
      const first = slots.length;
      for (const p of pieces) {
        const prev = slots[slots.length - 1];
        slots.push({ orig: p, forms: formsOf(p), clause, first: !prev || prev.clause !== clause, lower: !/\p{Lu}/u.test(p) });
      }
      if (pieces.length > 1) joins.push({ a: first, b: slots.length - 1, form: formsOf(pieces.join(""))[0] });
    }
    return { s, slots, joins };
  }

  // ------------------------------------------------------------ languages
  // Function words. A title word that is one of these, in a language the title is written in, never
  // counts as a keyword hit (German "war" = was, "die" = the, French "pain"… is not here: content words
  // are never listed). Written plainly; folded at start-up.
  const STOP_SRC = {
    en: "a an the and or but nor of to in on at by for from with about as into onto over after before than then is are was were be been being am do does did done has have had it its it's this that these those i you he she we they me him her them my your his our their not no so if what why how when where which will would can could should shall may might must just very up out here there all any some more most",
    de: "der die das den dem des ein eine einen einem einer eines und oder aber ist sind war war's waren wird werden wurde wurden sein hat haben hatte hatten ich du er sie es wir ihr mich mir dich dir uns euch ihn ihm nicht kein keine keinen mit von zu zum zur auf für im in an am bei aus nach vor über unter als auch so wie was wer wen wem wenn dass ob noch nur schon mal ja nein doch hier da dann denn man sich dieser diese dieses kann können muss müssen soll sollen will wollen wo warum alles mehr sehr bis durch gegen ohne um seit",
    fr: "le la les l un une des du de d et ou mais est sont ai as a avons avez ont été être je j tu il elle on nous vous ils elles me m te t se s ce c ces cet cette mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs que qu qui quoi dont où dans pour par sur avec sans sous chez en au aux ne n pas plus très tout tous toute toutes comme si y",
    es: "el la los las lo un una unos unas de del al y e o u a en con por para sin sobre entre hasta desde que qué quien quién como cómo cuando donde dónde es son fue era ser está están estar ha han hay he yo tú él ella ellos ellas nosotros me te se nos le les mi mis su sus no sí si muy más pero ya este esta esto ese esa eso todo todos",
    pt: "o a os as um uma uns umas de do da dos das em no na nos nas por pelo pela pelos pelas para pra com sem e ou mas que quem como quando onde é são foi era ser está estão estar tem têm ter eu tu você ele ela nós eles elas me te se lhe meu minha seu sua não sim muito mais já isso isto esse essa este esta aqui ao aos à às",
    it: "il lo la i gli le l un uno una di del dello della dei degli delle d a al allo alla ai agli alle da dal dallo dalla dai dagli dalle in nel nello nella nei negli nelle con col su sul sullo sulla sui sugli sulle per tra fra e ed o od ma che chi cui non è sono era erano sei siamo siete ha hanno ho hai abbiamo io tu lui lei noi voi loro mi ti si ci vi ne questo questa questi queste quello quella quelli quelle come quando dove perché più molto anche già ancora solo poi così",
    pl: "i a w we z ze na do od o u po za przez dla bez przy pod nad przed wobec oraz który która które jako jeszcze bardzo może tylko się to nie tak jak co czy że jest są był była było byli być ja ty on ona ono my wy oni one mnie mi ci go mu jej ich im ten ta te tego tej tym już też ale lub albo bo gdy kiedy gdzie tu tam by",
    uk: "і й та а але або чи в у на з із зі до від за по про при під над без для через що як це цей ця ці той ті не ні так вже ще тут там я ти він вона воно ми ви вони мене тебе його її нас вас їх мій моя твій наш ваш свій є був була було були буде бути коли де хто чому щоб якщо лише тільки теж також все всі",
    ru: "и а но или в во на с со к ко до от за по о об при под над без для через из что как это этот эта эти тот та те не ни да нет уже ещё тут там я ты он она оно мы вы они меня тебя его её нас вас их мой моя твой наш ваш свой был была было были будет быть есть когда где кто почему чтобы если только тоже также все всё весь",
  };
  const STOP = {};
  const STOP_IDX = new Map();
  for (const l of ALL) {
    STOP[l] = new Set(STOP_SRC[l].split(/\s+/).map((w) => mkForm(w).f));
    for (const w of STOP[l]) { if (!STOP_IDX.has(w)) STOP_IDX.set(w, []); STOP_IDX.get(w).push(l); }
  }
  // Letters only some languages use: [language, letters, weight].
  const HINTS = [
    ["pl", /[ąćęłńśźż]/u, 1], ["es", /[ñ¿¡]/u, 1], ["pt", /[ãõ]/u, 1], ["de", /[ßäö]/u, 1],
    ["fr", /[œæëîïûÿ]/u, 1], ["fr", /[èù]/u, 0.5], ["it", /[èù]/u, 0.5], ["it", /[ìò]/u, 1],
    ["fr", /[êâôç]/u, 0.5], ["pt", /[êâôç]/u, 0.5], ["fr", /à/u, 0.34], ["pt", /à/u, 0.33], ["it", /à/u, 0.33],
    ["uk", /[іїєґ]/u, 1], ["ru", /[ыэъё]/u, 1], ["uk", /\p{Script=Cyrillic}/u, 0.5], ["ru", /\p{Script=Cyrillic}/u, 0.5],
  ];
  // Evidence per language (function words, special letters). A.langs = the language(s) the title is
  // clearly written in (empty for most short titles: then every keyword language's rules apply).
  function detect(A) {
    const score = Object.fromEntries(ALL.map((l) => [l, 0]));
    for (const sl of A.slots) {
      const hit = STOP_IDX.get(sl.forms[0].f);
      if (hit) for (const l of hit) score[l] += 1 / hit.length;
    }
    const low = A.s.toLowerCase();
    for (const [l, re, w] of HINTS) if (re.test(low)) score[l] += w;
    const max = Math.max(...Object.values(score));
    A.score = score;
    A.langs = max < 2 ? new Set() : new Set(ALL.filter((l) => score[l] >= 2 && score[l] >= 0.6 * max));
  }

  // Letters each Latin-script language may contain (besides a–z); decides which rules a keyword gets.
  const ALPHA = {
    en: "", de: "äöüß", fr: "àâæçéèêëîïôœùûüÿ", es: "áéíñóúü", pt: "áâãàçéêíóôõúü", it: "àèéìíîòóùú", pl: "ąćęłńóśźż",
  };
  function latCand(raw) {
    const extra = [...raw].filter((c) => /\p{L}/u.test(c) && !/[a-z]/.test(c));
    if (!extra.length) return [...LATIN];
    const c = LATIN.filter((l) => extra.every((ch) => ALPHA[l].includes(ch)));
    return c.length ? c : [...LATIN];
  }
  const cyrCand = (raw) => (/[іїєґ]/u.test(raw) ? ["uk"] : /[ыэъё]/u.test(raw) ? ["ru"] : ["uk", "ru"]);

  // ------------------------------------------------------------ inflection rules
  // Each builder turns a keyword (folded, lower case) into variants {stem, ends}: a title word matches if
  // it is stem + one of ends ("" = the stem alone). Endings are written plainly and folded at start-up.
  const F = (arr) => new Set(arr.map((e) => mkForm(e).f));
  const ONE = (w, sets) => sets.map(([stem, ends]) => ({ stem, ends: ends instanceof Set ? ends : F(ends) }));

  // English: plural, possessive, -ed/-ing/-er; spelling changes (army → armies, fire → firing, war → warring).
  const EN_IRREG = { man: ["men"], woman: ["women"], child: ["children"], person: ["people"], foot: ["feet"], tooth: ["teeth"], mouse: ["mice"], goose: ["geese"] };
  const cvc = (w) => /^[^aeiouy]*[aeiou][b-df-hj-np-tvz]$/.test(w);
  function en(w) {
    const v = [];
    if (w.length <= 2) v.push([w, ["", "s", "'s"]]);
    else if (/[^aeiou]y$/.test(w)) v.push([w, ["", "'s", "ing", "ings"]], [w.slice(0, -1), ["ies", "ied", "ier", "iers", "iest", "ies'"]]);
    else if (/ie$/.test(w)) v.push([w, ["", "s", "'s", "d", "r", "rs", "st"]], [w.slice(0, -2), ["ying"]]);
    else if (/e$/.test(w)) v.push([w, ["", "s", "'s", "s'", "d", "r", "rs", "st"]], [w.slice(0, -1), ["ing", "ings"]]);
    else if (cvc(w)) v.push([w, ["", "s", "'s", "s'", ...(/[sxz]$/.test(w) ? ["es"] : [])]], [w + w.at(-1), ["ing", "ings", "ed"]]);   // not -er: bet ≠ better
    else v.push([w, ["", "s", "'s", "s'", "'", "ed", "ing", "ings", "er", "ers", "est", ...(/(s|x|z|ch|sh|o)$/.test(w) ? ["es"] : [])]]);
    if (/[^f]fe?$/.test(w) && w.length > 3) v.push([w.replace(/fe?$/, ""), ["ves"]]);
    for (const x of EN_IRREG[w] || []) v.push([x, ["", "'s"]]);
    return ONE(w, v);
  }

  // German: noun/adjective endings, verbs (töten → tötet, getötet, Tötung); umlauts fold away (Land → Länder).
  const DE_NOM = F(["", "e", "en", "er", "ern", "es", "s", "n", "ns", "nen", "in", "innen", "em"]);
  const DE_VERB = F(["en", "n", "e", "st", "t", "et", "est", "te", "ten", "test", "tet", "end", "ende", "enden", "ender", "endes", "ung", "ungen"]);
  const DE_PART = F(["t", "et", "en", "te", "ten", "ter", "tes", "tem", "ete", "eten", "eter", "etes", "etem", "ene", "enen", "ener", "enes"]);
  const DE_LINK = ["s", "es", "n", "en", "er", "e", "ens", "nen"];
  const DE_LINK_STRICT = ["s", "es", "n", "en", "ens", "nen"];
  const deVerbal = (w, info) => info.lower && w.length >= 5 && /(en|ern|eln)$/.test(w);
  const deNomStem = (w) => (w.length >= 5 && w.endsWith("e") ? w.slice(0, -1) : w);
  function de(w, info) {
    if (w.length <= 3) return ONE(w, [[w, ["", "s", "e", "en", "es"]]]);
    const out = [];
    if (deVerbal(w, info)) {
      const st = w.endsWith("en") ? w.slice(0, -2) : w.slice(0, -1);
      out.push({ stem: st, ends: DE_VERB }, { stem: "ge" + st, ends: DE_PART });
    }
    const st = deNomStem(w);
    out.push({ stem: st, ends: st === w ? DE_NOM : new Set([...DE_NOM].filter(Boolean)) });
    return out;
  }

  // French: plural -s/-x, feminine -e, -al → -aux, ukrainien → ukrainienne, -er/-ir verbs.
  const FR_ER = ["er", "e", "es", "ent", "ons", "ez", "é", "ée", "és", "ées", "ant", "ait", "aient", "ais", "ai", "a", "as", "era", "eront", "erai", "erait", "eraient", "ement", "ements"];
  const FR_IR = ["ir", "is", "it", "issons", "issez", "issent", "i", "ie", "ies", "issant", "issait", "issaient"];
  function fr(w, info) {
    if (w.length <= 3) return ONE(w, [[w, ["", "s", "x", "e", "es"]]]);
    const v = [];
    if (/é$/.test(info.raw)) v.push([w, ["", "e", "s", "es"]]);
    else if (w.endsWith("e") && w.length >= 5) v.push([w.slice(0, -1), ["e", "es"]]);
    else v.push([w, ["", "s", "x", "e", "es"]]);
    if (/[nlts]$/.test(w)) v.push([w, [w.at(-1) + "e", w.at(-1) + "es"]]);
    if (/ail$/.test(w)) v.push([w.slice(0, -3), ["ail", "ails", "aux"]]);
    else if (/al$/.test(w)) v.push([w.slice(0, -2), ["al", "als", "ale", "ales", "aux"]]);
    if (w.length >= 5 && /er$/.test(w)) v.push([w.slice(0, -2), FR_ER]);
    if (w.length >= 5 && /ir$/.test(w)) v.push([w.slice(0, -2), FR_IR]);
    return ONE(w, v);
  }

  // Spanish: gender/number (ruso → rusa, rusos), -es plurals (nación → naciones), z → ces, verbs.
  const ES_OA = ["o", "a", "os", "as", "ito", "ita", "itos", "itas"];
  const ES_AR = ["ar", "o", "as", "a", "amos", "áis", "an", "e", "es", "emos", "éis", "en", "aba", "abas", "ábamos", "aban", "é", "aste", "ó", "asteis", "aron", "ara", "aras", "aran", "ase", "ando", "ado", "ada", "ados", "adas", "ará", "arán", "aría", "arían", "arse"];
  const ES_ER = ["er", "ir", "o", "es", "e", "emos", "imos", "éis", "ís", "en", "ía", "ías", "íamos", "ían", "í", "iste", "ió", "ieron", "iera", "ieran", "ido", "ida", "idos", "idas", "iendo", "erá", "erán", "ería", "irá", "irán"];
  function es(w) {
    const v = [];
    if (w.length <= 3) v.push([w, ["", "s", "es"]]);
    else if (/[oa]$/.test(w)) v.push([w.slice(0, -1), ES_OA]);
    else if (/e$/.test(w)) v.push([w.slice(0, -1), ["e", "es"]]);
    else if (/[aeiou]$/.test(w)) v.push([w, ["", "s", "es"]]);
    else v.push([w, ["", "es", "s"]]);
    if (/z$/.test(w)) v.push([w.slice(0, -1), ["ces"]]);
    if (w.length >= 5 && /ar$/.test(w)) v.push([w.slice(0, -2), ES_AR]);
    if (w.length >= 5 && /[ei]r$/.test(w)) v.push([w.slice(0, -2), ES_ER]);
    return ONE(w, v);
  }

  // Portuguese (Brazil): -ão → -ões/-ães/-ãos, -al → -ais, -m → -ns, diminutives, verbs.
  const PT_OA = ["o", "a", "os", "as", "inho", "inha", "inhos", "inhas", "zinho", "zinha"];
  const PT_AR = ["ar", "o", "a", "as", "amos", "am", "ei", "ou", "aram", "ava", "avas", "avam", "ando", "ado", "ada", "ados", "adas", "ará", "arão", "aria", "ariam", "e", "em", "es", "asse", "assem"];
  const PT_ER = ["er", "ir", "o", "e", "es", "emos", "imos", "em", "i", "eu", "iu", "eram", "iram", "ia", "ias", "iam", "endo", "indo", "ido", "ida", "idos", "idas", "erá", "irá"];
  function pt(w) {
    const v = [];
    if (w.length <= 3) v.push([w, ["", "s", "es"]]);
    else if (/ao$/.test(w)) v.push([w.slice(0, -2), ["ão", "ões", "ães", "ãos"]]);
    else if (/[oa]$/.test(w)) v.push([w.slice(0, -1), PT_OA]);
    else if (/e$/.test(w)) v.push([w.slice(0, -1), ["e", "es", "inho", "inha"]]);
    else if (/al$/.test(w)) v.push([w.slice(0, -2), ["al", "ais"]]);
    else if (/el$/.test(w)) v.push([w.slice(0, -2), ["el", "éis", "eis"]]);
    else if (/ol$/.test(w)) v.push([w.slice(0, -2), ["ol", "óis", "ois"]]);
    else if (/ul$/.test(w)) v.push([w.slice(0, -2), ["ul", "uis"]]);
    else if (/il$/.test(w)) v.push([w.slice(0, -2), ["il", "is", "eis"]]);
    else if (/m$/.test(w)) v.push([w.slice(0, -1), ["m", "ns"]]);
    else if (/[rsz]$/.test(w)) v.push([w, ["", "es"]]);
    else v.push([w, ["", "s"]]);
    if (w.length >= 5 && /ar$/.test(w)) v.push([w.slice(0, -2), PT_AR]);
    if (w.length >= 5 && /[ei]r$/.test(w)) v.push([w.slice(0, -2), PT_ER]);
    return ONE(w, v);
  }

  // Italian: gender/number (soldato → soldati, guerra → guerre, missile → missili), c/g + h (banca → banche,
  // attacco → attacchi), -io → -i (figlio → figli), invariable words (città), verbs (-are/-ere/-ire).
  const IT_VERB = {
    are: ["are", "o", "i", "a", "iamo", "ate", "ano", "ato", "ata", "ati", "ando", "avo", "ava", "avano", "ai", "ò", "arono", "erò", "erà", "eranno", "erebbe", "arsi"],
    ere: ["ere", "o", "i", "e", "iamo", "ete", "ono", "uto", "uta", "uti", "ute", "endo", "eva", "evano", "è", "erà", "eranno", "ersi"],
    ire: ["ire", "o", "i", "e", "iamo", "ite", "ono", "ito", "ita", "iti", "endo", "iva", "ivano", "isce", "iscono", "isco", "irà", "iranno", "irsi"],
  };
  function it(w, info) {
    const v = [];
    if (w.length <= 3 || /[àèéìòù]$/.test(info.raw)) v.push([w, ["", "s"]]);
    else if (/io$/.test(w)) v.push([w.slice(0, -2), ["io", "i", "ia", "ie"]]);
    else if (/[cg][oa]$/.test(w)) { const st = w.slice(0, -1); v.push([st, ["o", "a", "i", "e"]], [st + "h", ["i", "e"]]); }
    else if (/[oaei]$/.test(w)) v.push([w.slice(0, -1), ["o", "a", "i", "e"]]);
    else v.push([w, ["", "s"]]);
    const vb = w.match(/(are|ere|ire)$/);
    if (vb && w.length >= 6) v.push([w.slice(0, -3), IT_VERB[vb[1]]]);
    return ONE(w, v);
  }

  // Polish: seven cases (wojna → wojny, wojnie, wojnę, wojną, wojen), consonant changes before -e/-i/-y
  // (Polska → Polsce, noga → nodze, kot → kocie, student → studenci), verbs (-ać, -ić, -yć, -eć, -ować).
  const PL_HARD = ["", "a", "y", "i", "e", "ę", "ą", "o", "u", "ie", "owi", "em", "om", "ami", "ach", "ów", "ego", "emu", "ym", "im", "ej", "ych", "ich", "ymi", "imi"];
  const PL_NOM = F(PL_HARD);
  const PL_SOFT = F([...PL_HARD, "ia", "iu", "ią", "ię", "ii", "iem", "iom", "iami", "iach", "iej", "iego", "iemu"]);
  const PL_FEM = F(["", "a", "y", "i", "e", "ę", "ą", "o", "ie", "om", "ami", "ach"]);
  const PL_NEUT = F(["", "o", "a", "u", "em", "ie", "om", "ami", "ach"]);
  const PL_ALT = [
    [/k$/, "c", ["e", "y"]], [/g$/, "dz", ["e", "y"]], [/ch$/, "sz", ["e"]], [/ch$/, "s", ["i"]], [/r$/, "rz", ["e", "y"]],
    [/st$/, "ści", ["e"]], [/st$/, "śc", ["i"]], [/t$/, "ci", ["e"]], [/t$/, "c", ["i"]], [/d$/, "dzi", ["e"]], [/d$/, "dz", ["i"]],
    [/s$/, "si", ["e"]], [/z$/, "zi", ["e"]],
  ];
  const PL_OWAC = ["ować", "uje", "ujesz", "ujemy", "ujecie", "ują", "ował", "owała", "owało", "owali", "owały", "owany", "owana", "owane", "owani", "owanie", "owania", "owaniu", "uj", "ując"];
  const PL_AC = ["ać", "am", "asz", "a", "amy", "acie", "ają", "ał", "ała", "ało", "ali", "ały", "any", "ana", "ane", "ani", "anie", "ania", "aniu", "aj", "ając"];
  const PL_IC = ["ić", "yć", "ę", "isz", "ysz", "i", "y", "imy", "ymy", "icie", "ycie", "ą", "ił", "iła", "iło", "ili", "iły", "ył", "yła", "yło", "yli", "yły", "ony", "ona", "one", "eni", "enie", "enia", "eniu"];
  const PL_EC = ["eć", "ę", "isz", "i", "imy", "icie", "ą", "ał", "ała", "ało", "eli", "ały", "any", "ana", "ane", "eni", "enie"];
  function pl(w, info) {
    const out = [];
    let stem = w, cut = "";
    const m = w.match(/(um|a|o|e|y|i)$/);
    if (m && w.length - m[1].length >= 3) { stem = w.slice(0, -m[1].length); cut = m[1]; }
    // The stem alone is a real form only for the base word and for the genitive plural of -a/-o nouns (kobiet).
    // Feminine -a and neuter -o nouns only take their own endings (Gaza → Gazy, Gazie, never "gazu").
    const base = cut === "a" ? PL_FEM : cut === "o" ? PL_NEUT : /([ńśćź]|dź)$/.test(info.raw) ? PL_SOFT : PL_NOM;
    const nom = cut === "" || cut === "a" || cut === "o" ? base : new Set([...base].filter(Boolean));
    out.push({ stem, ends: new Set([...nom, cut]) });
    for (const [re, rep, ends] of PL_ALT) if (re.test(stem)) out.push({ stem: stem.replace(re, mkForm(rep).f), ends: F(ends) });
    if ((cut === "a" || cut === "o") && /[^aeiouy][^aeiouy]$/.test(stem) && !/(ch|cz|sz|rz|dz)$/.test(stem))
      out.push({ stem: stem.slice(0, -1) + "e" + stem.slice(-1), ends: F([""]) });           // wojna → wojen
    const vb = w.match(/(owac|ac|ic|yc|ec)$/);
    if (vb && w.length - vb[1].length >= 2) {
      const table = { owac: PL_OWAC, ac: PL_AC, ic: PL_IC, yc: PL_IC, ec: PL_EC }[vb[1]];
      out.push({ stem: w.slice(0, -vb[1].length), ends: F(table) });
    }
    return out;
  }

  // Ukrainian and Russian share most of the logic.
  const VOW = "аеєиіїоуюяыэ";
  const RE_VEND = new RegExp(`[${VOW}]$`, "u");
  const UK_NOM = F(["", "а", "я", "о", "е", "є", "и", "і", "ї", "у", "ю", "ою", "ею", "єю", "ом", "ем", "єм", "ам", "ям", "ами", "ями", "ах", "ях", "ів", "їв", "ей", "ові", "еві", "єві", "ий", "ій", "ого", "ього", "ому", "ьому", "им", "ім", "ої", "ьої", "ую", "юю", "их", "іх", "ими", "іми"]);
  const UK_STRIP = ["ий", "ій", "а", "я", "о", "е", "ь", "й", "и", "і"];
  const UK_VERB = F(["ти", "ть", "тися", "тись", "ю", "у", "еш", "єш", "е", "є", "емо", "ємо", "ете", "єте", "уть", "ють", "иш", "їш", "ить", "їть", "имо", "їмо", "ите", "їте", "ять", "ать", "в", "ла", "ло", "ли", "вся", "лася", "лося", "лися", "ться", "ся", "сь", "ючи", "учи", "ячи", "ачи", "ний", "на", "не", "ні", "ного", "ному", "ною", "ним", "них", "ння", "нню", "нням"]);
  const RU_NOM = F(["", "а", "я", "о", "е", "ы", "и", "у", "ю", "ой", "ей", "ою", "ею", "ом", "ем", "ам", "ям", "ами", "ями", "ах", "ях", "ов", "ев", "ий", "ью", "ии", "ию", "ией", "ия", "ье", "ья", "ьи", "ьев", "ьям", "ьями", "ьях", "ый", "ая", "яя", "ое", "ее", "ые", "ие", "ого", "его", "ому", "ему", "ым", "им", "ую", "юю", "ых", "их", "ыми", "ими"]);
  const RU_STRIP = ["ый", "ий", "ой", "ая", "яя", "ое", "ее", "ые", "ие", "а", "я", "о", "е", "ь", "й", "ы", "и"];
  const RU_VERB = F(["ть", "ти", "ться", "тись", "ю", "у", "ешь", "ет", "ем", "ете", "ют", "ут", "ишь", "ит", "им", "ите", "ят", "ат", "л", "ла", "ло", "ли", "лся", "лась", "лось", "лись", "ся", "сь", "я", "в", "вший", "вшая", "вшие", "нный", "нная", "нное", "нные", "нного", "ние", "ния", "нию", "нием"]);
  const noZero = (set) => new Set([...set].filter(Boolean));
  function slavic(w, nomSet, strip, verbSet, lang) {
    const out = [];
    let stem = w, cut = "";
    for (const e of strip) {
      if (!w.endsWith(e)) continue;
      const s = w.slice(0, -e.length);
      if (s.length >= 3 || ((e === "й" || e === "ь") && s.length >= 2 && RE_VEND.test(s))) { stem = s; cut = e; break; }
    }
    // The stem alone: base word, soft/й stems' own forms, and the genitive plural of -а/-о/-я nouns (війн).
    const zeroOK = cut === "" || cut === "а" || cut === "о" || cut === "я";
    out.push({ stem, ends: new Set([...(zeroOK ? nomSet : noZero(nomSet)), cut]) });
    const masc = cut === "" || cut === "ь" || cut === "й";
    if (lang === "uk") {
      // к/г/х → ц/з/с before -і: Америка → в Америці, рука → руці, нога → нозі
      const k = stem.match(/[кгх]$/);
      if (k) out.push({ stem: stem.slice(0, -1) + { к: "ц", г: "з", х: "с" }[k[0]], ends: F(["і"]) });
      // і/ї → о/е/є once the last syllable opens: Київ → Києва, Львів → Львова, рік → року
      const m = masc && stem.match(new RegExp(`^(.*)([ії])([^${VOW}]+)$`, "u"));
      if (m) for (const v of m[2] === "ї" ? ["є", "йо"] : ["о", "е"]) out.push({ stem: m[1] + v + m[3], ends: noZero(nomSet) });
    }
    // fleeting е/о: день → дня, вітер → вітру, отец → отца
    if (masc && w.length >= 4) {
      const f = stem.match(new RegExp(`^(.*[^${VOW}])[ео]([^${VOW}])$`, "u"));
      if (f) out.push({ stem: f[1] + f[2], ends: noZero(nomSet) });
    }
    // genitive plural with an inserted vowel: сестра → сестер, вікно → вікон
    if ((cut === "а" || cut === "о") && new RegExp(`[^${VOW}й][^${VOW}йь]$`, "u").test(stem))
      for (const v of ["е", "о"]) out.push({ stem: stem.slice(0, -1) + v + stem.slice(-1), ends: F([""]) });
    const vm = w.match(/(тися|тись|ться|ти|ть|чь)$/);
    if (vm && w.length - vm[1].length >= 3) out.push({ stem: w.slice(0, -vm[1].length), ends: verbSet });
    return out;
  }
  const uk = (w) => slavic(w, UK_NOM, UK_STRIP, UK_VERB, "uk");
  const ru = (w) => slavic(w, RU_NOM, RU_STRIP, RU_VERB, "ru");

  // A keyword typed in the plural also finds the singular: elecciones → elección, eleições → eleição, guerras → guerra.
  function singulars(w, l) {
    const out = [w];
    if (w.length < 6) return out;                       // short words are often names: Hamas ≠ Hama
    if (l === "pt" && /(oes|aes)$/.test(w)) out.push(w.slice(0, -3) + "ao");
    else if (l === "pt" && /ais$/.test(w)) out.push(w.slice(0, -3) + "al");
    else if (l === "pt" && /ns$/.test(w)) out.push(w.slice(0, -2) + "m");
    else if (l === "fr" && /aux$/.test(w)) out.push(w.slice(0, -3) + "al");
    else if (l === "fr" && /[^s][sx]$/.test(w)) out.push(w.slice(0, -1));
    else if (l === "es" && /ces$/.test(w)) out.push(w.slice(0, -3) + "z");
    else if (/[^aeiou]es$/.test(w)) out.push(w.slice(0, -2));
    else if (/[aeiou]s$/.test(w)) out.push(w.slice(0, -1));
    return out;
  }
  const romance = (fn, l) => (w, info) => singulars(w, l).flatMap((s) => fn(s, info));
  const BUILD = { en, de, fr: romance(fr, "fr"), es: romance(es, "es"), pt: romance(pt, "pt"), it, pl, uk, ru };

  // German compounds, for keywords of 5+ letters: …krieg (Ukrainekrieg, Bürgerkrieg) and krieg… with a
  // linking element (Kriegsgebiet, Waffenlieferung). "strict" when the title's language is unknown.
  function compoundMatch(c, f, strict) {
    const st = c.stem, L = st.length;
    if (f.length < L + 3) return false;
    const short = c.base < 5;                 // Wahl, Mord: only as the last part, after 4+ letters
    for (let i = strict || short ? 4 : 3; i + L <= f.length; i++) if (f.startsWith(st, i) && c.ends.has(f.slice(i + L))) return true;
    if (!short && f.startsWith(st)) {
      const rest = f.slice(L);
      if (rest.length >= 3 && c.base >= (strict ? 7 : 6)) return true;
      // Without other signs of German, only the clear links (-s-, -en-…) and a longer second part (not Guerreiro).
      for (const lk of strict ? DE_LINK_STRICT : DE_LINK) if (rest.startsWith(lk) && rest.length - lk.length >= (strict ? 4 : 3)) return true;
    }
    return false;
  }

  // ------------------------------------------------------------ keywords
  function buildWord(slot, mode, user) {
    const main = slot.forms[0];
    const W = { f: main.f, sc: main.sc, mode, raw: main.raw };
    if (mode !== "smart" || main.sc === "num") { if (main.sc === "num") W.mode = "exact"; return W; }
    let cand = main.sc === "cyr" ? cyrCand(main.raw) : latCand(main.raw);
    if (user && user.length) { const x = cand.filter((l) => user.includes(l)); if (x.length) cand = x; }
    W.langs = cand;
    // A plain a–z keyword could be any Latin-script language: there, the other languages' rules need some
    // sign of that language in the title for short stems (car ≠ care) and for Polish (Morty ≠ mort).
    W.ambig = main.sc === "lat" && latCand(main.raw).length === LATIN.length;
    W.vars = {};
    const info = { raw: main.raw, lower: !/\p{Lu}/u.test(slot.orig) };
    W.noun = !info.lower;                     // typed with a capital: for German, a noun (Krieg ≠ kriegen)
    // German umlauts may be written ä or ae, on either side: Flüchtling = Fluechtling.
    const spellings = [main.f];
    if (cand.includes("de")) {
      if (/[äöü]/.test(main.raw)) spellings.push(foldLatin(main.raw.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")));
      else if (/ae|oe|ue/.test(main.f)) spellings.push(main.f.replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u"));
    }
    for (const l of cand) W.vars[l] = spellings.flatMap((s) => BUILD[l](s, info));
    if (cand.includes("de") && main.f.length >= 4 && !deVerbal(main.f, info))
      W.compound = spellings.map((s) => ({ stem: deNomStem(s), ends: DE_NOM, base: s.length }));
    return W;
  }
  function compileTerm(term, user) {
    let s = prep(term).trim();
    if (!s) return null;
    let neg = false;
    if (s.length > 1 && (s[0] === "-" || s[0] === "−")) { neg = true; s = s.slice(1).trim(); }
    const rx = s.match(/^\/(.+)\/([a-z]*)$/);
    if (rx) { try { return { neg, kind: "re", re: new RegExp(rx[1], rx[2] || "i"), label: term.trim() }; } catch { /* not a valid regex: plain text */ } }
    let mode = "smart";
    if (/^(["']).+\1$/.test(s)) { mode = "exact"; s = s.slice(1, -1).trim(); }
    if (/\*+$/.test(s)) { mode = "prefix"; s = s.replace(/\*+$/, "").trim(); }
    const label = s;
    // Symbols other than hyphens/apostrophes (c++, #tag, 9/11) or another script: plain text, as before.
    const A = analyzeText(s, false);
    if (!A.slots.length || /[^\p{L}\p{M}\p{N}\s'-]/u.test(s) || A.slots.some((sl) => sl.forms[0].sc === "oth"))
      return { neg, kind: "sub", needle: foldMixed(s.toLowerCase()), label };
    return { neg, kind: "kw", label, words: A.slots.map((sl) => buildWord(sl, mode, user)) };
  }

  // ------------------------------------------------------------ matching
  function effLangs(W, tl) {
    if (!tl.size) return W.langs;
    const x = W.langs.filter((l) => tl.has(l));
    return x.length ? x : null;            // title in another language: only the word itself counts
  }
  function formMatch(W, form, A, slot) {
    if (W.sc !== form.sc && W.sc !== "num" && form.sc !== "num") return false;
    if (W.mode === "exact") return form.f === W.f;
    if (W.mode === "prefix") return form.f.startsWith(W.f);
    const langs = effLangs(W, A.langs);
    if (!langs) return form.f === W.f;
    const f = form.f;
    for (const l of langs) {
      let shortOK = true;
      if (W.ambig && l !== "en") {
        const ev = A.score[l] >= 0.5, pref = A.prefer.has(l);   // prefer: languages the user reads
        if (l === "pl" && !ev && !pref) continue;
        shortOK = ev || (pref && (l === "es" || l === "pt"));
      }
      // German nouns are capitalised: a lower-case inflected form mid-title is another word (wir kriegen das hin).
      const verbish = l === "de" && W.noun && slot && slot.lower && !slot.first;
      for (const v of W.vars[l]) {
        if (!shortOK && v.stem.length <= 3) continue;
        if (f.startsWith(v.stem) && v.ends.has(f.slice(v.stem.length)) && !(verbish && f !== W.f)) return l;
      }
      if (l === "de" && W.compound) for (const c of W.compound) if (compoundMatch(c, f, A.score.de < 1)) return "de+";
    }
    return false;
  }
  // A function word of language X is skipped when the rest of the title is X too: "Ich war in Kyjiw"
  // (war = was), but not "Ukraine War Update" (nothing else German there).
  const isStop = (f, A) => { const ls = STOP_IDX.get(f); return !!ls && ls.some((l) => A.score[l] - 1 / ls.length >= 0.75); };
  function slotMatch(W, slot, A, guard) {
    for (const form of slot.forms) {
      if (guard && isStop(form.f, A)) continue;
      if (formMatch(W, form, A, slot)) return true;
    }
    return false;
  }
  function* spans(k, A) {
    const n = k.words.length, S = A.slots;
    for (let i = 0; i + n <= S.length; i++) {
      let ok = true;
      for (let j = 0; j < n && ok; j++) {
        if (j && S[i + j].clause !== S[i].clause) ok = false;
        else if (!slotMatch(k.words[j], S[i + j], A, n === 1 && !k.neg)) ok = false;
      }
      if (ok) yield [i, i + n - 1];
    }
    if (n === 1) for (const jn of A.joins) if (formMatch(k.words[0], jn.form, A)) yield [jn.a, jn.b];
  }

  function analyze(title) {
    const A = analyzeText(title, true);
    detect(A);
    A.low = foldMixed(A.s.toLowerCase());
    return A;
  }

  // The first keyword (in list order) with a hit that no exception covers → its label; else null.
  function run(pos, neg, title, why, prefer) {
    const A = analyze(title);
    A.prefer = prefer;
    const ex = [];
    for (const k of neg) {
      if (k.kind === "re") { if (k.re.test(A.s)) return null; continue; }
      if (k.kind === "sub") { if (A.low.includes(k.needle)) return null; continue; }
      for (const sp of spans(k, A)) ex.push(sp);
    }
    for (const k of pos) {
      if (k.kind === "re") { if (k.re.test(A.s)) return why ? { label: k.label, langs: [...A.langs] } : k.label; continue; }
      if (k.kind === "sub") { if (A.low.includes(k.needle)) return why ? { label: k.label, langs: [...A.langs] } : k.label; continue; }
      for (const sp of spans(k, A)) {
        if (ex.some((e) => e[0] <= sp[0] && sp[1] <= e[1])) continue;
        if (!why) return k.label;
        return { label: k.label, words: A.slots.slice(sp[0], sp[1] + 1).map((s) => s.orig), langs: [...A.langs] };
      }
    }
    return null;
  }

  // Every keyword with a hit that no exception covers → their labels (for the text analysis).
  function runAll(pos, neg, title, prefer) {
    const A = analyze(title);
    A.prefer = prefer;
    const ex = [], out = [], used = new Set(); // one word in the title counts once (Kremlin / Kreml)
    for (const k of neg) {
      if (k.kind === "re") { if (k.re.test(A.s)) return out; continue; }
      if (k.kind === "sub") { if (A.low.includes(k.needle)) return out; continue; }
      for (const sp of spans(k, A)) ex.push(sp);
    }
    for (const k of pos) {
      if (k.kind === "re") { if (k.re.test(A.s)) out.push(k.label); continue; }
      if (k.kind === "sub") { if (A.low.includes(k.needle)) out.push(k.label); continue; }
      for (const sp of spans(k, A)) {
        if (ex.some((e) => e[0] <= sp[0] && sp[1] <= e[1]) || used.has(sp[0])) continue;
        for (let i = sp[0]; i <= sp[1]; i++) used.add(i);
        out.push(k.label);
        break;
      }
    }
    return out;
  }

  // Compile the keyword list once; the result is a function title → label | null (cached per title).
  // opts.langs:  limit the inflection rules to these languages (default: all eight).
  // opts.prefer: languages the user reads (navigator.languages); see formMatch.
  function compile(list, opts = {}) {
    const norm = (a) => (a || []).map((x) => String(x).toLowerCase().split("-")[0]).filter((x) => ALL.includes(x));
    const user = norm(opts.langs);
    const prefer = new Set(["en", ...norm(opts.prefer)]);
    const pos = [], neg = [];
    for (const t of list || []) {
      const k = compileTerm(String(t), user);
      if (k) (k.neg ? neg : pos).push(k);
    }
    const cache = new Map();
    const test = (title) => {
      if (!pos.length || !title) return null;
      const hit = cache.get(title);
      if (hit !== undefined) return hit;
      const r = run(pos, neg, title, false, prefer);
      if (cache.size > 4000) cache.clear();
      cache.set(title, r);
      return r;
    };
    test.explain = (title) => run(pos, neg, title, true, prefer);
    test.all = (title) => (pos.length && title ? runAll(pos, neg, title, prefer) : []);
    return test;
  }

  // Channels: the text anywhere in the channel name (case, accents and fancy letters ignored), or /regex/.
  function compileContains(list) {
    const items = [];
    for (const raw of list || []) {
      const t = String(raw).trim();
      if (!t) continue;
      const m = t.match(/^\/(.+)\/([a-z]*)$/);
      if (m) { try { const re = new RegExp(m[1], m[2] || "i"); items.push((x) => (re.test(x.s) ? t : null)); continue; } catch { /* plain */ } }
      const needle = foldMixed(prep(t).toLowerCase());
      items.push((x) => (x.low.includes(needle) ? t : null));
    }
    return (text) => {
      if (!items.length || !text) return null;
      const s = prep(text);
      const x = { s, low: foldMixed(s.toLowerCase()) };
      for (const f of items) { const r = f(x); if (r) return r; }
      return null;
    };
  }

  const API = { compile, compileContains, prep, analyze, LANGS: ALL };
  globalThis.YTVMatch = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})();
