// Database check with optional fixes (like the official editor's "Validate Database", but grouped, with examples,
// and you choose what gets fixed). Fixes are written together: one backup, then everything is checked again.
import * as fs from "fs";
import * as path from "path";
import { CMError } from "./binary";
import { progress, trace } from "./progress";
import { decodeText, encodeText } from "./text";
import { gameRuleProblems } from "./rules";
import { gameExesNear, exeKeyNames } from "./gameexe";
import { KEY_SLOTS } from "./gamekeys";
import { KEY_SITES } from "./keysites";
import { readSetup, setupItems, encodeSetup, SETUP_FILE, SetupItem } from "./setup";
import { Database, readJournal } from "./database";
import { staffRow } from "./rows";
import * as S from "./schema";
import { readHistory, encodeHistory, hasHistory, HIST_FILE, HIST_TID, addRecord, orphanRecords, ALL_JOBS, nameIndexProblems } from "./editor";

/** stop: the game can stop with an error (or a new game cannot start); warn: the game plays but not as you expect; info: tidy-up */
export type Level = "stop" | "warn" | "info";
export interface Check { id: string; title: string; count: number; examples: string[]; fix: string | null; info: string; level: Level }
const LEVEL: Record<string, Level> = { no_place: "stop", job_records: "warn", no_place_nat: "info", game_keys: "stop", game_keys_new: "warn", game_keys_exe: "info", division_size: "stop", division_size_exe: "warn", setup_stop: "stop", squad_twice: "stop",
  setup_warn: "warn", utf8_text: "warn", club_no_nation: "warn", name_index: "warn", dob_range: "warn", derived: "warn", club_same_name: "info",
  hist_orphan: "info", hist_year: "info", hist_noclub: "info", duplicates: "info", orphans: "info" };
const MAX_EX = 25;
// The new-game set-up (cm0102.exe 0x535a80, 0x53684b / 0x537c71; CM 01/02 Bosman Edition research
// 2026-10-17-season-date-shifts.md) gives a new date of birth to a player younger than 14 or older than 50, and to other
// staff younger than 29 or older than 75, by their age on the start day of the game. The age is the game's (0x53ab90):
// the years, less one when the day of the year of the birthday is after the start day. The databases keep the dates of a
// game that starts on 14 July 2001 (day 194); Bosman Edition moves the whole database to a later season and keeps every
// age, so the same ages apply to its later seasons. Its rule option players_of_any_age widens them to 10-60 and 16-90.
const AGES = { player: [14, 50], staff: [29, 75] };
const START_DAY = 194, START_YEAR = 2001;
function gameAge(day: number, year: number): number { return START_YEAR - year - (START_DAY < day ? 1 : 0); }

