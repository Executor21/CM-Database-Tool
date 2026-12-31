// The ways out of every problem that the check finds, one of them recommended, and the button that does the recommended ones in one go.
// Nothing here is a check of its own: the problems are those of edValidate. The writes of one go are one step for Undo.
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { CMError } from "../cm0102-core/db/binary";
import { adaptApply, type AdaptResult } from "../cm0102-core/db/adapt";
import { dbInfo } from "../cm0102-core/db/api";
import { CONFIG } from "../cm0102-core/db/config";
import { Database, readJournal } from "../cm0102-core/db/database";
import { decodeText, encodeText } from "../cm0102-core/db/text";
import { addYouth, clubsWithRoom, FILL_TO, staffByNation, NO_VIRTUAL_ABOVE } from "../cm0102-core/db/fixers";
import { REF_MLS_CLUBS } from "../cm0102-core/db/loaddata";
import { progress } from "../cm0102-core/db/progress";
import { edGameTarget, edValidate, edValidateFix } from "../cm0102-core/db/validate";
import { restoreBackup } from "../cm0102-core/db/tools";
import * as S from "../cm0102-core/db/schema";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const startyear = require("../cm0102-core/exe/core/startyear"), realyear = require("./realyear");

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
    return n ? [r.added.comps + r.renamed + r.fillers + r.moved ? `Completed from CM 01/02: ${r.added.comps} competitions, ${r.renamed} names, ${r.fillers} clubs added, ${r.moved} clubs moved` : "Completed from CM 01/02"] : [];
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
const FIXED: { [k: string]: string } = { names_question: "People shown with the name that is known", links: "Links corrected", history: "Career history lines removed", coaches: "People who are coaches now", player_data: "People who got player data", records: "Player or staff data added", squads: "Double places in a squad removed", nations: "Clubs that got a nation", club_nations: "Clubs that got a nation", demoted: "People who are plain players now", released: "People who left their club", birth_dates: "Dates of birth corrected", setup_skipped: "Lines of player_setup.cfg corrected", setup: "Loans removed", recounted: "Club lists and counters recounted", divisions_filled: "Clubs moved into divisions", nations_activated: "Nations that got their continent back", euro_cfg_headers: "Headers of euro.cfg removed", history_rows: "Winners added to the history", english_reputation: "English clubs with a higher reputation", youths_u21: "Young players added for under-21 sides", youths_reserve: "Young players added for reserve sides", texts: "Names repaired", setupTexts: "Names in player_setup.cfg repaired", name_runs: "Name groups put together" };

// ---------------------------------------------------------------- a whole game of the CM3 series
const OLD_GAMES: { [game: string]: number } = { "CM3 98/99": 1998, "CM 99/00": 1999, "CM 00/01": 2000 };
/** the start year of an original CM3 98/99, 99/00 or 00/01 database, else 0 */
export function oldGameYear(dir: string): number { try { return OLD_GAMES[dbInfo(dir).game ?? ""] ?? 0; } catch { return 0; } }
const BASE_YEAR = 2001;
/** the start year of an exe 3.9.68, else 0 */
function exeYear(file: string): number { try { if (fs.statSync(file).size > 3.2e7) return 0; const b = new Uint8Array(fs.readFileSync(file)); return startyear.isV3968(b) ? startyear.currentYear(b) : 0; } catch { return 0; } }
const exesBeside = (dir: string): number[] => { const top = path.dirname(path.resolve(dir)); return fs.readdirSync(top).filter(n => /\.exe$/i.test(n)).map(f => exeYear(path.join(top, f))); };
/** The season that a database of before 2001 begins in: its dates are those of that year already. By the game around it, by its own exe, else by the last year
 *  that has the winners of a whole season. 2001: no older season */
