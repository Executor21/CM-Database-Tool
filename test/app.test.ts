// The tests of the database code are in the shared Core (CM0102-Tools-Core, test/db). Here: what belongs to this app.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { Worker } from "worker_threads";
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
