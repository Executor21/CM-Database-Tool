// The ways out of the problems, one step of Undo for all of them, and Cancel. With CMDB_GAME (a Data folder of CM 01/02) and CMDB_OLD (folders with the original
// CM3 98/99, 99/00, 00/01, divided by the path separator, each with its Data folder) also the parts that need files of the games.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as crypto from "crypto";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { Worker } from "worker_threads";
import * as api from "../src/core/api";

const ROOT = path.resolve(__dirname, ".."), GAME = process.env.CMDB_GAME ?? "", OLD = (process.env.CMDB_OLD ?? "").split(path.delimiter).filter(Boolean);
const sum = (d: string) => fs.readdirSync(d).filter(f => /\.(dat|cfg)$/i.test(f)).sort().map(f => f + crypto.createHash("md5").update(fs.readFileSync(path.join(d, f))).digest("hex")).join();
function withDb(src: string, fn: (db: string, dir: string) => unknown) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dbt76-")), db = path.join(dir, "db");
  fs.mkdirSync(db); for (const f of fs.readdirSync(src)) if (/\.(dat|cfg)$/i.test(f)) fs.copyFileSync(path.join(src, f), path.join(db, f));
  const end = () => fs.rmSync(dir, { recursive: true, force: true });
  try { const r = fn(db, dir); if (r instanceof Promise) return r.finally(end); end(); } catch (e) { end(); throw e; }
}
const rec = (p: ReturnType<typeof api.dbProblems>) => Object.fromEntries(Object.entries(p.ways).map(([k, v]) => [k, v.recommended]));

test("7.6: every finding has ways out with one recommended; what stops the game is never left", () => withDb(path.join(ROOT, "testdata/v1"), db => {
  const p = api.dbProblems(db);
  for (const c of p.checks.filter(x => x.count)) { const w = p.ways[c.id]; assert.ok(w.ways.includes(w.recommended), c.id); if (c.level === "stop") assert.notEqual(w.recommended, "leave", c.id); }
  assert.ok(p.auto > 0);
}));

test("7.6: the recommended ways are one step for Undo, back to every byte", () => withDb(path.join(ROOT, "testdata/v1"), db => {
  const was = sum(db), p = api.dbProblems(db), r = api.dbSolve(db, { picks: rec(p), all: true });
  assert.ok(r.backups.length > 0); assert.notEqual(sum(db), was); assert.ok(r.notes.length > 0);
  api.edLogAdd(db, { action: "check", summary: "x", backups: r.backups } as any);
  api.edUndo(db, api.edUndoInfo(db)!.id); assert.equal(sum(db), was);
}));

test("7.6: a step that cannot be done changes nothing", () => withDb(path.join(ROOT, "testdata/v1"), db => {
  const was = sum(db), p = api.dbProblems(db), fix = Object.entries(p.ways).find(([, w]) => w.ways.includes("fix"))![0];
  assert.throws(() => api.dbSolve(db, { picks: { [fix]: "fix", game_keys: "complete" }, game: "" }), /Data folder of CM0102/); assert.equal(sum(db), was);
}));

test("7.6: Cancel stops the repairs through the app's worker and the database is as it was", () => withDb(path.join(ROOT, "testdata/v1"), async db => {
  const was = sum(db), stop = new SharedArrayBuffer(4), flag = new Int32Array(stop), p = api.dbProblems(db);
  const m: any = await new Promise(ok => { const w = new Worker(path.join(ROOT, "dist/main/worker.js"), { workerData: { fn: "dbSolve", args: [db, { picks: rec(p), all: true }], stop } }); w.on("message", x => { if (x.progress?.stage === "save") Atomics.store(flag, 0, 1); if ("ok" in x) { void w.terminate(); ok(x); } }); });
  assert.equal(m.ok, false); assert.equal(m.error, "CANCELLED"); assert.equal(sum(db), was);
}));

test("7.6: every way and every line of the report has its Greek words, the jobs with Cancel are the same on both sides", () => {
  const ui = fs.readFileSync(path.join(ROOT, "src/renderer/editor-ui.ts"), "utf8"), main = fs.readFileSync(path.join(ROOT, "src/main/main.ts"), "utf8"), src = fs.readFileSync(path.join(ROOT, "src/core/solve.ts"), "utf8");
  const ways = ui.slice(ui.indexOf("const WAY_T"), ui.indexOf("const NOTE_T")), notes = ui.slice(ui.indexOf("const NOTE_T"), ui.indexOf("const doneText"));
  for (const w of ["fix", "complete", "set", "leave", "hand"]) assert.match(ways, new RegExp(`\\n  ${w}: \\[`));
  const fixed = src.slice(src.indexOf("const FIXED"), src.indexOf("};", src.indexOf("const FIXED")));
  for (const m of fixed.matchAll(/: "([^"]+)"/g)) assert.ok(notes.replace(/\\/g, "").includes("/^" + m[1]), m[1]);
  const jobs = (s: string) => /const CANCELS = new Set\(([^)]+)\)/.exec(s)![1]; assert.equal(jobs(ui), jobs(main));
});

test("7.6: a database without the Brazilian states and a competition gets them back from CM 01/02", { skip: !GAME }, () => withDb(GAME, db => {
  const f = path.join(db, "club_comp.dat"), b = fs.readFileSync(f), i = b.indexOf("Brazilian National First Division"); assert.ok(i > 0); b.write("Zz", i, "latin1"); fs.writeFileSync(f, b); const was = sum(db);
  const no = api.dbProblems(db); assert.ok(no.checks.some(c => c.count && c.level === "stop")); assert.equal(no.needsGame, true);
  const p = api.dbProblems(db, GAME); assert.equal(p.needsGame, false); assert.ok(Object.values(p.ways).some(w => w.recommended === "complete"));
  const r = api.dbSolve(db, { picks: rec(p), game: GAME, all: true }); assert.deepEqual(r.checks.filter(c => c.count && c.level === "stop").map(c => c.id), []);
  api.edLogAdd(db, { action: "check", summary: "x", backups: r.backups } as any); api.edUndo(db, api.edUndoInfo(db)!.id); assert.equal(sum(db), was);
}));

for (const old of OLD) test(`7.6: the whole game of ${path.basename(old)}`, { skip: !GAME }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dbt76w-")), src = path.join(old, "Data"), was = sum(src);
  try { const r = api.wholeGame(src, path.join(dir, "out"), GAME); assert.deepEqual(r.left, []); assert.equal(sum(src), was); assert.ok(r.people > 30000); assert.throws(() => api.wholeGame(src, path.join(dir, "out"), GAME), /not empty/); assert.ok(fs.existsSync(path.join(r.dataDir, "index.dat")));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
