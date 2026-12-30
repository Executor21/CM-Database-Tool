// Adapt To CM0102 with a database whose own exe is beside it, as people have it on their disk: Saturn v1 to v9 look for "Northern Irish Group C" where the
// original looks for "Confederations Cup". Needs CMDB_GAME (a Data folder of CM 01/02) and CMDB_ADAPT (folders with a game: Data and its exe, divided by the path separator).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as crypto from "crypto";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as api from "../src/core/api";
import { Database } from "../src/cm0102-core/db/database";
import { decodeText } from "../src/cm0102-core/db/text";

const ROOT = path.resolve(__dirname, ".."), GAME = process.env.CMDB_GAME ?? "", DBS = (process.env.CMDB_ADAPT ?? "").split(path.delimiter).filter(Boolean);
const sum = (d: string) => fs.readdirSync(d).filter(f => /\.(dat|cfg)$/i.test(f)).sort().map(f => f + crypto.createHash("md5").update(fs.readFileSync(path.join(d, f))).digest("hex")).join();
/** the names of a table of competitions, and the rows [year, winner] of one of them */
const comps = (dir: string, f: string) => { const b = fs.readFileSync(path.join(dir, f)), l: string[] = []; for (let o = 0; o + 107 <= b.length; o += 107) l.push(decodeText(b, o + 4, 51)); return l; };
const rows = (dir: string, f: string, comp: number) => { const b = fs.readFileSync(path.join(dir, f)), l: [number, number][] = []; for (let o = 0; o + 26 <= b.length; o += 26) if (b.readInt32LE(o + 4) === comp) l.push([b.readInt16LE(o + 8), b.readInt32LE(o + 10)]); return l.sort((x, y) => x[0] - y[0]); };

for (const src of DBS) test(`7.7: ${path.basename(src)}, with its exe beside it, becomes a whole Data folder without anything that stops the game`, { skip: !GAME }, () => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "dbt77-")), data = path.join(src, "Data"), was = sum(data);
  try {
    assert.ok(fs.readdirSync(src).some(f => /\.exe$/i.test(f)), "the exe is beside the database");
    const plan = api.adaptPlan(data, GAME); assert.ok(plan.dbExe, "the plan reads the exe of the database");
    const r = api.adaptSolve(data, path.join(top, "out"), {}, { gameData: GAME, full: true, text: false, moveClubs: true, playOld: true });
    assert.deepEqual(r.left, []); assert.equal(sum(data), was); assert.equal(r.needsGame, false); assert.ok(!fs.existsSync(path.join(r.dataDir, "cm0102db_backup")));
    assert.match(fs.readFileSync(path.join(r.outDir, "adapt report.txt"), "utf8"), /Nothing that the check knows stops the game/);
    // the Confederations Cup: a competition of national teams, with a national team as its last winner
    const nat = comps(r.dataDir, "nation_comp.dat"), club = comps(r.dataDir, "club_comp.dat"), db = new Database(r.dataDir), i = nat.indexOf("Confederations Cup");
    assert.ok(i >= 0); assert.ok(!club.includes("Confederations Cup")); const w = rows(r.dataDir, "nation_comp_history.dat", fs.readFileSync(path.join(r.dataDir, "nation_comp.dat")).readInt32LE(i * 107)); assert.ok(w.length > 0);
    assert.ok(w[w.length - 1][0] <= r.year); const team = w[w.length - 1][1] - fs.statSync(path.join(r.dataDir, "club.dat")).size / 581; assert.ok(team >= 0 && team < fs.statSync(path.join(r.dataDir, "nat_club.dat")).size / 581, "the winner is a national team");
    assert.equal(db.problems.length, 0); assert.ok(db.nStaff > 5000);
    assert.throws(() => api.adaptSolve(data, path.join(top, "out"), {}, { gameData: GAME }), /not empty/); assert.ok(fs.existsSync(path.join(r.dataDir, "index.dat")), "a folder that is there already is not touched");
  } finally { fs.rmSync(top, { recursive: true, force: true }); }
});

test("7.7: only the files that change, when they are asked for", { skip: !GAME || !DBS.length }, () => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "dbt77-")), data = path.join(DBS[0], "Data");
  try { const r = api.adaptSolve(data, path.join(top, "out"), {}, { gameData: GAME, full: false, text: false, moveClubs: true }), l = fs.readdirSync(r.dataDir); assert.ok(l.length > 3 && l.length < fs.readdirSync(data).length); for (const f of l) assert.ok(!fs.existsSync(path.join(data, f)) || !fs.readFileSync(path.join(r.dataDir, f)).equals(fs.readFileSync(path.join(data, f))), f); assert.deepEqual(r.written.map(x => x.file).sort(), l.sort()); }
  finally { fs.rmSync(top, { recursive: true, force: true }); }
});

test("7.7: a folder where the work failed is left as it was", () => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "dbt77-")), out = path.join(top, "out");
  try { fs.mkdirSync(out); assert.throws(() => api.adaptSolve(path.join(top, "nothing"), out, {})); assert.deepEqual(fs.readdirSync(out), []); assert.throws(() => api.adaptSolve(path.join(top, "nothing"), path.join(top, "new"), {})); assert.ok(!fs.existsSync(path.join(top, "new"))); }
  finally { fs.rmSync(top, { recursive: true, force: true }); }
});

test("7.7: the page Adapt repairs and writes the whole folder unless told otherwise, and Excel has every kind on both pages", () => {
  const ui = fs.readFileSync(path.join(ROOT, "src/renderer/editor-ui.ts"), "utf8"), main = fs.readFileSync(path.join(ROOT, "src/main/main.ts"), "utf8");
  assert.match(ui, /adapt: \{[^\n]*fix: true, full: true/); assert.ok(ui.includes('a.fix ? "adaptSolve" : "adaptApply"')); assert.match(main, /WRITERS = new Set\(\[.*"adaptSolve"/);
  const list = (n: string) => ui.slice(ui.indexOf(`const ${n} = `), ui.indexOf("];", ui.indexOf(`const ${n} = `)));
  for (const k of ["nations", "club_competitions", "nation_competitions", "referees", "cities", "stadiums"]) assert.ok(list("WORLD_TILES").includes(`["${k}", T(`), k);
  for (const n of ["EXPORT_KINDS", "IMPORT_KINDS"]) assert.ok(list(n).includes("...WORLD_TILES()"), n);
});
