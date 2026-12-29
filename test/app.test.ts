// The tests of the database code are in the shared Core (CM0102-Tools-Core, test/db). Here: what belongs to this app.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { Worker } from "worker_threads";
import { CLUB_FIELD, EXTRA_HOW, FIELD, GUIDE, TASKS } from "../src/renderer/guide";
import { FILE_PLACES, LINK_TEXTS, NP_PLACES, PREFS_PLACES, staffPlaces } from "../src/cm0102-core/db/linkcheck";

const ROOT = path.resolve(__dirname, "..");
const ui = fs.readFileSync(path.join(ROOT, "src/renderer/editor-ui.ts"), "utf8");
/** the text of `const NAME ... = { ... };` in the screen code */
function table(name: string): string {
  const a = ui.indexOf(`const ${name}:`); assert.ok(a >= 0, name);
  return ui.slice(a, ui.indexOf("};", a));
}
const has = (t: string, key: string) => new RegExp(`(^|[\\s{,])"?${key}"?:`).test(t);
/** calls a function the way the app does, through its worker */
const call = (fn: string, ...args: unknown[]) => new Promise<any>((ok, no) => {
  const w = new Worker(path.join(ROOT, "dist/main/worker.js"), { workerData: { fn, args } });
  w.on("message", m => { if ("ok" in m) m.ok ? ok(m.result) : no(new Error(m.error)); }); w.on("error", no);
});

test("7.0: every check of the links has its Greek texts, and every link a name in both languages", () => {
  const [titles, info, fix, side, links] = ["CHECK_T", "INFO_T", "FIX_T", "SIDE_T", "LINK_T"].map(table);
  for (const [id, t] of Object.entries(LINK_TEXTS)) {
    assert.ok(has(titles, id), `title of ${id}`); assert.ok(has(info, id), `explanation of ${id}`);
    if ((t as any).fix) { assert.ok(has(fix, id), `fix of ${id}`); assert.ok(has(side, id), `side effects of ${id}`); }
  }
  const places = [...FILE_PLACES.flatMap(f => f.places), ...staffPlaces("v1"), ...staffPlaces("v2"), ...PREFS_PLACES, ...NP_PLACES];
  assert.ok(places.length > 60);
  for (const p of places) assert.ok(has(links, p.label), `name of ${p.label}`);
});

test("7.0: Check Database and its report through the app's worker: found, written, and the database is not touched", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dbt7-"));
  try {
    const db = path.join(dir, "db"); fs.cpSync(path.join(ROOT, "testdata/v1"), db, { recursive: true });
    const before = fs.readdirSync(db).map(f => [f, fs.readFileSync(path.join(db, f))] as const);
    const res = await call("edValidate", db, "auto");
    assert.ok(res.some((c: any) => c.id.startsWith("links_")));
    for (const c of res) assert.equal(c.items.length > 0, c.count > 0, c.id);
    const file = path.join(dir, "report.csv");
    const n = await call("edCheckReport", res, file, { columns: { finding: "Εύρημα" } });
    assert.ok(n > 0); assert.match(fs.readFileSync(file, "utf8"), /Εύρημα/);
    for (const [f, b] of before) assert.ok(b.equals(fs.readFileSync(path.join(db, f))), f + " changed");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("7.1: delete through the app's worker: the plan writes nothing, the delete is undone from its backup, every reason and effect has its words", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dbt71-"));
  try {
    const db = path.join(dir, "db"); fs.cpSync(path.join(ROOT, "testdata/v1"), db, { recursive: true }); const read = () => fs.readdirSync(db).filter(f => /\.(dat|cfg)$/i.test(f)).map(f => fs.readFileSync(path.join(db, f)).toString("base64")).join();
    const start = read(), n = fs.statSync(path.join(db, "club.dat")).size / 581; let id = -1;
    for (let i = 0; i < n && id < 0; i++) if (!(await call("planDelete", db, "clubs", [i], { people: "free" })).blocks.length) id = i;
    assert.ok(id >= 0); assert.equal(read(), start); const r = await call("deleteRows", db, "clubs", [id], { people: "free" }); assert.equal(fs.statSync(path.join(db, "club.dat")).size / 581, n - 1); assert.notEqual(read(), start);
    await call("restoreBackup", db, path.basename(r.backup)); assert.equal(read(), start);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const src = fs.readFileSync(path.join(ROOT, "src/cm0102-core/db/deletes.ts"), "utf8"), codes = (type: string) => /code: ([^;]+);/.exec(src.slice(src.indexOf(`interface ${type}`)))![1].match(/\w+/g)!;
  const words = ui.slice(ui.indexOf("function blockText"), ui.indexOf("async function deleteRow"));
  for (const c of [...codes("DeleteBlock"), ...codes("DeleteEffect")]) if (c !== "used" && c !== "nation_empty") assert.ok(words.includes(`case "${c}":`), c);   // (these two are the default lines)
  assert.match(fs.readFileSync(path.join(ROOT, "src/main/main.ts"), "utf8"), /WRITERS = new Set\(\[.*"deleteRows"/);
  for (const t of ["CHECK_T", "INFO_T"]) assert.ok(has(table(t), "brazil_cup"), t);
});

test("7.2: every page of the menu has its tips, every card and field its words in both languages, every check its Greek", async () => {
  const nav = ui.slice(ui.indexOf("const NAV = "), ui.indexOf("function go(tab:")), pages = [...nav.matchAll(/\["(\w+)", T\(/g)].map(m => m[1]);
  assert.ok(pages.length >= 16, String(pages.length));
  for (const p of pages) if (!["db", "help", "about"].includes(p)) { assert.ok(GUIDE[p], `tips of ${p}`); assert.ok(GUIDE[p].steps.length >= 3 && GUIDE[p].steps.length <= 4, p); }
  const cards = TASKS.flatMap(([, x]) => x); for (const [id] of cards) assert.ok(id === "ready" || pages.includes(id), id);
  const greek = /[α-ωά-ώ]/i, all = [...Object.values(GUIDE).flatMap(g => [g.what, ...g.steps]), ...TASKS.map(([g]) => g), ...cards.flatMap(([, a, b]) => [a, b]), ...EXTRA_HOW.flatMap(([a, b]) => [a, ...b]), ...Object.values(FIELD), ...Object.values(CLUB_FIELD)];
  for (const [el, en] of all) { assert.match(el, greek); assert.doesNotMatch(en, greek); assert.ok(en.length > 2); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dbt72-"));
  try {
    fs.cpSync(path.join(ROOT, "testdata/v1"), dir, { recursive: true });
    for (const c of await call("edValidate", dir, "auto")) for (const [t, need] of [["CHECK_T", true], ["INFO_T", true], ["FIX_T", !!c.fix], ["SIDE_T", !!c.sideEffects]] as [string, boolean][]) if (need) assert.ok(has(table(t), c.id), `${t} of ${c.id}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("7.5: every history and the referees can be exported and imported from the pages, and writing them holds the window open", () => {
  for (const k of ["comp_history", "award_history", "career_history", "referees"]) assert.ok(ui.includes(`["${k}", T(`), k);
  for (const f of ["exportHistory", "importHistoryRows", "previewHistory", "importHistory", "historyFileKind", "exportWorld", "importWorld", "dataFolder"]) assert.ok(ui.includes(`"${f}"`), f);
  const main = fs.readFileSync(path.join(ROOT, "src/main/main.ts"), "utf8"); assert.match(main, /WRITERS = new Set\(\[.*"importHistory"/); assert.match(main, /fn === "importHistoryRows" && args\[3\] === true/); assert.match(main, /fn === "importWorld" && args\[4\] === true/);
});
