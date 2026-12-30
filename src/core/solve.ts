// The ways out of every problem that the check finds, one of them recommended, and the button that does the recommended ones in one go.
// Nothing here is a check of its own: the problems are those of edValidate. The writes of one go are one step for Undo.
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { CMError } from "../cm0102-core/db/binary";
import { adaptApply } from "../cm0102-core/db/adapt";
import { dbInfo } from "../cm0102-core/db/api";
import { Database, readJournal } from "../cm0102-core/db/database";
import { decodeText, encodeText } from "../cm0102-core/db/text";
import { addYouth, clubsWithRoom, FILL_TO, staffByNation, NO_VIRTUAL_ABOVE } from "../cm0102-core/db/fixers";
import { progress } from "../cm0102-core/db/progress";
import { edGameTarget, edValidate, edValidateFix } from "../cm0102-core/db/validate";
import { restoreBackup } from "../cm0102-core/db/tools";
import * as S from "../cm0102-core/db/schema";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const startyear = require("../cm0102-core/exe/core/startyear");

const CLUB = S.CLUB_SIZE, NATION = S.NATION_SIZE, N_CONT = 113, N_REP = 142, BACKUPS = "cm0102db_backup";
type Target = "auto" | "original" | "bosman";
type Check = ReturnType<typeof edValidate>[number];
/** fix: the repair of the check. complete: what CM0102 needs comes from the database of the game. set: the smallest change that ends it. leave: nothing. hand: only the user can do it */
export type Way = "fix" | "complete" | "set" | "leave" | "hand";
export interface Solution { ways: Way[]; recommended: Way }
export interface Solved { checks: Check[]; ways: { [id: string]: Solution }; /** how many of them the recommended ways end without the user */ auto: number; /** complete would be there with the Data folder of the game */ needsGame: boolean }

const COMPLETE = new Set(["game_keys", "nat_teams", "bra_states", "mls_clubs", "japan_cup", "irish_size", "leinster_cup", "zone_nations", "division_size", "hist_key", "nation_no_clubs"]);
const SET = new Set(["nation_rep", "fa_cup_conf", "euro_nations_max", "senior_short", "nick_long"]);
/** a database that is played with an exe of its own needs nothing from CM0102: its exe looks for its own names */
const ownExe = (l: Check[]) => l.some(c => c.count > 0 && /_exe$/.test(c.id));
const gameOk = (dir: string, game?: string) => !!game && path.resolve(game).toLowerCase() !== path.resolve(dir).toLowerCase() && fs.existsSync(path.join(game, "index.dat"));

/** every check with its ways out. tried: ways that ended without success are not recommended again */
export function dbWays(checks: Check[], dir: string, game?: string, target: Target = "auto", tried: Set<string> = new Set()): Solved {
  const own = ownExe(checks), bosman = target === "bosman" || (target === "auto" && edGameTarget(dir).bosman), can = !own && !bosman, ways: { [id: string]: Solution } = {}; let needsGame = false;
  for (const c of checks) {
    if (!c.count) continue;
    const w: Way[] = [];
    if (c.fix) w.push("fix");
    if (SET.has(c.id)) w.push("set");
    if (can && COMPLETE.has(c.id)) { if (gameOk(dir, game)) w.push("complete"); else if (c.level === "stop") needsGame = true; }
    let rec: Way = w.find(x => !tried.has(c.id + x)) ?? "hand";
    if (c.level !== "stop") { w.push("leave"); if (rec === "hand" || c.level === "info" || c.id === "nation_no_clubs") rec = "leave"; }
    if (!c.fix && c.level !== "info") w.push("hand"); else if (rec === "hand") w.push("hand");
    ways[c.id] = { ways: w, recommended: rec };
  }
  return { checks, ways, auto: Object.values(ways).filter(x => x.recommended !== "leave" && x.recommended !== "hand").length, needsGame };
}
export const dbProblems = (dir: string, game?: string, target: Target = "auto"): Solved => dbWays(edValidate(dir, target), dir, game, target);