export function sourceYear(dir: string): number {
  const own = oldGameYear(dir); if (own) return own;
  const fits = (y: number) => y >= 1950 && y < BASE_YEAR, exe = exesBeside(dir).find(fits); if (exe) return exe;
  const p = path.join(dir, "club_comp_history.dat"); if (!fs.existsSync(p)) return BASE_YEAR;
  const b = fs.readFileSync(p), n = new Map<number, number>(); for (let i = 0; i + 26 <= b.length; i += 26) { const y = b.readInt16LE(i + 8); n.set(y, (n.get(y) ?? 0) + 1); }
  const last = [...n.keys()].sort((x, y) => y - x).find(y => n.get(y)! >= 20 && n.get(y)! >= (n.get(y - 1) ?? 0) / 2) ?? BASE_YEAR;
  // an update for 2001 can have few winners of 2001 (October 2023, April 2024): people who played in the season 2000/01 say that it starts after it
  if (last === BASE_YEAR - 1) { const f = path.join(dir, "staff_history.dat"), h = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(0); let played = 0; for (let i = 0; i + 17 <= h.length; i += 17) if (h.readInt16LE(i + 8) === last) played++; if (played > 5000) return BASE_YEAR; }
  return fits(last) ? last : BASE_YEAR;
}
/** The Saturn patches: their exe moves the dates while the game loads, so the people have the dates of 2001 but the winners the real years. The plain exe
 *  moves nothing: how many years the winners have to go */
export function winnersBy(dir: string): number {
  const p = path.join(dir, "club_comp_history.dat"); if (!fs.existsSync(p) || path.basename(path.resolve(dir)).toLowerCase() !== "data") return 0;
  const b = fs.readFileSync(p); let late = 0; for (let i = 0; i + 26 <= b.length; i += 26) { const y = b.readInt16LE(i + 8); if (y > BASE_YEAR + 1 && y < 2200) late++; } if (late < 100) return 0;
  const y = exesBeside(dir).find(x => x > BASE_YEAR); return y ? BASE_YEAR - y : 0;
}
/** CM 65-66, 70-71 and 94-95 have nobody in the twelve MLS clubs, and a new game with the United States stops: the All-Stars want 30 players of them
 *  (usa_mls_all_stars..cpp 476). Then clubs with fewer than eleven get made-up ones. Two clubs without players among full ones do no harm */
function mlsPlayers(dir: string): string[] {
  const db = new Database(dir), us = db.nations.indexOf("United States"), mls = db.comps.indexOf("American Major League"), names = new Set(REF_MLS_CLUBS.map(n => n.toLowerCase())), specs: { nation: number; club: number; count: number }[] = []; let all = 0; if (us < 0) return [];
  for (let c = 0; c < db.nDom; c++) if (names.has(db.clubNames[c].trim().toLowerCase()) || (mls >= 0 && db.cbuf.readInt32LE(c * CLUB + S.C_DIV) === mls)) { let n = 0; for (let j = 0; j < 50; j++) if (db.cbuf.readInt32LE(c * CLUB + 215 + 4 * j) >= 0) n++; all += n; if (n < 11) specs.push({ nation: us, club: c, count: 18 - n }); }
  if (!specs.length || all >= 120) return []; const k = addYouth(db, specs, 7).length; db.save(false); return [`${k} made-up players for ${specs.length} clubs of the American Major League`];
}
/** the checks judge ages, loans and careers by the year in which the game starts */
function inYear<R>(year: number, fn: () => R): R { const c = CONFIG as { startYear: number }, was = c.startYear; c.startYear = year; try { return fn(); } finally { c.startYear = was; } }

/** The year in which the game of an open database starts, when that is later than 2001: the checks count loans, careers and ages from it, so the good lines of a
 *  database of 2020 are not taken for wrong. CM Database Builder writes the year down; else the exe of the game says it (one with date-shift code moves the
 *  dates itself, so its database has those of 2001), or the note of CM Start Year. Everything else is 2001, as before */