// ---------------------------------------------------------------- names saved as UTF-8 (3.0.14)
// The game's text is Windows-1252, one byte a letter. Some community databases hold names that another program saved as
// UTF-8, two bytes a letter, so the game shows "JoÃ£o" for João (October 2017: 76 texts). Such a text is valid UTF-8
// with at least one letter of two or more bytes, and every letter of it exists in Windows-1252.
const UTF8 = new TextDecoder("utf-8", { fatal: true });
/** the Windows-1252 bytes of a text that was saved as UTF-8, or null */
export function utf8Repair(t: Buffer): Buffer | null {
  if (!t.some(b => b >= 0xc2 && b <= 0xef)) return null;
  let u: string;
  try { u = UTF8.decode(t); } catch { return null; }
  if (Array.from(u).length === t.length) return null;
  try { const b = encodeText(u, u.length + 1); return b.subarray(0, u.length); } catch { return null; }
}
type TextField = { file: string; label: string; size: number; fields: [number, number][] };
const TEXT_FIELDS: TextField[] = [
  { file: "first_names.dat", label: "first name", size: S.NAME_SIZE, fields: [[0, 51]] },
  { file: "second_names.dat", label: "second name", size: S.NAME_SIZE, fields: [[0, 51]] },
  { file: "common_names.dat", label: "common name", size: S.NAME_SIZE, fields: [[0, 51]] },
  { file: "club.dat", label: "club", size: S.CLUB_SIZE, fields: [[S.C_NAME, 51], [S.C_SHORT, 26]] },
  { file: "nat_club.dat", label: "national team", size: S.CLUB_SIZE, fields: [[S.C_NAME, 51], [S.C_SHORT, 26]] },
  { file: "nation.dat", label: "nation", size: S.NATION_SIZE, fields: [[4, 51], [56, 26], [87, 26]] },
];
function textBuf(db: Database, file: string): Buffer {
  return file === "first_names.dat" ? db.names.first : file === "second_names.dat" ? db.names.second : file === "common_names.dat" ? db.names.common
    : file === "club.dat" ? db.cbuf : file === "nat_club.dat" ? db.ncbuf : db.nbuf;
}
/** every text saved as UTF-8; with fix, writes the repaired text into the database (and marks the file) */
function utf8Texts(db: Database, fix: boolean): string[] {
  const out: string[] = [];
  for (const tf of TEXT_FIELDS) {
    const b = textBuf(db, tf.file);
    for (let i = 0; i + tf.size <= b.length; i += tf.size) for (const [o, l] of tf.fields) {
      const raw = b.subarray(i + o, i + o + l), z = raw.indexOf(0), t = raw.subarray(0, z < 0 ? l : z);
      const r = utf8Repair(Buffer.from(t));
      if (!r) continue;
      out.push(`${tf.label}: ${decodeText(b, i + o, l)} → ${decodeText(r, 0, r.length)}`);
      if (fix) { raw.fill(0); r.copy(raw, 0); db.dirty.add(tf.file); }
    }
  }
  return out;
}
/** the same repair for the quoted names of player_setup.cfg, so its lines keep finding the people and clubs */
function utf8Setup(buf: Buffer): { buf: Buffer; n: number } {
  let n = 0;
  const s = buf.toString("latin1").replace(/"[^"\r\n]*"/g, q => {
    const r = utf8Repair(Buffer.from(q.slice(1, -1), "latin1"));
    if (!r) return q;
    n++; return `"${r.toString("latin1")}"`;
  });
  return { buf: n ? Buffer.from(s, "latin1") : buf, n };
}