// ---------------------------------------------------------------- the ways
const backups = (dir: string): string[] => { try { return fs.readdirSync(path.join(dir, BACKUPS)).filter(f => fs.statSync(path.join(dir, BACKUPS, f)).isDirectory()); } catch { return []; } };
function stamp(dir: string): string {
  const d = new Date(), z = (n: number) => String(n).padStart(2, "0"), s = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`, root = path.join(dir, BACKUPS);
  let b = path.join(root, s); for (let i = 1; fs.existsSync(b); i++) b = path.join(root, `${s}_${i}`); fs.mkdirSync(b, { recursive: true }); return b;
}
/** the files of another folder take the place of those here; what was here goes to a backup first */
function takeFiles(dir: string, from: string, files: string[]): number {
  const l = files.filter(f => { const a = path.join(from, f), b = path.join(dir, f); return fs.statSync(a).isFile() && !(fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b))); }); if (!l.length) return 0;
  const had = l.filter(f => fs.existsSync(path.join(dir, f)));
  if (had.length) { const b = stamp(dir); for (const f of had) fs.copyFileSync(path.join(dir, f), path.join(b, f)); }
  for (const f of l) { const p = path.join(dir, f), t = p + ".tmp"; fs.copyFileSync(path.join(from, f), t); fs.chmodSync(t, 0o666); fs.renameSync(t, p); }
  return l.length;
}
const DATABASE = /\.dat$|^(euro|player_setup)\.cfg$/i;
function complete(dir: string, game: string): string[] {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cm-database-tool-"));
  try {
    const r = adaptApply(dir, path.join(tmp, "out"), {}, { gameData: game, full: true, text: false, moveClubs: true, fillLeagues: true }), db = new Database(r.dataDir); if (db.problems.length) throw new CMError("verification failed: " + db.problems.join("; "));
    const had = new Set(fs.readdirSync(dir).map(f => f.toLowerCase()));
    const n = takeFiles(dir, r.dataDir, fs.readdirSync(r.dataDir).filter(f => DATABASE.test(f) && had.has(f.toLowerCase())));
    return n ? [`Completed from CM 01/02: ${r.added.comps} competitions, ${r.renamed} names, ${r.fillers} clubs added, ${r.moved} clubs moved`] : [];
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
function smallChanges(dir: string, ids: string[]): string[] {
  const db = new Database(dir), notes: string[] = [], staff = staffByNation(db); let clubs = 0, nations = 0;
  if (ids.includes("nation_rep")) { let n = 0; for (let i = 0; i < db.nations.length; i++) { const o = i * NATION + N_REP, r = db.nbuf.readInt16LE(o); if (r !== 0 && (r & 0xff) === 0 && staff[i]) { db.nbuf.writeInt16LE(r + (r > 9900 ? -20 : 20), o); n++; } } nations += n; if (n) notes.push(`${n} nations have a reputation that the game can read`); }
  if (ids.includes("euro_nations_max")) {
    const cb = fs.readFileSync(path.join(dir, "continent.dat")); let eu = -1; for (let i = 0; (i + 1) * 198 <= cb.length; i++) if (decodeText(cb, i * 198 + 4, 51).trim().toLowerCase() === "europe") eu = i;
    const used = new Set<number>(); for (let c = 0; c < db.nDom; c++) if (db.cbuf.readInt32LE(c * CLUB + S.C_DIV) >= 0) used.add(db.cbuf.readInt32LE(c * CLUB + S.C_NATION));
    const l: number[] = []; for (let i = 0; i < db.nations.length; i++) if (eu >= 0 && db.nbuf.readInt32LE(i * NATION + N_CONT) === eu) l.push(i);
    const out = l.filter(i => !used.has(i)).sort((a, b) => staff[a] - staff[b]).slice(0, Math.max(0, l.length - 60));
    for (const i of out) db.nbuf.writeInt32LE(-1, i * NATION + N_CONT); nations += out.length; if (out.length) notes.push(`${out.length} nations without clubs left Europe: ${out.map(i => db.nations[i]).join(", ")}`);
  }
  if (ids.includes("fa_cup_conf")) {
    const conf = db.comps.findIndex(n => n.trim().toLowerCase() === "english conference"), l: number[] = [], lowDivs = new Map<number, number>(); let eng = -1;
    for (let c = 0; c < db.nDom; c++) if (conf >= 0 && db.cbuf.readInt32LE(c * CLUB + S.C_DIV) === conf) { l.push(c); eng = db.cbuf.readInt32LE(c * CLUB + S.C_NATION); }
    for (let c = 0; c < db.nDom; c++) { const d = db.cbuf.readInt32LE(c * CLUB + S.C_DIV); if (eng >= 0 && d >= 0 && db.cbuf.readInt32LE(c * CLUB + S.C_NATION) === eng && !/premier division$|(first|second|third) division$|conference$/i.test((db.comps[d] ?? "").replace(/^english /i, ""))) lowDivs.set(d, (lowDivs.get(d) ?? 0) + 1); }
    const to = [...lowDivs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1, out = l.sort((a, b) => db.cbuf.readInt16LE(a * CLUB + S.C_REP) - db.cbuf.readInt16LE(b * CLUB + S.C_REP)).slice(0, Math.max(0, l.length - 22));
    for (const c of out) db.cbuf.writeInt32LE(to, c * CLUB + S.C_DIV); clubs += out.length; if (out.length) notes.push(`${out.length} clubs left the Conference: ${out.map(c => db.clubNames[c]).join(", ")}`);
  }
  if (ids.includes("nick_long")) {
    const b = db.names.common; let n = 0;
    for (let i = 0; i + S.NAME_SIZE <= b.length; i += S.NAME_SIZE) { const t = decodeText(b, i, 51); if (t.length <= 31) continue; const cut = t.slice(0, 31), at = cut.lastIndexOf(" "); encodeText((t[31] === " " || at < 8 ? cut : cut.slice(0, at)).trim(), 51).copy(b, i); n++; }
    if (n) { db.dirty.add("common_names.dat"); notes.push(`${n} common names are shorter`); }
  }
  if (clubs) db.dirty.add("club.dat"); if (nations) db.dirty.add("nation.dat");
  if (ids.includes("senior_short")) {
    const pl = new Int32Array(db.nations.length); for (let s = 0; s < db.nStaff; s++) { const o = db.so(s), n = db.sbuf.readInt32LE(o + S.S_NATION1), j = db.sbuf.readInt8(o + S.S_JOB_CLUB); if (n >= 0 && n < pl.length && db.po(s) >= 0 && j !== 16 && j !== 17) pl[n]++; }
    const specs: { nation: number; club: number; count: number }[] = []; let left = 0;
    for (let n = 0; n < pl.length; n++) if (staff[n] > NO_VIRTUAL_ABOVE && pl[n] < FILL_TO) { let need = FILL_TO - pl[n]; for (const r of clubsWithRoom(db, n, need)) { const k = Math.min(need, r.room); if (k > 0) { specs.push({ nation: n, club: r.club, count: k }); need -= k; } if (!need) break; } left += need; }
    if (specs.length) notes.push(`${addYouth(db, specs).length} players added for the national teams`); if (left) notes.push(`${left} players found no club with room`);
  }
  if (notes.length) db.save(); return notes;
}

export interface SolveReport extends Solved { notes: string[]; backups: string[] }
/** Does what was chosen for each problem. all: what comes up after the first round (an added league that needs a repair) gets its recommended way too.
 *  When a step fails or is cancelled, everything goes back to how it was. `backups` are all the backups of this go, oldest first: together they are one step for Undo. */
export function dbSolve(dir: string, a: { picks: { [id: string]: Way }; game?: string; target?: Target; all?: boolean }): SolveReport {
  { const j = readJournal(dir); if (j) throw new CMError(`an earlier write to this database was interrupted - restore the backup ${j.backup} first`); }
  const target = a.target ?? "auto", before = new Set(backups(dir)), made = () => backups(dir).filter(b => !before.has(b)).sort((x, y) => { const [p, i] = [x.slice(0, 15), Number(x.slice(16) || 0)], [q, k] = [y.slice(0, 15), Number(y.slice(16) || 0)]; return p < q ? -1 : p > q ? 1 : i - k; });
  const notes: string[] = [], tried = new Set<string>(); let picks = { ...a.picks }, end: Solved | null = null;
  try {
    for (let round = 1; round <= 3; round++) {
      const l = Object.entries(picks).filter(([id, w]) => w !== "leave" && w !== "hand" && !tried.has(id + w)), of = (w: Way) => l.filter(x => x[1] === w).map(x => x[0]); if (!l.length) break;
      for (const [id, w] of l) tried.add(id + w);
      if (of("complete").length) { if (!gameOk(dir, a.game)) throw new CMError("choose the Data folder of CM0102 first"); progress("complete", 0, 0, true); notes.push(...complete(dir, a.game!)); }
      if (of("set").length) { progress("apply", 0, 0, true); notes.push(...smallChanges(dir, of("set"))); }
      const fix = of("fix"); let checks: Check[] | null = null;
      if (fix.length) { progress("apply", 0, 0, true); const r = edValidateFix(dir, fix, target); checks = r.checks as Check[]; const t = new Map<string, number>(); for (const [k, n] of Object.entries(r.done)) if ((n as number) > 0 && !/_left$|still/.test(k)) { const x = FIXED[k] ?? k.replace(/_/g, " "); t.set(x, (t.get(x) ?? 0) + (n as number)); } notes.push(...[...t].map(([x, n]) => `${x}: ${n}`)); }
      progress("check", 0, 0, true); end = dbWays(checks ?? edValidate(dir, target), dir, a.game, target, tried);
      if (!a.all) break;
      picks = Object.fromEntries(end.checks.filter(c => c.count && c.level !== "info").map(c => [c.id, end!.ways[c.id].recommended]));
    }
    const db = new Database(dir); if (db.problems.length) throw new CMError("the database does not load after the changes: " + db.problems.join("; "));
  } catch (e: any) {
    const m = made(); for (const b of [...m].reverse()) { const now = path.basename(restoreBackup(dir, b).backup); for (const x of [b, now]) fs.rmSync(path.join(dir, BACKUPS, x), { recursive: true, force: true }); }
    throw e?.message === "CANCELLED" ? e : new CMError(`${String(e?.message ?? e)}${m.length ? "\nThe database is as it was before." : ""}`);
  }
  return { ...(end ?? dbProblems(dir, a.game, target)), notes, backups: made() };
}
const FIXED: { [k: string]: string } = { links: "Links corrected", history: "Career history lines removed", coaches: "People who are coaches now", player_data: "People who got player data", records: "Player or staff data added", squads: "Double places in a squad removed", nations: "Clubs that got a nation", club_nations: "Clubs that got a nation", demoted: "People who are plain players now", released: "People who left their club", birth_dates: "Dates of birth corrected", setup_skipped: "Lines of player_setup.cfg corrected", setup: "Loans removed", recounted: "Club lists and counters recounted", divisions_filled: "Clubs moved into divisions", nations_activated: "Nations that got their continent back", euro_cfg_headers: "Headers of euro.cfg removed", history_rows: "Winners added to the history", english_reputation: "English clubs with a higher reputation", youths_u21: "Young players added for under-21 sides", youths_reserve: "Young players added for reserve sides", texts: "Names repaired", setupTexts: "Names in player_setup.cfg repaired", name_runs: "Name groups put together" };

// ---------------------------------------------------------------- a whole game of the CM3 series
const OLD_GAMES: { [game: string]: number } = { "CM3 98/99": 1998, "CM 99/00": 1999, "CM 00/01": 2000 };
/** the start year of an original CM3 98/99, 99/00 or 00/01 database, else 0 */
export function oldGameYear(dir: string): number { try { return OLD_GAMES[dbInfo(dir).game ?? ""] ?? 0; } catch { return 0; } }
/** A whole Data folder for CM 01/02 from the database of an older game: the leagues that the older game did not play are filled, the files that are not
 *  the database (texts, pictures, match files) are those of CM 01/02, and the check does its recommended repairs. exe: a copy of it starts in the season of the database. */
export function wholeGame(src: string, out: string, game: string, exe?: string): { dataDir: string; exe: string; year: number; notes: string[]; left: string[]; people: number; clubs: number } {
  const year = oldGameYear(src); if (!year) throw new CMError("this is not the database of CM3 98/99, CM 99/00 or CM 00/01");
  if (!gameOk(src, game)) throw new CMError("choose the Data folder of CM0102 first");
  const top = path.resolve(out); if (fs.existsSync(top) && fs.readdirSync(top).length) throw new CMError(`${out} is not empty: choose a new or empty folder`);
  const low = (s: string) => path.resolve(s).toLowerCase() + path.sep; if (low(out).startsWith(low(game)) || low(out).startsWith(low(src))) throw new CMError("the result goes to a folder outside the database and the game");
  const had = fs.existsSync(top), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cm-database-tool-")), data = path.join(top, "Data");
  try {
    let exeBytes: Uint8Array | null = null;
    if (exe) { const b = fs.readFileSync(exe); if (!startyear.isV3968(b)) throw new CMError("the exe is not cm0102.exe 3.9.68"); if (startyear.currentYear(b) !== 2001) throw new CMError("the exe does not start in 2001: choose the exe of the plain game"); exeBytes = startyear.setStartYear(b, year, { titles: true }).bytes; }
    const r = adaptApply(src, path.join(tmp, "out"), {}, { gameData: game, full: true, text: false, moveClubs: true, fillLeagues: true });
    const files = fs.readdirSync(game).filter(f => fs.statSync(path.join(game, f)).isFile() && !/^CM Start Year\.json$|\.(tmp|bak)$/i.test(f)); fs.mkdirSync(data, { recursive: true });
    files.forEach((f, i) => { progress("copy", i, files.length, i === 0); fs.copyFileSync(path.join(game, f), path.join(data, f)); fs.chmodSync(path.join(data, f), 0o666); });
    const here = new Map(files.map(f => [f.toLowerCase(), f] as [string, string]));
    for (const f of fs.readdirSync(r.dataDir)) if (DATABASE.test(f)) { const to = path.join(data, here.get(f.toLowerCase()) ?? f); fs.copyFileSync(path.join(r.dataDir, f), to); fs.chmodSync(to, 0o666); }
    if (!fs.readdirSync(r.dataDir).some(f => /^player_setup\.cfg$/i.test(f)) && here.has("player_setup.cfg")) fs.writeFileSync(path.join(data, here.get("player_setup.cfg")!), "");   // the loans of 2001 name other people
    const p = dbProblems(data, game, "original"), s = dbSolve(data, { picks: Object.fromEntries(Object.entries(p.ways).map(([id, w]) => [id, w.recommended])), game, target: "original", all: true });
    fs.rmSync(path.join(data, BACKUPS), { recursive: true, force: true });
    const db = new Database(data); let file = ""; if (exeBytes) { file = path.join(top, "cm0102.exe"); fs.writeFileSync(file, exeBytes); }
    return { dataDir: data, exe: file, year, notes: s.notes, left: s.checks.filter(c => c.count && c.level === "stop").map(c => c.title), people: db.nStaff, clubs: db.nDom };
  } catch (e) { if (had) for (const f of ["Data", "cm0102.exe"]) fs.rmSync(path.join(top, f), { recursive: true, force: true }); else fs.rmSync(top, { recursive: true, force: true }); throw e; }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
