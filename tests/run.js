const M = require("../match.js");
const cases = require("./cases.js");
let fail = 0;
const byLang = {};
let section = "";
for (const [kw, title, want, prefer] of cases) {
  const list = Array.isArray(kw) ? kw : [kw];
  const t = M.compile(list, { prefer: prefer || [] });
  const r = t.explain(title);
  const got = !!r;
  if (got !== want) {
    fail++;
    console.log(`FAIL  [${list.join(" | ")}]  "${title}"  want=${want} got=${got}`, r ? JSON.stringify(r) : "", "langs:", [...M.analyze(title).langs].join(","));
  }
}
console.log(`${cases.length - fail}/${cases.length} passed`);

// speed: 60 keywords, 2000 titles
const kws = ["war", "Krieg", "війна", "война", "wojna", "guerra", "guerre", "Putin", "Путін", "Путин", "civil war", "putin*", "-star wars",
  "drone", "Flüchtling", "Росія", "Россия", "Rosja", "nación", "eleição", "élection", "kill", "army", "AI", "trans", "Київ", "Киев", "Polska", "Ukraine", "Україна"];
const titles = cases.map((c) => c[1]);
const t = M.compile(kws);
const N = 3000;
let s = Date.now();
for (let i = 0; i < N; i++) t(titles[i % titles.length] + " #" + i);  // unique titles (no cache)
const ms = Date.now() - s;
console.log(`speed: ${(ms / N).toFixed(3)} ms per title with ${kws.length} keywords (uncached)`);