function collect(dir: string) {
  const T0 = Date.now(), step = (n: number, what: string) => { progress("check", n, 6, true); trace(`check: ${what} at ${Date.now() - T0} ms`); };
  step(0, "start");
  const db = new Database(dir);
  step(1, "database read");
  const name = (s: number) => { try { return db.fullName(s) || `staff ${s}`; } catch { return `staff ${s}`; } };
  const checks: Check[] = [];
  const add = (id: string, title: string, items: string[], fix: string | null, info: string) => checks.push({ id, title, count: items.length, examples: items.slice(0, MAX_EX), fix, info, level: LEVEL[id] ?? "info" });

  // career history
  if (hasHistory(db)) {
    const h = readHistory(dir);
    const orphan = h.filter(r => r.staff < 0 || r.staff >= db.nStaff);
    add("hist_orphan", "Career history lines that belong to nobody", orphan.slice(0, MAX_EX).map(r => `${r.year} ${db.clubName(r.club) || "-"} (staff ${r.staff})`).concat(new Array(Math.max(0, orphan.length - MAX_EX)).fill("")),
      "Remove them", "Lines whose person does not exist. The game never shows them.");
    const year = h.filter(r => r.staff >= 0 && r.staff < db.nStaff && (r.year < 1950 || r.year >= 2002));
    add("hist_year", "Career history lines with a year before 1950 or from 2002 on", year.slice(0, MAX_EX).map(r => `${name(r.staff)}: ${r.year} ${db.clubName(r.club) || "-"}`).concat(new Array(Math.max(0, year.length - MAX_EX)).fill("")),
      "Remove them", "The official editor removes these when validating.");
    const noclub = h.filter(r => r.staff >= 0 && r.staff < db.nStaff && r.year >= 1950 && r.year < 2002 && (r.club < 0 || !db.clubName(r.club)));
    add("hist_noclub", "Career history lines without a club", noclub.slice(0, MAX_EX).map(r => `${name(r.staff)}: ${r.year}`).concat(new Array(Math.max(0, noclub.length - MAX_EX)).fill("")),
      "Remove them", "A season with no club, or with a club that is not in the database.");
  }
  step(2, "career history");
  // people and their records / places
  const jobRec: string[] = [], dobBad: string[] = [], dupMap = new Map<string, number[]>();
  for (let s = 0; s < db.nStaff; s++) {
    const o = db.so(s), job = db.sbuf.readInt8(o + S.S_JOB_CLUB), pl = db.po(s) >= 0, np = db.hasNp(s);
    if ((job >= 11 && job <= 15 && !pl) || (job >= 12 && job <= 15 && !np)) jobRec.push(`${name(s)}: ${ALL_JOBS[job] ?? job} without ${!pl ? "player" : "staff"} data`);
    const r = staffRow(db, s, "staff"), dob = String(r.dob);
    if (dob) {
      const a = gameAge(db.sbuf.readInt16LE(o + S.S_DOB), db.sbuf.readInt16LE(o + S.S_DOB + 2));
      const bad = (pl && (a < AGES.player[0] || a > AGES.player[1])) || (!pl && np && (a < AGES.staff[0] || a > AGES.staff[1]));
      if (bad) dobBad.push(`${name(s)} (${pl ? "player" : "staff"}, ${a}): ${dob.split("-").reverse().join("/")}`);
      const k = name(s).toLowerCase() + "|" + dob;
      if (!dupMap.has(k)) dupMap.set(k, []); dupMap.get(k)!.push(s);
    }
  }
  add("job_records", "People whose job needs data they do not have", jobRec, "Give them the missing player / staff data",
    "E.g. a Player without player data: the game then makes up its own (random date of birth, attributes). The fix adds the data (attributes start at 10).");
  add("dob_range", "Dates of birth the game will change", dobBad, null, "At a new game the game gives a new, random date of birth to a player younger than 14 or older than 50 and to other staff younger than 29 or older than 75 (their age on the first day, shown in brackets). This holds for the later seasons of CM 01/02 Bosman Edition too: it moves the whole database and keeps every age. With its rule option players_of_any_age, players of 10 to 60 and staff of 16 to 90 keep their dates. Change them in the editor if they matter.");
  const dups = [...dupMap.values()].filter(v => v.length > 1);
  add("duplicates", "Possible duplicates (same name and date of birth)", dups.map(v => `${name(v[0])}: staff_id ${v.join(", ")}`), null, "Look at them and delete the extra one if it is the same person.");
  const mem = db.members(), noPlace: string[] = [], noPlaceNat: string[] = [];
  for (const [c, m] of mem) { const jobOf = new Map(m); for (const s of Database.buildRoster(m).failed) if ((jobOf.get(s) ?? 0) >= 1 && (jobOf.get(s) ?? 0) <= 15) (c < db.nDom ? noPlace : noPlaceNat).push(`${db.clubName(c)}: ${name(s)} (${ALL_JOBS[jobOf.get(s) ?? -1] ?? jobOf.get(s)})`); }
  add("no_place", "People with a club job but no place at the club", noPlace, null,
    "The club's places for that job are full (5 coaches, 7 scouts, 3 physios, 1 manager...). The game can stop with an error. Free a place or change their job / club.");
  add("no_place_nat", "National teams with more staff than places", noPlaceNat, null,
    "The SI database already has some of these and the game plays with them; the extra people are simply not used by the national team.");
  step(3, "people and club places");
  // counters and lists the game reads
  const names: string[] = [];
  for (const p of nameIndexProblems(db)) names.push(`${p.kind} names: index.dat ${p.index}, file ${p.file} - ${p.used} people use the names past ${p.index}`);
  add("name_index", "Names the game does not read (index.dat count too small)", names, "Correct the counts", "Players with those names do not show up in the game.");
  const d = db.derivedProblems();
  add("derived", "Club lists and counters that do not match the people", [
    ...(d.rosters ? [`${d.rosters} clubs whose list of people differs`] : []), ...(d.names ? [`${d.names} name usage counters`] : []), ...(d.nations ? [`${d.nations} nation counters`] : [])],
    "Recount them", "The club lists (who has which place), how many people use each name, and the clubs / people per nation, worked out again from the people. The SI database already has some of these.");
  const o = orphanRecords(db);
  add("orphans", "Player / staff data that belongs to nobody", [...(o.players ? [`${o.players} player records`] : []), ...(o.nonplayers ? [`${o.nonplayers} staff records`] : [])], null, "Probably left by another tool. The editor leaves them alone.");
  step(4, "counters and lists");
  // what the game itself looks for at its start (found in cm0102.exe)
  const recNames = (f: string, size: number) => { const b = db.extra.get(f) ?? readOpt(dir, f); const out: string[] = []; if (b) for (let i = 0; i + size <= b.length; i += size) out.push(decodeText(b, i + 4, 51)); return out; };
  // the exe that comes with the database (in its folder or the folder above): a changed exe looks for other names
  // (with several exes, the names of each are put together: a key that one of them looks for counts)
  const exes = gameExesNear(dir), ownExes = exes.filter(e => !e.original), exeNames = ownExes.map(e => path.basename(e.file)).join(", ");
  let exeSlots: string[][] | null = null;
  if (ownExes.length && !exes.some(e => e.original)) {
    const per = ownExes.map(e => exeKeyNames(e, KEY_SLOTS as [string, string[]][], KEY_SITES)).filter((x): x is string[][] => x !== null);
    if (per.length) exeSlots = KEY_SLOTS.map((_, i) => [...new Set(per.flatMap(p => p[i]))]);
  }
  const g = gameRuleProblems(db, { nation: db.nations, comp: [...db.comps, ...recNames("nation_comp.dat", S.COMP_SIZE)], club: db.clubNames,
    award: recNames("staff_comp.dat", 101), colour: recNames("colour.dat", 58), continent: recNames("continent.dat", 198) },
    exeSlots);
  add("game_keys_exe", `Names of the original cm0102.exe that ${exeNames || "the exe beside this database"} does not look for`, g.notInExe, null,
    `This database comes with its own game exe (${exeNames}). That exe no longer holds these names, so it does not look for them and the database needs none of them. Only the original cm0102.exe 3.9.68 and Bosman Edition would miss them.`);
  // A database with the new names of CM0102Patcher "Update names" (Holland -> Netherlands, German First Division ->
  // German Bundesliga ...; the March 2018 update and later) is made for a cm0102.exe that the patcher changed to look
  // for those names. Its keys are then no reason to stop: only the original cm0102.exe (and Bosman Edition, which
  // reads its names) would miss them. The patcher always renames Holland, so that is the sign.
  const lowNations = new Set(db.nations.map(n => n.trim().toLowerCase()));
  const newNames = !lowNations.has("holland") && lowNations.has("netherlands");
  add(newNames ? "game_keys_new" : "game_keys", newNames ? "Names of the original cm0102.exe that this database renamed" : "Names the game looks for but cannot find", g.missing, null,
    newNames
      ? "This database uses the new names of CM0102Patcher (\"Update names\"), e.g. Netherlands instead of Holland. Play it with a cm0102.exe patched by CM0102Patcher with \"Update names\": that exe looks for the new names, and these are fine. The original cm0102.exe 3.9.68 and Bosman Edition look for the old names and show \"Unable to find the ... index\" for each."
      : "At every start the game looks up some nations, competitions, clubs, awards and colours by their long name. When one is missing it stops with \"Unable to find the ... index\". Give the record its old name back (see the change log or a backup).");
  const ownExe = exeSlots !== null;
  add(ownExe ? "division_size_exe" : "division_size", "Divisions with fewer clubs than the game needs", g.short, null, ownExe
    ? `Some leagues of the original cm0102.exe 3.9.68 are made for a fixed number of clubs. This database comes with its own exe (${exeNames}), which can have other league sizes, so this is only a warning: if a new game stops with an error, move clubs into the division.` :
    "Some leagues are made for a fixed number of clubs (Greek National A Division 14, English Premier Division 20...). A new game stops with an error when the division has fewer. Move clubs into it.");
  // what else stops the game, from its code (faults F001/F002, F117, F118 of the CM 01/02 Bosman Edition register)
  const twice: string[] = [], noNation: string[] = [], seen = new Map<string, number>();
  for (let c = 0; c < db.nDom; c++) {
    const sq = db.rosterSlots(c).slice(S.R_SQUAD, S.R_SQUAD + S.SQUAD_SIZE).filter(x => x >= 0);
    const dup = sq.filter((x, i) => sq.indexOf(x) !== i);
    if (dup.length) twice.push(`${db.clubNames[c]}: ${[...new Set(dup)].map(name).join(", ")}`);
    const m = mem.get(c) ?? [];
    if (m.length && db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_NATION) < 0) noNation.push(`${db.clubNames[c]}: ${m.map(([x]) => name(x)).slice(0, 5).join(", ")}${m.length > 5 ? ` (+${m.length - 5})` : ""}`);
    seen.set(db.clubNames[c], (seen.get(db.clubNames[c]) ?? 0) + 1);
  }
  add("squad_twice", "Players twice in one club's squad", twice, "Recount them",
    "A player in two squad places of the same club stops the game when the club picks its team (match_man.cpp 1225). Recounting the club lists puts everybody in one place.");
  add("club_no_nation", "People at clubs without a nation", noNation, null,
    "The game takes everybody out of a club that has no nation when it loads the database, so they start the game without a club. Give the club a nation or move them.");
  add("club_same_name", "Clubs with the same name", [...seen].filter(([, n]) => n > 1).map(([k, n]) => `${k} (${n})`), null,
    "The game finds clubs by name in player_setup.cfg and for its own key clubs, and then takes the first. The SI database already has some of these.");
  add("utf8_text", "Names saved as UTF-8 (the game shows \"JoÃ£o\")", utf8Texts(db, false), "Repair them",
    "The game reads one byte a letter (Windows-1252). These names were saved by another program as UTF-8, two bytes a letter, so the game shows them wrong (JoÃ£o for João). The repair writes them the way the game reads them, and the same names in player_setup.cfg too, so its lines still find the people and clubs.");
  step(5, "names the game looks for, clubs");
  const sf = readSetup(dir, db.extra.get(SETUP_FILE) ?? undefined);
  if (sf) {
    const { items } = setupItems(db, sf);
    const line = (it: SetupItem, lv: string) => `line ${it.line + 1}: ${it.kind === "loan" ? "loan" : "future transfer"} ${[it.common, `${it.first} ${it.last}`.trim()].filter(Boolean).join(" / ")} → ${it.to} — ${it.problems.filter(p => p.level === lv).map(p => p.text).join("; ")}`;
    add("setup_stop", "Loans that stop the game", items.filter(i => i.problems.some(p => p.level === "stop")).map(i => line(i, "stop")), "Remove those lines",
      "LOAN lines of player_setup.cfg that the game signs when a new game starts: a loan to the player's own club (he is twice in its squad: match_man.cpp 1225 when the club picks its team), to a club without a nation, or of someone who is not a player (he ends up with a contract and no club: Database.cpp 17353 later). Found by CM 01/02 Bosman Edition (faults F117, F118), which skips such lines itself since 0.8.x; the original cm0102.exe and its patched versions do not. Lines the game skips anyway are only warnings.");
    add("setup_warn", "Loans / future transfers the game skips or gives to someone else", items.filter(i => i.problems.length && !i.problems.some(p => p.level === "stop")).map(i => line(i, "warn")), null,
      "Fix them in “Loans & transfers”.");
  }
  step(6, "loans and transfers");
  return { db, checks };
}
function readOpt(dir: string, f: string): Buffer | null { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p) : null; }