export function startYearOf(dir: string): number {
  const read = (f: string): any => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { return null; } }, later = (y: unknown): number => (Number.isInteger(y) && (y as number) > BASE_YEAR && (y as number) <= startyear.MAX_YEAR ? y as number : 0);
  const made = read("builder_names.json")?.patches, own = Array.isArray(made) ? made.find((p: any) => p?.year) : null; if (own) return later(own.year) || BASE_YEAR;
  const top = path.dirname(path.resolve(dir)); let exes: string[] = []; try { if (path.basename(path.resolve(dir)).toLowerCase() === "data") exes = fs.readdirSync(top).filter(n => /\.exe$/i.test(n)); } catch { /* no folder above */ }
  const said = (exes.some(n => /^cm0102\.exe$/i.test(n)) ? exes.filter(n => /^cm0102\.exe$/i.test(n)) : exes).map(n => { try { const f = path.join(top, n); if (fs.statSync(f).size > 3.2e7) return 0; const b = new Uint8Array(fs.readFileSync(f)); return startyear.isV3968(b) ? (startyear.hasDateShift(b).any ? BASE_YEAR : startyear.currentYear(b) as number) : 0; } catch { return 0; } }).filter(Boolean);
  if (said.length) return new Set(said).size === 1 ? later(said[0]) || BASE_YEAR : BASE_YEAR;
  return later(read("CM Start Year.json")?.dataYear) || BASE_YEAR;
}
/** work that makes another database, with a year of its own */
const OWN_YEAR = /^(adapt|wholeGame|createBlank)/;
/** before every call of the window: the year that the checks count from */
export function useStartYear(fn: string, dir: unknown): void { (CONFIG as { startYear: number }).startYear = typeof dir === "string" && !OWN_YEAR.test(fn) && fs.existsSync(path.join(dir, "index.dat")) ? startYearOf(dir) : BASE_YEAR; }
/** the season of an update of the community whose dates were moved back to 2001 (Nick, Tapani, Saturn), else 0: see realyear.js */
export function updateSeason(dir: string): number { const own = realyear.knownSeason(dir) as number, by = own ? 0 : realyear.birthShift(dir).by as number | null, y = own || (by ? BASE_YEAR + by : 0); return y > BASE_YEAR && y <= startyear.MAX_YEAR ? y : 0; }

