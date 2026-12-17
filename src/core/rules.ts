// What the game (cm0102.exe 3.9.68) does not accept, found in its code with the help of the CM 01/02 Bosman Edition source:
// - at every load set_key_ids (0x601a40) looks up some nations, competitions, clubs, awards, colours and continents by
//   their long name (case ignored); when no record holds any name of a key the game stops with
//   "Unable to find the ... index" (index.cpp 5809). Short names and three-letter codes are not looked up.
// - some league classes take a fixed number of clubs and stop a new game when their division has fewer.
import { CMError } from "./binary";
import { Database } from "./database";
import * as S from "./schema";
import { KEY_NAMES, KEY_SLOTS, DIVISION_MIN_CLUBS } from "./gamekeys";

export type KeyKind = "nation" | "comp" | "award" | "club" | "colour" | "continent";
const WHAT: Record<KeyKind, string> = { nation: "nation", comp: "competition", award: "award", club: "club", colour: "colour", continent: "continent" };
const low = (s: string) => String(s ?? "").trim().toLowerCase();
const SETS = Object.fromEntries(Object.entries(KEY_NAMES).map(([k, v]) => [k, new Set(v.map(low))])) as Record<KeyKind, Set<string>>;

/** the game looks this long name up */
export function isKeyName(kind: KeyKind, name: string): boolean { return SETS[kind]?.has(low(name)) ?? false; }

/** the error for a rename the game would not survive, or null */
export function renameProblem(kind: KeyKind, oldName: string, newName: string): string | null {
  if (low(oldName) === low(newName)) return null;
  if (isKeyName(kind, oldName)) return `"${String(oldName).trim()}" is a ${WHAT[kind]} name the game looks for at every start - renaming it stops the game ("Unable to find the ... index")`;
  if (isKeyName(kind, newName)) return `"${String(newName).trim()}" is a name the game uses to find one of its own ${WHAT[kind]}s - another ${WHAT[kind]} cannot take it`;
  return null;
}
export function assertRename(kind: KeyKind, oldName: string, newName: string) { const p = renameProblem(kind, oldName, newName); if (p) throw new CMError(p); }

/** fewest clubs a division must have (0: any number) */
export function minClubs(divisionName: string): number { return DIVISION_MIN_CLUBS[String(divisionName ?? "").trim()] ?? 0; }

export function divisionCounts(db: Database): Map<number, number> {
  const m = new Map<number, number>();
  for (let c = 0; c < db.nDom; c++) { const d = db.cbuf.readInt32LE(c * S.CLUB_SIZE + S.C_DIV); if (d >= 0) m.set(d, (m.get(d) ?? 0) + 1); }
  return m;
}
/** the error when a club leaves division `from` for `to`, or null. `counts` are the counts before the move. */
export function divisionMoveProblem(db: Database, club: number, from: number, to: number, counts = divisionCounts(db)): string | null {
  if (from === to) return null;
  if (from >= 0) {
    const name = db.comps[from] ?? "", min = minClubs(name), now = counts.get(from) ?? 0;
    if (min && now <= min) return `${name} must keep at least ${min} clubs (the game cannot start a new game with fewer) - it has ${now}, so ${db.clubNames[club]} cannot leave it on its own. Use "Swap division" with a club of the other division`;
  }
  if (to >= 0 && db.comps[to] === "American Major League") return `the game knows only its own 12 clubs in the American Major League - ${db.clubNames[club]} cannot be put there`;
  return null;
}

export interface NameSources { nation: string[]; comp: string[]; club: string[]; award: string[]; colour: string[]; continent: string[] }
/** keys that no record holds (the game would stop at its start) and divisions below their fixed count */
export function gameRuleProblems(db: Database, have: NameSources): { missing: string[]; short: string[] } {
  const sets = Object.fromEntries(Object.entries(have).map(([k, v]) => [k, new Set((v as string[]).map(low))])) as Record<KeyKind, Set<string>>;
  const missing: string[] = [];
  for (const [kind, names] of KEY_SLOTS as [KeyKind, string[]][]) {
    if (!have[kind]?.length) continue;                       // file not there: nothing to say
    if (!names.some(n => sets[kind].has(low(n)))) missing.push(`${WHAT[kind]} "${names.join('" or "')}"`);
  }
  const counts = divisionCounts(db), short: string[] = [];
  db.comps.forEach((name, id) => { const min = minClubs(name), n = counts.get(id) ?? 0; if (min && n < min) short.push(`${name}: ${n} clubs, the game needs ${min}`); });
  return { missing, short };
}
