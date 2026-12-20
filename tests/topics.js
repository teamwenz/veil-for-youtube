// Rule-based topic scoring (content.js buildTopics + library.js), all 34 topics followed, nine languages.
// Run: node tests/topics.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const ext = path.join(__dirname, "..");
const ctx = { console, navigator: { languages: [] } };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ["shared.js", "match.js", "library.js"]) vm.runInContext(fs.readFileSync(path.join(ext, f), "utf8"), ctx, { filename: f });
const src = fs.readFileSync(path.join(ext, "content.js"), "utf8");
const grab = (name) => {
  const i = src.indexOf(`function ${name}(`);
  let depth = 0;
  for (let k = src.indexOf("{", i); k < src.length; k++) { if (src[k] === "{") depth++; else if (src[k] === "}" && --depth === 0) return src.slice(i, k + 1); }
};
const vis = src.slice(src.indexOf("const VISUAL = {"), src.indexOf("function visualPoints("));
vm.runInContext(`${vis}\n${grab("visualPoints")}\nconst IMG = { STRONG: 0.9, MID: 0.3 };\n${grab("picturePoints")}\n${grab("buildTopics")}\nglobalThis.buildTopics = buildTopics;`, ctx);
const L = ["en", "de", "fr", "es", "pt", "it", "pl", "uk", "ru"];
const ids = ctx.YTV.LIBRARY.flatMap((g) => g.topics.map((t) => t.id));
const T = ctx.buildTopics({ folders: Object.fromEntries(ids.map((id) => [id, {}])), keywords: [], languages: L }, L, L);
const idOf = new Map(); for (const g of ctx.YTV.LIBRARY) for (const t of g.topics) idOf.set(t.name.en, t.id);
const CASES = [
  // [title, expected global topic or null]
  ["War Thunder: The best tank destroyer in the game", null],                       // cancel list: games
  ["Using EVERY TANK I DESTROY in War Thunder Until I Reach HIGH TIER", null],
  ["UKRAINIAN BORSCHT RECIPE – UKRAINE FOOD", null],                                 // cancel list: recipes
  ["La FILOSOFÍA de ATTACK ON TITAN - Análisis de la guerra", null],                 // cancel list: fiction
  ["Murder in Prague: Spoiler-free Mystery Boardgame Review", null],                  // cancel list: no spoilers / board game
  ["ЭТИХ ГОЛОВ НЕ ДОЛЖНО БЫЛО БЫТЬ. Случайные голы в футболе", null],                // голы ≠ голая
  ["🔴 Wetter-Panorama – 24/7 LIVE Stream Webcams Österreich", null],               // Wetter ≠ Wette
  ["Das beste OFFICE NOTEBOOK 2026 | TOP 3 Business Laptops im Vergleich", null],   // Vergleich ≠ Leiche
  ["Масований удар по Києву: наслідки удару", "war"],                                // new uk phrasing
  ["Пасивний дохід без вкладень: як заробити в інтернеті", "gambling"],
  ["Renda extra: como ficar rico com o jogo do tigrinho", "gambling"],
  ["Dochód pasywny – jak zarabiać przez internet bez wkładu", "gambling"],
  ["Ich rege mich auf: Frechheit von diesem YouTuber", "drama"],
  ["Coup de gueule : ras le bol de ces influenceurs", "drama"],
  ["CARRIE (2026) FINAL EXPLICADO! RESUMO DO FILME COM SPOILERS", "spoilers"],
  ["Polska - Rumunia 6-0 SKRÓT MECZU | Liga Narodów", "spoilers"],
  ["Russia-Ukraine War: Kremlin rejects peace talks", "war"],
  ["Fresh pasta at home in 10 minutes", null],
  ["How to sharpen a kitchen knife", null],
];
let ok = 0;
for (const [title, want] of CASES) {
  const name = T.text(title), id = name ? idOf.get(name) : null, got = id ? id.split(".")[0] : null;
  if (got === want) ok++; else console.log("FAIL", JSON.stringify(title), "expected", want, "got", id);
}
console.log(`${ok}/${CASES.length} passed`);
process.exitCode = ok === CASES.length ? 0 : 1;