type AdaptOpts = NonNullable<Parameters<typeof adaptApply>[3]>;
export interface AdaptSolved extends AdaptResult { /** the problems that stopped the game and are gone */ repaired: { id: string; title: string; count: number }[]; /** what was done for it */ notes: string[]; /** what still stops the game */ left: { id: string; title: string; count: number }[]; /** the season of the database: another one than 2001 needs an exe with that start year */ year: number; /** an update of a later season with the dates of 2001: that season, else 0 */ season: number; /** some repairs take what is missing from the Data folder of CM 01/02 */ needsGame: boolean }
/** Adapt, and after it every problem that stops the game is solved in the recommended way. full false: only the files that differ from the source stay in the result */
export function adaptSolve(src: string, out: string, choices: Record<string, boolean>, opts: AdaptOpts = {}): AdaptSolved {
  const top = path.resolve(out), had = fs.existsSync(top); if (had && fs.readdirSync(top).length) throw new CMError(`${out} is not empty: choose a new or empty folder`);
  const year = sourceYear(src), season = year === BASE_YEAR ? updateSeason(src) : 0;
  try {
    progress("adapt", 0, 0, true);
    const r = adaptApply(src, out, choices, { ...opts, full: true, winnersBy: winnersBy(src), startYear: year < BASE_YEAR ? year : undefined }), dir = r.dataDir;
    // the game's own database gives what is missing, unless this one keeps names or places of its own
    const game = opts.gameData && !opts.keepNames && !opts.places?.length && gameOk(dir, opts.gameData) ? opts.gameData : undefined, notes: string[] = [];
    const { found, left } = inYear(year, () => {
      notes.push(...mlsPlayers(dir)); const p = dbProblems(dir, game, "original"), stops = (l: Check[]) => l.filter(c => c.count && c.level === "stop").map(c => ({ id: c.id, title: c.title, count: c.count }));
      const s = dbSolve(dir, { picks: Object.fromEntries(Object.entries(p.ways).map(([id, w]) => [id, w.recommended])), game, target: "original", all: true }); notes.push(...s.notes); return { found: stops(p.checks), left: stops(s.checks) };
    });
    fs.rmSync(path.join(dir, BACKUPS), { recursive: true, force: true });
    const db = new Database(dir); if (db.problems.length) throw new CMError("verification failed: " + db.problems.join("; "));
    if (!opts.full) for (const f of fs.readdirSync(dir)) { const a = path.join(dir, f), b = path.join(src, f); if (fs.existsSync(b) && fs.statSync(a).size === fs.statSync(b).size && fs.readFileSync(a).equals(fs.readFileSync(b))) fs.rmSync(a); }
    const size = (f: string) => fs.statSync(f).size, written = [...fs.readdirSync(dir).map(f => ({ file: f, bytes: size(path.join(dir, f)) })), ...(r.exe && fs.existsSync(path.join(r.outDir, r.exe.file)) ? [{ file: r.exe.file, bytes: size(path.join(r.outDir, r.exe.file)) }] : [])];
    const repaired = found.filter(c => !left.some(x => x.id === c.id)), more = ["", "REPAIRED so that the game starts:", ...(repaired.length || notes.length ? [...repaired.map(c => `${c.title} (${c.count})`), ...notes] : ["nothing was needed"]), "", left.length ? "STILL STOPS THE GAME: " + left.map(c => c.title).join("; ") : "Nothing that the check knows stops the game.", ...(season ? ["", `This database is an update for the season ${season}/${String((season + 1) % 100).padStart(2, "0")}, with the dates of 2001. CM Start Year can start the game in ${season}, with everybody as old as he is.`] : [])];
    r.report.push(...more); fs.appendFileSync(path.join(r.outDir, "adapt report.txt"), more.join("\n") + "\n");
    return { ...r, written, repaired, notes, left, year, season, needsGame: left.length > 0 && !game };
  } catch (e) { if (had) for (const f of fs.readdirSync(top)) fs.rmSync(path.join(top, f), { recursive: true, force: true }); else fs.rmSync(top, { recursive: true, force: true }); throw e; }
}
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
    const r = adaptApply(src, path.join(tmp, "out"), {}, { gameData: game, full: true, text: false, moveClubs: true, fillLeagues: true, startYear: year });
    const files = fs.readdirSync(game).filter(f => fs.statSync(path.join(game, f)).isFile() && !/^CM Start Year\.json$|\.(tmp|bak)$/i.test(f)); fs.mkdirSync(data, { recursive: true });
    files.forEach((f, i) => { progress("copy", i, files.length, i === 0); fs.copyFileSync(path.join(game, f), path.join(data, f)); fs.chmodSync(path.join(data, f), 0o666); });
    const here = new Map(files.map(f => [f.toLowerCase(), f] as [string, string]));
    for (const f of fs.readdirSync(r.dataDir)) if (DATABASE.test(f)) { const to = path.join(data, here.get(f.toLowerCase()) ?? f); fs.copyFileSync(path.join(r.dataDir, f), to); fs.chmodSync(to, 0o666); }
    if (!fs.readdirSync(r.dataDir).some(f => /^player_setup\.cfg$/i.test(f)) && here.has("player_setup.cfg")) fs.writeFileSync(path.join(data, here.get("player_setup.cfg")!), "");   // the loans of 2001 name other people
    const s = inYear(year, () => { const made = mlsPlayers(data), p = dbProblems(data, game, "original"), x = dbSolve(data, { picks: Object.fromEntries(Object.entries(p.ways).map(([id, w]) => [id, w.recommended])), game, target: "original", all: true }); x.notes.unshift(...made); return x; });
    fs.rmSync(path.join(data, BACKUPS), { recursive: true, force: true });
    const db = new Database(data); let file = ""; if (exeBytes) { file = path.join(top, "cm0102.exe"); fs.writeFileSync(file, exeBytes); }
    return { dataDir: data, exe: file, year, notes: s.notes, left: s.checks.filter(c => c.count && c.level === "stop").map(c => c.title), people: db.nStaff, clubs: db.nDom };
  } catch (e) { if (had) for (const f of ["Data", "cm0102.exe"]) fs.rmSync(path.join(top, f), { recursive: true, force: true }); else fs.rmSync(top, { recursive: true, force: true }); throw e; }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
