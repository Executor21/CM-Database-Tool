// 7.8: the year in which the game of a database starts, the real season of an update, and the winners that come with the program.
// CMDB_GAME = Data folder of CM 01/02; CMDB_LATER = Data folder of an update of 2020 or later whose own dates were moved back to 2001, as "2020=<folder>"
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as api from "../src/core/api";
import { CONFIG } from "../src/cm0102-core/db/config";
import { OWN } from "../src/core/winners";
const GAME = process.env.CMDB_GAME ?? "", LATER = (process.env.CMDB_LATER ?? "").split(";").filter(Boolean).map(x => [Number(x.slice(0, 4)), x.slice(5)] as const);
const temp = (from?: string) => { const top = fs.mkdtempSync(path.join(os.tmpdir(), "dbt78-")), d = path.join(top, "Data"); fs.mkdirSync(d); if (from) for (const f of fs.readdirSync(from)) if (/\.(dat|cfg)$/i.test(f)) fs.copyFileSync(path.join(from, f), path.join(d, f)); return { top, d, end: () => fs.rmSync(top, { recursive: true, force: true }) }; };

test("7.8: the start year comes from the notes beside the database, only when it is later than 2001", () => {
  const { d, end } = temp(); try {
    const note = (f: string, x: unknown) => fs.writeFileSync(path.join(d, f), JSON.stringify(x));
    assert.equal(api.startYearOf(d), 2001); note("CM Start Year.json", { dataYear: 2020 }); assert.equal(api.startYearOf(d), 2020);
    note("CM Start Year.json", { dataYear: 1990 }); assert.equal(api.startYearOf(d), 2001); note("CM Start Year.json", { dataYear: "x" }); assert.equal(api.startYearOf(d), 2001);
    note("CM Start Year.json", { dataYear: 2020 }); note("builder_names.json", { patches: [{ year: 2012 }] }); assert.equal(api.startYearOf(d), 2012);
  } finally { end(); }
});
test("7.8: with a start in 2020 the loans of 2020 are good, with 2001 they are not", { skip: !GAME }, () => {
  const { d, end } = temp(GAME); try {
    fs.writeFileSync(path.join(d, "CM Start Year.json"), JSON.stringify({ dataYear: 2020 })); const cfg = path.join(d, "player_setup.cfg"), moved = fs.readFileSync(cfg, "latin1").replace(/\b(\d{1,2}[\/. ]\d{1,2}[\/. ])(200[12])\b/g, (_, a, y) => a + (Number(y) + 19));
    assert.notEqual(moved, fs.readFileSync(cfg, "latin1")); fs.writeFileSync(cfg, moved, "latin1");
    const good = () => (api.edSetupList(d) as any).items.filter((x: any) => !x.problems?.length && !x.stop?.length).length;
    api.useStartYear("edSetupList", d); assert.equal((CONFIG as any).startYear, 2020); const later = good(); api.useStartYear("adaptSolve", d); assert.equal((CONFIG as any).startYear, 2001); const now = good();
    assert.ok(later > 50, String(later)); assert.ok(later > now, `${later} ${now}`);
  } finally { (CONFIG as any).startYear = 2001; end(); }
});
for (const [year, src] of LATER) test(`7.8: Adapt says the season of ${path.basename(src)}`, { skip: !GAME }, () => {
  const { top, end } = temp(); try {
    const r = api.adaptSolve(src, path.join(top, "out"), {}, { gameData: GAME, full: true, text: false, moveClubs: true, playOld: true }); assert.equal(r.season, year); assert.deepEqual(r.left, []); assert.ok(r.report.some(l => l.includes(`start the game in ${year}`)));
  } finally { end(); }
});
test("7.8: the winners of the program go into the original database once, and no last holder changes", { skip: !GAME }, async () => {
  const { d, end } = temp(GAME); try {
    const plan = await api.previewHistory(d, OWN, { correct: true }); assert.ok(plan.added >= 400, String(plan.added)); assert.equal(plan.removed, 0); assert.deepEqual(plan.missing, []);
    await api.importHistory(d, OWN, { correct: true }); const again = await api.previewHistory(d, OWN, { correct: true }); assert.equal(again.added + again.corrected, 0);
    assert.deepEqual(api.edValidate(d).filter(c => c.level === "stop" && c.count).map(c => c.id), []);
  } finally { end(); }
});