export function edValidate(dir: string): Check[] { return collect(dir).checks; }

export function edValidateFix(dir: string, ids: string[]) {
  { const j = readJournal(dir); if (j) throw new CMError(`an earlier write to this database was interrupted - restore the backup ${j.backup} first`); }
  const want = new Set(ids);
  const db = new Database(dir);
  if (db.problems.length) throw new CMError("the database is damaged: " + db.problems.join("; "));
  const done: Record<string, number> = {};
  if (hasHistory(db) && (want.has("hist_orphan") || want.has("hist_year") || want.has("hist_noclub"))) {
    const h = readHistory(dir), ok = (r: typeof h[number]) => {
      const exists = r.staff >= 0 && r.staff < db.nStaff;
      if (!exists) return !want.has("hist_orphan");
      if (r.year < 1950 || r.year >= 2002) return !want.has("hist_year");
      if (r.club < 0 || !db.clubName(r.club)) return !want.has("hist_noclub");
      return true;
    };
    const keep = h.filter(ok);
    done.history = h.length - keep.length;
    if (done.history) { const b = encodeHistory(keep); db.extra.set(HIST_FILE, b); db.setIndex(HIST_TID, b.length / 17, 0); }
  }
  if (want.has("job_records")) {
    let n = 0;
    for (let s = 0; s < db.nStaff; s++) {
      const job = db.sbuf.readInt8(db.so(s) + S.S_JOB_CLUB);
      if (job >= 11 && job <= 15 && db.po(s) < 0) { addRecord(db, "pl", s); n++; }
      if (job >= 12 && job <= 15 && !db.hasNp(s)) { addRecord(db, "np", s); n++; }
    }
    if (n) { db.dirty.add("staff.dat"); db.resetMembers(); }
    done.records = n;
  }
  if (want.has("derived") || want.has("squad_twice")) { const r = db.repairDerived(); done.recounted = r.rosters + r.names + r.nations; }
  if (want.has("setup_stop")) {
    const sf = readSetup(dir);
    if (sf) {
      const bad = new Set(setupItems(db, sf).items.filter(i => i.problems.some(p => p.level === "stop")).map(i => i.line));
      if (bad.size) { db.extra.set(SETUP_FILE, encodeSetup({ ...sf, lines: sf.lines.filter((_, i) => !bad.has(i)) })); done.setup = bad.size; }
    }
  }
  if (want.has("utf8_text")) {
    done.texts = utf8Texts(db, true).length;
    const sb = db.extra.get(SETUP_FILE) ?? readOpt(dir, SETUP_FILE);
    if (sb) { const r = utf8Setup(sb); if (r.n) { db.extra.set(SETUP_FILE, r.buf); done.setupTexts = r.n; } }
  }
  // name_index: save() writes the right name counts every time
  trace(`fix: ${[...want].join(", ")}: changes made, saving`);
  const backup = db.save() ?? "";
  trace("fix: saved, checking again");
  const after = collect(dir).checks;
  trace("fix: done");
  for (const id of want) { const c = after.find(x => x.id === id); if (c && c.fix && c.count) throw new CMError(`verification failed: "${c.title}" still has ${c.count} - restore the backup ${backup}!`); }
  return { backup, done, checks: after };
}
