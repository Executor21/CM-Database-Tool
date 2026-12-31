// CM Database Tool 3 UI (plain TypeScript, no framework). Every visible text is T("greek", "english").
interface CM {
  pickFolder(title: string, def?: string): Promise<string | null>;
  pickOpen(title: string, filters: { name: string; extensions: string[] }[]): Promise<string | null>;
  pickSave(title: string, def: string, filters: { name: string; extensions: string[] }[]): Promise<string | null>;
  cancel(): Promise<void>;
  show(p: string): Promise<void>;
  onDrop(fn: (p: string) => void): void;
  call(fn: string, ...args: unknown[]): Promise<{ ok: boolean; result?: any; error?: string }>;
  open(p: string): Promise<string>;
  url(u: string): Promise<unknown>;
  onProgress(fn: (p: { stage: string; done: number; total: number }) => void): void;
  version(): Promise<string>;
  menuState(st: { lang: string; theme: string; steps: boolean }): void;
  onMenu(fn: (action: string) => void): void;
  onAsk(fn: (q: { id: number; type: string; buttons: string[]; defaultId: number; cancelId: number; message: string; detail: string }) => void): void;
  answer(id: number, r: number): void;
}
declare const cm: CM;
import { KEY_NAMES } from "../cm0102-core/db/gamekeys";
import { CLUB_FIELD, EXTRA_HOW, FIELD, GUIDE, NO_DB, TASKS } from "./guide";
// names the game looks up at every start (cm0102.exe set_key_ids): these must keep their long name
const KEY_SET: Record<string, Set<string>> = Object.fromEntries(Object.entries(KEY_NAMES).map(([k, v]) => [k, new Set(v.map(x => x.toLowerCase()))]));
const isKey = (kind: string, name: string) => !!KEY_SET[kind]?.has(String(name ?? "").trim().toLowerCase());
function lockName(w: HTMLElement, kind: string, name: string): HTMLElement {
  if (!isKey(kind, name)) return w;
  const i = w.querySelector("input") as HTMLInputElement | null; if (i) i.disabled = true;
  w.classList.add("locked");
  const lab = w.querySelector("span"); if (lab) lab.textContent += " 🔒";
  w.title = T("Το παιχνίδι ψάχνει αυτό το όνομα σε κάθε εκκίνηση· αν αλλάξει, σταματά με σφάλμα «Unable to find the ... index». Γι' αυτό είναι κλειδωμένο.",
    "The game looks for this name at every start; if it changes, the game stops with \"Unable to find the ... index\". So it is locked.");
  return w;
}
const KEY_NOTE = () => h("div", { class: "small" }, T("🔒 Κλειδωμένο όνομα: το παιχνίδι το ψάχνει με αυτό το όνομα σε κάθε εκκίνηση. Το σύντομο όνομα και ο κωδικός αλλάζουν κανονικά.", "🔒 Locked name: the game looks it up by this name at every start. The short name and the code can be changed."));

// two clubs exchange divisions: the way to promote / relegate when the leagues take a fixed number of clubs
function swapRow(c: any): HTMLElement {
  let other = "";
  const go = async () => {
    if (!other.trim()) return;
    if (!(await ask(T(`Ο ${c.row.long_name} και ο ${other} θα αλλάξουν κατηγορία μεταξύ τους. Συνέχεια;`, `${c.row.long_name} and ${other} will exchange divisions. Go on?`)))) return;
    try {
      const r = await core("edClubSwapDivision", T("Αποθήκευση και επαλήθευση…", "Saving and verifying…"), state.dir, c.club_id, other);
      if (!r.ok) { clubState.errors = r.errors; render(); return; }
      logged("club", `${r.a.club} → ${r.a.division}, ${r.b.club} → ${r.b.division} (swap)`, r.backup);
      toast(T("Έγινε η ανταλλαγή. Αντίγραφο: ", "Swapped. Backup: ") + r.backup);
      await openClub(c.club_id); clubSearch(true);
    } catch (e: any) { clubState.errors = [e.message]; render(); }
  };
  return h("div", { class: "row swap" }, h("span", { class: "small" }, T("⇄ Ανταλλαγή κατηγορίας με:", "⇄ Swap division with:")),
    combo("", state.lookups!.clubs, T("σύλλογος άλλης κατηγορίας", "a club of another division"), v => { other = v; }, "grow", true),
    h("button", { class: "btn small", onclick: go }, T("Ανταλλαγή", "Swap")),
    h("span", { class: "small", title: T("Πολλές λίγκες παίρνουν σταθερό αριθμό ομάδων (π.χ. Premier 20). Αν μια ομάδα φύγει μόνη της, η λίγκα μένει με λιγότερες και το νέο παιχνίδι σταματά με σφάλμα. Η ανταλλαγή κρατά τους αριθμούς ίδιους.", "Many leagues take a fixed number of clubs (e.g. Premier 20). If one club leaves on its own the league is short and a new game stops with an error. A swap keeps the numbers.") }, "ⓘ"));
}


type Attrs = Record<string, any>;
function h(tag: string, attrs: Attrs = {}, ...kids: (Node | string | null | undefined | false)[]): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "checked" || k === "disabled" || k === "value") (e as any)[k] = v; else e.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) e.append(kid as any);
  return e;
}
const $ = (id: string) => document.getElementById(id)!;
/** long lists that open whole with a scroll bar (longlist.js) */
interface LongList { show(i: number): void; element(i: number): HTMLElement | null; refresh(): void }
declare function longList(body: HTMLElement, o: { total: number; row: (i: number) => HTMLElement; scroller?: HTMLElement; key?: string; sig?: unknown; current?: number; onMount?: () => void }): LongList;
declare function longListReset(key: string): void;
declare function longListDraw(): void;
/** the rows of a table body (or the items of a list), all of them, drawn as they come into view */
function longRows<X>(tag: "tbody" | "ul" | "div", attrs: Attrs, items: X[], row: (x: X, i: number) => HTMLElement, key?: string, sig?: unknown): HTMLElement {
  const b = h(tag, attrs); longList(b, { total: items.length, row: i => row(items[i], i), key, sig }); return b;
}

// ---------------------------------------------------------------- language / theme
type Lang = "el" | "en";
let lang: Lang = (localStorage.getItem("cm.lang") as Lang) || "en";
const T = (el: string, en: string) => (lang === "el" ? el : en);
const num = (n: number) => n.toLocaleString(lang === "el" ? "el" : "en");
function setLang(l: Lang) { lang = l; localStorage.setItem("cm.lang", l); document.documentElement.lang = l; render(); syncMenu(); }
function syncMenu() { try { cm.menuState({ lang, theme, steps: showSteps }); } catch { /* older preload */ } }
let theme: "dark" | "light" = localStorage.getItem("cm.theme") === "light" ? "light" : "dark";
function applyTheme() { document.documentElement.dataset.theme = theme; }
function setTheme(t: "dark" | "light") { theme = t; localStorage.setItem("cm.theme", t); applyTheme(); render(); syncMenu(); }
applyTheme();
let appVersion = "";

const ICON: Record<string, string> = {
  export: '<path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  import: '<path d="M12 15V3"/><path d="M7 10l5 5 5-5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  blank: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12v6M9 15h6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  tools: '<path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.5 2.5-2.2-.5-.5-2.2z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><circle cx="12" cy="17" r=".6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  compare: '<path d="M6 3v18M18 3v18"/><path d="M6 8h12M6 16h12"/>',
  template: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 10v10"/>',
  club: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  check: '<path d="M9 12l2 2 4-4"/><rect x="4" y="4" width="16" height="16" rx="3"/>',
  more: '<path d="M3 20h18M5 20V10l7-5 7 5v10M9 20v-5h6v5"/>',
  backup: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  player: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  staff: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-.5A5.5 5.5 0 0 1 8 14h2a5.5 5.5 0 0 1 5.5 5.5v.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 4 5v1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".6"/>',
};
const icon = (n: string) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.innerHTML = ICON[n]; return s as unknown as HTMLElement; };

// ---------------------------------------------------------------- busy overlay, toast, calls
const STAGES: Record<string, [string, string]> = {
  apply: ["Εφαρμογή αλλαγών", "Applying changes"], save: ["Αποθήκευση αρχείων βάσης", "Saving database files"],
  verify: ["Επαλήθευση από το δίσκο", "Verifying from disk"], load: ["Φόρτωση βάσης", "Loading the database"], check: ["Έλεγχος βάσης", "Checking the database"],
  collect: ["Προετοιμασία δεδομένων", "Preparing data"], read: ["Ανάγνωση αρχείου", "Reading the file"], plan: ["Έλεγχος γραμμών", "Checking rows"],
  complete: ["Συμπλήρωση από το CM 01/02", "Completing from CM 01/02"], copy: ["Αντιγραφή αρχείων του παιχνιδιού", "Copying the files of the game"], adapt: ["Προσαρμογή στο CM 01/02", "Adapting to CM 01/02"],
  write: ["Εγγραφή αρχείου", "Writing the file"], roster: ["Ενημέρωση ρόστερ συλλόγων", "Updating club rosters"],
};
function busy(on: boolean, text = T("Επεξεργασία…", "Working…")) { $("busy").classList.toggle("hidden", !on); $("busyText").textContent = text; $("barWrap").classList.add("hidden"); $("busyDetail").textContent = ""; $("busyStop").classList.add("hidden"); }
/** jobs that can be stopped: a Cancel button under the bar. What they changed goes back to how it was */
const CANCELS = new Set(["dbSolve", "wholeGame", "adaptSolve", "dbProblems"]);
function showStop() { const b = $("busyStop") as HTMLButtonElement; b.textContent = T("Ακύρωση", "Cancel"); b.disabled = false; b.classList.remove("hidden"); b.onclick = () => { b.disabled = true; b.textContent = T("Σταματά…", "Stopping…"); void cm.cancel(); }; }
function onProgress(p: { stage: string; done: number; total: number }) {
  const s = STAGES[p.stage]; const label = s ? T(s[0], s[1]) : p.stage;
  $("barWrap").classList.remove("hidden");
  const fill = $("barFill");
  if (p.total > 0) { const pct = Math.round((p.done / p.total) * 100); fill.classList.remove("indet"); fill.style.width = pct + "%"; $("busyDetail").textContent = `${label}: ${pct}%`; }
  else { fill.classList.add("indet"); fill.style.width = "40%"; $("busyDetail").textContent = label + "…"; }
}
let toastTimer: any;
function toast(msg: string, action?: { label: string; fn: () => void }) {
  const t = $("toast"); t.textContent = msg + " ";
  if (action) t.append(h("a", { href: "#", onclick: (e: Event) => { e.preventDefault(); action.fn(); } }, action.label));
  t.classList.remove("hidden"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add("hidden"), 9000);
}
async function core(fn: string, text: string | null, ...args: unknown[]): Promise<any> {
  if (text !== null) { busy(true, text); if (CANCELS.has(fn)) showStop(); }
  try { const r = await cm.call(fn, ...args); if (!r.ok) throw new Error(r.error === "CANCELLED" ? T("Ακυρώθηκε. Η βάση είναι όπως ήταν.", "Cancelled. The database is as it was.") : r.error); return r.result; }
  finally { if (text !== null) busy(false); }
}
function copyText(text: string) {
  const done = () => toast(T("Αντιγράφηκε στο πρόχειρο.", "Copied to the clipboard."));
  const fallback = () => { const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select(); try { document.execCommand("copy"); done(); } catch { /* ignore */ } ta.remove(); };
  try { navigator.clipboard.writeText(text).then(done, fallback); } catch { fallback(); }
}
const reportHead = () => `CM Database Tool ${appVersion}` + (state.info ? ` | ${state.info.layout === "v2" ? "V2" : "V1"} | ${state.dir}` : "");
const copyBtn = (get: () => string) => h("button", { class: "btn small", onclick: () => copyText(reportHead() + "\n" + get()) }, T("Αντιγραφή σφάλματος", "Copy error"));
const errBox = (m: string) => h("div", { class: "msg bad" }, "⚠ " + m, " ", copyBtn(() => m));
function dirOf(p: string) { const i = Math.max(p.lastIndexOf("\\"), p.lastIndexOf("/")); return i > 0 ? p.slice(0, i) : ""; }
function inLastDir(name: string) { if (!state.lastDir) return name; return state.lastDir + (state.lastDir.includes("\\") ? "\\" : "/") + name; }
/** the page of a screen that needs a database, while none is open */
function viewNoDb(m: HTMLElement) {
  const name = NAV().flatMap(([, items]) => items).find(([id]) => id === state.tab)?.[1] ?? "";
  m.append(h("div", { class: "row ed-head" }, h("h1", { class: "grow" }, name)), guideBox(state.tab), chooseCard());
}
/** choose the database: the first step of everything */
function chooseCard(): HTMLElement {
  const last = localStorage.getItem("cm.dir") ?? "";
  return h("div", { class: "card choose" }, h("div", { class: "big" }, T("Πρώτα άνοιξε μια βάση", "First Open A Database")),
    h("p", {}, T("Η βάση είναι ο φάκελος «Data» μέσα στον φάκελο του παιχνιδιού (αυτός που έχει το index.dat).", "The database is the “Data” folder inside the game's folder (the one that has index.dat).")),
    h("div", { class: "row" }, h("button", { class: "btn primary big", onclick: () => pickDb() }, T("Επιλογή φακέλου…", "Choose folder…")),
      last ? h("button", { class: "btn", title: last, onclick: () => openDb(last) }, T("Άνοιγμα της τελευταίας", "Open the last one")) : ""),
    last ? h("div", { class: "small" }, T("Τελευταία: ", "Last: ") + last) : "",
    h("p", { class: "small" }, T("Το άνοιγμα δεν αλλάζει τίποτα. Μπορείς και να σύρεις τον φάκελο πάνω στο παράθυρο.", "Opening it changes nothing. You can also drag the folder onto the window.")));
}
// ---------------------------------------------------------------- the steps of each page
let showSteps = localStorage.getItem("cm.steps") !== "0";
function setSteps(on: boolean) { showSteps = on; localStorage.setItem("cm.steps", on ? "1" : "0"); render(); syncMenu(); }
/** what the page is for, in one line, and its steps (they can be hidden, on every page at once) */
function guideBox(tab: string): HTMLElement | string {
  const g = GUIDE[tab]; if (!g) return "";
  return h("div", { class: "guide" }, h("div", { class: "row" }, h("span", { class: "grow what" }, T(...g.what)),
      h("button", { class: "linkbtn", onclick: () => setSteps(!showSteps) }, showSteps ? T("Απόκρυψη οδηγιών", "Hide tips") : T("Εμφάνιση οδηγιών", "Show tips")),
      h("button", { class: "linkbtn", onclick: () => go("help") }, T("Περισσότερα (F1)", "More (F1)"))),
    showSteps ? h("ol", { class: "steps" }, ...g.steps.map(x => h("li", {}, T(...x)))) : "");
}
/** a part that few people need, closed until it is opened; it stays as it was left */
const openFolds = new Set<string>();
function fold(key: string, title: string, ...kids: (HTMLElement | string | false | null | undefined)[]): HTMLElement {
  return h("details", { class: "fold", open: openFolds.has(key) ? "" : undefined, ontoggle: (e: any) => { e.target.open ? openFolds.add(key) : openFolds.delete(key); longListDraw(); } }, h("summary", {}, title), ...kids);
}
/** the line that says what a field means: any label with data-hint fills the .hintbar of its panel */
function hintBar(): HTMLElement { return h("div", { class: "hintbar" }, T("Βάλε το ποντίκι πάνω σε ένα πεδίο για να δεις τι σημαίνει.", "Point at a field to see what it means.")); }
function showHint(e: Event) {
  const f = (e.target as HTMLElement).closest?.("[data-hint]") as HTMLElement | null, bar = f?.closest(".ed-panel")?.querySelector(".hintbar");
  if (f && bar) bar.replaceChildren(h("b", {}, (f.querySelector("span")?.textContent ?? "") + ": "), f.dataset.hint!);
}
document.addEventListener("mouseover", showHint); document.addEventListener("focusin", showHint);

/** text box with its own scrollable suggestion list */
function combo(value: string, items: string[], placeholder: string, onSet: (v: string) => void, cls = "", clearable = false): HTMLElement {
  const input = h("input", { type: "text", value, placeholder, autocomplete: "off", class: "combo-in " + cls }) as HTMLInputElement;
  const menu = h("div", { class: "combo-menu", hidden: "" }) as HTMLElement;
  let act = -1, shown: string[] = [], typed = false, list: LongList | null = null;
  const close = () => { menu.hidden = true; act = -1; typed = false; };
  const pick = (v: string) => { input.value = v; onSet(v); close(); };
  // the whole list when it opens (at the value it has now); what is typed makes it shorter
  const paint = () => {
    const q = typed ? input.value.trim().toLowerCase() : "", now = input.value.trim().toLowerCase();
    const starts = q ? items.filter(x => x.toLowerCase().startsWith(q)) : items, inside = q ? items.filter(x => !x.toLowerCase().startsWith(q) && x.toLowerCase().includes(q)) : [];
    shown = [...starts, ...inside];
    const at = typed || !now ? -1 : shown.findIndex(x => x.toLowerCase() === now);
    menu.hidden = false; menu.scrollTop = 0; menu.style.minWidth = "";
    const r = input.getBoundingClientRect(), below = window.innerHeight - r.bottom - 12, above = r.top - 12, up = below < 220 && above > below;
    menu.classList.toggle("up", up); menu.style.maxHeight = Math.max(120, Math.min(280, up ? above : below)) + "px";
    if (!shown.length) { list = null; menu.replaceChildren(h("div", { class: "combo-none" }, T("Δεν βρέθηκε κάτι", "Nothing found"))); return; }
    const body = h("div", {}); menu.replaceChildren(body);
    list = longList(body, { total: shown.length, scroller: menu, current: at,
      row: i => { const x = shown[i], d = h("div", { class: "combo-item" + (i === act ? " act" : "") + (i === at ? " now" : "") }, x || "\u00a0"); d.addEventListener("mousedown", ev => { ev.preventDefault(); pick(x); }); return d; },
      onMount: () => { menu.style.minWidth = Math.min(420, menu.offsetWidth) + "px"; } });
    list.refresh();
  };
  const move = (step: number) => {
    if (menu.hidden) { paint(); return; }
    if (!list) return;
    let from = act;
    if (from < 0 && !typed) { const now = input.value.trim().toLowerCase(); from = now ? shown.findIndex(x => x.toLowerCase() === now) : -1; }
    list.element(act)?.classList.remove("act");
    act = Math.max(0, Math.min(shown.length - 1, from + step)); list.show(act);
    list.element(act)?.classList.add("act");
  };
  input.addEventListener("input", () => { act = -1; typed = true; onSet(input.value); paint(); });
  input.addEventListener("focus", paint);
  input.addEventListener("click", () => { if (menu.hidden) paint(); });
  input.addEventListener("blur", close);
  input.addEventListener("keydown", (ev: KeyboardEvent) => {
    if (ev.key === "ArrowDown") { ev.preventDefault(); move(1); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); move(-1); }
    else if (ev.key === "PageDown" && !menu.hidden) { ev.preventDefault(); move(10); }
    else if (ev.key === "PageUp" && !menu.hidden) { ev.preventDefault(); move(-10); }
    else if (ev.key === "Enter" && act >= 0 && shown[act] !== undefined) { ev.preventDefault(); pick(shown[act]); }
    else if (ev.key === "Escape") close();
  });
  const x = clearable ? h("button", { class: "clearx", title: T("Καθαρισμός", "Clear"), "aria-label": T("Καθαρισμός", "Clear"), onmousedown: (ev: Event) => { ev.preventDefault(); input.value = ""; onSet(""); if (!menu.hidden) paint(); } }, "✕") : null;
  return h("div", { class: "combo" + (clearable ? " has-x" : "") }, input, menu, x);
}
/** in-page yes/no box; the native confirm() leaves inputs dead on Windows until the window is minimised and restored */
function ask(msg: string, yes = T("Ναι", "Yes"), no = T("Όχι", "No")): Promise<boolean> {
  return new Promise(res => {
    const done = (v: boolean) => { box.remove(); res(v); };
    const box = h("div", { class: "askwrap" }, h("div", { class: "askbox card" }, h("div", { class: "askmsg" }, msg),
      h("div", { class: "row" }, h("span", { class: "grow" }), no ? h("button", { class: "btn", onclick: () => done(false) }, no) : "", h("button", { class: "btn primary", id: "askyes", onclick: () => done(true) }, yes))));
    box.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Escape") done(false); });
    document.body.append(box);
    (document.getElementById("askyes") as HTMLElement).focus();
  });
}
/** in-page box with any buttons (the main process asks through it instead of a Windows message box); resolves with the button index */
function askChoice(msg: string, detail: string, buttons: string[], defaultId = 0, cancelId = 0, kind = "question"): Promise<number> {
  return new Promise(res => {
    document.querySelector(".askwrap.main-ask")?.remove();
    const done = (v: number) => { box.remove(); res(v); };
    const btns = buttons.map((b, i) => h("button", { class: "btn" + (i === defaultId ? " primary" : "") + (kind === "warning" && i !== defaultId ? " danger" : ""), onclick: () => done(i) }, b));
    const box = h("div", { class: "askwrap main-ask" }, h("div", { class: "askbox card" },
      h("div", { class: "row" }, h("span", { class: "askicon " + kind }, kind === "warning" ? "!" : "?"), h("div", { class: "askmsg grow" }, msg)),
      detail ? h("div", { class: "askdetail small" }, detail) : "",
      h("div", { class: "row" }, h("span", { class: "grow" }), ...btns)));
    box.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Escape") done(cancelId); });
    document.body.append(box);
    (btns[defaultId] as HTMLElement | undefined)?.focus();
  });
}
function twoStep(label: string, sure: string, fn: () => void, cls = "btn danger"): HTMLElement {
  const b = h("button", { class: cls }, label);
  let armed = false;
  b.addEventListener("click", () => { if (!armed) { armed = true; b.textContent = sure; setTimeout(() => { armed = false; b.textContent = label; }, 5000); } else fn(); });
  return b;
}

const TOOLS_STATE = { repair: null as any, backups: null as any, restore: null as any, dupKind: "players", dup: null as any, cmpDir: "", cmpKind: "players", cmp: null as any, cmpSel: {} as Record<string, boolean>, cmpFilter: "", cmpRes: null as any, keepRes: false, tplRes: null as any, keepN: 5, pruneRes: null as any, cmpFix: true, cmpAllNew: false, cmpAllChanged: false, cmpStatus: "", dupDel: {} as Record<number, boolean>, delRes: null as any, simKind: "players", simTol: 1, simDist: 1, simNation: true, simSyn: "", sim: null as any, simDel: {} as Record<number, boolean>, simRes: null as any, idx: null as any, qKind: "players", q: null as any };
// ---------------------------------------------------------------- state
type Kind = "players" | "nonplayers";
interface HistLine { year: string; club: string; loan: boolean; apps: string; goals: string; warnings?: string[] }
interface Draft { kind: Kind; fields: Record<string, string> }
const state = {
  tab: "db" as "db" | "players" | "nonplayers" | "clubs" | "world" | "more" | "loans" | "export" | "import" | "templates" | "check" | "dups" | "compare" | "backups" | "blank" | "adapt" | "help" | "about",
  dir: "",   // no database until one is chosen (the last folder is only where the folder dialog starts)
  info: null as any,
  lookups: null as null | { nations: string[]; clubs: string[]; jobs: Record<number, string>; meta: { player: any[]; nonplayer: any[]; staff: any[] } },
  list: {
    players: { q: "", f: {} as any, sort: "name", desc: false, res: null as any, sel: new Set<number>() },
    nonplayers: { q: "", f: {} as any, sort: "name", desc: false, res: null as any, sel: new Set<number>() },
  },
  cur: null as any,                  // the person open in the editor panel (edGet result) or null
  creating: null as Kind | null,     // a new person is being filled in
  ptab: "main",
  pending: new Map<number, Draft>(), // unsaved field changes per staff id
  histEdit: new Map<number, HistLine[]>(), // unsaved career histories per staff id
  newDraft: {} as Record<string, string>,
  errors: [] as string[],
  nameIdx: [] as { kind: string; index: number; file: number; used?: number }[],
  orphans: { players: 0, nonplayers: 0 },
  // export / import / blank / tools (from CM Database Tool 2.x)
  exportKind: "players", exportFmt: "xlsx",
  importKind: "players", importFile: "", onlyProblems: true, mode: "", advOpen: false,
  opt: { allowCreate: false, matchByName: false, deriveFromValue: false, autoFix: true, skipInvalid: false, ignoreStaffId: false, fallbackNation: "", defaultDob: "", oldMode: "missing", contractYears: 0, addSimilar: false, oldClubs: false } as any,
  report: null as any, previewKey: "", annotated: null as any,
  skipRows: null as number[] | null, aliases: {} as Record<string, string>, dupTicks: {} as Record<number, boolean>,
  exportNation: "", exportClub: "", pureStaff: false, lastDir: "",
  exportDir: "", exportInfo: null as any, exportLk: null as any,   // export from another database without opening it
  hist: { file: "", kind: "" as string, mode: "add", skip: false, correct: false, rep: null as any, plan: null as any, err: "", key: "", done: "" },
  tools: TOOLS_STATE,
  adapt: { oldOf: "", old: 0, whole: null as any, wholeErr: "", wholeOut: "", src: "", game: localStorage.getItem("cm.adaptGame") || "", out: "", plan: null as any, off: {} as Record<string, boolean>, fix: true, full: true, text: true, move: true, exe: localStorage.getItem("cm.adaptExe") || "", hide: true, keepNames: false, playOld: true, offShort: false, place: {} as Record<string, boolean>, lgOff: {} as Record<string, boolean>, glOff: {} as Record<string, boolean>, res: null as any, err: "" },
  blank: { src: "", dst: "", eraseStaff: true, keepPlayers: false, eraseHistory: false, result: null as any },
};
const SETTINGS_KEYS = ["exportKind", "exportFmt", "importKind", "mode", "onlyProblems", "lastDir", "opt"] as const;
function saveSettings() { try { const o: any = {}; for (const k of SETTINGS_KEYS) o[k] = (state as any)[k]; localStorage.setItem("cm.settings", JSON.stringify(o)); } catch { /* ignore */ } }
try { const sv = JSON.parse(localStorage.getItem("cm.settings") || "{}"); for (const k of SETTINGS_KEYS) if (k in sv) (state as any)[k] = k === "opt" ? { ...(state as any).opt, ...sv[k] } : sv[k]; } catch { /* ignore */ }
if ((state.exportKind as string) === "competitions") state.exportKind = "club_competitions";   // the list of 7.6 and before is two kinds now
const ALL_ROWS = Number.MAX_SAFE_INTEGER;   // the lists come whole; the screen draws the rows in view
const dirtyCount = () => [...state.pending.values()].reduce((a, d) => a + Object.keys(d.fields).length, 0) + state.histEdit.size;
window.addEventListener("beforeunload", e => { if (dirtyCount() > 0) { e.preventDefault(); e.returnValue = ""; } });

// ---------------------------------------------------------------- field labels
const L: Record<string, [string, string]> = {
  first_name: ["Όνομα", "First name"], second_name: ["Επώνυμο", "Second name"], common_name: ["Κοινό όνομα", "Common name"],
  dob: ["Ημ. γέννησης", "Date of birth"], nation1: ["Εθνικότητα", "Nationality"], nation2: ["2η εθνικότητα", "2nd nationality"],
  club: ["Σύλλογος", "Club"], club_job: ["Θέση στον σύλλογο", "Job at club"], contract_start: ["Ένταξη στον σύλλογο", "Joined club"], contract_end: ["Λήξη συμβολαίου", "Contract ends"],
  value: ["Αξία (£)", "Value (£)"], wage: ["Μισθός (£/εβδ.)", "Wage (£/week)"], caps: ["Συμμετοχές εθνικής", "Int. caps"], goals: ["Γκολ εθνικής", "Int. goals"],
  ca: ["Τρέχουσα ικανότητα (CA)", "Current ability (CA)"], pa: ["Δυνατότητα (PA)", "Potential ability (PA)"], home_rep: ["Φήμη στη χώρα", "Home reputation"],
  current_rep: ["Τρέχουσα φήμη", "Current reputation"], world_rep: ["Παγκόσμια φήμη", "World reputation"], squad_number: ["Νούμερο φανέλας", "Squad number"],
};
const NICE: Record<string, string> = { importantmatches: "Important matches", injuryproneness: "Injury proneness", naturalfitness: "Natural fitness", leftfoot: "Left foot", rightfoot: "Right foot",
  longshots: "Long shots", oneonones: "One on ones", freekicks: "Free kicks", offtheball: "Off the ball", throwins: "Throw ins", workrate: "Work rate", teamwork: "Teamwork",
  judgingplayer: "Judging players", judgingpotential: "Judging potential", tacticalknowledge: "Tactical knowledge", manhandling: "Man handling", goalkeepers: "Goalkeepers" };
const label = (k: string) => NICE[k] ? NICE[k] : (L[k] ? T(L[k][0], L[k][1]) : k.replace(/_/g, " ").replace(/^./, c => c.toUpperCase()));
const BASE_FIELDS = ["first_name", "second_name", "common_name", "dob", "nation1", "nation2", "club", "club_job", "contract_start", "contract_end", "value", "wage", "caps", "goals"];
const POS_FIELDS = ["gk", "sw", "d", "dm", "wb", "m", "am", "st", "right", "left", "centre", "fr"];
const POS_LABEL: Record<string, string> = { gk: "GK", sw: "SW", d: "D", dm: "DM", wb: "WB", m: "M", am: "AM", st: "ST", right: T("Δεξιά", "Right"), left: T("Αριστερά", "Left"), centre: T("Κέντρο", "Centre"), fr: T("Ελεύθερος ρόλος", "Free role") };
const dmy = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? `${m[3]}/${m[2]}/${m[1]}` : v; };
const DATE_FIELDS = new Set(["dob", "contract_start", "contract_end"]);

// ---------------------------------------------------------------- navigation
type NavItem = [typeof state.tab, string, string];
const MORE_TOOLS = ["templates", "compare", "blank", "adapt"];   // under "More Tools", closed until it is needed
let moreOpen = localStorage.getItem("cm.more") === "1";
const NAV = (): [string, NavItem[]][] => [
  ["", [["db", T("Αρχική", "Home"), "home"]]],
  [T("Επεξεργασία", "Edit"), [["players", T("Παίκτες", "Players"), "player"], ["nonplayers", T("Staff", "Staff"), "staff"], ["clubs", T("Σύλλογοι", "Clubs"), "club"], ["loans", T("Δανεισμοί & μεταγραφές", "Loans & Transfers"), "swap"],
    ["world", T("Έθνη & διοργανώσεις", "Nations & Competitions"), "globe"], ["more", T("Γήπεδα & βραβεία", "Stadiums, Awards, Etc."), "more"]]],
  [T("Έλεγχος και διόρθωση", "Check And Fix"), [["check", T("Έλεγχος βάσης", "Check Database"), "check"], ["dups", T("Διπλά & παρόμοια", "Duplicates & Similar"), "copy"], ["backups", T("Αντίγραφα & ιστορικό", "Backups & Log"), "backup"]]],
  ["Excel", [["export", T("Εξαγωγή", "Export"), "export"], ["import", T("Εισαγωγή", "Import"), "import"]]],
  [T("Περισσότερα εργαλεία", "More Tools"), [["adapt", T("Προσαρμογή στο CM0102", "Adapt To CM0102"), "tools"], ["compare", T("Σύγκριση βάσεων", "Compare Databases"), "compare"], ["blank", T("Κενή βάση", "Blank Database"), "blank"], ["templates", T("Πρότυπα XLSX", "XLSX Templates"), "template"]]],
  ["", [["help", T("Οδηγίες", "Guide"), "help"], ["about", T("Σχετικά", "About"), "info"]]],
];
let helpFrom = "";   // the page that F1 was pressed on: its steps are open in the guide
function go(tab: typeof state.tab) {
  if (tab === state.tab) return;
  if (tab === "help") helpFrom = state.tab;
  state.tab = tab; state.cur = null; state.ptab = "main"; state.creating = null; state.errors = [];
  render(); loadTab(tab);
}
/** reads what a screen shows, when it is not there yet */
function loadTab(tab: typeof state.tab) {
  if ((tab === "players" || tab === "nonplayers") && state.info && !state.list[tab].res) search(tab, true);
  if (tab === "clubs" && state.info && (!clubState.res || clubState.ver !== dataVer)) void refreshClubScreen();
  if (tab === "world" && state.info) worldLoad();
  if (tab === "more" && state.info) moreLoad();
  if (tab === "backups" && state.info) backupsLoad();
  if (tab === "loans" && state.info) loansLoad();
  if (tab === "dups" && state.info && !dupSrc.groups && dupState.sub === "exact") loadDups();
}
function renderNav() {
  const nav = $("nav"); nav.replaceChildren();
  const btn = ([id, lab, ic]: NavItem) => h("button", { class: state.tab === id ? "active" : "", onclick: () => go(id) }, icon(ic), lab);
  for (const [group, items] of NAV()) {
    if (items.some(([id]) => MORE_TOOLS.includes(id))) {
      const open = moreOpen || MORE_TOOLS.includes(state.tab);
      nav.append(h("button", { class: "navgroup navfold", onclick: () => { moreOpen = !open; localStorage.setItem("cm.more", moreOpen ? "1" : "0"); if (!moreOpen && MORE_TOOLS.includes(state.tab)) go("db"); else renderNav(); } }, (open ? "▾ " : "▸ ") + group));
      if (open) nav.append(...items.map(btn));
      continue;
    }
    nav.append(group ? h("div", { class: "navgroup" }, group) : h("div", { class: "navgap" }), ...items.map(btn));
    if (items[0][0] === "db" && state.info) nav.append(h("button", { class: "undo-btn", disabled: !undoInfo, title: undoInfo ? T(`Αναίρεση: ${undoInfo.summary}`, `Undo: ${undoInfo.summary}`) : T("Δεν υπάρχει αλλαγή για αναίρεση.", "There is no change to undo."), onclick: doUndo }, icon("undo"), T("Αναίρεση τελευταίας", "Undo last change")));
  }
  nav.append(h("div", { class: "langs" },
    h("button", { class: "lg" + (theme === "dark" ? " on" : ""), onclick: () => setTheme("dark") }, T("Σκούρο", "Dark")), h("button", { class: "lg" + (theme === "light" ? " on" : ""), onclick: () => setTheme("light") }, T("Ανοιχτό", "Light"))),
  h("div", { class: "langs" },
    h("button", { class: "lg" + (lang === "el" ? " on" : ""), onclick: () => setLang("el") }, "Ελληνικά"), h("button", { class: "lg" + (lang === "en" ? " on" : ""), onclick: () => setLang("en") }, "English")));
  const f = $("sideDb"); f.replaceChildren();
  if (state.info) f.append(h("b", { title: state.dir }, state.dir), `${num(state.info.players)} ${T("παίκτες", "players")} · ${num(state.info.nonPlayers)} staff`);
  else f.append(T("Δεν έχει επιλεγεί βάση", "No database selected"));
}
let drawnTab = "";
function render() {
  saveSettings(); renderNav();
  const m = $("main"), y = drawnTab === state.tab ? m.scrollTop : 0; drawnTab = state.tab; m.replaceChildren();
  const view = state.info || NO_DB.has(state.tab) ? ({ db: viewDb, players: viewPeople, nonplayers: viewPeople, clubs: viewClubs, world: viewWorld, more: viewMore, loans: viewLoans, export: viewExport, import: viewImport, templates: viewTemplates, check: viewCheck, dups: viewDupsScreen, compare: viewCompare, blank: viewBlank, adapt: viewAdapt, help: viewHelp, backups: viewBackups, about: viewAbout } as Record<string, (m: HTMLElement) => void>)[state.tab] : viewNoDb;
  view(m);
  if (view !== viewNoDb) m.firstElementChild?.after(guideBox(state.tab));
  refreshSaveBar();
  m.scrollTop = 0; longListDraw(); if (y) m.scrollTop = y;   // a list that grew or a box that was ticked: the page stays where it was
}

/** after people were added, deleted or merged: staff numbers may have moved, so every list and selection that holds them is dropped */
function resetAfterPeopleChange() {
  peopleIdx = null; nameCache.clear(); histSel = { sid: -1, set: new Set(), last: -1 }; state.cur = null; dupState.groups = null;
  for (const k of ["players", "nonplayers"] as Kind[]) { state.list[k].res = null; state.list[k].sel.clear(); }
  for (const g of [dupSrc, simSrc]) { g.groups = null; g.sel.clear(); g.last = -1; }
  Object.assign(loansState, { data: null, edit: null, errors: [], now: null }); loansState.sel.clear();
  Object.assign(state.tools, { dup: null, dupDel: {}, sim: null, simDel: {}, cmp: null, cmpSel: {}, idx: null, q: null });
}
/** another database (or the same one read again): nothing of the old one stays on any screen */
function resetForDb() {
  resetEdits(); resetAfterPeopleChange(); dataVer++; stadiumLk = null;
  for (const k of ["players", "nonplayers", "clubs"]) longListReset(k);
  Object.assign(clubState, { ver: -1, res: null, cur: null, draft: {}, divisions: [], errors: [] });
  Object.assign(kitState, { cid: -1, data: null, draft: {}, stadium: "" });
  Object.assign(worldState, { nations: [], comps: { club: [], nation: [] }, cur: null, draft: {}, hist: null, teams: [], errors: [] });
  Object.assign(moreState, { weather: [], list: [], cur: null, draft: {}, hist: null, errors: [] });
  checkState.res = null; checkState.pick = {}; checkState.ways = {}; checkState.notes = []; checkState.open.clear(); bkState.list = []; bkState.log = [];
  Object.assign(state.tools, { repair: null, backups: null, restore: null, delRes: null, simRes: null, cmpRes: null, keepRes: false, pruneRes: null, tbl: null, tblSel: new Set<string>(), tblMsg: null });
  state.skipRows = null; state.dupTicks = {};
}
/** unsaved changes belong to staff numbers: nothing may renumber the people under them */
function savedFirst(): boolean { if (!dirtyCount()) return true; toast(T("Αποθήκευσε ή ακύρωσε πρώτα τις αλλαγές.", "Save or discard your changes first.")); return false; }
// ---------------------------------------------------------------- undo
let undoInfo: { id: string; when: string; action: string; summary: string } | null = null;
async function refreshUndo() { try { undoInfo = state.dir ? await core("edUndoInfo", null, state.dir) : null; } catch { undoInfo = null; } renderNav(); }
async function doUndo() {
  if (!undoInfo) return;
  if (dirtyCount() && !(await ask(T("Υπάρχουν αλλαγές που δεν σώθηκαν· θα χαθούν. Συνέχεια;", "There are unsaved changes; they will be lost. Go on?")))) return;
  const when = new Date(undoInfo.when).toLocaleString(lang === "el" ? "el-GR" : "en-GB");
  if (!(await ask(T(`Αναίρεση της αλλαγής της ${when}:\n${undoInfo.summary.slice(0, 400)}\n\nΤα αρχεία γυρίζουν όπως ήταν πριν από αυτή. Η τωρινή κατάσταση κρατιέται σε αντίγραφο.`,
    `Undo the change of ${when}:\n${undoInfo.summary.slice(0, 400)}\n\nThe files go back to how they were before it. The current state is kept in a backup.`), T("Αναίρεση", "Undo"), T("Άκυρο", "Cancel")))) return;
  try {
    const r = await core("edUndo", T("Αναίρεση…", "Undoing…"), state.dir, undoInfo.id); resetEdits();
    toast(T(`Αναιρέθηκε: ${r.undone.summary.slice(0, 120)}`, `Undone: ${r.undone.summary.slice(0, 120)}`));
    await openDb(state.dir);
  } catch (e: any) { toast(e.message); await refreshUndo(); }
}

// ---------------------------------------------------------------- loans and future transfers (player_setup.cfg)
const loansState = { data: null as any, onlyBad: false, onlyStop: false, sel: new Set<number>(), edit: null as any, errors: [] as string[], now: null as any, year: 2001 };
async function loansLoad() { try { loansState.year = await core("startYearOf", null, state.dir); loansState.data = await core("edSetupList", T("Ανάγνωση player_setup.cfg…", "Reading player_setup.cfg…"), state.dir); } catch (e: any) { toast(e.message); } render(); }
const idOf = (label: string) => { const m = /\(id (\d+)\)\s*$/.exec(label); return m ? Number(m[1]) : NaN; };
function viewLoans(m: HTMLElement) {
  m.append(h("div", { class: "row ed-head" }, h("h1", { class: "grow" }, T("Δανεισμοί & μεταγραφές", "Loans & transfers"))));
  if (loansState.now?.open) m.append(transferNowCard());
  const d = loansState.data;
  if (!d) { m.append(h("div", { class: "small" }, T("Φόρτωση…", "Loading…"))); return; }
  if (!d.exists) m.append(h("div", { class: "msg warn" }, T("Δεν υπάρχει player_setup.cfg σε αυτόν τον φάκελο· θα δημιουργηθεί με την πρώτη γραμμή.", "There is no player_setup.cfg in this folder; it is created with the first line.")));
  const items: any[] = d.items, sel = loansState.sel;
  const bad = items.filter(i => i.problems.length), stops = items.filter(i => i.problems.some((p: any) => p.level === "stop"));
  const shown = loansState.onlyStop ? stops : loansState.onlyBad ? bad : items;
  m.append(h("div", { class: "row" },
    h("button", { class: "btn primary", title: T("Αλλάζει σύλλογο από την αρχή του παιχνιδιού", "Changes club from the start of the game"), onclick: () => { loansState.now ??= { person: "", club: "", end: `30/06/${loansState.year + 3}`, open: false }; loansState.now.open = true; loansState.edit = null; render(); } }, T("⇄ Μεταγραφή τώρα", "⇄ Transfer now")),
    h("button", { class: "btn", onclick: () => { if (loansState.now) loansState.now.open = false; loansState.edit = { line: null, kind: "loan", person: "", to: "", start: `01/07/${loansState.year}`, end: `30/06/${loansState.year + 1}` }; loansState.errors = []; render(); } }, T("+ Δανεισμός", "+ Loan")),
    h("button", { class: "btn", onclick: () => { if (loansState.now) loansState.now.open = false; loansState.edit = { line: null, kind: "future", person: "", to: "", start: `01/01/${loansState.year + 1}`, fee: "-1", wages: "-1", years: "3" }; loansState.errors = []; render(); } }, T("+ Μελλοντική μεταγραφή", "+ Future transfer")),
    h("span", { class: "grow" }),
    h("label", { class: "small" }, h("input", { type: "checkbox", checked: loansState.onlyBad, onchange: (e: any) => { loansState.onlyBad = e.target.checked; render(); } }), T(` μόνο με πρόβλημα (${bad.length})`, ` only with a problem (${bad.length})`)),
    h("label", { class: "small" }, h("input", { type: "checkbox", checked: loansState.onlyStop, onchange: (e: any) => { loansState.onlyStop = e.target.checked; render(); } }), T(` μόνο όσες σταματούν το παιχνίδι (${stops.length})`, ` only those that stop the game (${stops.length})`)),
    Object.keys(d.others).length ? h("span", { class: "small", title: T("Άλλες γραμμές του player_setup.cfg (τραυματισμοί, αποχωρήσεις από εθνική κ.ά.). Μένουν όπως είναι.", "Other lines of player_setup.cfg (injuries, retirements from national teams and so on). They stay as they are.") }, T("Άλλες γραμμές: ", "Other lines: ") + num(Object.values(d.others as Record<string, number>).reduce((a, b) => a + b, 0))) : ""));
  if (stops.length) m.append(h("div", { class: "msg bad" }, T(`⛔ ${stops.length} γραμμές σταματούν το παιχνίδι. Διόρθωσέ τες ή σβήσ' τες.`, `⛔ ${stops.length} lines stop the game. Fix or delete them.`)));
  if (loansState.edit) m.append(setupForm());
  m.append(h("div", { class: "selbar" }, h("span", { class: "small" }, T("Επιλογή:", "Select:")),
    h("button", { class: "btn small", onclick: () => { shown.forEach(i => sel.add(i.line)); render(); } }, T("όλες", "all")),
    h("button", { class: "btn small", onclick: () => { sel.clear(); stops.forEach(i => sel.add(i.line)); render(); } }, T("όσες σταματούν το παιχνίδι", "those that stop the game")),
    sel.size ? h("button", { class: "btn small", onclick: () => { sel.clear(); render(); } }, T("καμία", "none")) : "",
    h("span", { class: "sep" }),
    sel.size ? twoStep(T(`Διαγραφή ${sel.size}`, `Delete ${sel.size}`), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), () => saveSetup([...sel].map(line => ({ line, input: null })), `Deleted ${sel.size} lines of player_setup.cfg`), "btn small danger") : h("span", { class: "small" }, T(`${items.length} γραμμές`, `${items.length} lines`))));
  const row = (it: any) => {
    const lv = it.problems.some((p: any) => p.level === "stop") ? "stop" : it.problems.length ? "warn" : "ok";
    return h("tr", { class: sel.has(it.line) ? "hsel" : "" },
      h("td", { class: "c" }, h("input", { type: "checkbox", checked: sel.has(it.line), onchange: (e: any) => { e.target.checked ? sel.add(it.line) : sel.delete(it.line); render(); } })),
      h("td", {}, it.kind === "loan" ? T("Δανεισμός", "Loan") : T("Μεταγραφή", "Transfer")),
      h("td", {}, h("b", {}, [it.common, `${it.first} ${it.last}`.trim()].filter(Boolean).join(" / ")), it.staff_id !== null ? h("div", { class: "small" }, `→ ${it.person} (id ${it.staff_id})`) : ""),
      h("td", {}, it.club || h("span", { class: "small" }, T("(κανένας)", "(none)"))), h("td", {}, it.to),
      h("td", { class: "small" }, it.kind === "loan" ? `${it.start} – ${it.end}` : `${it.start} · ${it.fee === "-1" ? T("τίμημα: παιχνίδι", "fee: game") : "£" + num(Number(it.fee))} · ${it.years} ${T("χρ.", "yrs")}`),
      h("td", {}, lv === "ok" ? h("span", { class: "chip ok" }, "✔") : h("div", {}, ...it.problems.map((p: any) => h("div", { class: "small " + (p.level === "stop" ? "bad-t" : "warn-t") }, (p.level === "stop" ? "⛔ " : "⚠ ") + p.text)))),
      h("td", {}, h("button", { class: "btn small", title: T("Αλλαγή", "Edit"), onclick: () => {
        loansState.edit = { line: it.line, kind: it.kind, person: it.staff_id !== null ? `${it.person} (id ${it.staff_id})` : "", to: it.to, start: it.start, end: it.end, fee: it.fee, wages: it.wages, years: it.years };
        loansState.errors = []; render(); window.scrollTo(0, 0);
      } }, "✎")));
  };
  m.append(h("div", { class: "card" }, h("div", { class: "tbl" }, h("table", { class: "loans" },
    h("thead", {}, h("tr", {}, ...["", T("Τύπος", "Type"), T("Παίκτης", "Player"), T("Από", "From"), T("Προς", "To"), T("Ημερομηνίες", "Dates"), T("Κατάσταση", "Status"), ""].map(x => h("th", {}, x)))),
    h("tbody", {}, ...shown.map(row))))));
}
function setupForm(): HTMLElement {
  const e = loansState.edit, loan = e.kind === "loan";
  const fld = (k: string, l: string, ph = "") => h("label", { class: "fld" }, h("span", {}, l), h("input", { type: "text", value: e[k] ?? "", placeholder: ph, oninput: (ev: any) => { e[k] = ev.target.value; } }));
  const personBox = h("div", {});
  people().then(list => { personBox.replaceChildren(combo(e.person, list, T("όνομα παίκτη…", "player name…"), v => { e.person = v; }, "", true)); });
  const save = (giveCommon = false) => {
    const staff_id = idOf(e.person);
    if (!Number.isInteger(staff_id)) { loansState.errors = [T("Διάλεξε παίκτη από τη λίστα.", "Choose a player from the list.")]; render(); return; }
    const input: any = { kind: e.kind, staff_id, to: e.to, start: e.start, giveCommon };
    if (loan) input.end = e.end; else Object.assign(input, { fee: e.fee, wages: e.wages, years: e.years });
    saveSetup([{ line: e.line, input }], `${e.line === null ? "Added" : "Changed"} ${loan ? "loan" : "future transfer"}: ${e.person} → ${e.to}`);
  };
  return h("div", { class: "card" },
    h("div", { class: "ed-name" }, e.line === null ? (loan ? T("Νέος δανεισμός", "New loan") : T("Νέα μελλοντική μεταγραφή", "New future transfer")) : T(`Αλλαγή γραμμής ${e.line + 1}`, `Edit line ${e.line + 1}`)),
    loansState.errors.length ? h("div", { class: "msg bad" }, ...loansState.errors.map(x => h("div", {}, x)),
      loansState.errors.some(x => /give him his full name as common name/.test(x))
        ? h("div", { class: "row" }, h("span", { class: "small grow" }, T("Ο παίκτης παίρνει ως Common name το πλήρες όνομά του: στο παιχνίδι φαίνεται ακριβώς ίδιος, και η γραμμή βρίσκει μόνο αυτόν.", "The player gets his full name as Common name: the game shows him exactly as before, and the line finds only him.")),
            h("button", { class: "btn primary", onclick: () => save(true) }, T("Δώσ' του κοινό όνομα και αποθήκευσε", "Give him a common name and save")))
        : "") : "",
    h("div", { class: "fgrid" },
      h("label", { class: "fld" }, h("span", {}, T("Παίκτης", "Player")), personBox),
      h("label", { class: "fld" }, h("span", {}, loan ? T("Δανεισμός στον", "Loaned to") : T("Νέος σύλλογος", "New club")), combo(e.to, state.lookups!.clubs, T("σύλλογος…", "club…"), v => { e.to = v; }, "", true)),
      fld("start", loan ? T("Από (ΗΗ/ΜΜ/ΕΕΕΕ)", "From (DD/MM/YYYY)") : T("Ημερομηνία μεταγραφής", "Transfer date"), "DD/MM/YYYY"),
      ...(loan ? [fld("end", T("Έως (ΗΗ/ΜΜ/ΕΕΕΕ)", "Until (DD/MM/YYYY)"), "DD/MM/YYYY")]
        : [fld("fee", T("Τίμημα £ (-1 = το αποφασίζει το παιχνίδι)", "Fee £ (-1 = the game decides)")), fld("wages", T("Μισθός £/εβδ. (-1 = παιχνίδι)", "Wages £/week (-1 = game)")), fld("years", T("Χρόνια συμβολαίου (1–10)", "Contract years (1–10)"))])),
    h("div", { class: "small" }, loan
      ? T(`Το παιχνίδι υπογράφει τον δανεισμό μόνο αν η ημερομηνία έναρξης του νέου παιχνιδιού (14/07/${loansState.year}) είναι μέσα στο διάστημα. Χρονιές 1980–${loansState.year + 9}. Ο σημερινός σύλλογος του παίκτη γράφεται αυτόματα, για να βρει το παιχνίδι τον σωστό.`,
        `The game signs the loan only if the start day of a new game (14/07/${loansState.year}) is inside the period. Years 1980–${loansState.year + 9}. The player's current club is written automatically so the game finds the right person.`)
      : T(`Η μεταγραφή γίνεται μέσα στο παιχνίδι την ημερομηνία που βάζεις (μετά τις 14/07/${loansState.year}, έως το ${loansState.year + 9}).`, `The transfer happens in the game on the date you give (after 14/07/${loansState.year}, up to ${loansState.year + 9}).`)),
    h("div", { class: "row" }, h("span", { class: "grow" }), h("button", { class: "btn", onclick: () => { loansState.edit = null; render(); } }, T("Άκυρο", "Cancel")), h("button", { class: "btn primary", onclick: () => save() }, T("Αποθήκευση", "Save"))));
}
async function saveSetup(changes: any[], summary: string) {
  try {
    const r = await core("edSetupSave", T("Αποθήκευση player_setup.cfg…", "Saving player_setup.cfg…"), state.dir, changes);
    if (!r.ok) { loansState.errors = r.errors; render(); return; }
    logged("setup", summary, r.backup);
    toast(T("Αποθηκεύτηκε. Αντίγραφο: ", "Saved. Backup: ") + r.backup);
    loansState.edit = null; loansState.errors = []; loansState.sel.clear();
    await loansLoad();
  } catch (e: any) { loansState.errors = [e.message]; render(); }
}
/** a transfer that happens now, in the database: new club and contract, with the club's place check */
function transferNowCard(): HTMLElement {
  const t = loansState.now;
  const personBox = h("div", {});
  people().then(list => { personBox.replaceChildren(combo(t.person, list, T("όνομα…", "name…"), v => { t.person = v; }, "", true)); });
  const go2 = async () => {
    const sid = idOf(t.person);
    if (!Number.isInteger(sid)) { toast(T("Διάλεξε άτομο από τη λίστα.", "Choose a person from the list.")); return; }
    try {
      const p = await core("edGet", null, state.dir, sid);
      const kind = p.isPlayer ? "players" : "nonplayers";
      const fields: Record<string, string> = { club: t.club.trim() || "none", contract_start: `01/07/${loansState.year}` };
      if (t.club.trim()) fields.contract_end = t.end;
      const r = await core("edSave", T("Μεταγραφή και επαλήθευση…", "Transferring and verifying…"), state.dir, { edits: [{ staff_id: sid, kind, fields }], history: [] });
      if (!r.ok) { const place = r.errors.find((x: string) => /no free place: \{/.test(x)); if (place) placeError(place); else toast(r.errors.join(" · ")); return; }
      logged("transfer", `${p.name}: ${p.base.club || "free"} → ${t.club || "free agent"}${t.club ? `, contract until ${t.end}` : ""}`, r.backups);
      toast(T(`Έγινε: ${p.name} → ${t.club || "ελεύθερος"}`, `Done: ${p.name} → ${t.club || "free agent"}`));
      t.person = ""; state.info = await core("dbInfo", null, state.dir); for (const k of ["players", "nonplayers"] as Kind[]) state.list[k].res = null; clubState.res = null;
      await loansLoad();
    } catch (e: any) { placeError(e.message) ?? toast(e.message); }
  };
  return h("div", { class: "card" }, h("div", { class: "ed-name" }, T("⇄ Μεταγραφή τώρα", "⇄ Transfer now")),
    h("div", { class: "fgrid" }, h("label", { class: "fld" }, h("span", {}, T("Άτομο", "Person")), personBox),
      h("label", { class: "fld" }, h("span", {}, T("Νέος σύλλογος (άδειο = ελεύθερος)", "New club (empty = free agent)")), combo(t.club, state.lookups!.clubs, T("σύλλογος…", "club…"), v => { t.club = v; }, "", true)),
      h("label", { class: "fld" }, h("span", {}, T("Λήξη συμβολαίου", "Contract until")), h("input", { type: "text", value: t.end, placeholder: "DD/MM/YYYY", oninput: (e: any) => { t.end = e.target.value; } }))),
    h("div", { class: "small" }, T("Αλλάζει τον σύλλογο στη βάση από την αρχή του παιχνιδιού, με τον έλεγχο ελεύθερων θέσεων. Η δουλειά του ατόμου μένει ίδια.", "Changes the club in the database from the start of the game, with the free-place check. The person's job stays the same.")),
    h("div", { class: "row" }, h("span", { class: "grow" }), h("button", { class: "btn", onclick: () => { t.open = false; render(); } }, T("Κλείσιμο", "Close")), h("button", { class: "btn primary", onclick: go2 }, T("Μεταγραφή", "Transfer"))));
}

// ---------------------------------------------------------------- database tab
async function openDb(dir: string) {
  if (dirtyCount() && !(await ask(T("Υπάρχουν αλλαγές που δεν σώθηκαν. Να χαθούν;", "There are unsaved changes. Discard them?")))) return;
  try {
    busy(true, T("Άνοιγμα βάσης…", "Opening the database…"));   // stays until all of it is read, so no page is drawn half
    const info = await core("dbInfo", null, dir);
    const club = dir === state.dir ? clubState.cur?.club_id : undefined;   // read again: the open club stays open
    resetForDb();
    state.info = null; state.dir = dir; localStorage.setItem("cm.dir", dir); state.report = null; state.annotated = null; if (!state.blank.src) state.blank.src = dir;
    state.lookups = await core("edLookups", null, dir);
    state.nameIdx = await core("edNameIndexCheck", null, dir);
    state.orphans = await core("edOrphans", null, dir);
    undoInfo = await core("edUndoInfo", null, dir).catch(() => null);
    if (club !== undefined) clubState.cur = await core("edClubGet", null, dir, club).catch(() => null);
    state.info = info;
  } catch (e: any) { state.info = null; toast(T("Η βάση δεν φορτώθηκε: ", "The database could not be loaded: ") + e.message); }
  finally { busy(false); }
  render(); loadTab(state.tab);
}
function resetEdits() { state.pending.clear(); state.histEdit.clear(); state.cur = null; state.creating = null; state.errors = []; state.newDraft = {}; }
function stat(n: number | string, l: string, cls = "") { return h("div", { class: "stat " + cls }, h("div", { class: "n" }, typeof n === "number" ? num(n) : n), h("div", { class: "l" }, l)); }
/** a card of the Start page: opens its page, after the choice of a database when it needs one */
async function startTask(id: string) {
  const tab = (id === "ready" ? "check" : id) as typeof state.tab;
  if (!state.info && !NO_DB.has(tab)) { await pickDb(); if (!state.info) return; }
  if (id === "ready") void readyCheck(); else go(tab);
}
function plain(x: string): string { return norm2(x).replace(/ς/g, "σ"); }   // no accents, one sigma: what the search boxes compare
let taskQuery = "";
/** the question, its search box and the cards, one for each job */
function taskCards(title = true): HTMLElement[] {
  const cards = h("div"), q = h("input", { type: "text", value: taskQuery, placeholder: T("Ψάξε: μισθός, γήπεδο, Excel…", "Search: wage, stadium, Excel…"),
    oninput: (e: any) => { taskQuery = e.target.value; show(); }, onkeydown: (e: any) => { if (e.key === "Enter") (cards.querySelector(".task") as HTMLElement | null)?.click(); } });
  const show = () => {
    const words = plain(taskQuery).split(/\s+/).filter(Boolean);
    const groups = TASKS.map(([g, items]) => [g, items.filter(([, t, l, find]) => { const k = plain([...t, ...l, find].join(" ")); return words.every(w => k.includes(w)); })] as const).filter(([, x]) => x.length);
    cards.replaceChildren(...groups.map(([group, items]) => h("section", {}, h("h3", { class: "taskgroup" }, T(...group)),
      h("div", { class: "grid tiles tasks" }, ...items.map(([id, name, line]) => h("button", { class: "tile task", onclick: () => startTask(id) },
        icon(NAV().flatMap(([, x]) => x).find(([t]) => t === (id === "ready" ? "check" : id))![2]), h("div", {}, h("div", { class: "t" }, T(...name)), h("div", { class: "d" }, T(...line)))))))),
      groups.length ? "" : h("p", { class: "small" }, T("Δεν ταιριάζει τίποτα. Όλα υπάρχουν και στο μενού.", "Nothing matches. Everything is in the menu too.")));
  };
  show();
  return [h("div", { class: "row askrow" }, title ? h("h2", {}, T("Τι Θέλεις Να Κάνεις;", "What Do You Want To Do?")) : "", q), cards];
}
function viewDb(m: HTMLElement) {
  const i = state.info;
  m.append(h("h1", {}, i ? T("Αρχική", "Home") : T("Καλώς ήρθες στο CM Database Tool", "Welcome to CM Database Tool")));
  if (!i) { m.append(chooseCard(), ...taskCards()); return; }
  m.append(h("div", { class: "card dbcard" }, h("div", { class: "row" },
    h("div", { class: "grow" }, h("b", {}, T("Ανοιχτή βάση: ", "Open database: ")), h("span", { class: "dbpath" }, state.dir),
      h("div", { class: "small" }, [`${num(i.players)} ${T("παίκτες", "players")}`, `${num(i.nonPlayers)} staff`, `${num(i.clubs)} ${T("σύλλογοι", "clubs")}`, `${num(i.nations)} ${T("έθνη", "nations")}`, `${T("μορφή", "format")} ${i.layout === "v2" ? "V2" : "V1"}`].join(" · "))),
    h("button", { class: "btn", onclick: () => openDb(state.dir) }, T("Επαναφόρτωση", "Reload")),
    h("button", { class: "btn", onclick: () => pickDb() }, T("Άλλη βάση…", "Another database…")))));
  if (state.nameIdx.length) m.append(h("div", { class: "msg warn" },
    T(`⚠ Υπάρχουν ονόματα που το παιχνίδι δεν βλέπει (το index.dat μετράει λιγότερα από όσα έχουν τα αρχεία ονομάτων) και τα χρησιμοποιούν ${state.nameIdx.reduce((n, x) => n + (x.used ?? 0), 0)} άτομα. Αυτά δεν εμφανίζονται σωστά στο παιχνίδι. `,
      `⚠ Some names are not seen by the game (index.dat counts fewer than the name files hold) and ${state.nameIdx.reduce((n, x) => n + (x.used ?? 0), 0)} people use them. They do not show up right in the game. `),
    h("button", { class: "btn small primary", onclick: async () => {
      try { const r = await core("edRepairNameIndex", T("Διόρθωση…", "Repairing…"), state.dir); toast(T("Διορθώθηκε. Αντίγραφο: ", "Repaired. Backup: ") + r.backup); state.nameIdx = await core("edNameIndexCheck", null, state.dir); render(); }
      catch (e: any) { toast(e.message); } } }, T("Διόρθωση τώρα", "Repair now"))));
  // player / staff records that belong to nobody: harmless, in nearly every community database (9-18 records); shown only under Check database
  if (i.interrupted) m.append(h("div", { class: "msg bad" }, T(`⚠ Μια προηγούμενη εγγραφή διακόπηκε. Επανέφερε το αντίγραφο ${i.interrupted.backup} από το «Αντίγραφα & ιστορικό» πριν κάνεις αλλαγές.`, `⚠ An earlier write was interrupted. Restore the backup ${i.interrupted.backup} in “Backups & log” before editing.`)));
  else if (i.problems.length) m.append(h("div", { class: "msg bad" }, T("Προβλήματα στα αρχεία:", "Problems in the files:"), h("ul", { class: "errs" }, ...i.problems.map((p: string) => h("li", {}, p)))));
  m.append(...taskCards(), h("p", { class: "small" }, T("Τίποτα δεν γράφεται πριν πατήσεις «Αποθήκευση». Πριν από κάθε αποθήκευση κρατιέται αντίγραφο στον φάκελο cm0102db_backup, και το «Αναίρεση τελευταίας» στο πλάι σε γυρίζει πίσω. Οι αλλαγές φαίνονται όταν ξεκινήσεις νέο παιχνίδι, όχι σε παιχνίδι που έχεις ήδη σώσει.",
    "Nothing is written before you press “Save”. Before every save a copy is kept in the cm0102db_backup folder, and “Undo Last Change” at the side takes you back. The changes show when you start a new game, not in a game you have already saved.")));
}

// ---------------------------------------------------------------- list
function filterArgs(kind: Kind): any {
  const f: any = {};
  for (const [k, v] of Object.entries(state.list[kind].f)) if (k !== "conds" && v !== "" && v !== undefined && v !== null) f[k] = ["minAge", "maxAge", "minCa", "minPa", "job"].includes(k) ? Number(v) : v;
  const conds = (state.list[kind].f.conds ?? []).filter((c: any) => String(c.value).trim() !== "");
  if (conds.length) f.conds = conds;
  return f;
}
/** one "field op value" line of the advanced search */
function condRow(kind: Kind, c: any, i: number): HTMLElement {
  const m = state.lookups!.meta, L = state.list[kind];
  const names = kind === "players" ? ["ca", "pa", "home_rep", "current_rep", "world_rep", ...POS_FIELDS, ...playerAttrNames(m.player)] : ["ca", "pa", "home_rep", "current_rep", "world_rep", ...staffAttrNames(m.nonplayer)];
  const all = [...names, ...hiddenNames(m.staff), "value", "wage", "caps", "goals"];
  return h("div", { class: "row condrow" }, h("span", { class: "small" }, T("και", "and")),
    h("select", { onchange: (e: any) => { c.field = e.target.value; liveSearch(kind, 0); } }, ...all.map(k => h("option", { value: k, selected: c.field === k ? "" : undefined }, POS_LABEL[k] ?? label(k)))),
    h("select", { onchange: (e: any) => { c.op = e.target.value; liveSearch(kind, 0); } }, ...[">=", "<=", "=", "!="].map(o => h("option", { value: o, selected: c.op === o ? "" : undefined }, o === ">=" ? "≥" : o === "<=" ? "≤" : o === "!=" ? "≠" : "="))),
    h("input", { type: "number", class: "num", value: c.value, oninput: (e: any) => { c.value = e.target.value; liveSearch(kind, 500); } }),
    h("button", { class: "btn small", title: T("Αφαίρεση", "Remove"), onclick: () => { L.f.conds.splice(i, 1); render(); liveSearch(kind, 0); } }, "✕"));
}
let moreFilters = false;
let lastClick: { kind: Kind; idx: number } | null = null;
async function selectAllResults(kind: Kind) {
  const L = state.list[kind];
  try { const ids: number[] = await core("edListIds", T("Επιλογή όλων…", "Selecting all…"), state.dir, kind, L.q, filterArgs(kind)); for (const id of ids) L.sel.add(id); }
  catch (e: any) { toast(e.message); }
  render();
}
let searchSeq = 0, searchTimer: any = null;
/** searches as you type: waits a moment after the last key, shows only the newest result and redraws only the list */
function liveSearch(kind: Kind, delay = 300) {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => search(kind, true, true), delay);
}
/** fromTop: another question (filter, order), so the list starts from its top; otherwise the scroll bar stays */
async function search(kind: Kind, fromTop: boolean, quiet = false) {
  const L = state.list[kind];
  const f = filterArgs(kind), seq = ++searchSeq;
  const ind = document.getElementById("searching"); if (ind) ind.hidden = false;
  let res: any;
  try { res = await core("edList", quiet ? null : T("Αναζήτηση…", "Searching…"), state.dir, kind, L.q, f, L.sort, L.desc, 0, ALL_ROWS); }
  catch (e: any) { res = { error: e.message }; }
  if (seq !== searchSeq) return;   // an older search finishing late
  L.res = res; lastClick = null;
  if (fromTop) longListReset(kind);
  if (quiet) refreshList(kind); else render();
}
function refreshList(kind: Kind) {
  const old = document.getElementById("listpane");
  if (old && state.tab === kind) old.replaceWith(listPane(kind)); else render();
}
function viewPeople(m: HTMLElement) {
  const kind = state.tab as Kind, L = state.list[kind], pl = kind === "players";
  m.append(h("div", { class: "row ed-head" },
    h("h1", { class: "grow" }, pl ? T("Παίκτες", "Players") : T("Staff", "Staff")),
    saveBar()));
  // filters
  const lk = state.lookups!;
  const setF = (k: string, list: string[]) => (v: string) => { L.f[k] = v; if (v === "" || list.includes(v)) liveSearch(kind, 0); };
  const extra = ["minAge", "maxAge", "minCa", "minPa"].filter(k => L.f[k]).length + (L.f.conds ?? []).length + ((L.f.nationWhich ?? "any") === "any" ? 0 : 1);
  const whichNation = h("select", { title: T("Ποια εθνικότητα κοιτάζει το φίλτρο έθνους", "Which nationality the nation filter looks at"), onchange: (e: any) => { L.f.nationWhich = e.target.value; if (L.f.nation) liveSearch(kind, 0); } },
        ...[["any", T("1η ή 2η εθνικότητα", "1st or 2nd nationality")], ["first", T("μόνο 1η εθνικότητα", "1st nationality only")], ["second", T("μόνο 2η εθνικότητα", "2nd nationality only")]].map(([v, l]) => h("option", { value: v, selected: (L.f.nationWhich ?? "any") === v ? "" : undefined }, l)));
  const numIn = (k: string, ph: string) => h("input", { type: "number", class: "num", placeholder: ph, value: L.f[k] ?? "", oninput: (e: any) => { L.f[k] = e.target.value; liveSearch(kind, 500); } });
  m.append(h("div", { class: "card ed-filters" },
    h("div", { class: "row" },
      h("div", { class: "combo has-x grow" },
        h("input", { type: "text", id: "q", value: L.q, placeholder: T("Όνομα, σύλλογος, έθνος ή staff_id… (ψάχνει όσο γράφεις)", "Name, club, nation or staff_id… (searches as you type)"), oninput: (e: any) => { L.q = e.target.value; liveSearch(kind); }, onkeydown: (e: any) => { if (e.key === "Enter") { clearTimeout(searchTimer); search(kind, true, true); } } }),
        h("button", { class: "clearx", title: T("Καθαρισμός", "Clear"), onclick: () => { L.q = ""; ($("q") as HTMLInputElement).value = ""; search(kind, true, true); } }, "✕")),
      h("button", { class: "btn", onclick: () => startCreate(kind) }, pl ? T("+ Νέος παίκτης", "+ New player") : T("+ Νέο staff", "+ New staff"))),
    h("div", { class: "row ed-frow" },
      combo(L.f.nation ?? "", lk.nations, T("Έθνος", "Nation"), setF("nation", lk.nations), "f-combo", true),
      combo(L.f.club ?? "", lk.clubs, T("Σύλλογος", "Club"), setF("club", lk.clubs), "f-combo", true),
      pl ? h("select", { onchange: (e: any) => { L.f.position = e.target.value; liveSearch(kind, 0); } }, h("option", { value: "" }, T("Θέση: όλες", "Position: any")), ...["GK", "SW", "D", "DM", "WB", "M", "AM", "ST"].map(p => h("option", { value: p, selected: L.f.position === p ? "" : undefined }, p)))
        : h("select", { onchange: (e: any) => { L.f.job = e.target.value; liveSearch(kind, 0); } }, h("option", { value: "" }, T("Θέση εργασίας: όλες", "Job: any")), ...Object.entries(lk.jobs).filter(([j]) => !["11"].includes(j)).map(([j, n]) => h("option", { value: j, selected: String(L.f.job) === j ? "" : undefined }, n))),
      h("button", { class: "btn small", onclick: () => { moreFilters = !moreFilters; render(); } }, (moreFilters ? "▾ " : "▸ ") + T("Περισσότερα φίλτρα", "More filters") + (extra ? ` (${extra})` : "")),
      h("button", { class: "btn small", onclick: () => { L.f = {}; L.q = ""; render(); search(kind, true, true); } }, T("Καθαρισμός όλων", "Clear all"))),
    ...(!moreFilters ? [] : [h("div", { class: "row ed-frow" }, whichNation,
      h("span", { class: "small" }, T("Ηλικία", "Age")), numIn("minAge", T("από", "from")), numIn("maxAge", T("έως", "to")),
      numIn("minCa", "CA ≥"), numIn("minPa", "PA ≥"),
      h("button", { class: "btn small", onclick: () => { (L.f.conds ??= []).push({ field: pl ? "finishing" : "coaching", op: ">=", value: "" }); render(); } }, T("+ Χαρακτηριστικό", "+ Attribute"))),
      ...(L.f.conds ?? []).map((c: any, i: number) => condRow(kind, c, i))])));
  const wrap = h("div", { class: "ed-split" });
  m.append(wrap);
  wrap.append(listPane(kind), h("div", { class: "ed-panel card", id: "panel" }, panelContent()));
}
function listPane(kind: Kind): HTMLElement {
  const L = state.list[kind], r = L.res, pane = h("div", { class: "ed-list card", id: "listpane" });
  if (!r) { pane.append(h("div", { class: "small" }, T("Φόρτωση…", "Loading…"))); return pane; }
  if (r.error) { pane.append(h("div", { class: "msg bad" }, r.error)); return pane; }
  const pl = kind === "players";
  const cols: [string, string][] = pl
    ? [["name", T("Όνομα", "Name")], ["club", T("Σύλλογος", "Club")], ["nation", T("Έθνος", "Nation")], ["position", T("Θέση", "Pos")], ["age", T("Ηλικία", "Age")], ["ca", "CA"], ["pa", "PA"], ["value", T("Αξία", "Value")]]
    : [["name", T("Όνομα", "Name")], ["club", T("Σύλλογος", "Club")], ["job", T("Θέση", "Job")], ["nation", T("Έθνος", "Nation")], ["age", T("Ηλικία", "Age")], ["ca", "CA"]];
  const sortBy = (k: string) => { if (k === "position" || k === "job") return; if (L.sort === k) L.desc = !L.desc; else { L.sort = k; L.desc = ["ca", "pa", "value"].includes(k); } search(kind, true); };
  const ids: number[] = r.rows.map((x: any) => x.staff_id);
  const allOn = ids.length > 0 && ids.every(id => L.sel.has(id));
  const headCk = h("input", { type: "checkbox", title: T("Όλα τα αποτελέσματα", "All results"), checked: allOn,
    onclick: () => { for (const id of ids) allOn ? L.sel.delete(id) : L.sel.add(id); render(); } });
  const head = h("tr", {}, h("th", { class: "ck" }, headCk), ...cols.map(([k, l]) => h("th", { class: k === "position" || k === "job" ? "" : "sortable", onclick: () => sortBy(k) }, l + (L.sort === k ? (L.desc ? " ▾" : " ▴") : ""))));
  const body = longRows("tbody", {}, r.rows, (row: any, idx) => {
    const sel = state.cur && state.cur.staff_id === row.staff_id;
    const ck = h("input", { type: "checkbox", checked: L.sel.has(row.staff_id), onclick: (e: MouseEvent) => {
      e.stopPropagation();
      const on = (e.target as HTMLInputElement).checked;
      if (e.shiftKey && lastClick && lastClick.kind === kind) {   // shift+click: the whole range from the last box clicked
        const [a, b] = [Math.min(lastClick.idx, idx), Math.max(lastClick.idx, idx)];
        for (let i = a; i <= b; i++) on ? L.sel.add(ids[i]) : L.sel.delete(ids[i]);
        lastClick = { kind, idx }; render(); return;
      }
      on ? L.sel.add(row.staff_id) : L.sel.delete(row.staff_id);
      lastClick = { kind, idx }; renderDelBar(kind);
    } });
    const tr = h("tr", { class: "click" + (sel ? " hl" : "") + (state.pending.has(row.staff_id) || state.histEdit.has(row.staff_id) ? " dirty" : ""), onclick: () => openPerson(row.staff_id) },
      h("td", { class: "ck" }, ck), ...cols.map(([k]) => h("td", { class: ["ca", "pa", "value", "age"].includes(k) ? "r" : "" }, k === "value" ? (row.value ? "£" + num(row.value) : "") : String(row[k] ?? ""))));
    return tr;
  }, kind);
  pane.append(
    h("div", { class: "row" }, h("b", {}, T(`${num(r.total)} αποτελέσματα`, `${num(r.total)} results`)), h("span", { class: "small", id: "searching", hidden: "" }, T("αναζήτηση…", "searching…")), h("span", { class: "grow" })),
    h("div", { id: "delbar", class: "selbar" }),
    h("div", { class: "tbl ed-tbl" }, h("table", {}, h("thead", {}, head), body)));
  setTimeout(() => renderDelBar(kind));
  return pane;
}
function renderDelBar(kind: Kind) {
  const bar = document.getElementById("delbar"); if (!bar) return;
  const L = state.list[kind], sel = L.sel, total = L.res?.total ?? 0;
  bar.replaceChildren();
  bar.append(h("span", { class: "small" }, T("Επιλογή:", "Select:")),
    h("button", { class: "btn small", title: T("Shift+κλικ σε κουτάκι επιλέγει όλο το διάστημα", "Shift+click on a box selects the whole range"), onclick: () => selectAllResults(kind) }, T(`όλα τα αποτελέσματα (${num(total)})`, `all results (${num(total)})`)),
    sel.size ? h("button", { class: "btn small", onclick: () => { sel.clear(); render(); } }, T("καμία", "none")) : "",
    h("span", { class: "sep" }));
  if (!sel.size) { bar.append(h("span", { class: "small" }, T("Shift+κλικ = διάστημα", "Shift+click = range"))); return; }
  const blocked = dirtyCount() > 0;
  bar.append(h("b", { class: "selcount" }, T(`${num(sel.size)} επιλεγμένοι`, `${num(sel.size)} selected`)),
    blocked ? "" : h("button", { class: "btn small primary", onclick: () => bulkDialog(kind) }, T("Μαζική αλλαγή", "Bulk change")),
    blocked ? "" : h("button", { class: "btn small", onclick: () => historyDeleteDialog(kind) }, T("Σβήσε ιστορικό", "Delete history")),
    blocked ? h("span", { class: "small" }, T("αποθήκευσε πρώτα τις αλλαγές", "save your changes first"))
      : twoStep(T(`Διαγραφή ${num(sel.size)}`, `Delete ${num(sel.size)}`), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), () => doDelete(kind), "btn small danger"));
  (bar.lastChild as HTMLElement).title = T("Όσοι έρχονται μετά παίρνουν νέο staff_id. Το ιστορικό των υπολοίπων κρατιέται· σβήνει μόνο των διαγραμμένων. Κρατιέται αντίγραφο ασφαλείας.", "Everybody after them gets a new staff_id. Everybody else's history is kept; only the deleted people's goes. A backup is kept.");
}
/** change one field for everybody selected */
function bulkDialog(kind: Kind) {
  const sel = state.list[kind].sel, m = state.lookups!.meta, pl = kind === "players";
  const opt = (k: string, l?: string) => h("option", { value: k }, l ?? (POS_LABEL[k] ?? label(k)));
  const group = (l: string, ks: string[]) => { const g = h("optgroup", { label: l }); for (const k of ks) g.append(opt(k)); return g; };
  const TEXT = ["club", "nation1", "nation2", "contract_start", "contract_end"];
  const fieldSel = h("select", {},
    group(T("Βασικά", "Basics"), ["club", "nation1", "nation2", "contract_start", "contract_end", "value", "wage", "caps", "goals"]),
    group(T("Ικανότητα και φήμη", "Ability and reputation"), ["ca", "pa", "home_rep", "current_rep", "world_rep"]),
    ...(pl ? [group(T("Θέσεις", "Positions"), POS_FIELDS), group(T("Χαρακτηριστικά", "Attributes"), playerAttrNames(m.player))]
      : [group(T("Χαρακτηριστικά staff", "Staff attributes"), staffAttrNames(m.nonplayer))]),
    group(T("Κρυφά", "Hidden"), hiddenNames(m.staff))) as HTMLSelectElement;
  const modeSel = h("select", {}, h("option", { value: "set" }, T("Βάλε την τιμή", "Set to")), h("option", { value: "add" }, T("Πρόσθεσε", "Add")), h("option", { value: "sub" }, T("Αφαίρεσε", "Subtract"))) as HTMLSelectElement;
  let value = "";
  const valBox = h("div", { class: "grow" });
  const hint = h("div", { class: "small" });
  const paintValue = () => {
    const k = fieldSel.value, text = TEXT.includes(k);
    modeSel.disabled = text; if (text) modeSel.value = "set";
    value = "";
    const meta = [...m.player, ...m.nonplayer, ...m.staff].find((x: any) => x.name === k);
    valBox.replaceChildren(k === "club" ? combo("", state.lookups!.clubs, T("(άδειο = ελεύθεροι)", "(empty = free agents)"), v => { value = v; }, "", true)
      : k === "nation1" || k === "nation2" ? combo("", state.lookups!.nations, k === "nation2" ? T("(άδειο = καμία)", "(empty = none)") : "", v => { value = v; }, "", true)
      : h("input", { type: text ? "text" : "number", placeholder: text ? T("ΗΗ/ΜΜ/ΕΕΕΕ", "DD/MM/YYYY") : meta ? `${meta.lo}–${meta.hi}` : "", oninput: (e: any) => { value = e.target.value; }, style: "width:100%" }));
    hint.textContent = text ? "" : T("Οι τιμές μένουν μέσα στα όρια του πεδίου (π.χ. 1–20).", "Values stay inside the field's range (e.g. 1–20).");
  };
  fieldSel.addEventListener("change", paintValue);
  const close = () => box.remove();
  const box = h("div", { class: "askwrap" }, h("div", { class: "askbox card" },
    h("div", { class: "ed-name" }, T(`Μαζική αλλαγή σε ${num(sel.size)} ${pl ? "παίκτες" : "staff"}`, `Bulk change for ${num(sel.size)} ${pl ? "players" : "staff"}`)),
    h("div", { class: "fgrid bulkgrid" }, h("label", { class: "fld" }, h("span", {}, T("Πεδίο", "Field")), fieldSel), h("label", { class: "fld" }, h("span", {}, T("Τι να γίνει", "What")), modeSel)),
    h("label", { class: "fld" }, h("span", {}, T("Τιμή", "Value")), valBox), hint,
    h("div", { class: "small", style: "margin:8px 0" }, T("Ισχύουν όλοι οι έλεγχοι (π.χ. ελεύθερες θέσεις συλλόγου) και κρατιέται αντίγραφο ασφαλείας.", "All checks apply (e.g. free club places) and a backup is kept.")),
    h("div", { class: "row" }, h("span", { class: "grow" }), h("button", { class: "btn", onclick: close }, T("Άκυρο", "Cancel")),
      h("button", { class: "btn primary", onclick: async () => {
        const k = fieldSel.value;
        if (!TEXT.includes(k) && value.trim() === "") { toast(T("Γράψε μια τιμή.", "Enter a value.")); return; }
        close();
        try {
          const r = await core("edBulk", T(`Αλλαγή σε ${num(sel.size)}…`, `Changing ${num(sel.size)}…`), state.dir, kind, [...sel], k, modeSel.value, value);
          if (!r.ok) {
            const place = r.errors.find((e: string) => /no free place: \{/.test(e));
            if (place) placeError(place); else { state.errors = r.errors; toast(T("Δεν αποθηκεύτηκε τίποτα — δες τα σφάλματα.", "Nothing was saved — see the errors.")); }
            render(); return;
          }
          if (r.changed) logged("bulk", `Bulk change: ${k} ${modeSel.value} ${value} for ${r.changed} ${kind}`, r.backups);
          toast(r.changed ? T(`Άλλαξε σε ${num(r.changed)}. Αντίγραφο: ${r.backups.join(", ")}`, `Changed for ${num(r.changed)}. Backup: ${r.backups.join(", ")}`) : T("Δεν χρειάστηκε καμία αλλαγή.", "Nothing needed to change."));
          state.info = await core("dbInfo", null, state.dir);
          if (state.cur) state.cur = await core("edGet", null, state.dir, state.cur.staff_id);
          await search(kind, false);
        } catch (e: any) { placeError(e.message) ?? toast(e.message); }
      } }, T("Εφαρμογή", "Apply")))));
  document.body.append(box);
  paintValue();
}
/** removes the career history of everybody selected (all lines, or only those with an invalid year) */
function historyDeleteDialog(kind: Kind) {
  const sel = state.list[kind].sel;
  let onlyBad = false;
  const close = () => box.remove();
  const box = h("div", { class: "askwrap" }, h("div", { class: "askbox card" },
    h("div", { class: "ed-name" }, T(`Διαγραφή ιστορικού καριέρας για ${num(sel.size)} άτομα`, `Delete the career history of ${num(sel.size)} people`)),
    h("label", { class: "small" }, h("input", { type: "radio", name: "hd", checked: true, onchange: () => { onlyBad = false; } }), T(" όλες τις γραμμές τους", " all their lines")), h("br", {}),
    h("label", { class: "small" }, h("input", { type: "radio", name: "hd", onchange: () => { onlyBad = true; } }), T(" μόνο γραμμές με χρονιά πριν το 1950 ή από το 2002", " only lines with a year before 1950 or from 2002")),
    h("div", { class: "small", style: "margin:8px 0" }, T("Τα άτομα μένουν· σβήνουν μόνο γραμμές ιστορικού. Κρατιέται αντίγραφο ασφαλείας.", "The people stay; only history lines go. A backup is kept.")),
    h("div", { class: "row" }, h("span", { class: "grow" }), h("button", { class: "btn", onclick: close }, T("Άκυρο", "Cancel")),
      h("button", { class: "btn danger", onclick: async () => {
        close();
        try {
          const r = await core("edHistoryDelete", T("Διαγραφή ιστορικού…", "Deleting history…"), state.dir, [...sel], onlyBad);
          if (r.removed) logged("history", `Deleted ${r.removed} career history lines of ${sel.size} ${kind}${onlyBad ? " (invalid years only)" : ""}`, r.backup);
          toast(r.removed ? T(`Σβήστηκαν ${num(r.removed)} γραμμές ιστορικού. Αντίγραφο: ${r.backup}`, `${num(r.removed)} history lines deleted. Backup: ${r.backup}`) : T("Δεν υπήρχε τίποτα να σβηστεί.", "There was nothing to delete."));
          for (const id of sel) state.histEdit.delete(id);
          if (state.cur) state.cur = await core("edGet", null, state.dir, state.cur.staff_id);
          render();
        } catch (e: any) { toast(e.message); }
      } }, T("Διαγραφή", "Delete")))));
  document.body.append(box);
}
async function doDelete(kind: Kind) {
  const sel = state.list[kind].sel;
  try {
    const r = await core("edDelete", T("Διαγραφή και επαλήθευση…", "Deleting and verifying…"), state.dir, [...sel]);
    logged("delete", `Deleted ${r.removed} people (staff_id ${[...sel].slice(0, 20).join(", ")}${sel.size > 20 ? "…" : ""})`, r.backup);
    toast(T(`Διαγράφηκαν ${r.removed}. Αφαιρέθηκαν ${r.historyRemoved} γραμμές ιστορικού. Αντίγραφο: ${r.backup}`, `${r.removed} deleted, ${r.historyRemoved} history lines removed. Backup: ${r.backup}`));
    resetAfterPeopleChange();
    state.info = await core("dbInfo", null, state.dir);
    await search(kind, false);
  } catch (e: any) { toast(e.message); render(); }
}

// ---------------------------------------------------------------- one person
const nameCache = new Map<number, string>();
let dataVer = 0;   // goes up after every write: screens that keep data re-read it when they are shown again
function logged(action: string, summary: string, backup?: string | string[]) {
  peopleIdx = null; dataVer++; if (state.tab === "clubs") void refreshClubScreen();
  const list = (Array.isArray(backup) ? backup : [backup]).filter(Boolean) as string[];
  if (list.length) core("edLogAdd", null, state.dir, { action, summary, backup: list[0], backups: list }).then(() => refreshUndo()).catch(() => {});
}
async function openPerson(sid: number) {
  profSel.delete("p" + sid);
  try { state.cur = await core("edGet", null, state.dir, sid); nameCache.set(sid, state.cur.name); state.creating = null; state.errors = []; }
  catch (e: any) { toast(e.message); return; }
  render();
}
let cloneOf = "";
function startCreate(kind: Kind, seed: Record<string, string> = {}, from = "") {
  if (dirtyCount()) { toast(T("Αποθήκευσε ή ακύρωσε πρώτα τις αλλαγές.", "Save or discard your changes first.")); return; }
  state.cur = null; state.creating = kind; state.errors = []; state.ptab = "main"; cloneOf = from;
  const m = state.lookups!.meta, d: Record<string, string> = { ca: "100", pa: "120" };
  if (kind === "players") { for (const k of playerAttrNames(m.player)) d[k] = "10"; for (const k of POS_FIELDS) d[k] = "1"; }
  else { d.club_job = "8"; for (const k of staffAttrNames(m.nonplayer)) d[k] = "10"; }
  for (const k of hiddenNames(m.staff)) d[k] = "10";
  state.newDraft = { ...d, ...seed };
  profSel.delete("new");
  render();
}
function kindOf(p: any): Kind { return state.tab === "nonplayers" && p.isNonPlayer ? "nonplayers" : p.isPlayer ? "players" : "nonplayers"; }

function curValue(p: any, k: string): string {
  const kind = kindOf(p), row = kind === "players" ? p.player : p.nonplayer;
  const v = (row && k in row ? row[k] : p.base[k]) ?? "";
  return DATE_FIELDS.has(k) ? dmy(String(v)) : String(v);
}
function setField(sid: number, kind: Kind, k: string, v: string, orig: string, el?: HTMLElement) {
  let d = state.pending.get(sid);
  if (v === orig) { if (d) { delete d.fields[k]; if (!Object.keys(d.fields).length) state.pending.delete(sid); } }
  else { if (!d) { d = { kind, fields: {} }; state.pending.set(sid, d); } d.fields[k] = v; }
  el?.classList.toggle("changed", v !== orig);
  refreshSaveBar();
}

/** where the fields of the panel read and write: an existing person (unsaved changes) or the new-person form */
interface Ctx { key: string; get(k: string): string; set(k: string, v: string): void; changed(k: string): boolean; isPlayer: boolean; isStaff: boolean; jobs(): [string, string][]; }
function personCtx(p: any): Ctx {
  const kind = kindOf(p), sid = p.staff_id;
  const d = () => state.pending.get(sid)?.fields ?? {};
  return {
    key: "p" + sid,
    get: k => (k in d() ? d()[k] : curValue(p, k)), changed: k => k in d(), isPlayer: p.isPlayer, isStaff: p.isNonPlayer,
    set: (k, v) => setField(sid, kind, k, v, curValue(p, k)),
    jobs: () => { const cur = curValue(p, "club_job"); const ok = Object.entries(state.lookups!.jobs).filter(([j]) => sameRecords(p, Number(j)) || j === cur); if (!ok.some(([j]) => j === cur)) ok.unshift([cur, jobName(Number(cur))]); return ok; },
  };
}
function draftCtx(kind: Kind): Ctx {
  const d = state.newDraft, pl = kind === "players";
  return { key: "new", get: k => d[k] ?? "", set: (k, v) => { d[k] = v; }, changed: () => false, isPlayer: pl, isStaff: !pl || ["12", "13", "14", "15"].includes(d.club_job ?? ""),
    jobs: () => Object.entries(state.lookups!.jobs).filter(([j]) => pl ? ["11", "12", "13", "14", "15"].includes(j) : !["11", "12", "13", "14", "15"].includes(j)) };
}
function field(ctx: Ctx, k: string, lo?: number, hi?: number, req = false): HTMLElement {
  const cur = ctx.get(k), hint = FIELD[k] ?? (POS_FIELDS.includes(k) ? FIELD._pos : hi === 20 ? FIELD._attr : null);
  const wrap = h("label", { class: "fld" + (ctx.changed(k) ? " changed" : ""), "data-hint": hint ? T(...hint) : undefined }, h("span", { title: label(k) }, (POS_LABEL[k] ?? label(k)) + (req ? " *" : "") + (lo !== undefined && hi !== 20 && hi! < 1e6 ? ` (${lo}–${hi})` : "")));
  const on = (v: string) => { ctx.set(k, v); wrap.classList.toggle("changed", ctx.changed(k)); };
  let input: HTMLElement;
  if (k === "nation1" || k === "nation2") input = combo(cur, state.lookups!.nations, "", on, "", k === "nation2");
  else if (k === "club") input = combo(cur, state.lookups!.clubs, T("(ελεύθερος)", "(free agent)"), on, "", true);
  else if (k === "club_job") {
    const ok = ctx.jobs(), sel = cur || ok[0]?.[0] || "";
    if (!cur && sel) ctx.set(k, sel);
    input = h("select", { onchange: (e: any) => on(e.target.value), title: T("Για αλλαγή παίκτη ↔ staff χρησιμοποίησε «Αλλαγή ρόλου».", "To turn a player into staff or back, use “Change role”.") },
      ...ok.map(([j, n]) => h("option", { value: j, selected: sel === j ? "" : undefined }, n)));
  }
  else input = h("input", { type: lo !== undefined ? "number" : "text", value: cur, min: lo, max: hi, oninput: (e: any) => on(e.target.value) });
  wrap.append(input);
  if (k === "dob") dobWarn(input, wrap, () => [ctx.isPlayer, ctx.isStaff]);
  return wrap;
}
/** Min / 10 / Max buttons for a group of 1-20 values */
function bulkBar(ctx: Ctx, names: string[]): HTMLElement {
  const all = (v: number) => { for (const k of names) ctx.set(k, String(v)); render(); };
  return h("div", { class: "bulk" }, h("span", { class: "small" }, T("Όλα:", "All:")),
    h("button", { class: "btn small", onclick: () => all(1) }, "Min (1)"), h("button", { class: "btn small", onclick: () => all(10) }, "10"), h("button", { class: "btn small", onclick: () => all(20) }, "Max (20)"));
}
const LANES = ["gk", "sw", "d", "dm", "wb", "m", "am", "st"], SIDES = ["right", "left", "centre"];
const PROFILES: [string, string, string][] = [["GK", "gk", ""], ["SW", "sw", "centre"], ["DL", "d", "left"], ["DC", "d", "centre"], ["DR", "d", "right"], ["WBL", "wb", "left"], ["WBR", "wb", "right"],
  ["DML", "dm", "left"], ["DMC", "dm", "centre"], ["DMR", "dm", "right"], ["ML", "m", "left"], ["MC", "m", "centre"], ["MR", "m", "right"],
  ["AML", "am", "left"], ["AMC", "am", "centre"], ["AMR", "am", "right"], ["ST", "st", "centre"]];
/** chosen position profiles per person ("p<staff_id>" or "new"); kept while the person is open */
const profSel = new Map<string, Set<string>>();
/** position profiles: click to choose / un-choose; the chosen ones get 20 in their position and side, everything else 1.
 *  The game combines every chosen position with every chosen side, so e.g. DC + AML also makes him DL and AMC:
 *  those are shown dimmed ("also"). */
function profileBar(ctx: Ctx): HTMLElement {
  const v = (k: string) => Number(ctx.get(k) || 0);
  const isOn = ([, lane, side]: [string, string, string]) => v(lane) >= 15 && (!side || v(side) >= 15);
  if (!profSel.has(ctx.key)) profSel.set(ctx.key, new Set(PROFILES.filter(isOn).map(x => x[0])));
  const sel = profSel.get(ctx.key)!;
  const toggle = (name: string) => {
    sel.has(name) ? sel.delete(name) : sel.add(name);
    const picked = PROFILES.filter(x => sel.has(x[0]));
    const lanes = new Set(picked.map(x => x[1])), sides = new Set(picked.map(x => x[2]).filter(Boolean));
    for (const l of LANES) ctx.set(l, lanes.has(l) ? "20" : "1");
    for (const sd of SIDES) ctx.set(sd, sides.has(sd) ? "20" : "1");
    render();
  };
  return h("div", {},
    h("div", { class: "profiles" }, ...PROFILES.map(x => {
      const chosen = sel.has(x[0]), also = !chosen && isOn(x);
      return h("button", { class: "pchip" + (chosen ? " on" : also ? " also" : ""), title: also ? T("Βγαίνει από τον συνδυασμό των θέσεων που διάλεξες", "Comes from combining the positions you chose") : "", onclick: () => toggle(x[0]) }, x[0]);
    }), h("button", { class: "btn small", onclick: () => { sel.clear(); for (const k of [...LANES, ...SIDES]) ctx.set(k, "1"); render(); } }, T("Καμία", "None"))),
    h("div", { class: "small" }, T("Κλικ για επιλογή / ξε-επιλογή. Αχνές: θέσεις που βγαίνουν μόνες τους από τον συνδυασμό (το παιχνίδι συνδυάζει κάθε θέση με κάθε πλευρά).", "Click to choose / un-choose. Dimmed: positions that follow from the combination (the game pairs every position with every side).")));
}
function playerAttrNames(meta: any[]): string[] { return meta.filter((x: any) => !["ca", "pa", "home_rep", "current_rep", "world_rep", "squad_number", ...POS_FIELDS].includes(x.name)).map((x: any) => x.name); }
function staffAttrNames(meta: any[]): string[] { return meta.filter((x: any) => x.hi === 20 && x.name !== "home_rep").map((x: any) => x.name); }
const hiddenNames = (meta: any[]): string[] => meta.filter((x: any) => x.hi === 20).map((x: any) => x.name);
function abilitiesSection(ctx: Ctx, kind: Kind, isNew = false): HTMLElement[] {
  const m = state.lookups!.meta;
  const mt = (list: any[], k: string) => list.find((x: any) => x.name === k);
  const nf = (list: any[], k: string) => { const x = mt(list, k); return field(ctx, k, x?.lo, x?.hi); };
  if (kind === "players") {
    const attrs = playerAttrNames(m.player);
    return [h("div", { class: "fgrid" }, ...(isNew ? ["ca", "pa"] : ["ca", "pa", "home_rep", "current_rep", "world_rep", "squad_number"]).map(k => nf(m.player, k))),
      h("h4", {}, T("Θέσεις", "Positions")), profileBar(ctx),
      h("div", { class: "fgrid small-f" }, ...POS_FIELDS.map(k => nf(m.player, k))),
      h("div", { class: "row h4row" }, h("h4", {}, T("Χαρακτηριστικά (1–20)", "Attributes (1–20)")), bulkBar(ctx, attrs)),
      h("div", { class: "fgrid small-f" }, ...attrs.map(k => nf(m.player, k)))];
  }
  const attrs = staffAttrNames(m.nonplayer);
  return [h("div", { class: "fgrid" }, ...(isNew ? ["ca", "pa"] : ["ca", "pa", "home_rep", "current_rep", "world_rep"]).map(k => nf(m.nonplayer, k))),
    h("div", { class: "row h4row" }, h("h4", {}, T("Χαρακτηριστικά staff (1–20)", "Staff attributes (1–20)")), bulkBar(ctx, attrs)),
    h("div", { class: "fgrid small-f" }, ...attrs.map(k => nf(m.nonplayer, k)))];
}
function hiddenSection(ctx: Ctx): HTMLElement[] {
  const m = state.lookups!.meta.staff, names = hiddenNames(m);
  return [h("div", { class: "row h4row" }, h("p", { class: "small grow" }, T("Κρυφά χαρακτηριστικά (1–20), κοινά για παίκτες και staff.", "Hidden attributes (1–20), shared by players and staff.")), bulkBar(ctx, names)),
    h("div", { class: "fgrid small-f" }, ...names.map(k => { const x = m.find((y: any) => y.name === k); return field(ctx, k, x.lo, x.hi); }))];
}
/** a new person with the same abilities as p: positions, attributes, hidden attributes, CA and PA (name, age, nation, club, contract, history are yours to fill in) */
function cloneFrom(p: any) {
  const kind = kindOf(p), seed: Record<string, string> = {};
  const m = state.lookups!.meta;
  const src = kind === "players" ? p.player : p.nonplayer;
  const names = kind === "players" ? ["ca", "pa", ...POS_FIELDS, ...playerAttrNames(m.player)] : ["ca", "pa", ...staffAttrNames(m.nonplayer)];
  for (const k of names) if (src && k in src) seed[k] = String(src[k]);
  for (const k of hiddenNames(m.staff)) if (k in p.base) seed[k] = String(p.base[k]);
  startCreate(kind, seed, p.name);
}
/** dates of birth the game keeps (tested in the game); outside them it makes up its own */
const DOB_RANGE = { player: ["1950-01-02", "1987-01-01"], staff: ["1925-01-02", "1972-01-01"] } as const;
function isoDate(v: string): string {
  const t = v.trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(t);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
}
const outside = (v: string, who: "player" | "staff") => { const d = isoDate(v), [a, b] = DOB_RANGE[who]; return !!d && (d < a || d > b); };
const OLD_MSG = (who: "player" | "staff") => who === "player"
  ? T("⚠ Το παιχνίδι κρατάει την ημερομηνία γέννησης παίκτη μόνο από 02/01/1950 έως 01/01/1987· αλλιώς βάζει δική του.", "⚠ The game keeps a player's date of birth only from 02/01/1950 to 01/01/1987; otherwise it makes up its own.")
  : T("⚠ Το παιχνίδι κρατάει την ημερομηνία γέννησης staff μόνο από 02/01/1925 έως 01/01/1972· αλλιώς βάζει δική του.", "⚠ The game keeps a staff member's date of birth only from 02/01/1925 to 01/01/1972; otherwise it makes up its own.");
/** the warning for each kind of record the person has (a player/coach has both) */
function dobProblems(v: string, isPlayer: boolean, isStaff: boolean): string[] {
  return [...(isPlayer && outside(v, "player") ? [OLD_MSG("player")] : []), ...(isStaff && outside(v, "staff") ? [OLD_MSG("staff")] : [])];
}
function dobWarn(input: HTMLElement, wrap: HTMLElement, who: () => [boolean, boolean]) {
  const note = h("div", { class: "dobwarn" });
  const upd = () => { const v = (wrap.querySelector("input") as HTMLInputElement)?.value ?? ""; const w = dobProblems(v, ...who()); note.textContent = w.join(" "); note.hidden = !w.length; };
  input.addEventListener("input", upd); wrap.append(note); upd();
}
const needsPl = (j: number) => j >= 11 && j <= 15;
const needsNp = (j: number) => j !== 11 && j !== -1;
/** the job keeps the person's records as they are (no player <-> staff change) */
function sameRecords(p: any, j: number): boolean { return needsPl(j) === p.isPlayer && needsNp(j) === p.isNonPlayer; }
function jobName(j: number): string { return state.lookups?.jobs[j] ?? (j < 0 ? "—" : T(`Θέση ${j}`, `Job ${j}`)); }
/** "no free place" from the core, shown as a question box that names who holds the places */
function placeError(msg: string): true | undefined {
  const m = /no free place: (\{.*\})/.exec(msg); if (!m) return undefined;
  const i = JSON.parse(m[1]);
  ask(T(`Η ${i.club} δεν έχει ελεύθερη θέση για ${i.job}: το παιχνίδι επιτρέπει ${i.limit} και είναι πιασμένες από:\n\n• ${i.holders.join("\n• ")}\n\nΔεν άλλαξε τίποτα. Κάνε πρώτα κάποιον από αυτούς ελεύθερο ή άλλαξε του θέση, ή διάλεξε άλλη θέση εργασίας.`,
    `${i.club} has no free place for ${i.job}: the game allows ${i.limit} and they are taken by:\n\n• ${i.holders.join("\n• ")}\n\nNothing was changed. First make one of them a free agent or give them another job, or choose another job.`), "OK", "");
  return true;
}
function roleBox(p: any): HTMLElement {
  const job = Number(p.base.club_job);
  let pick = job;
  const sel = h("select", { onchange: (e: any) => { pick = Number(e.target.value); } }, ...Object.entries(state.lookups!.jobs).map(([j, n]) => h("option", { value: j, selected: Number(j) === job ? "" : undefined }, n)));
  const what = (j: number) => needsPl(j) && needsNp(j) ? T("παίκτης και staff", "player and staff") : needsPl(j) ? T("παίκτης", "player") : "staff";
  const box = h("div", { class: "rolebox" },
    h("span", { class: "small" }, T("Ρόλος:", "Role:")), h("b", {}, jobName(job)), sel,
    twoStep(T("Αλλαγή ρόλου", "Change role"), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), async () => {
      if (dirtyCount()) { toast(T("Αποθήκευσε ή ακύρωσε πρώτα τις άλλες αλλαγές.", "Save or discard the other changes first.")); return; }
      const dw = dobProblems(String(p.base.dob), needsPl(pick), needsNp(pick));
      if (dw.length && !(await ask(dw.join("\n") + "\n\n" + T(`${p.name}: ${dmy(String(p.base.dob))}. Να αλλάξει ρόλος παρ' όλα αυτά;`, `${p.name}: ${dmy(String(p.base.dob))}. Change the role anyway?`)))) return;
      try {
        const r = await core("edConvert", T("Αλλαγή ρόλου και επαλήθευση…", "Changing role and verifying…"), state.dir, p.staff_id, pick);
        if (r.backup) logged("role", `${r.name}: role ${jobName(job)} → ${jobName(pick)}`, r.backup);
        toast(r.backup ? T(`${r.name}: τώρα ${what(pick)}. Αντίγραφο: ${r.backup}`, `${r.name}: now ${what(pick)}. Backup: ${r.backup}`) : T("Δεν χρειάστηκε καμία αλλαγή.", "Nothing needed to change."));
        state.info = await core("dbInfo", null, state.dir);
        await openPerson(p.staff_id);
        for (const k of ["players", "nonplayers"] as Kind[]) state.list[k].res = null;
        const k = state.tab as Kind; if (k === "players" || k === "nonplayers") await search(k, false);
      } catch (e: any) { placeError(e.message) ?? toast(e.message); }
    }, "btn small"));
  box.title = T("Ο παίκτης χρειάζεται στοιχεία παίκτη, το staff στοιχεία staff (Player/Coach κλπ. και τα δύο). Η αλλαγή ρόλου προσθέτει όσα λείπουν και αφαιρεί όσα δεν χρειάζονται· CA, PA και φήμες μεταφέρονται, τα υπόλοιπα χαρακτηριστικά ξεκινούν από 10.",
    "A player needs player data, staff need staff data (Player/Coach etc. both). Changing the role adds what is missing and removes what is not needed; CA, PA and reputations are carried over, other attributes start at 10.");
  const out = h("div", {}, box);
  if (needsPl(job) && !p.isPlayer) out.append(h("div", { class: "msg warn" }, T("⚠ Έχει ρόλο παίκτη αλλά όχι στοιχεία παίκτη. Το παιχνίδι τότε φτιάχνει μόνο του δικά του (π.χ. τυχαία ημερομηνία γέννησης). Πάτα «Αλλαγή ρόλου» με «Player» για να πάρει κανονικά στοιχεία παίκτη.",
    "⚠ Has a player role but no player data. The game then makes up its own (e.g. a random date of birth). Press “Change role” with “Player” to give them real player data.")));
  return out;
}
function panelContent(): HTMLElement {
  if (state.creating) return createForm(state.creating);
  const p = state.cur;
  if (!p) return h("div", { class: "small ed-empty" }, T("Διάλεξε κάποιον από τη λίστα για να δεις και να αλλάξεις τα στοιχεία του.", "Pick someone from the list to see and change their details."));
  const kind = kindOf(p), sid = p.staff_id;
  const tabs: [string, string][] = [["main", T("Στοιχεία", "Details")], ["abil", T("Ικανότητες", "Abilities")], ["hidden", T("Κρυφά", "Hidden")], ["hist", T("Ιστορικό", "History") + (state.histEdit.has(sid) ? " •" : "")]];
  const box = h("div", {});
  box.append(h("div", { class: "row" }, h("div", { class: "grow" }, h("div", { class: "ed-name" }, p.name), h("div", { class: "small" }, `staff_id ${sid} · ${p.base.club_job_name || T("χωρίς σύλλογο", "no club")}${p.isPlayer && p.isNonPlayer ? " · " + T("παίκτης και staff", "player and staff") : ""}`)),
    state.pending.has(sid) || state.histEdit.has(sid) ? h("button", { class: "btn small", onclick: () => { state.pending.delete(sid); state.histEdit.delete(sid); profSel.delete("p" + sid); render(); } }, T("Ακύρωση αλλαγών του", "Discard their changes")) : "",
    h("button", { class: "btn small", title: T("Νέο άτομο με τις ίδιες θέσεις, χαρακτηριστικά, κρυφά, CA και PA. Όνομα, ηλικία, έθνος, σύλλογο, συμβόλαιο και ιστορικό τα βάζεις εσύ.", "A new person with the same positions, attributes, hidden attributes, CA and PA. You fill in name, age, nation, club, contract and history."), onclick: () => cloneFrom(p) }, T("⧉ Νέος με ίδια χαρακτηριστικά", "⧉ New with same abilities"))),
    roleBox(p),
    h("div", { class: "ed-tabs" }, ...tabs.map(([id, l]) => h("button", { class: state.ptab === id ? "on" : "", onclick: () => { state.ptab = id; render(); } }, l))), state.ptab === "hist" ? "" : hintBar());
  const ctx = personCtx(p), m = state.lookups!.meta;
  const nf = (list: any[], k: string) => { const x = list.find((y: any) => y.name === k); return field(ctx, k, x?.lo, x?.hi); };
  if (state.ptab === "main") box.append(h("div", { class: "fgrid" }, ...BASE_FIELDS.map(k => ["value", "wage", "caps", "goals"].includes(k) ? nf(m.staff, k) : field(ctx, k))),
    h("div", { class: "small" }, T("Ημερομηνίες ως ΗΗ/ΜΜ/ΕΕΕΕ. Ο σύλλογος και η εθνικότητα διαλέγονται από τη λίστα.", "Dates as DD/MM/YYYY. Club and nationality are picked from the list.")));
  else if (state.ptab === "abil") box.append(...abilitiesSection(ctx, kind));
  else if (state.ptab === "hidden") box.append(...hiddenSection(ctx));
  else box.append(historyEditor(p));
  if (state.errors.length) box.append(h("div", { class: "msg bad" }, h("ul", { class: "errs" }, ...state.errors.map(e => h("li", {}, e))), h("button", { class: "btn small", onclick: () => copyText(state.errors.join("\n")) }, T("Αντιγραφή", "Copy"))));
  return box;
}

function historyEditor(p: any): HTMLElement {
  const sid = p.staff_id;
  if (!p.hasHistory) return h("div", { class: "msg warn" }, T("Αυτή η βάση δεν έχει πίνακα ιστορικού (staff_history.dat).", "This database has no history table (staff_history.dat)."));
  const lines: HistLine[] = state.histEdit.get(sid) ?? p.history.map((x: any) => ({ year: String(x.year), club: x.club, loan: x.loan, apps: String(x.apps), goals: String(x.goals), warnings: x.warnings }));
  const touch = () => { if (!state.histEdit.has(sid)) state.histEdit.set(sid, lines); refreshSaveBar(); };
  const body = h("tbody", {});
  const hs = histSel.sid === sid ? histSel : (histSel = { sid, set: new Set<number>(), last: -1 });
  const pick = (i: number, on: boolean, shift: boolean) => {
    if (shift && hs.last >= 0) { for (let k = Math.min(hs.last, i); k <= Math.max(hs.last, i); k++) on ? hs.set.add(k) : hs.set.delete(k); }
    else on ? hs.set.add(i) : hs.set.delete(i);
    hs.last = i; render();
  };
  lines.forEach((ln, i) => {
    body.append(h("tr", { class: hs.set.has(i) ? "hsel" : "" },
      h("td", { class: "c" }, h("input", { type: "checkbox", checked: hs.set.has(i), title: T("Shift+κλικ = διάστημα", "Shift+click = range"), onclick: (e: any) => pick(i, e.target.checked, e.shiftKey) })),
      h("td", {}, h("input", { type: "number", class: "num", value: ln.year, oninput: (e: any) => { ln.year = e.target.value; touch(); } })),
      h("td", {}, combo(ln.club, state.lookups!.clubs, T("(κανένας)", "(none)"), v => { ln.club = v; touch(); }, "h-combo")),
      h("td", { class: "c" }, h("input", { type: "checkbox", checked: ln.loan, onchange: (e: any) => { ln.loan = e.target.checked; touch(); } })),
      h("td", {}, h("input", { type: "number", class: "num", value: ln.apps, min: 0, max: 255, oninput: (e: any) => { ln.apps = e.target.value; touch(); } })),
      h("td", {}, h("input", { type: "number", class: "num", value: ln.goals, min: 0, max: 255, oninput: (e: any) => { ln.goals = e.target.value; touch(); } })),
      h("td", {}, ...(ln.warnings ?? []).map(w => h("span", { class: "chip warn", title: histWarn(w) }, "⚠ " + histWarnShort(w)))),
      h("td", {}, h("button", { class: "btn small", title: T("Αφαίρεση γραμμής", "Remove line"), onclick: () => { lines.splice(i, 1); hs.set.clear(); hs.last = -1; touch(); render(); } }, "✕"))));
  });
  const last = lines[lines.length - 1];
  return h("div", {},
    histSelBar(lines, hs, touch),
    h("div", { class: "tbl" }, h("table", { class: "hist" }, h("thead", {}, h("tr", {}, h("th", { class: "c" }, h("input", { type: "checkbox", checked: lines.length > 0 && hs.set.size === lines.length, title: T("Όλες", "All"),
      onclick: (e: any) => { hs.set.clear(); if (e.target.checked) lines.forEach((_, i) => hs.set.add(i)); hs.last = -1; render(); } })), ...[T("Χρονιά", "Year"), T("Σύλλογος", "Club"), T("Δανεικός", "Loan"), T("Συμμ.", "Apps"), T("Γκολ", "Goals"), "", ""].map(x => h("th", {}, x)))), body)),
    h("div", { class: "row" },
      h("button", { class: "btn", onclick: () => { lines.push({ year: last ? String(Number(last.year) + 1) : "2000", club: last?.club ?? p.base.club ?? "", loan: false, apps: "0", goals: "0" }); touch(); render(); } }, T("+ Προσθήκη σεζόν", "+ Add season")),
      h("span", { class: "small" }, T("Η χρονιά είναι η σεζόν που ξεκινά (π.χ. 2000 = 2000/01). Ο επίσημος editor θεωρεί λάθος χρονιές πριν το 1950 ή από το 2002 και μετά.", "The year is the season that starts (e.g. 2000 = 2000/01). The official editor treats years before 1950 or from 2002 on as invalid."))),
    p.titles ? h("div", { class: "small" }, T(`Τίτλοι/βραβεία σε ιστορικό: ${p.titles} (μόνο ανάγνωση σε αυτή την έκδοση).`, `Awards in the award history: ${p.titles} (read-only in this version).`)) : "");
}

let histSel: { sid: number; set: Set<number>; last: number } = { sid: -1, set: new Set(), last: -1 };
function histSelBar(lines: HistLine[], hs: { set: Set<number>; last: number }, touch: () => void): HTMLElement {
  const bad = (ln: HistLine) => (ln.warnings ?? []).length > 0 || Number(ln.year) < 1950 || Number(ln.year) >= 2002;
  return h("div", { class: "selbar" }, h("span", { class: "small" }, T("Επιλογή:", "Select:")),
    h("button", { class: "btn small", onclick: () => { lines.forEach((_, i) => hs.set.add(i)); render(); } }, T("όλες", "all")),
    h("button", { class: "btn small", title: T("Γραμμές με ⚠ (χρονιά πριν το 1950 ή από το 2002, χωρίς σύλλογο, διπλή χρονιά)", "Lines with ⚠ (year before 1950 or from 2002, no club, same year twice)"), onclick: () => { hs.set.clear(); lines.forEach((ln, i) => { if (bad(ln)) hs.set.add(i); }); render(); } }, T("με ⚠", "with ⚠")),
    hs.set.size ? h("button", { class: "btn small", onclick: () => { hs.set.clear(); render(); } }, T("καμία", "none")) : "",
    h("span", { class: "sep" }),
    hs.set.size ? h("button", { class: "btn small danger", onclick: () => {
      const keep = lines.filter((_, i) => !hs.set.has(i)); lines.splice(0, lines.length, ...keep);
      hs.set.clear(); hs.last = -1; touch(); render();
    } }, T(`Διαγραφή ${hs.set.size} γραμμών`, `Delete ${hs.set.size} lines`)) : h("span", { class: "small" }, T("Shift+κλικ = διάστημα · γράφεται με «Αποθήκευση»", "Shift+click = range · written with “Save”")));
}
function histWarn(w: string): string {
  if (w.startsWith("year before")) return T("Χρονιά πριν το 1950: ο επίσημος editor τη σβήνει στον έλεγχο.", "Year before 1950: the official editor removes it when validating.");
  if (w.startsWith("year 2002")) return T("Χρονιά 2002 ή μετά: το παιχνίδι ξεκινά το 2001, ο επίσημος editor τη σβήνει.", "Year 2002 or later: the game starts in 2001; the official editor removes it.");
  if (w === "no club") return T("Χωρίς σύλλογο", "No club");
  if (w.startsWith("unknown club")) return T("Ο σύλλογος δεν υπάρχει στη βάση", "The club is not in the database");
  if (w.startsWith("more than one")) return T("Δύο σύλλογοι την ίδια χρονιά χωρίς δανεισμό", "Two clubs in the same year without a loan");
  return w;
}
function histWarnShort(w: string): string {
  if (w.startsWith("year")) return T("χρονιά", "year");
  if (w === "no club" || w.startsWith("unknown club")) return T("σύλλογος", "club");
  if (w.startsWith("more than one")) return T("διπλή χρονιά", "same year");
  return "!";
}
function createForm(kind: Kind): HTMLElement {
  const pl = kind === "players", ctx = draftCtx(kind), m = state.lookups!.meta;
  const tabs: [string, string][] = [["main", T("Στοιχεία", "Details")], ["abil", T("Ικανότητες", "Abilities")], ["hidden", T("Κρυφά", "Hidden")]];
  const nf = (list: any[], k: string, req = false) => { const x = list.find((y: any) => y.name === k); return field(ctx, k, x?.lo, x?.hi, req); };
  const body = state.ptab === "abil" ? abilitiesSection(ctx, kind, true) : state.ptab === "hidden" ? hiddenSection(ctx)
    : [h("div", { class: "fgrid" }, field(ctx, "first_name", undefined, undefined, true), field(ctx, "second_name", undefined, undefined, true), field(ctx, "common_name"), field(ctx, "dob", undefined, undefined, true),
        field(ctx, "nation1", undefined, undefined, true), field(ctx, "nation2"), field(ctx, "club"), field(ctx, "club_job"), field(ctx, "contract_start"), field(ctx, "contract_end"), nf(m.staff, "value"), nf(m.staff, "wage"))];
  return h("div", {},
    h("div", { class: "ed-name" }, pl ? T("Νέος παίκτης", "New player") : T("Νέο μέλος staff", "New member of staff")),
    h("p", { class: "small" }, cloneOf ? T(`Ίδιες ικανότητες με: ${cloneOf}. Βάλε όνομα, ημερομηνία γέννησης, έθνος και ό,τι άλλο θέλεις. Ιστορικό προσθέτεις αφού αποθηκευτεί.`, `Same abilities as ${cloneOf}. Fill in name, date of birth, nation and anything else. Add the history after it is saved.`)
      : T("Χρειάζεται όνομα και επώνυμο (ή κοινό όνομα), ημερομηνία γέννησης και εθνικότητα. Τα χαρακτηριστικά ξεκινούν από 10. Ιστορικό προσθέτεις αφού αποθηκευτεί.", "First and second name (or a common name), date of birth and nationality are needed. Attributes start at 10. Add the history after it is saved.")),
    h("div", { class: "ed-tabs" }, ...tabs.map(([id, l]) => h("button", { class: state.ptab === id ? "on" : "", onclick: () => { state.ptab = id; render(); } }, l))), hintBar(),
    ...body,
    state.errors.length ? h("div", { class: "msg bad" }, h("ul", { class: "errs" }, ...state.errors.map(e => h("li", {}, e)))) : "",
    h("div", { class: "row" }, h("button", { class: "btn primary", onclick: () => doCreate(kind) }, T("Δημιουργία και αποθήκευση", "Create and save")), h("button", { class: "btn", onclick: () => { state.creating = null; state.errors = []; render(); } }, T("Ακύρωση", "Cancel"))));
}
async function doCreate(kind: Kind) {
  if (dirtyCount()) { toast(T("Αποθήκευσε ή ακύρωσε πρώτα τις άλλες αλλαγές.", "Save or discard the other changes first.")); return; }
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(state.newDraft)) if (String(v).trim() !== "") fields[k] = String(v).trim();
  if (kind === "players" && !fields.club_job) fields.club_job = "11";
  try {
    const r = await core("edSave", T("Δημιουργία και επαλήθευση…", "Creating and verifying…"), state.dir, { creates: [{ kind, fields }] });
    if (!r.ok) {
      const place = r.errors.find((e: string) => /no free place: \{/.test(e));
      if (place) placeError(place);
      state.errors = r.errors.filter((e: string) => e !== place); render(); return;
    }
    logged("create", `New ${kind === "players" ? "player" : "staff"}: ${fields.common_name || `${fields.first_name ?? ""} ${fields.second_name ?? ""}`.trim()} (staff_id ${r.newIds[0]})`, r.backups);
    toast(T("Δημιουργήθηκε. Αντίγραφο ασφαλείας: ", "Created. Backup: ") + (r.backups[0] ?? ""));
    state.creating = null; state.newDraft = {};
    state.info = await core("dbInfo", null, state.dir);
    await openPerson(r.newIds[0]);
    await search(kind, false);
  } catch (e: any) { if (!placeError(e.message)) { state.errors = [e.message]; render(); } }
}

// ---------------------------------------------------------------- saving
function saveBar(): HTMLElement { return h("div", { id: "savebar", class: "row" }); }
function refreshSaveBar() {
  const bar = document.getElementById("savebar"); if (!bar) return;
  const n = dirtyCount(); bar.replaceChildren();
  if (!n) { bar.append(h("span", { class: "small" }, T("Καμία αλλαγή", "No changes"))); return; }
  bar.append(h("span", { class: "chip warn" }, T(`${n} αλλαγές δεν έχουν σωθεί`, `${n} unsaved change(s)`)),
    h("button", { class: "btn", onclick: async () => { if (await ask(T("Να χαθούν όλες οι αλλαγές που δεν σώθηκαν;", "Discard all unsaved changes?"))) { state.pending.clear(); state.histEdit.clear(); state.errors = []; profSel.clear(); render(); } } }, T("Ακύρωση όλων", "Discard all")),
    h("button", { class: "btn primary", onclick: doSave }, T("Αποθήκευση", "Save")));
}
async function doSave() {
  const NONE_IF_EMPTY = new Set(["club", "nation2"]);   // the import reads an empty cell as "no change"; "none" clears it
  const edits = [...state.pending.entries()].map(([staff_id, d]) => ({ staff_id, kind: d.kind,
    fields: Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, NONE_IF_EMPTY.has(k) && String(v).trim() === "" ? "none" : v])) }));
  const history = [...state.histEdit.entries()].map(([staff_id, rows]) => ({ staff_id, rows: rows.map(r => ({ year: r.year, club: r.club, loan: r.loan, apps: r.apps, goals: r.goals })) }));
  try {
    const r = await core("edSave", T("Αποθήκευση και επαλήθευση…", "Saving and verifying…"), state.dir, { edits, history });
    if (!r.ok) {
      const place = r.errors.find((e: string) => /no free place: \{/.test(e));
      if (place) { placeError(place); state.errors = r.errors.filter((e: string) => e !== place); render(); return; }
      state.errors = r.errors; toast(T("Δεν αποθηκεύτηκε τίποτα — δες τα σφάλματα.", "Nothing was saved — see the errors.")); render(); return;
    }
    logged("edit", [...edits.map(e => `${nameCache.get(e.staff_id) ?? "staff " + e.staff_id}: ${Object.entries(e.fields).map(([k, v]) => `${k}=${v}`).join(", ")}`), ...history.map(h => `${nameCache.get(h.staff_id) ?? "staff " + h.staff_id}: career history (${h.rows.length} lines)`)].join(" | ").slice(0, 2000), r.backups);
    toast(T("Αποθηκεύτηκε και επαληθεύτηκε. Αντίγραφο ασφαλείας: ", "Saved and verified. Backup: ") + r.backups.join(", "));
    state.pending.clear(); state.histEdit.clear(); state.errors = [];
    if (state.cur) state.cur = await core("edGet", null, state.dir, state.cur.staff_id);
    const kind = state.tab as Kind;
    if (kind === "players" || kind === "nonplayers") await search(kind, false); else render();
  } catch (e: any) { if (!placeError(e.message)) { state.errors = [e.message]; render(); } }
}

// ---------------------------------------------------------------- about
function viewAbout(m: HTMLElement) {
  if (!appVersion) cm.version().then(v => { appVersion = v; if (state.tab === "about") render(); }).catch(() => {});
  m.append(h("h1", {}, T("Σχετικά", "About")), h("div", { class: "card about" },
    h("div", { class: "row aboutrow" }, h("img", { class: "aboutlogo", src: "icon.png", alt: "" }),
      h("div", {}, h("div", { class: "abouttitle" }, "CM Database Tool"), h("div", { class: "d" }, T("Έκδοση ", "Version ") + (appVersion || "7.7")))),
    h("p", {}, T("Εργαλείο για τη βάση δεδομένων του Championship Manager 01/02: επεξεργασία, δημιουργία και διαγραφή παικτών, staff, συλλόγων, εθνών, διοργανώσεων, γηπέδων, βραβείων και δανεισμών· εξαγωγή και εισαγωγή σε Excel/CSV· έλεγχος, σύγκριση και επιδιόρθωση της βάσης. Πριν από κάθε εγγραφή κρατιέται αντίγραφο ασφαλείας και μετά γίνεται επαλήθευση από το δίσκο· κάθε αλλαγή αναιρείται.",
      "A tool for the Championship Manager 01/02 database: edit, create and delete players, staff, clubs, nations, competitions, stadiums, awards and loans; export to and import from Excel/CSV; check, compare and repair the database. A backup is kept before every write and the result is verified from disk afterwards; every change can be undone.")),
    h("p", { class: "d" }, T("Το Championship Manager 01/02 ανήκει στους δικαιούχους του. Χρήση με δική σου ευθύνη· κράτα αντίγραφο της βάσης.", "Championship Manager 01/02 is the property of its respective owners. Use at your own risk; keep a copy of your database.")),
    h("p", {}, T("Ελεύθερο λογισμικό ανοιχτού κώδικα (άδεια MIT): ο καθένας μπορεί να πάρει τον κώδικα. ", "Free and open source software (MIT license): everyone can take the code. "),
      h("a", { href: "#", class: "link", onclick: (ev: Event) => { ev.preventDefault(); void cm.url("https://github.com/Executor21/CM-Database-Tool"); } }, "github.com/Executor21/CM-Database-Tool")),
    h("p", { class: "d" }, T("Κομμάτια του CM 01-02 Bosman Edition (maxevans60): PolyForm Noncommercial, δεν πωλούνται.", "Parts of CM 01-02 Bosman Edition (maxevans60): PolyForm Noncommercial, not for sale.")),
    h("p", { class: "d" }, "© 2026 Executor21")));
}

async function pickDb() {
  const d = await cm.pickFolder(T("Φάκελος Data", "Data folder"), state.dir || localStorage.getItem("cm.dir") || undefined); if (!d) return;
  await openDb(await core("dataFolder", null, d).catch(() => d));   // the folder of a game leads to its Data folder
}
function onMenu(a: string) {
  if (document.querySelector(".askwrap")) return;   // a question is open: menu waits for its answer
  if (a.startsWith("tab:")) { go(a.slice(4) as typeof state.tab); return; }
  if (a.startsWith("theme:")) { setTheme(a.slice(6) === "light" ? "light" : "dark"); return; }
  if (a.startsWith("lang:")) { setLang(a.slice(5) === "en" ? "en" : "el"); return; }
  if (a === "steps") { setSteps(!showSteps); return; }
  if (a === "open") { void pickDb(); return; }
  if (a === "reload") { if (state.dir) void openDb(state.dir); else void pickDb(); return; }
  if (a === "openFolder") { if (state.dir) void cm.open(state.dir); else toast(T("Διάλεξε πρώτα βάση δεδομένων.", "Choose a database first.")); return; }
  if (a === "save") { if (dirtyCount()) void doSave(); else toast(T("Καμία αλλαγή για αποθήκευση.", "No changes to save.")); return; }
  if (a === "undo") { if (state.info && undoInfo) void doUndo(); else toast(T("Δεν υπάρχει αλλαγή για αναίρεση.", "There is no change to undo.")); return; }
}

(async function init() {
  cm.onProgress(onProgress);
  cm.onMenu(onMenu);
  cm.onAsk(async q => cm.answer(q.id, await askChoice(q.message, q.detail, q.buttons, q.defaultId, q.cancelId, q.type)));
  syncMenu();
  cm.onDrop(p => { if (/\.(xlsx|csv)$/i.test(p)) { setImportFile(p); go("import"); render(); } else if (/[\\/]index\.dat$/i.test(p)) void openDb(p.replace(/[\\/]index\.dat$/i, ""));
    else if (!/\.[a-z0-9]{2,4}$/i.test(p)) void openDb(p);   // a folder: the Data folder of a database
    else toast(T("Σύρε αρχείο .xlsx ή .csv, ή τον φάκελο Data.", "Drop an .xlsx or .csv file, or the Data folder.")); });
  cm.version().then(v => { appVersion = v; }).catch(() => {});
  document.documentElement.lang = lang;
  render();
})();



// ================================================================ clubs
const clubState = { ver: -1, q: "", f: {} as { nation?: string; division?: string }, sort: "name", desc: false, res: null as any, cur: null as any, draft: {} as Record<string, string>, ctab: "main", divisions: [] as string[], errors: [] as string[] };
let clubTimer: any = null, clubSeq = 0;
async function clubSearch(quiet = false, fromTop = false) {
  const seq = ++clubSeq;
  if (!clubState.divisions.length) clubState.divisions = (await core("edClubLookups", null, state.dir)).divisions;
  let res: any;
  try { res = await core("edClubList", quiet ? null : T("Αναζήτηση…", "Searching…"), state.dir, clubState.q, clubState.f, clubState.sort, clubState.desc, 0, ALL_ROWS); }
  catch (e: any) { res = { error: e.message }; }
  if (seq !== clubSeq) return;
  clubState.res = res;
  if (fromTop) longListReset("clubs");
  const old = document.getElementById("clublist");
  if (quiet && old && state.tab === "clubs") old.replaceWith(clubListPane()); else render();
}
const clubLive = (ms = 300) => { clearTimeout(clubTimer); clubTimer = setTimeout(() => clubSearch(true, true), ms); };
async function openClub(cid: number) {
  try { clubState.cur = await core("edClubGet", null, state.dir, cid); clubState.draft = {}; clubState.errors = []; clubState.ver = dataVer; } catch (e: any) { toast(e.message); return; }
  render();
}
/** re-reads the club list and the open club (their people, places and counts) after a change made anywhere */
async function refreshClubScreen() {
  const ver = dataVer;
  try {
    if (clubState.cur && !Object.keys(clubState.draft).length) clubState.cur = await core("edClubGet", null, state.dir, clubState.cur.club_id);
    clubState.ver = ver;
    await clubSearch(true);
  } catch { /* the club may be gone after an undo: keep the list */ }
  if (state.tab === "clubs") render();
}
function viewClubs(m: HTMLElement) {
  m.append(h("div", { class: "row ed-head" }, h("h1", { class: "grow" }, T("Σύλλογοι", "Clubs"))));
  const lk = state.lookups!;
  m.append(h("div", { class: "card ed-filters" }, h("div", { class: "row" },
    h("div", { class: "combo has-x grow" }, h("input", { type: "text", id: "cq", value: clubState.q, placeholder: T("Όνομα συλλόγου, έθνος ή club_id… (ψάχνει όσο γράφεις)", "Club name, nation or club_id… (searches as you type)"), oninput: (e: any) => { clubState.q = e.target.value; clubLive(); } }),
      h("button", { class: "clearx", onclick: () => { clubState.q = ""; ($("cq") as HTMLInputElement).value = ""; clubLive(0); } }, "✕")),
    combo(clubState.f.nation ?? "", lk.nations, T("Έθνος", "Nation"), v => { clubState.f.nation = v; if (!v || lk.nations.includes(v)) clubLive(0); }, "f-combo", true),
    combo(clubState.f.division ?? "", clubState.divisions, T("Κατηγορία", "Division"), v => { clubState.f.division = v; if (!v || clubState.divisions.includes(v)) clubLive(0); }, "f-combo", true))));
  m.append(h("div", { class: "ed-split" }, clubListPane(), h("div", { class: "ed-panel card" }, clubPanel())));
}
function clubListPane(): HTMLElement {
  const r = clubState.res, pane = h("div", { class: "ed-list card", id: "clublist" });
  if (!r) { pane.append(h("div", { class: "small" }, T("Φόρτωση…", "Loading…"))); return pane; }
  if (r.error) { pane.append(h("div", { class: "msg bad" }, r.error)); return pane; }
  const cols: [string, string][] = [["name", T("Όνομα", "Name")], ["nation", T("Έθνος", "Nation")], ["division", T("Κατηγορία", "Division")], ["reputation", T("Φήμη", "Rep.")], ["players", T("Παίκτες", "Players")], ["cash", T("Χρήματα", "Cash")]];
  const sortBy = (k: string) => { if (clubState.sort === k) clubState.desc = !clubState.desc; else { clubState.sort = k; clubState.desc = ["reputation", "players", "cash"].includes(k); } clubSearch(false, true); };
  const body = longRows("tbody", {}, r.rows, (c: any) => h("tr", { class: "click" + (clubState.cur?.club_id === c.club_id ? " hl" : ""), onclick: () => openClub(c.club_id) },
    ...cols.map(([k]) => h("td", { class: ["reputation", "players", "cash"].includes(k) ? "r" : "" }, k === "cash" ? "£" + num(c.cash) : String(c[k] ?? "")))), "clubs");
  pane.append(h("div", { class: "row" }, h("b", {}, T(`${num(r.total)} σύλλογοι`, `${num(r.total)} clubs`))),
    h("div", { class: "tbl ed-tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...cols.map(([k, l]) => h("th", { class: "sortable", onclick: () => sortBy(k) }, l + (clubState.sort === k ? (clubState.desc ? " ▾" : " ▴") : ""))))), body)));
  return pane;
}
const CL: Record<string, [string, string]> = { long_name: ["Όνομα", "Name"], short_name: ["Σύντομο όνομα", "Short name"], nation: ["Έθνος", "Nation"], division: ["Κατηγορία", "Division"], last_division: ["Προηγ. κατηγορία", "Last division"],
  reserve_division: ["Κατηγορία ρεζέρβας", "Reserve division"], reputation: ["Φήμη (0–20)", "Reputation (0–20)"], cash: ["Χρήματα (£)", "Cash (£)"], attendance: ["Μέση προσέλευση", "Attendance"], min_attendance: ["Ελάχ. προσέλευση", "Min. attendance"],
  max_attendance: ["Μέγ. προσέλευση", "Max. attendance"], training: ["Προπονητικές εγκαταστάσεις (0–20)", "Training facilities (0–20)"], professional_status: ["Καθεστώς (0–3)", "Status (0–3)"], last_position: ["Περσινή θέση", "Last position"], plc: ["PLC (-1/0)", "PLC (-1/0)"] };
function clubPanel(): HTMLElement {
  const c = clubState.cur;
  if (!c) return h("div", { class: "small ed-empty" }, T("Διάλεξε σύλλογο από τη λίστα.", "Pick a club from the list."));
  const d = clubState.draft, box = h("div", {});
  const val = (k: string) => (k in d ? d[k] : String(c.row[k] ?? ""));
  const fld = (k: string, list?: string[]) => {
    const wrap = h("label", { class: "fld" + (k in d ? " changed" : ""), "data-hint": CLUB_FIELD[k] ? T(...CLUB_FIELD[k]) : undefined }, h("span", {}, CL[k] ? T(CL[k][0], CL[k][1]) : k));
    const on = (v: string) => { if (v === String(c.row[k] ?? "")) delete d[k]; else d[k] = v; wrap.classList.toggle("changed", k in d); paintSave(); };
    wrap.append(list ? combo(val(k), list, "", on, "", k === "reserve_division" || k === "last_division") : h("input", { type: ["long_name", "short_name"].includes(k) ? "text" : "number", value: val(k), oninput: (e: any) => on(e.target.value) }));
    return wrap;
  };
  const saveBtn = h("button", { class: "btn primary" }, T("Αποθήκευση", "Save"));
  const paintSave = () => { (saveBtn as HTMLButtonElement).disabled = !Object.keys(d).length; };
  saveBtn.addEventListener("click", async () => {
    const fields = { ...d };
    for (const k of ["division", "last_division", "reserve_division"]) if (k in fields && fields[k].trim() === "") fields[k + "_id"] = "-1", delete fields[k];
    try {
      const r = await core("edClubSave", T("Αποθήκευση και επαλήθευση…", "Saving and verifying…"), state.dir, c.club_id, fields);
      if (!r.ok) { clubState.errors = r.errors; render(); return; }
      logged("club", `${c.row.long_name}: ${Object.entries(fields).map(([k, v]) => `${k}=${v}`).join(", ")}`, r.backup);
      toast(T("Αποθηκεύτηκε. Αντίγραφο: ", "Saved. Backup: ") + r.backup);
      state.lookups = await core("edLookups", null, state.dir);
      await openClub(c.club_id); clubSearch(true);
    } catch (e: any) { clubState.errors = [e.message]; render(); }
  });
  paintSave();
  const tabs: [string, string][] = [["main", T("Στοιχεία", "Details")], ["roster", T("Ρόστερ", "People")], ["kit", T("Χρώματα, γήπεδο, σχέσεις", "Kit, stadium, relations")], ["titles", T("Τίτλοι", "Titles") + ` (${c.titles.length})`]];
  box.append(h("div", { class: "row" }, h("div", { class: "grow" }, h("div", { class: "ed-name" }, c.row.long_name), h("div", { class: "small" }, `club_id ${c.club_id} · ${c.row.nation} · ${c.row.division || "—"}`)), h("button", { class: "btn danger", id: "delrow", onclick: () => deleteRow("clubs", c.club_id, c.row.long_name) }, T("Διαγραφή…", "Delete…")), saveBtn),
    h("div", { class: "ed-tabs" }, ...tabs.map(([id, l]) => h("button", { class: clubState.ctab === id ? "on" : "", onclick: () => { clubState.ctab = id; render(); } }, l))));
  if (clubState.ctab === "main") {
    box.append(hintBar(), h("div", { class: "fgrid" }, lockName(fld("long_name"), "club", c.row.long_name), fld("short_name"), fld("nation", state.lookups!.nations), fld("division", clubState.divisions), fld("last_division", clubState.divisions), fld("reserve_division", clubState.divisions),
      ...["reputation", "cash", "training", "professional_status", "last_position", "attendance", "min_attendance", "max_attendance", "plc"].map(k => fld(k))),
      c.row.division ? swapRow(c) : "",
      h("div", { class: "small" }, (c.stadium ? T(`Γήπεδο: ${c.stadium.name} (${num(c.stadium.capacity)} θέσεις)`, `Stadium: ${c.stadium.name} (${num(c.stadium.capacity)} capacity)`) : "") + (c.rivals.length ? " · " + T("Αντίπαλοι: ", "Rivals: ") + c.rivals.join(", ") : "")));
  } else if (clubState.ctab === "kit") {
    box.append(clubKitPanel(c));
  } else if (clubState.ctab === "roster") {
    if (c.failed.length) box.append(h("div", { class: "msg bad" }, T("⚠ Χωρίς θέση (το παιχνίδι μπορεί να σταματήσει με σφάλμα): ", "⚠ Without a place (the game can stop with an error): ") + c.failed.map((x: any) => `${x.name} (${x.job})`).join(", ")));
    for (const g of c.roster) box.append(h("div", { class: "rgroup" }, h("div", { class: "rhead" }, `${g.name} `, h("span", { class: "small" }, `${g.people.length}/${g.limit}`)),
      h("div", { class: "rpeople" }, ...(g.people.length ? g.people.map((x: any) => h("button", { class: "pchip", title: x.job, onclick: async () => { const k: Kind = x.player ? "players" : "nonplayers"; state.tab = k; state.ptab = "main"; state.creating = null; if (!state.list[k].res) await search(k, true); await openPerson(x.staff_id); } }, x.name)) : [h("span", { class: "small" }, "—")]))));
    box.append(h("div", { class: "small" }, T("Κλικ σε όνομα για να ανοίξει το άτομο.", "Click a name to open the person.")));
  } else {
    box.append(c.titles.length ? h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, T("Χρονιά", "Year")), h("th", {}, T("Διοργάνωση", "Competition")), h("th", {}, T("Θέση", "Place")))),
      h("tbody", {}, ...c.titles.map((t: any) => h("tr", {}, h("td", {}, String(t.year)), h("td", {}, t.competition), h("td", {}, t.place === 1 ? "🏆 1" : String(t.place)))))))
      : h("div", { class: "small" }, T("Κανένας τίτλος στο ιστορικό.", "No titles in the history.")),
      h("div", { class: "small" }, T("Οι τίτλοι αλλάζουν από «Έθνη & Διοργανώσεις» → διοργάνωση → Ιστορικό.", "Titles are changed in “Nations & Competitions” → competition → History.")));
  }
  if (clubState.errors.length) box.append(h("div", { class: "msg bad" }, h("ul", { class: "errs" }, ...clubState.errors.map(e => h("li", {}, e)))));
  return box;
}

// ================================================================ deleting a club, stadium or city
type RowKind = "clubs" | "stadia" | "cities";
const andMore = (who: string[], n: number) => who.join(", ") + (n > who.length ? T(` και ακόμα ${num(n - who.length)}`, ` and ${num(n - who.length)} more`) : "");
/** why it cannot go, in the words of this app */
function blockText(kind: RowKind, b: any): string {
  const who = andMore(b.who, b.n);
  switch (b.code) {
    case "key": case "code": return T("Το παιχνίδι ψάχνει αυτόν τον σύλλογο με το όνομά του. Χωρίς αυτόν δεν ξεκινά ή σταματά με σφάλμα.", "The game looks this club up by its name. Without it the game does not start, or stops with an error.");
    case "people": return T(`${num(b.n)} άτομα ανήκουν στον σύλλογο: ${who}. Δώσ' τους άλλον σύλλογο, σβήσ' τους ή άφησέ τους χωρίς σύλλογο με την επιλογή πιο κάτω.`, `${num(b.n)} people belong to the club: ${who}. Give them another club, delete them, or let them stay without a club with the option below.`);
    case "winner": return T(`Είναι νικητής στο ιστορικό διοργανώσεων: ${who}. Άλλαξε πρώτα αυτές τις γραμμές στο «Έθνη & Διοργανώσεις» → διοργάνωση → Ιστορικό.`, `It is a winner in the competition history: ${who}. Change these lines first in “Nations & Competitions” → competition → History.`);
    case "euro": return T(`Είναι ο τελευταίος σύλλογος της χώρας ${b.who[0]}, που έχει γραμμή «*» στο euro.cfg. Χωρίς σύλλογο το παιχνίδι κολλάει στην αρχή.`, `It is the last club of ${b.who[0]}, which has a “*” line in euro.cfg. Without a club the game hangs at its start.`);
    case "division": return T(`Η διοργάνωση ${b.who[0]} θέλει τουλάχιστον ${b.n} συλλόγους, αλλιώς δεν ξεκινά νέο παιχνίδι. Βάλε πρώτα άλλον σύλλογο στη θέση του.`, `${b.who[0]} needs at least ${b.n} clubs, or a new game does not start. Put another club in its place first.`);
    case "league": return T(`Τον χρειάζεται ένα πρωτάθλημα ή κύπελλο του παιχνιδιού: ${b.who[0]}`, `A league or cup of the game needs it: ${b.who[0]}`);
    default: return kind === "stadia" ? T(`Το χρησιμοποιούν: ${who}. Διάλεξε ποιο γήπεδο θα πάρουν.`, `It is used by: ${who}. Choose the stadium they get instead.`) : T(`Τη χρησιμοποιούν: ${who}. Διάλεξε ποια πόλη θα πάρουν.`, `It is used by: ${who}. Choose the city they get instead.`);
  }
}
function effectText(kind: RowKind, e: any, to: string): string {
  const n = num(e.n), one = e.n === 1;
  switch (e.code) {
    case "freed": return T(one ? "1 άτομο μένει χωρίς σύλλογο." : `${n} άτομα μένουν χωρίς σύλλογο.`, one ? "1 person stays without a club." : `${n} people stay without a club.`);
    case "moved": return kind === "stadia" ? T(`Σύλλογοι ή έθνη που παίρνουν το «${to}»: ${n}`, `Clubs or nations that get “${to}”: ${n}`) : T(`Γήπεδα ή έθνη που παίρνουν την πόλη «${to}»: ${n}`, `Stadiums or nations that get “${to}”: ${n}`);
    case "rival": return T(`Σύλλογοι που χάνουν έναν αντίπαλο: ${n}`, `Clubs that lose a rival: ${n}`);
    case "favourite": return T(`Αγαπημένοι ή αντιπαθείς σύλλογοι ατόμων που αδειάζουν: ${n}`, `Favourite or disliked clubs of people that become empty: ${n}`);
    case "career": return T(`Γραμμές καριέρας που μένουν χωρίς σύλλογο: ${n}`, `Career lines that stay without a club: ${n}`);
    case "places": return T(`2ες θέσεις, 3ες θέσεις ή διοργανωτές στο ιστορικό που αδειάζουν: ${n}`, `Second, third or host places in the history that become empty: ${n}`);
    case "second_stadium": return T(`Σύλλογοι που μένουν χωρίς δεύτερο γήπεδο: ${n}`, `Clubs that stay without a second stadium: ${n}`);
    case "nearby": return T(`Γήπεδα που μένουν χωρίς κοντινό γήπεδο: ${n}`, `Stadiums that stay without a nearby stadium: ${n}`);
    case "referee": return T(`Διαιτητές που μένουν χωρίς πόλη: ${n}`, `Officials that stay without a city: ${n}`);
    case "euro_line": return T(`Γραμμές που φεύγουν από το euro.cfg: ${n}`, `Lines that leave euro.cfg: ${n}`);
    case "setup_line": return T(`Γραμμές που φεύγουν από το player_setup.cfg (δανεισμοί, μεταγραφές, τραυματισμοί): ${n}`, `Lines that leave player_setup.cfg (loans, transfers, injuries): ${n}`);
    default: return T("Η χώρα του μένει χωρίς σύλλογο: μην τη διαλέξεις για να παιχτεί.", "Its nation stays without a club: do not choose it as a playable nation.");
  }
}
/** shows what the delete does, or why it cannot be done, before anything is written */
async function deleteRow(kind: RowKind, id: number, name: string) {
  if (!savedFirst()) return;
  const opts: { to?: number; people?: string } = {}; let toName = "";
  let plan: any; try { plan = await core("planDelete", T("Έλεγχος συνδέσεων…", "Checking the links…"), state.dir, kind, [id], opts); if (kind !== "clubs") await stadiumLookups(); } catch (e: any) { toast(e.message); return; }
  const people0 = plan.blocks.find((b: any) => b.code === "people"), used = plan.blocks.some((b: any) => b.code === "used");
  document.querySelector(".askwrap.delbox")?.remove();
  const box = h("div", { class: "askwrap delbox" }), body = h("div", {}), yes = h("button", { class: "btn danger" }, T("Διαγραφή", "Delete")) as HTMLButtonElement;
  const close = () => box.remove(), list = (items: string[], cls = "") => h("ul", { class: "delist " + cls }, ...items.map(x => h("li", {}, x)));
  const paint = () => {
    yes.disabled = plan.blocks.length > 0;
    body.replaceChildren(...(plan.blocks.length ? [h("div", { class: "msg bad" }, h("b", {}, T("Δεν μπορεί να διαγραφεί ακόμα:", "It cannot be deleted yet:")), list(plan.blocks.map((b: any) => blockText(kind, b))))]
      : [plan.effects.length ? h("div", {}, h("b", {}, T("Τι αλλάζει μαζί:", "What changes with it:")), list(plan.effects.map((e: any) => effectText(kind, e, toName)))) : h("div", {}, T("Τίποτα δεν το χρησιμοποιεί.", "Nothing uses it.")),
        h("div", { class: "small" }, T("Όλες οι άλλες συνδέσεις της βάσης ενημερώνονται. Κρατιέται αντίγραφο, και η «Αναίρεση τελευταίας αλλαγής» τα φέρνει πίσω.", "Every other link of the database is updated. A backup is kept, and “Undo Last Change” brings it back."))]));
  };
  const again = async () => { try { plan = await core("planDelete", null, state.dir, kind, [id], opts); } catch (e: any) { toast(e.message); return; } paint(); };
  yes.addEventListener("click", async () => {
    yes.disabled = true;
    try {
      const r = await core("deleteRows", T("Διαγραφή και επαλήθευση…", "Deleting and verifying…"), state.dir, kind, [id], opts); close();
      const tab = state.tab, sub = moreState.sub, q = kind === "clubs" ? clubState.q : moreState.q;
      logged("delete", `Deleted ${{ clubs: "the club", stadia: "the stadium", cities: "the city" }[kind]} ${name} (${{ clubs: "club_id", stadia: "stadium_id", cities: "city_id" }[kind]} ${id})${toName ? `, replaced by ${toName}` : ""}`, r.backup);
      resetForDb(); clubState.q = kind === "clubs" ? q : clubState.q; moreState.sub = sub; moreState.q = kind === "clubs" ? "" : q;   // the numbers of the rows are new: no screen keeps the old ones
      state.info = await core("dbInfo", null, state.dir); state.lookups = await core("edLookups", null, state.dir);
      if (state.tab === tab) { if (kind === "clubs") await clubSearch(); else await moreLoad(); }
      toast(T(`Διαγράφηκε: ${name}. Αντίγραφο: ${r.backup}`, `Deleted: ${name}. Backup: ${r.backup}`));
    } catch (e: any) { close(); toast(e.message); }
  });
  const items = kind === "clubs" ? [] : (kind === "stadia" ? stadiumLk!.stadiums : stadiumLk!.cities).filter(x => !x.endsWith(`(#${id})`));
  box.append(h("div", { class: "askbox card" }, h("div", { class: "ed-name" }, T(`Διαγραφή: ${name}`, `Delete: ${name}`)), body,
    people0 ? h("label", { class: "opt" }, h("input", { type: "checkbox", id: "delfree", onchange: (e: any) => { if (e.target.checked) opts.people = "free"; else delete opts.people; void again(); } }), h("div", {}, T(`Κράτα τα ${num(people0.n)} άτομα στη βάση χωρίς σύλλογο`, `Keep Its ${num(people0.n)} People In The Database Without A Club`))) : "",
    used ? h("label", { class: "fld" }, h("span", {}, kind === "stadia" ? T("Γήπεδο που παίρνει τη θέση του", "Stadium That Takes Its Place") : T("Πόλη που παίρνει τη θέση της", "City That Takes Its Place")),
      combo("", items, T("Διάλεξε από τη λίστα…", "Choose from the list…"), v => { const m = /\(#(\d+)\)\s*$/.exec(v), to = m && items.includes(v) ? Number(m[1]) : undefined; if (to === opts.to) return; if (to === undefined) { delete opts.to; toName = ""; } else { opts.to = to; toName = v.replace(/( — .*)?\s*\(#\d+\)\s*$/, ""); } void again(); })) : "",
    h("div", { class: "row" }, h("span", { class: "grow" }), h("button", { class: "btn", id: "delno", onclick: close }, T("Άκυρο", "Cancel")), yes)));
  box.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Escape") close(); });
  paint(); document.body.append(box); (document.getElementById("delno") as HTMLElement).focus();
}

// ================================================================ nations & competitions
const worldState = { sub: "nations" as "nations" | "club" | "nation", q: "", nations: [] as any[], comps: { club: [] as any[], nation: [] as any[] }, cur: null as any, draft: {} as Record<string, string>, hist: null as any[] | null, teams: [] as string[], errors: [] as string[] };
async function worldLoad() {
  try {
    worldState.nations = await core("edNationList", null, state.dir, "");
    worldState.comps.club = await core("edCompList", null, state.dir, "club", "");
    worldState.comps.nation = await core("edCompList", null, state.dir, "nation", "");
    if (!worldState.teams.length) worldState.teams = await core("edNationalTeams", null, state.dir);
  } catch (e: any) { toast(e.message); }
  render();
}
async function openWorld(id: number) {
  try {
    worldState.cur = worldState.sub === "nations" ? await core("edNationGet", null, state.dir, id) : await core("edCompGet", null, state.dir, worldState.sub, id);
    if (worldState.sub === "nations") await stadiumLookups();
    worldState.draft = {}; worldState.hist = null; worldState.errors = [];
  } catch (e: any) { toast(e.message); return; }
  render();
}
function viewWorld(m: HTMLElement) {
  m.append(h("div", { class: "row ed-head" }, h("h1", { class: "grow" }, T("Έθνη & Διοργανώσεις", "Nations & Competitions"))));
  const subs: [typeof worldState.sub, string][] = [["nations", T("Έθνη", "Nations")], ["club", T("Διοργανώσεις συλλόγων", "Club competitions")], ["nation", T("Διοργανώσεις εθνικών", "International competitions")]];
  m.append(h("div", { class: "ed-tabs" }, ...subs.map(([id, l]) => h("button", { class: worldState.sub === id ? "on" : "", onclick: () => { worldState.sub = id; worldState.cur = null; worldState.q = ""; render(); } }, l))));
  const q = norm2(worldState.q);
  const list = worldState.sub === "nations" ? worldState.nations : worldState.comps[worldState.sub];
  const rows = list.filter((x: any) => !q || norm2(x.name).includes(q) || norm2(x.nation ?? "").includes(q) || norm2(x.three ?? "").includes(q));
  const cols: [string, string][] = worldState.sub === "nations" ? [["name", T("Έθνος", "Nation")], ["three", "3"], ["reputation", T("Φήμη", "Rep.")], ["standard", T("Επίπεδο πρωταθλήματος", "League std.")], ["clubs", T("Σύλλογοι", "Clubs")], ["staff", T("Άτομα", "People")]]
    : [["name", T("Διοργάνωση", "Competition")], ["nation", T("Έθνος", "Nation")], ["reputation", T("Φήμη", "Rep.")], ["history", T("Ιστορικό", "History")]];
  const idKey = worldState.sub === "nations" ? "nation_id" : "comp_id";
  const body = longRows("tbody", {}, rows, (x: any) => h("tr", { class: "click" + (worldState.cur && worldState.cur[idKey] === x[idKey] ? " hl" : ""), onclick: () => openWorld(x[idKey]) }, ...cols.map(([k]) => h("td", {}, String(x[k] ?? "")))), "world:" + worldState.sub, q);
  const left = h("div", { class: "ed-list card" },
    h("div", { class: "combo has-x" }, h("input", { type: "text", id: "wq", value: worldState.q, placeholder: T("Αναζήτηση…", "Search…"), oninput: (e: any) => { worldState.q = e.target.value; clearTimeout(clubTimer); clubTimer = setTimeout(() => { render(); const i = $("wq") as HTMLInputElement; i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } }),
      h("button", { class: "clearx", onclick: () => { worldState.q = ""; render(); } }, "✕")),
    h("div", { class: "small" }, T(`${rows.length} αποτελέσματα`, `${rows.length} results`)),
    h("div", { class: "tbl ed-tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...cols.map(([, l]) => h("th", {}, l)))), body)));
  m.append(h("div", { class: "ed-split" }, left, h("div", { class: "ed-panel card" }, worldPanel())));
}
function norm2(s: string): string { return String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function worldPanel(): HTMLElement {
  const c = worldState.cur;
  if (!c) return h("div", { class: "small ed-empty" }, T("Διάλεξε από τη λίστα.", "Pick one from the list."));
  const isNation = worldState.sub === "nations", d = worldState.draft, box = h("div", {});
  const LBL: Record<string, [string, string]> = { name: ["Όνομα", "Name"], short_name: ["Σύντομο όνομα", "Short name"], three: ["Συντομογραφία (3)", "Short code (3)"], nationality: ["Εθνικότητα (επίθετο)", "Nationality"],
    reputation: isNation ? ["Φήμη (0–10000)", "Reputation (0–10000)"] : ["Φήμη (0–20)", "Reputation (0–20)"], standard: ["Επίπεδο πρωταθλήματος (0–20)", "League standard (0–20)"],
    capital: ["Πρωτεύουσα", "Capital"], stadium: ["Εθνικό γήπεδο", "National stadium"], development: ["Επίπεδο ανάπτυξης", "State of development"], eu: ["Μέλος ΕΕ / ΕΟΧ", "EU / EEA member"],
    importance: ["Σημασία στο παιχνίδι (1–4)", "Game importance (1–4)"], region: ["Περιοχή (0–14)", "Region (0–14)"], sub_region: ["Υποπεριοχή (0–24)", "Sub-region (0–24)"], fifa_points: ["Βαθμοί FIFA", "FIFA ranking points"],
    rival_1: ["Αντίπαλος 1", "Rival 1"], rival_2: ["Αντίπαλος 2", "Rival 2"], rival_3: ["Αντίπαλος 3", "Rival 3"],
    ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(k => [`uefa_${k}`, [k === 6 ? "Τελευταία" : `${k}`, k === 6 ? "Last" : `${k}`] as [string, string]])) };
  const fld = (k: string, num = false) => {
    const wrap = h("label", { class: "fld" + (k in d ? " changed" : "") }, h("span", {}, T(LBL[k][0], LBL[k][1])));
    wrap.append(h("input", { type: num ? "number" : "text", value: k in d ? d[k] : String(c[k] ?? ""), oninput: (e: any) => { if (e.target.value === String(c[k] ?? "")) delete d[k]; else d[k] = e.target.value; wrap.classList.toggle("changed", k in d); } }));
    return wrap;
  };
  const set = (k: string, v: string, wrap: HTMLElement) => { if (v === String(c[k] ?? "")) delete d[k]; else d[k] = v; wrap.classList.toggle("changed", k in d); };
  const cmb = (k: string, list: string[]) => { const wrap = h("label", { class: "fld" + (k in d ? " changed" : "") }, h("span", {}, T(LBL[k][0], LBL[k][1]))); wrap.append(combo(k in d ? d[k] : String(c[k] ?? ""), list, "", v => set(k, v, wrap), "", true)); return wrap; };
  const sel = (k: string, opts: [string, string][]) => {
    const wrap = h("label", { class: "fld" + (k in d ? " changed" : "") }, h("span", {}, T(LBL[k][0], LBL[k][1]))), cur = k in d ? d[k] : String(c[k] ?? "");
    wrap.append(h("select", { onchange: (e: any) => set(k, e.target.value, wrap) }, ...opts.map(([v, l]) => h("option", { value: v, selected: v === cur }, l))));
    return wrap;
  };
  const save = async () => {
    try {
      const hist = worldState.hist ? worldState.hist.map(x => ({ year: x.year, winner: x.winner, runner_up: x.runner_up, third: x.third })) : undefined;
      const r = isNation ? await core("edNationSave", T("Αποθήκευση…", "Saving…"), state.dir, c.nation_id, d) : await core("edCompSave", T("Αποθήκευση…", "Saving…"), state.dir, worldState.sub, c.comp_id, d, hist);
      if (!r.ok) { worldState.errors = r.errors; render(); return; }
      worldState.teams = [];   // a national team may have a new name
      logged(isNation ? "nation" : "competition", `${c.name}: ${[...Object.entries(d).map(([k, v]) => `${k}=${v}`), ...(hist ? [`history (${hist.length} years)`] : [])].join(", ")}`, r.backup);
      toast(T("Αποθηκεύτηκε. Αντίγραφο: ", "Saved. Backup: ") + r.backup);
      state.lookups = await core("edLookups", null, state.dir); clubState.divisions = [];
      const id = isNation ? c.nation_id : c.comp_id; await worldLoad(); await openWorld(id);
    } catch (e: any) { worldState.errors = [e.message]; render(); }
  };
  box.append(h("div", { class: "row" }, h("div", { class: "grow" }, h("div", { class: "ed-name" }, c.name), h("div", { class: "small" }, isNation ? `nation_id ${c.nation_id} · ${num(c.clubs)} ${T("σύλλογοι", "clubs")} · ${num(c.staff)} ${T("άτομα", "people")}` : `${c.nation || T("διεθνής", "international")}`)),
    h("button", { class: "btn primary", onclick: () => save() }, T("Αποθήκευση", "Save"))));
  const keyKind = isNation ? "nation" : "comp";
  box.append(h("div", { class: "fgrid" }, ...(isNation ? [lockName(fld("name"), keyKind, c.name), fld("short_name"), fld("three"), fld("nationality"), fld("reputation", true), fld("standard", true)] : [lockName(fld("name"), keyKind, c.name), fld("short_name"), fld("three"), fld("reputation", true)])),
    isKey(keyKind, c.name) ? KEY_NOTE() : "");
  if (isNation) {
    const nations = state.lookups!.nations.filter(n => n !== c.name);
    box.append(h("h4", {}, T("Κανόνες και αξίες", "Rules and values")),
      h("div", { class: "fgrid" },
        sel("eu", [["2", T("Ναι (ΕΕ / ΕΟΧ)", "Yes (EU / EEA)")], ["1", T("Όχι", "No")], ["0", T("Δεν έχει οριστεί", "Not set")]]),
        sel("development", [["1", T("Ανεπτυγμένη", "Developed")], ["2", T("Αναπτυσσόμενη", "Developing")], ["3", T("Φτωχή", "Poor")], ["0", T("Δεν έχει οριστεί", "Not set")]]),
        sel("importance", [["1", T("1 (κορυφαία)", "1 (top)")], ["2", "2"], ["3", "3"], ["4", T("4 (μικρή)", "4 (minor)")], ["0", T("Δεν έχει οριστεί", "Not set")]]),
        fld("region", true), fld("sub_region", true), fld("fifa_points")),
      h("div", { class: "small" }, T("ΕΕ / ΕΟΧ: οι παίκτες της μετράνε ως κοινοτικοί (κανόνες ξένων, άδειες εργασίας· η Ελβετία μετράει πάντα ως ΕΕ). Ανάπτυξη και επίπεδο πρωταθλήματος αλλάζουν αξίες παικτών και μισθούς. Σημασία: περιοδείες πηγαίνουν μόνο σε έθνη με 1 ή 2. Περιοχή 14 = UK & Ireland (άδειες εργασίας). Οι βαθμοί FIFA είναι της αρχής του παιχνιδιού.",
        "EU / EEA: its players count as EU nationals (non-EU rules, work permits; Switzerland always counts as EU). Development and league standard change player values and wages. Importance: tours only go to nations with 1 or 2. Region 14 = UK & Ireland (work permits). FIFA points are those at the start of the game.")),
      h("h4", {}, T("Συντελεστές UEFA (παλαιότερη πρώτα· η κατάταξη μετράει τις 5 πρώτες)", "UEFA coefficients (oldest first; the ranking counts the first 5)")),
      h("div", { class: "fgrid uefa-grid" }, ...[1, 2, 3, 4, 5, 6].map(k => fld(`uefa_${k}`))),
      h("h4", {}, T("Πρωτεύουσα, γήπεδο, αντίπαλοι", "Capital, stadium, rivals")),
      h("div", { class: "fgrid" }, cmb("capital", stadiumLk?.cities ?? []), cmb("stadium", stadiumLk?.stadiums ?? []), cmb("rival_1", nations), cmb("rival_2", nations), cmb("rival_3", nations)));
  }
  if (!isNation) {
    const teams = worldState.sub === "club" ? state.lookups!.clubs : worldState.teams;
    const lines = worldState.hist ?? (c.history as any[]).map((x: any) => ({ ...x }));
    const touch = () => { worldState.hist = lines; };
    const body = h("tbody", {});
    lines.forEach((ln: any, i: number) => body.append(h("tr", {},
      h("td", {}, h("input", { type: "number", class: "num", value: String(ln.year), oninput: (e: any) => { ln.year = e.target.value; touch(); } })),
      ...["winner", "runner_up", "third"].map(k => h("td", {}, combo(ln[k] ?? "", teams, "", v => { ln[k] = v; touch(); }, "h-combo", true))),
      h("td", {}, h("button", { class: "btn small", onclick: () => { lines.splice(i, 1); touch(); render(); } }, "✕")))));
    box.append(h("h4", {}, T("Ιστορικό (νικητές)", "History (winners)") + (worldState.hist ? " •" : "")),
      h("div", { class: "tbl" }, h("table", { class: "hist chist" }, h("thead", {}, h("tr", {}, ...[T("Χρονιά", "Year"), T("Νικητής", "Winner"), T("2ος", "Runner-up"), T("3ος", "Third"), ""].map(x => h("th", {}, x)))), body)),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: () => { lines.unshift({ year: String((Number(lines[0]?.year) || 2000) + 1), winner: "", runner_up: "", third: "" }); touch(); render(); } }, T("+ Προσθήκη χρονιάς", "+ Add year")),
        h("span", { class: "small" }, T("Οι αλλαγές γράφονται με το «Αποθήκευση».", "Changes are written with “Save”."))));
  }
  if (worldState.errors.length) box.append(h("div", { class: "msg bad" }, h("ul", { class: "errs" }, ...worldState.errors.map(e => h("li", {}, e)))));
  return box;
}

// ================================================================ check database
/** the title of a check in the language of the screen */
const checkName = (c: any): string => CHECK_T[c.id] ? T(CHECK_T[c.id][0], CHECK_T[c.id][1]) : c.title;
const checkState = { res: null as any[] | null, ways: {} as Record<string, { ways: string[]; recommended: string }>, auto: 0, needsGame: false, notes: [] as string[], pick: {} as Record<string, string>, open: new Set<string>(), running: false, target: "auto" as "auto" | "original" | "bosman" };
const CHECK_T: Record<string, [string, string]> = {
  utf8_text: ["Ονόματα σωσμένα ως UTF-8 (το παιχνίδι δείχνει «JoÃ£o»)", "Names saved as UTF-8 (the game shows “JoÃ£o”)"],
  euro_cfg: ["Δεν υπάρχει euro.cfg στον φάκελο της βάσης", "No euro.cfg in the database folder"],
  brazil_cup: ["Exe που κλείνουν όταν διαλέξεις τη Βραζιλία", "Game exes that close when Brazil is chosen"],
  links_box: ["Άτομα με σύνδεση σε στοιχεία που δεν υπάρχουν", "People linked to data that does not exist"],
  links_kept: ["Συνδέσεις έξω από τον πίνακα, που το παιχνίδι ακολουθεί", "Links past the end of a table that the game follows"],
  links_none: ["Συνδέσεις έξω από τον πίνακα, που το παιχνίδι αγνοεί", "Links past the end of a table that the game ignores"],
  links_awards: ["Βραβεία με νικητή έξω από τα ονόματα ή τα άτομα", "Award winners past the end of the names or people"],
  links_awards_third: ["Γραμμές βραβείων με γραμμένη από πάνω την τρίτη θέση", "Award lines with their third place written over"],
  links_award_names: ["Βραβεία με άλλο όνομα από το άτομο που δείχνουν", "Awards whose name is not the name of the linked person"],
  links_kind: ["Σύλλογος στη θέση εθνικής ομάδας, ή το αντίθετο", "Club where a national team belongs, or the other way round"],
  links_two_clubs: ["Άτομα στη λίστα συλλόγου που δεν είναι ο δικός τους", "People in the list of a club that is not theirs"],
  links_shifted: ["Συνδέσεις που μια διαγραφή μετακίνησε σε λάθος εγγραφή", "Links that a deletion moved to the wrong record"],
  links_np: ["Προτιμώμενοι παίκτες του staff που δεν υπάρχουν", "Preferred players of staff that do not exist"],
  hist_orphan: ["Γραμμές ιστορικού καριέρας χωρίς άτομο", "Career history lines that belong to nobody"],
  hist_year: ["Ιστορικό με χρονιά πριν το 1950 ή από το 2002", "Career history with a year before 1950 or from 2002"],
  hist_noclub: ["Ιστορικό χωρίς σύλλογο", "Career history without a club"],
  job_records: ["Άτομα που η θέση τους θέλει στοιχεία που δεν έχουν", "People whose job needs data they do not have"],
  player_staff: ["Άτομα με θέση Player που έχουν μόνο στοιχεία προπονητή", "People with the job Player who have only staff data"],
  dob_range: ["Ημερομηνίες γέννησης που θα αλλάξει το παιχνίδι", "Dates of birth the game will change"],
  duplicates: ["Πιθανά διπλά (ίδιο όνομα και ημερομηνία)", "Possible duplicates (same name and date)"],
  no_place: ["Άτομα χωρίς θέση στον σύλλογό τους", "People without a place at their club"],
  game_keys: ["Ονόματα που ψάχνει το παιχνίδι και δεν βρίσκει", "Names the game looks for but cannot find"],
  game_keys_new: ["Ονόματα του αρχικού cm0102.exe που αυτή η βάση άλλαξε", "Names of the original cm0102.exe that this database renamed"],
  game_keys_exe: ["Ονόματα του αρχικού cm0102.exe που δεν ψάχνει το exe αυτής της βάσης", "Names of the original cm0102.exe that this database's own exe does not look for"],
  no_place_nat: ["Εθνικές ομάδες με περισσότερο staff απ' όσες θέσεις", "National teams with more staff than places"],
  squad_twice: ["Παίκτες δύο φορές στο ρόστερ του ίδιου συλλόγου", "Players twice in one club's squad"],
  u21_short: ["Έθνη με U21 χωρίς αρκετούς παίκτες (γεννημένοι 1980+)", "Nations whose under-21 side lacks players (born 1980+)"],
  reserve_short: ["Σύλλογοι με ομάδα εφέδρων και λιγότερους από 11 παίκτες", "Clubs with a reserve side and fewer than 11 players"],
  div_no_nation: ["Σύλλογοι σε κατηγορία χωρίς έθνος", "Clubs in a division that have no nation"],
  game_code_names: ["Ονόματα που ψάχνει ο κώδικας του παιχνιδιού (χωρίς μήνυμα στην εκκίνηση)", "Names the game's code looks for (no box at the start)"],
  club_no_nation: ["Άτομα σε συλλόγους χωρίς έθνος", "People at clubs without a nation"],
  club_same_name: ["Σύλλογοι με το ίδιο όνομα", "Clubs with the same name"],
  setup_stop: ["Δανεισμοί που σταματούν το παιχνίδι", "Loans that stop the game"],
  setup_warn: ["Δανεισμοί / μεταγραφές που το παιχνίδι αγνοεί ή δίνει σε άλλον", "Loans / transfers the game skips or gives to someone else"],
  division_size: ["Κατηγορίες με λιγότερες ομάδες απ' όσες θέλει το παιχνίδι", "Divisions with fewer clubs than the game needs"],
  division_size_exe: ["Κατηγορίες με λιγότερες ομάδες απ' όσες θέλει το αρχικό exe", "Divisions with fewer clubs than the original exe needs"],
  zone_nations: ["Ήπειροι με λιγότερα έθνη απ' όσα θέλουν τα προκριματικά", "Continents with fewer nations than the qualifiers need"],
  zone_nations_exe: ["Ήπειροι με λιγότερα έθνη απ' όσα θέλει το αρχικό exe", "Continents with fewer nations than the original exe needs"],
  euro_cfg_names: ["Επικεφαλίδες του euro.cfg που το παιχνίδι δεν βρίσκει", "euro.cfg headers the game cannot find"],
  hist_key: ["Ηπειρωτικά κύπελλα χωρίς τελευταίο νικητή στο ιστορικό", "Continental cups the game asks for a last winner that have none"],
  hist_more: ["Διοργανώσεις που η καθαρή βάση έχει ιστορικό και αυτή όχι", "Competitions the clean database has a history for and this one has none"],
  euro_cfg_clubs: ["Γραμμές του euro.cfg που δεν είναι ομάδα του έθνους από πάνω", "euro.cfg lines that are no club of the nation above them"],
  nat_teams: ["Εθνικές ομάδες που δεν είναι δύο ανά έθνος στο τέλος του πίνακα", "National teams that are not two per nation at the end of the table"],
  nation_no_clubs: ["Έθνη με διοργανώσεις και χωρίς ομάδες", "Nations with competitions and no clubs"],
  coach_slots: ["Προπονητές που δεν είναι στις 5 θέσεις προπονητών της ομάδας τους", "Coaches who are not in the 5 coach places of their club"],
  bra_states: ["Βραζιλιάνικα πρωταθλήματα πολιτειών με λιγότερες ομάδες απ' όσες γεμίζει το παιχνίδι", "Brazilian state leagues with fewer clubs than the game fills them with"],
  mls_clubs: ["Οι δώδεκα ομάδες της MLS", "The twelve MLS clubs"],
  japan_cup: ["Ιαπωνικές ομάδες που χρειάζεται το Emperor's Cup", "Japanese clubs the Emperor's Cup needs"],
  size_open: ["Μεγέθη λιγκών που ο κώδικας και η καθαρή βάση διαφωνούν", "League sizes where the code and the clean database disagree"],
  eng_rep: ["Αγγλικές ομάδες λίγκας με φήμη 500 ή λιγότερη", "English league clubs of 500 reputation or less"],
  fa_cup_conf: ["English Conference με περισσότερες ομάδες απ' όσες παίρνει το FA Cup", "English Conference with more clubs than the FA Cup takes"],
  leinster_cup: ["Ιρλανδικές ομάδες που χρειάζεται το Leinster Senior Cup", "Irish clubs the Leinster Senior Cup needs"],
  nation_rep: ["Έθνη με φήμη που κλείνει το παιχνίδι", "Nations whose reputation closes the game"],
  euro_nations_max: ["Περισσότερα ευρωπαϊκά έθνη απ' όσα χωράει το παιχνίδι", "More European nations than the game has room for"],
  senior_short: ["Έθνη που η εθνική ανδρών δεν έχει αρκετούς παίκτες", "Nations whose senior side lacks players"],
  nick_long: ["Κοινά ονόματα με 32 γράμματα ή περισσότερα", "Common names of 32 letters or more"],
  names_question: ["Άτομα που το παιχνίδι δείχνει με ? στο όνομα", "People the game shows with a ? in their name"],
  name_brackets: ["Ονόματα με [ ή {", "Names with [ or {"],
  neutral_ref: ["Ήπειροι με λιγότερα από τρία έθνη", "Continents with fewer than three nations"],
  lang_names: ["Ονόματα που υπάρχουν μόνο στη βάση (παίξε το παιχνίδι στα αγγλικά)", "Names that exist only in the database (play the game in English)"],
  date_note: ["Date..cpp 114 / 121 (άγνωστη αιτία)", "Date..cpp 114 / 121 (cause not known)"],
  irish_size: ["Ιρλανδικές λίγκες με μέγεθος που το παιχνίδι δεν φτιάχνει", "Irish leagues with a size the game cannot build"],
  name_runs: ["Χώρες που οι νέοι παίκτες τους θα έπαιρναν ξένα ονόματα", "Nations whose new players would get foreign names"],
  name_index: ["Ονόματα που δεν διαβάζει το παιχνίδι", "Names the game does not read"],
  derived: ["Λίστες συλλόγων και μετρητές που δεν ταιριάζουν", "Club lists and counters that do not match"],
  orphans: ["Στοιχεία παίκτη / staff χωρίς άτομο", "Player / staff data that belongs to nobody"],
};
const INFO_T: Record<string, string> = {
  utf8_text: "Το παιχνίδι διαβάζει ένα byte για κάθε γράμμα (Windows-1252). Αυτά τα ονόματα τα έσωσε άλλο πρόγραμμα ως UTF-8, με δύο byte, γι' αυτό φαίνονται λάθος (JoÃ£o αντί για João). Η διόρθωση τα γράφει όπως τα διαβάζει το παιχνίδι, και τα ίδια ονόματα στο player_setup.cfg.",
  euro_cfg: "Κάθε βάση έχει δικό της euro.cfg (οι ευρωπαϊκές διοργανώσεις), που μπαίνει μαζί της στον φάκελο Data του παιχνιδιού. Χωρίς αυτό, ή με το euro.cfg άλλης βάσης, ένα νέο παιχνίδι μπορεί να σταματήσει στο «Initialising game data». Αντίγραψε το euro.cfg ΑΥΤΗΣ της βάσης δίπλα στα αρχεία .dat. Μερικές παλιές βάσεις παίζουν χωρίς αυτό, γι' αυτό είναι μόνο προειδοποίηση.",
  brazil_cup: "Το exe δίπλα στη βάση έχει κλειστό το Brazilian Champions Cup (Big On-Off Switch). Όταν η Βραζιλία είναι στα πρωταθλήματα ενός νέου παιχνιδιού, το παιχνίδι γεμίζει αυτό το κύπελλο χωρίς να δει αν υπάρχει, και κλείνει αμέσως χωρίς μήνυμα (δοκιμασμένο μέσα στο παιχνίδι). Μη διαλέξεις τη Βραζιλία με αυτό το exe. Λύση είναι ένα νέο exe: στο «Προσαρμογή στο CM0102» άφησε τη Βραζιλία ανοιχτή, ή κλείσε την με τσεκαρισμένο το «Κρύψε τα κλειστά πρωταθλήματα», ώστε να μη διαλέγεται.",
  links_box: "Ο αριθμός των στοιχείων παίκτη, των στοιχείων staff ή των προτιμήσεων ενός ατόμου είναι έξω από εκείνον τον πίνακα. Το παιχνίδι βγάζει ένα κουτί σφάλματος για το καθένα και συνεχίζει χωρίς τα στοιχεία. Οι άλλοι έλεγχοι χρειάζονται αυτές τις συνδέσεις, γι' αυτό τρέχουν αφού διορθωθεί αυτό. Από τον κώδικα του παιχνιδιού (0x5315a0, στο Rust port του cm0102.exe), δεν δοκιμάστηκε στο παιχνίδι.",
  links_kept: "Ο αριθμός μιας άλλης εγγραφής είναι μεγαλύτερος από όσες έχει ο πίνακάς της, και το παιχνίδι δεν το ελέγχει: η σύνδεση δείχνει σε μνήμη μετά τον πίνακα. Το τι θα φανεί ή θα χρησιμοποιηθεί είναι τυχαίο, και το παιχνίδι μπορεί να κλείσει. Όσες συνδέσεις χρειάζεται η εγγραφή (έθνος, σύλλογος, όνομα ενός ατόμου) μένουν: διάλεξε τη σωστή στην επεξεργασία. Από τον κώδικα του παιχνιδιού (0x5315a0, στο Rust port του cm0102.exe), δεν δοκιμάστηκε στο παιχνίδι.",
  links_none: "Ο αριθμός μιας άλλης εγγραφής είναι μεγαλύτερος από όσες έχει ο πίνακάς της. Το παιχνίδι το ελέγχει και το παίρνει ως «κανένα», π.χ. τα αγαπημένα και ανεπιθύμητα πρόσωπα συλλόγων στην CM 70-71 (ένας αριθμός λίγο μετά το τελευταίο άτομο πέφτει σε ένα από τα κενά άτομα που προσθέτει το παιχνίδι). Το ποιον εννοούσε ο δημιουργός έχει χαθεί: άλλο εργαλείο άλλαξε τους αριθμούς των ατόμων χωρίς αυτές τις συνδέσεις. Από τον κώδικα του παιχνιδιού (0x5315a0, στο Rust port του cm0102.exe), δεν δοκιμάστηκε στο παιχνίδι.",
  links_awards: "Το ιστορικό ενός βραβείου δείχνει σε όνομα, επώνυμο, άτομο ή βραβείο που δεν υπάρχει. Το παιχνίδι μόνο φορτώνει και σώζει αυτό το ιστορικό και καμία οθόνη δεν το δείχνει, άρα στο παιχνίδι δεν συμβαίνει τίποτα. Η σελίδα Βραβεία και η εξαγωγή δείχνουν τη γραμμή χωρίς το όνομα.",
  links_awards_third: "Ένα εργαλείο της κοινότητας έγραψε τις γραμμές του ιστορικού βραβείων πολύ κοντά, οπότε η τρίτη θέση μιας γραμμής έχει την αρχή της επόμενης (αριθμό, βραβείο, χρονιά). Τα εργαλεία δείχνουν εκεί ένα τυχαίο άτομο. Καμία οθόνη του παιχνιδιού δεν δείχνει αυτό το ιστορικό. Υπάρχει στα updates από τον Απρίλιο 2017 και μετά.",
  links_award_names: "Κάθε θέση του ιστορικού βραβείων έχει ένα όνομα και τον αριθμό ενός ατόμου. Στην αρχική βάση συμφωνούν πάντα. Εδώ δεν συμφωνούν: κάποιο εργαλείο ξαναρίθμησε τα άτομα ή τα ονόματα και άφησε πίσω το ιστορικό. Η βάση δεν μπορεί να πει ποιο από τα δύο είναι σωστό. Καμία οθόνη του παιχνιδιού δεν το δείχνει. Αν σε νοιάζει, διάλεξε ξανά τον νικητή στη σελίδα Βραβεία.",
  links_kind: "Ο σύλλογος ενός ατόμου είναι εθνική ομάδα, η εθνική του είναι σύλλογος, ή το ιστορικό μιας διοργάνωσης έχει σύλλογο ανάμεσα σε εθνικές (συχνά διοργανωτής 0, ο πρώτος σύλλογος του πίνακα, από εργαλείο που εννοούσε «κανένας»). Διάλεξε το σωστό στην επεξεργασία.",
  links_two_clubs: "Το άτομο ανήκει σε έναν σύλλογο και υπάρχει και στη λίστα άλλου, άρα τον υπολογίζουν δύο σύλλογοι. Τι κάνει το παιχνίδι με αυτόν δεν δοκιμάστηκε. Η διόρθωση κρατά τον σύλλογο του ατόμου.",
  links_shifted: "Το CM Database Builder μέχρι το 2.9 δεν μετακινούσε τρία είδη συνδέσεων όταν έσβηνε πόλη, γήπεδο ή σύλλογο: την πόλη των διαιτητών, το δεύτερο γήπεδο των συλλόγων και την τρίτη θέση στο ιστορικό των διοργανώσεων συλλόγων. Κάθε τέτοια σύνδεση σε μεταγενέστερη εγγραφή δείχνει έτσι την επόμενη από τη σωστή. Μία μόνη της μοιάζει σωστή, γι' αυτό ο έλεγχος τις συγκρίνει όλες μαζί με τα έθνη τους: μιλά όταν οι περισσότερες ταιριάζουν ξανά αν γυρίσουν πίσω. Δεν βλέπει διαγραφή κοντά στο τέλος του πίνακα ή σε βάση με λίγες τέτοιες συνδέσεις, και δεν μπορεί να πει ποιες ακριβώς είναι λάθος. Γύρνα στο αντίγραφο πριν από τη διαγραφή (Αντίγραφα & ιστορικό) ή σύγκρινε με την αρχική βάση (Σύγκριση βάσεων). Το Builder 3.0 τις μετακινεί σωστά.",
  links_np: "Υπάρχουν και στην αρχική βάση (329 στην 3.9.68). Το παιχνίδι τους παίρνει ως «κανέναν». Από τον κώδικα του παιχνιδιού (0x5315a0, στο Rust port του cm0102.exe), δεν δοκιμάστηκε στο παιχνίδι.",
  hist_orphan: "Γραμμές που το άτομό τους δεν υπάρχει. Το παιχνίδι δεν τις δείχνει ποτέ.",
  hist_year: "Ο επίσημος editor τις αφαιρεί στον έλεγχο.",
  hist_noclub: "Σεζόν χωρίς σύλλογο, ή με σύλλογο που δεν υπάρχει στη βάση.",
  player_staff: "Το συμβόλαιό τους λέει Player, αλλά η βάση έχει γι' αυτούς μόνο στοιχεία προπονητή, γι' αυτό έβγαιναν μαζί με το staff στην εξαγωγή. Το παιχνίδι φτιάχνει τότε δικά του στοιχεία παίκτη. Η διόρθωση τους δίνει τη θέση Coach. Όσοι είναι κάτω από 29 παίρνουν στοιχεία παίκτη (χαρακτηριστικά από 10), γιατί το παιχνίδι αλλάζει την ημερομηνία γέννησης σε staff αυτής της ηλικίας. Όποιος δεν βρίσκει ελεύθερη θέση coach στον σύλλογό του μένει όπως είναι: χρησιμοποίησε την «Αλλαγή ρόλου».",
  job_records: "Π.χ. Player χωρίς στοιχεία παίκτη: τότε το παιχνίδι φτιάχνει δικά του (τυχαία ημερομηνία γέννησης, χαρακτηριστικά). Η διόρθωση προσθέτει τα στοιχεία (χαρακτηριστικά από 10).",
  dob_range: "Σε νέο παιχνίδι παίρνουν τυχαία ημερομηνία γέννησης οι παίκτες κάτω από 14 ή πάνω από 50 ετών, και το staff κάτω από 29 ή πάνω από 75 (η ηλικία της πρώτης μέρας, σε παρένθεση). Το ίδιο ισχύει στις επόμενες σεζόν του CM 01/02 Bosman Edition, που κρατά την ηλικία όλων. Με τον κανόνα του players_of_any_age κρατούν την ημερομηνία τους παίκτες 10 ως 60 και staff 16 ως 90. Άλλαξέ τες αν σε ενδιαφέρουν.",
  duplicates: "Δες τους και σβήσε τον επιπλέον αν είναι το ίδιο άτομο.",
  no_place_nat: "Υπάρχει και στη βάση της SI και το παιχνίδι παίζει κανονικά· οι επιπλέον απλώς δεν χρησιμοποιούνται από την εθνική.",
  u21_short: "Η U21 ενός έθνους παίρνει παίκτες του έθνους που γεννήθηκαν το 1980 ή αργότερα (21 χρόνια πριν το 2001). Το παιχνίδι φτιάχνει εικονικούς παίκτες όταν λείπουν, εκτός από έθνος με πάνω από 500 άτομα (0x90dd5d): τότε η ομάδα μένει λίγη και ένας αγώνας με λιγότερους από 11 σταματά με «virtual_staff..cpp 195», «match_eng..cpp 612» ή «652». Η βάση της SI έχει μερικά τέτοια έθνη· με αλλαγμένο έτος εκκίνησης χωρίς μετακίνηση ημερομηνιών, όλα τα μεγάλα. Η διόρθωση προσθέτει νεαρούς παίκτες (γεννημένοι 1981-1985, ικανότητα 40-60) σε συλλόγους του έθνους, μέχρι 15, με ονόματα του έθνους· είναι φτιαγμένοι από το πρόγραμμα, έλεγξέ τους στους Παίκτες.",
  reserve_short: "Ένας αγώνας εφέδρων θέλει 11 παίκτες, με το πολύ 3 πάνω από 21 (σφάλματα F009, F010 του Bosman Edition: «match_eng..cpp 612 / 652»). Το παιχνίδι συμπληρώνει τις ομάδες του υπολογιστή με εικονικούς παίκτες, άρα μετράει κυρίως για τον σύλλογο που διαχειρίζεσαι και για παιχνίδια Bosman πολλών σεζόν. Σύλλογοι με άδεια λίστα δεν εμφανίζονται (το παιχνίδι φτιάχνει όλους τους παίκτες τους). Η διόρθωση προσθέτει νεαρούς παίκτες του έθνους του συλλόγου μέχρι 15.",
  div_no_nation: "Το παιχνίδι βγάζει όλους από σύλλογο χωρίς έθνος στη φόρτωση και δεν μπορεί να τον συμπληρώσει με εικονικούς παίκτες (0x90db33), άρα ένας αγώνας του μπορεί να σταματήσει με «virtual_staff..cpp 195» (σφάλματα F084, F085 του Bosman Edition). Η διόρθωση δίνει στον σύλλογο το έθνος της κατηγορίας του.",
  game_code_names: "17 εγγραφές που ο κώδικας του παιχνιδιού βρίσκει με το πλήρες όνομά τους (Godoy Cruz, Elgin City, Peterhead, C.P. Mérida, οι τέσσερις Northern Irish Group, το κύπελλο δημοσιογράφων της Τουρκίας, δύο βραβεία Βελγίου, πέντε χρώματα). Το παιχνίδι ξεκινά χωρίς αυτές και δεν δείχνει μήνυμα, αλλά ο κώδικας που τις χρησιμοποιεί μπορεί να αποτύχει· το Bosman Edition δεν αφήνει διαγραφή ή μετονομασία τους. Πολλές βάσεις κοινότητας λείπουν μερικές.",
  squad_twice: "Ένας παίκτης σε δύο θέσεις του ρόστερ του ίδιου συλλόγου σταματά το παιχνίδι όταν ο σύλλογος διαλέγει ενδεκάδα (match_man.cpp 1225). Το «Ξαναμέτρημα» βάζει τον καθένα σε μία θέση.",
  club_no_nation: "Το παιχνίδι βγάζει από τον σύλλογο όποιον είναι σε σύλλογο χωρίς έθνος, όταν φορτώνει τη βάση· ξεκινούν το παιχνίδι χωρίς σύλλογο. Δώσε έθνος στον σύλλογο ή μετακίνησέ τους.",
  club_same_name: "Το παιχνίδι βρίσκει συλλόγους με το όνομα (player_setup.cfg και οι δικοί του βασικοί σύλλογοι) και παίρνει τον πρώτο. Υπάρχουν ήδη κάποιοι στη βάση της SI.",
  setup_stop: "Γραμμές LOAN του player_setup.cfg που το παιχνίδι υπογράφει στην αρχή νέου παιχνιδιού: δανεισμός στον δικό του σύλλογο (μπαίνει δύο φορές στο ρόστερ: match_man.cpp 1225 όταν ο σύλλογος βγάζει ενδεκάδα), σε σύλλογο χωρίς έθνος, ή δανεισμός κάποιου που δεν είναι παίκτης (μένει με συμβόλαιο χωρίς σύλλογο: Database.cpp 17353 αργότερα). Τα βρήκε το CM 01/02 Bosman Edition (σφάλματα F117, F118), που από την 0.8.x προσπερνά μόνο του τέτοιες γραμμές· το αρχικό cm0102.exe και τα patched δεν το κάνουν. Γραμμές που το παιχνίδι προσπερνά έτσι κι αλλιώς είναι μόνο προειδοποιήσεις.",
  setup_warn: "Διόρθωσέ τες στο «Δανεισμοί & μεταγραφές».",
  game_keys: "Σε κάθε εκκίνηση το παιχνίδι ψάχνει ορισμένα έθνη, διοργανώσεις, συλλόγους, βραβεία και χρώματα με το πλήρες όνομά τους. Αν κάποιο λείπει, σταματά με «Unable to find the ... index». Δώσε στην εγγραφή πίσω το παλιό της όνομα (δες το ιστορικό αλλαγών ή ένα αντίγραφο).",
  game_keys_exe: "Η βάση έρχεται με δικό της exe (στον φάκελό της ή στον από πάνω). Αυτό το exe δεν έχει πια αυτά τα ονόματα, άρα δεν τα ψάχνει και η βάση δεν τα χρειάζεται. Θα έλειπαν μόνο με το αρχικό cm0102.exe 3.9.68 ή με το Bosman Edition.",
  division_size_exe: "Το αρχικό cm0102.exe θέλει σταθερό αριθμό ομάδων σε κάποιες λίγκες. Η βάση έρχεται με δικό της exe, που μπορεί να έχει άλλα μεγέθη, γι' αυτό είναι μόνο προειδοποίηση. Αν το νέο παιχνίδι σταματήσει με σφάλμα, βάλε ομάδες στην κατηγορία.",
  game_keys_new: "Η βάση έχει τα νέα ονόματα του CM0102Patcher («Update names»), π.χ. Netherlands αντί για Holland. Παίξ' την με cm0102.exe περασμένο από το CM0102Patcher με «Update names»: αυτό ψάχνει τα νέα ονόματα, οπότε εδώ δεν υπάρχει πρόβλημα. Το αρχικό cm0102.exe 3.9.68 και το Bosman Edition ψάχνουν τα παλιά και βγάζουν «Unable to find the ... index» για το καθένα.",
  zone_nations: "Τα προκριματικά του Παγκοσμίου και του Ευρωπαϊκού μαζεύουν τα έθνη μιας ηπείρου και σταματούν με μήνυμα λάθους αν είναι λίγα (Αφρική 50, Ασία 44, Ωκεανία 10 χωρίς New Caledonia και Papua New Guinea, Ευρώπη 51· Β. και Κ. Αμερική 25 Καραϊβικής + 10 άλλα): wc_african_cup..cpp 85 κ.ά. Οι παλιές βάσεις κρατούν κάποια έθνη ως άδειες γραμμές χωρίς ήπειρο. Η διόρθωση δίνει σε όσα ξέρει η καθαρή βάση CM0102 την ήπειρό τους και τα πεδία που πάνε μαζί. Διαβάστηκε από τον κώδικα του Rust port, δεν δοκιμάστηκε στο παιχνίδι.",
  zone_nations_exe: "Όπως «Ήπειροι με λιγότερα έθνη»: η βάση έρχεται με δικό της exe που μπορεί να μετράει αλλιώς, οπότε είναι μόνο προειδοποίηση.",
  euro_cfg_names: "Στην εκκίνηση το παιχνίδι διαβάζει το euro.cfg: για κάθε επικεφαλίδα *Έθνος παίρνει το πρώτο ευρωπαϊκό έθνος που το όνομά του υπάρχει στη γραμμή. Αν δεν βρει έθνος ή το έθνος δεν έχει ομάδες, διαβάζει την επόμενη γραμμή (μια ομάδα) ως επικεφαλίδα και κολλάει για πάντα στην εκκίνηση, χωρίς μήνυμα. Η διόρθωση αφαιρεί αυτές τις επικεφαλίδες και τις ομάδες από κάτω (αλλάζει μόνο η σειρά των ομάδων στα ευρωπαϊκά κύπελλα).",
  hist_key: "Στην εκκίνηση το παιχνίδι ρωτά το ιστορικό ορισμένων κυπέλλων για τον τελευταίο νικητή: European Champions Cup (world_club_cup..cpp 209, uefa_seeding..cpp 861), Asian Cup Winners' Cup (asia_super_cup..cpp 209), Asian Club Championship (comp_stats..cpp 1664 σε Ιαπωνία/Κορέα), Copa Libertadores, CONCACAF Champions Cup. Χωρίς γραμμή ιστορικού, ή με νικητή που δεν είναι ομάδα ή είναι ομάδα χωρίς έθνος, παίρνει «καμία ομάδα» και σταματά με αυτό το κουτί. Η διόρθωση προσθέτει μία γραμμή (οι ομάδες με τη μεγαλύτερη φήμη της κατηγορίας, του έθνους ή της ηπείρου) της τελευταίας χρονιάς· το πραγματικό ιστορικό μένει. Διαβάστηκε από το Rust port, δεν δοκιμάστηκε στο παιχνίδι.",
  hist_more: "Το παιχνίδι διαβάζει τον τελευταίο νικητή και πολλών άλλων διοργανώσεων. Η καθαρή βάση CM0102 έχει ιστορικό γι' αυτές και αυτή η βάση όχι. Οι περισσότερες δεν πειράζουν, αλλά από εδώ ξεκίνησαν τα κουτιά της λίστας από πάνω σε παλιές βάσεις. Η διόρθωση προσθέτει μία γραμμή για καθεμία.",
  euro_cfg_clubs: "Το euro.cfg γράφει κάτω από κάθε επικεφαλίδα *Έθνος τις ομάδες με τη σειρά που μπαίνουν στα ευρωπαϊκά κύπελλα. Μια γραμμή που δεν είναι ομάδα του έθνους (μετονομασμένη ή έφυγε) δεν βρίσκεται από το παιχνίδι. Τι κάνει τότε δεν είναι γνωστό (η ρουτίνα είναι κώδικας του αρχικού exe που το Rust port δεν έχει μεταφράσει)· η ίδια η καθαρή βάση έχει 5 τέτοιες γραμμές και παίζει, άρα είναι υπόδειξη, όχι σφάλμα.",
  nat_teams: "Το παιχνίδι παίρνει τις τελευταίες 2 × (αριθμός εθνών) ομάδες του πίνακα ως εθνικές: το nat_club.dat πρέπει να έχει την ανδρική εθνική κάθε έθνους και μετά την U21 κάθε έθνους, με τη σειρά του nation.dat. Άλλο πλήθος ή σειρά κάνει το παιχνίδι να διαβάζει λάθος ομάδα (σιωπηλό crash ή λάθος ρόστερ). Χωρίς αυτόματη διόρθωση: το Adapt και το Builder κρατούν τη σειρά όταν προσθέτουν έθνη.",
  nation_no_clubs: "Ένα έθνος με ήπειρο και διοργανώσεις αλλά χωρίς ομάδες έχει άδεια λίγκα. Αν το διαλέξεις σε νέο παιχνίδι δεν παίζεται και το παιχνίδι σταματά σιωπηλά (Κροατία και Ρωσία στην 70-71). Μην το βάζεις στα έθνη που παίζονται: το Adapt το κλείνει στο exe, ή βάλε ήπειρο «καμία» στα Έθνη. Τα μηνιαία updates από το 2020 έχουν έτσι τη Γιουγκοσλαβία και παίζονται κανονικά, άρα είναι μόνο προειδοποίηση.",
  coach_slots: "Πριν φτιάξει το έξτρα προσωπικό, το παιχνίδι ελέγχει ότι κάθε προπονητής (δουλειά προπονητή ή παίκτη-προπονητή) ενός συλλόγου είναι σε μία από τις 5 θέσεις προπονητών του· αλλιώς σταματά με «Database.cpp 1583». Συμβαίνει όταν άλλο εργαλείο μετακίνησε άτομα ή άλλαξε id. Η διόρθωση ξαναχτίζει τις λίστες των συλλόγων (όπως το «Λίστες συλλόγων και μετρητές»). Σύλλογος με πάνω από 5 προπονητές φαίνεται στο «Άτομα χωρίς θέση».",
  bra_states: "Τα πρωταθλήματα πολιτειών της Βραζιλίας γεμίζουν από τις βραζιλιάνικες ομάδες με εφεδρική κατηγορία = αυτό το πρωτάθλημα, και το παιχνίδι θέλει όσες έχει η καθαρή βάση (Gaúcho 17, Northeast 16, Central 15 …). Με λιγότερες, το νέο παιχνίδι σταματά με κουτί bra_*. Το Adapt κρατά τα πλήθη σε παλιές βάσεις· με το χέρι, βάλε ομάδες στο πρωτάθλημα ως εφεδρική κατηγορία.",
  mls_clubs: "Το exe ξέρει την American Major League μόνο από τις δώδεκα ομάδες της, βρίσκοντάς τες με το όνομα (usa_mls..cpp 1819: ομάδα της λίγκας που δεν είναι από τις δώδεκα· usa_mls_all_stars..cpp 476 / 545 θέλουν παίκτες σε αυτές). Και οι δώδεκα πρέπει να υπάρχουν, να είναι στη λίγκα, και καμία άλλη να μην είναι. Το Adapt το κάνει σε παλιές βάσεις (μετονομάζει και μετακινεί ομάδες).",
  japan_cup: "Το Emperor's Cup φτιάχνεται από 47 ομάδες της Administrative Division, 2 της University League, 3 της Football League και τουλάχιστον μία εκτός J1, J2 και αυτών (jap_emp_cup..cpp 71 / 376). Με λιγότερες το νέο παιχνίδι σταματά με αυτό το κουτί. Το Adapt προσθέτει τις άδειες ομάδες και μετονομάζει εφεδρικές γραμμές. (Μόνο η γραμμή «ομάδα εκτός» είναι προειδοποίηση: τα μηνιαία updates από το 2022 δεν έχουν τέτοια ομάδα και κανείς δεν ανέφερε κουτί.)",
  size_open: "Τα γκρουπ Spanish Second Division B (ο κώδικας λέει 22, η καθαρή βάση 20) και η Norwegian First Division (ο κώδικας δέχεται 14 ή 16, η καθαρή βάση 16) δεν έχουν ξεκαθαριστεί. Κανείς δεν είδε κουτί, οπότε είναι μόνο σημείωση: αν σταματήσει νέο παιχνίδι σε μία τέτοια λίγκα, βάλε το μέγεθος της καθαρής βάσης.",
  eng_rep: "Στη μικρή βάση το παιχνίδι πετάει από τον πίνακα τις αγγλικές ομάδες με φήμη 500 ή λιγότερη, οπότε μια λίγκα που τις χρειάζεται μένει με λιγότερες (eng_prm..cpp 84, eng_first..cpp 80, eng_second..cpp 81). Η καθαρή βάση δεν έχει καμία σε αυτές τις λίγκες. Η διόρθωση τους δίνει φήμη 1000 (όσο δίνει το Adapt στους αγγλικούς fillers)· αλλάζει πόσο δυνατές τις θεωρεί το παιχνίδι.",
  fa_cup_conf: "Το FA Cup κρατά τις ομάδες της Conference σε λίστα με 22 θέσεις και δεν τις μετράει. Με 24 ομάδες γράφονται δύο πάνω σε άλλες: μια ομάδα μπαίνει δύο φορές, μια λείπει, και το κύπελλο σταματά σε κάποιον γύρο με κουτί cup..cpp. Βάλε τις επιπλέον ομάδες σε άλλη αγγλική κατηγορία, ώστε η Conference να έχει 22.",
  leinster_cup: "Το κύπελλο παίρνει τις ομάδες της Premier και της First Division που έχουν γήπεδο σε Dublin, Bray, Longford, Dundalk, Drogheda, Athlone ή Kilkenny, και έχει ακριβώς 12 θέσεις για αυτές. Με περισσότερες το παιχνίδι γράφει έξω από τη λίστα και κλείνει χωρίς μήνυμα όταν διαλέξεις την Ιρλανδία. Με λιγότερες οι τελευταίες θέσεις έχουν ό,τι βρέθηκε στη μνήμη και το παιχνίδι μπορεί να κλείσει. Άλλαξε ομάδες με τη Leinster Senior League ή διόρθωσε την πόλη ενός γηπέδου. Το Adapt To CM0102 το κάνει στις παλιές βάσεις.",
  nation_rep: "Το παιχνίδι κοιτάει μόνο το χαμηλό byte της φήμης ενός έθνους. Με πολλαπλάσιο του 256, όπως 6400 ή 7680, αυτό είναι μηδέν, οπότε πάει να γράψει προειδοποίηση, παίρνει τον αριθμό για κείμενο και κλείνει χωρίς μήνυμα. Άλλαξε λίγο τον αριθμό, π.χ. 6500 αντί για 6400.",
  euro_nations_max: "Ο πίνακας για τις θέσεις στα ευρωπαϊκά κύπελλα έχει 60 σειρές και το παιχνίδι δεν τις μετράει. Με περισσότερα έθνη στην Ευρώπη γράφει πάνω σε άλλα δεδομένα. Άφησε τα επιπλέον έθνη χωρίς ήπειρο.",
  senior_short: "Το παιχνίδι φτιάχνει παίκτες για εθνική που δεν έχει αρκετούς, αλλά όχι για έθνος με πάνω από 500 άτομα. Με λιγότερους από 15 παίκτες ο αγώνας βγάζει \"virtual_staff..cpp 195\" και παίζεται με όσους υπάρχουν. Πρόσθεσε παίκτες αυτού του έθνους. Ο έλεγχος είναι για την εθνική ανδρών· η Κ21 έχει δικό της.",
  nick_long: "Το \"Edit Nickname\" του παιχνιδιού αντιγράφει το κοινό όνομα σε χώρο που δεν το χωράει. Χαλάει τη μνήμη δίπλα και το παιχνίδι μπορεί να κλείσει αργότερα. Αν δεν χρησιμοποιήσεις το Edit Nickname σε αυτά τα άτομα, δεν γίνεται τίποτα. Μίκρυνε το κοινό όνομα.",
  names_question: "Ξέρουμε μόνο το ένα όνομα αυτών των ατόμων και στη θέση του άλλου γράφτηκε ένα ?, οπότε το παιχνίδι δείχνει «Davlakos, ?». Η διόρθωση βάζει το γνωστό όνομα και ως κοινό όνομα, όπως κάνει η αρχική βάση για παίκτες με ένα όνομα, και το παιχνίδι δείχνει «Davlakos». Παιχνίδι που έχει ήδη ξεκινήσει κρατάει τα ονόματά του: ξεκίνα νέο.",
  name_brackets: "Στο αγγλικό παιχνίδι τα [ και { αρχίζουν σημάδι γραμματικής. Μέσα σε όνομα μπορεί να βγάλουν λάθος γράμματα στην οθόνη και ίσως να κλείσουν το παιχνίδι. Έχει μερικά και η καθαρή βάση, που παίζεται χρόνια, οπότε είναι μόνο υπόδειξη: βάλε ( ).",
  neutral_ref: "Οι ηπειρωτικοί και διεθνείς αγώνες παίρνουν ουδέτερο διαιτητή από τρίτο έθνος της ηπείρου, άρα η ήπειρος χρειάζεται τουλάχιστον τρία έθνη. Δεν έχει δει κανείς κουτί· ο κανόνας είναι από το Rust port.",
  lang_names: "Το παιχνίδι ψάχνει τα βασικά έθνη, διοργανώσεις και ομάδες με το αγγλικό μακρύ όνομα· σε άλλη γλώσσα συγκρίνει με τα ονόματα του αρχείου γλώσσας (το eng.lng έχει τα ονόματα της καθαρής βάσης). Μια βάση με δικά της ονόματα, που το exe της ψάχνει, δουλεύει μόνο με το παιχνίδι στα αγγλικά· σε άλλη γλώσσα βγαίνει «Unable to find the ... index» (index.cpp 5809). Βάλε γλώσσα παιχνιδιού αγγλικά.",
  date_note: "Τα Date..cpp 114 (μέρα εκτός 1-31) και 121 (μήνας εκτός 0-11) έρχονται από ημερομηνίες πινάκων του ίδιου του exe, όχι από πεδίο της βάσης. Τα είδαμε στην 70-71 με αλλαγμένο exe και με το «Keep the database's names» του Adapt, και όχι με την απλή ρύθμιση του Adapt. Κανείς δεν βρήκε τα δεδομένα που τα προκαλούν, γι' αυτό δεν υπάρχει έλεγχος, μόνο αυτή η σημείωση: αν τα δεις, παίξε με τη ρύθμιση που δουλεύει (Adapt χωρίς «Keep the database's names») και το exe που ταιριάζει στη βάση.",
  irish_size: "Η Irish Premier Division φτιάχνεται μόνο με 10 ή 12 ομάδες και η Irish First Division μόνο με 9 έως 12 (ire_prm, ire_first στο Rust port). Μετακίνησε ομάδες ανάμεσα στις κατηγορίες. Διαβάστηκε από τον κώδικα, δεν δοκιμάστηκε στο παιχνίδι.",
  division_size: "Κάποιες λίγκες είναι φτιαγμένες για σταθερό αριθμό ομάδων (Premier 20, Ελλάδα Α' 14…). Με λιγότερες, το νέο παιχνίδι σταματά με σφάλμα. Βάλε ομάδες στην κατηγορία (π.χ. με «Ανταλλαγή κατηγορίας»).",
  no_place: "Οι θέσεις του συλλόγου για αυτή τη δουλειά είναι γεμάτες (5 coaches, 7 scouts, 3 physios, 1 manager...). Το παιχνίδι μπορεί να σταματήσει με σφάλμα. Ελευθέρωσε θέση ή άλλαξε τη δουλειά / τον σύλλογο.",
  name_runs: "Το παιχνίδι δίνει στους νέους παίκτες μιας χώρας τα ονόματα που είναι μαζί στους πίνακες ονομάτων και κρατά μόνο την τελευταία ομάδα κάθε χώρας. Όταν ένα εργαλείο πρόσθετε όνομα της χώρας στο τέλος του πίνακα, έμενε μόνο αυτό, και με 10 ή λιγότερα μικρά ονόματα ή 100 ή λιγότερα επώνυμα το παιχνίδι παίρνει ονόματα άλλων χωρών. Το έκαναν και το CM Database Tool ως το 6.6 και το CM Database Builder ως το 2.6. Η διόρθωση κρατά τη μεγάλη ομάδα κάθε χώρας και αφαιρεί τη χώρα από τις σκόρπιες γραμμές. Κανενός το όνομα δεν αλλάζει. Το λάθος το βρήκε ο maxevans60 (CM 01/02 Bosman Edition).",
  name_index: "Παίκτες με αυτά τα ονόματα δεν εμφανίζονται στο παιχνίδι.",
  derived: "Οι λίστες των συλλόγων (ποιος έχει ποια θέση), πόσοι χρησιμοποιούν κάθε όνομα, και σύλλογοι / άτομα ανά έθνος, ξαναμετρημένα από τα άτομα. Η βάση της SI έχει ήδη μερικά από αυτά.",
  orphans: "Μάλλον απομεινάρια άλλου εργαλείου. Ο editor τα αφήνει όπως είναι.",
};
const FIX_T: Record<string, [string, string]> = { player_staff: ["Να γίνουν Coach (κάτω από 29: στοιχεία παίκτη)", "Make them coaches (younger than 29: give them player data)"], links_box: ["Καθάρισμα των συνδέσεων", "Clear those links"], links_kept: ["Καθάρισμα των συνδέσεων", "Clear those links"], links_none: ["Καθάρισμα των συνδέσεων", "Clear those links"], links_awards: ["Καθάρισμα των συνδέσεων", "Clear those links"], links_np: ["Καθάρισμα των συνδέσεων", "Clear those links"], links_awards_third: ["Καθάρισμα της τρίτης θέσης", "Clear the third place"], links_two_clubs: ["Έξω από εκείνη τη λίστα", "Take them out of that list"], hist_key: ["Νέα γραμμή ιστορικού με νικητή", "Add a history row with a winner"], hist_more: ["Νέα γραμμή ιστορικού με νικητή", "Add a history row with a winner"], eng_rep: ["Φήμη 1000", "Raise their reputation to 1000"], coach_slots: ["Νέο μέτρημα των λιστών", "Recount the club lists"], euro_cfg_names: ["Αφαίρεση των επικεφαλίδων", "Remove those headers"], division_size: ["Μετακίνηση ελεύθερων ομάδων του ίδιου έθνους", "Move in free clubs of the same nation"], division_size_exe: ["Μετακίνηση ελεύθερων ομάδων του ίδιου έθνους", "Move in free clubs of the same nation"], zone_nations: ["Ήπειρος πίσω στα έθνη χωρίς ήπειρο", "Give the nations without a continent their continent back"], zone_nations_exe: ["Ήπειρος πίσω στα έθνη χωρίς ήπειρο", "Give the nations without a continent their continent back"], squad_twice: ["Μία θέση για τον καθένα", "Keep one place each"], u21_short: ["Προσθήκη νεαρών παικτών", "Add young players"], reserve_short: ["Συμπλήρωση μέχρι 15", "Fill up to 15"], div_no_nation: ["Έθνος της κατηγορίας τους", "Give them the nation of their division"], setup_stop: ["Αφαίρεση των γραμμών", "Remove those lines"], hist_orphan: ["Αφαίρεση", "Remove"], hist_year: ["Αφαίρεση", "Remove"], hist_noclub: ["Αφαίρεση", "Remove"], job_records: ["Προσθήκη των στοιχείων που λείπουν", "Add the missing data"], name_runs: ["Τα ονόματα κάθε χώρας μαζί", "Put the names of each nation together"], name_index: ["Διόρθωση μετρήματος", "Correct the counts"], derived: ["Νέο μέτρημα", "Recount"],
  names_question: ["Να φαίνεται μόνο το γνωστό όνομα", "Show only the name that is known"],
  dob_range: ["Η πιο κοντινή ηλικία που δέχεται το παιχνίδι", "Give them the nearest age the game accepts"], no_place: ["Απλοί παίκτες, ή φεύγουν από τον σύλλογο", "Make them plain players, or let them leave the club"], club_no_nation: ["Έθνος στον σύλλογο", "Give the club a nation"],
  utf8_text: ["Διόρθωση των ονομάτων", "Repair them"], setup_warn: ["Αφαίρεση όσων αγνοεί το παιχνίδι, σύλλογος στις υπόλοιπες", "Remove the lines the game skips, name the club on the others"] };
const SIDE_T: Record<string, string> = {
  links_box: "Το άτομο δεν έχει πια τέτοια στοιχεία. Μετά ο έλεγχος «Άτομα που η θέση τους θέλει στοιχεία που δεν έχουν» του δίνει νέα.",
  links_kept: "Η εγγραφή έχει εκεί «κανένα» μέχρι να διαλέξεις άλλο.",
  links_none: "Καμία στο παιχνίδι: το ίδιο κάνει και αυτό όταν φορτώνει τη βάση.",
  links_awards: "Η θέση εκείνης της χρονιάς δεν έχει πια όνομα (ή άτομο). Το όνομα είχε ήδη χαθεί.",
  links_awards_third: "Αυτές οι γραμμές δεν έχουν πια τρίτη θέση. Η αρχική είχε ήδη χαθεί.",
  links_two_clubs: "Ο άλλος σύλλογος έχει ένα άτομο λιγότερο. Δες πρώτα αν ο σύλλογος του ατόμου είναι ο σωστός.",
  links_np: "Καμία στο παιχνίδι: το ίδιο κάνει και αυτό όταν φορτώνει τη βάση.",
};
/** the names of the links (linkcheck.ts of the core: the part of `field` after the dot) */
const LINK_T: Record<string, [string, string]> = { stadium: ["γήπεδο", "stadium"], second_stadium: ["δεύτερο γήπεδο", "second stadium"], nearby_stadium: ["κοντινό γήπεδο", "nearby stadium"], rival: ["αντίπαλος", "rival"], nation: ["έθνος", "nation"], second_nation: ["δεύτερο έθνος", "second nation"], division: ["κατηγορία", "division"], last_division: ["περσινή κατηγορία", "last division"], reserve_division: ["κατηγορία εφεδρικών", "reserve division"], colour: ["χρώμα", "colour"], favourite_staff: ["αγαπημένο πρόσωπο", "favourite staff"], disliked_staff: ["ανεπιθύμητο πρόσωπο", "disliked staff"], favourite_club: ["αγαπημένος σύλλογος", "favourite club"], disliked_club: ["ανεπιθύμητος σύλλογος", "disliked club"], club_list: ["λίστα συλλόγου", "club list"], selected: ["επιλεγμένοι", "selected"], continent: ["ήπειρος", "continent"], city: ["πόλη", "city"], first_name: ["όνομα", "first name"], second_name: ["επώνυμο", "second name"], common_name: ["γνωστό όνομα", "common name"], person: ["άτομο", "person"], club: ["σύλλογος", "club"], national_team: ["εθνική ομάδα", "national team"], player_data: ["στοιχεία παίκτη", "player data"], staff_data: ["στοιχεία staff", "staff data"], preferences: ["προτιμήσεις", "preferences"], preferred_player: ["προτιμώμενος παίκτης", "preferred player"], competition: ["διοργάνωση", "competition"], award: ["βραβείο", "award"], winner: ["νικητής", "winner"], runner_up: ["δεύτερος", "runner-up"], second: ["δεύτερη θέση", "second place"], third: ["τρίτη θέση", "third place"], host: ["διοργανωτής", "host"], winner_first_name: ["νικητής, όνομα", "winner, first name"], winner_second_name: ["νικητής, επώνυμο", "winner, second name"], winner_person: ["νικητής, άτομο", "winner, person"], second_first_name: ["δεύτερη θέση, όνομα", "second place, first name"], second_second_name: ["δεύτερη θέση, επώνυμο", "second place, second name"], second_person: ["δεύτερη θέση, άτομο", "second place, person"], third_first_name: ["τρίτη θέση, όνομα", "third place, first name"], third_second_name: ["τρίτη θέση, επώνυμο", "third place, second name"], third_person: ["τρίτη θέση, άτομο", "third place, person"] };
const SHIFT_T: Record<string, [string, string]> = { "official.city": ["Πόλεις διαιτητών", "Cities of referees"], "club.second_stadium": ["Δεύτερα γήπεδα συλλόγων", "Second stadiums of clubs"], "comp_history.third": ["Τρίτες θέσεις διοργανώσεων συλλόγων", "Third places of club competitions"] };
const CONF_T: Record<string, [string, string]> = { CONFIRMED: ["επιβεβαιωμένο", "confirmed"], "STRONGLY SUPPORTED": ["ισχυρές ενδείξεις", "strongly supported"], PROBABLE: ["πιθανό", "probable"] };
const linkName = (f: any) => { const k = String(f.field).split(".")[1], t = LINK_T[k]; return t ? T(t[0], t[1]) : k; };
const linkValue = (f: any) => f.note ?? T(`αριθμός ${f.value}, ο πίνακας έχει ${f.limit}`, `number ${f.value}, the table has ${f.limit}`);
const shiftLine = (s: any) => `${T(SHIFT_T[s.field][0], SHIFT_T[s.field][1])}: ` + T(`${num(s.moved)} από ${num(s.links)} συνδέσεις φαίνονται μετακινημένες, από ${s.steps === 1 ? "μία διαγραφή" : `τουλάχιστον ${s.steps} διαγραφές`}. Στο σωστό έθνος τώρα: ${num(s.fitNow)} από ${num(s.compared)}. Αν γυρίσουν πίσω: ${num(s.fitBack)}.`,
  `${num(s.moved)} of ${num(s.links)} links seem moved, by ${s.steps === 1 ? "one deletion" : `at least ${s.steps} deletions`}. In the right nation now: ${num(s.fitNow)} of ${num(s.compared)}. After going back: ${num(s.fitBack)}.`);
/** every finding of a check: the wrong links as a table with their exact place, the others as a list */
function findings(c: any): HTMLElement | string {
  if (!c.count) return "";
  const open = checkState.open.has(c.id), head = T(`Όλα τα ευρήματα (${num(c.count)})`, `All findings (${num(c.count)})`);
  const body = c.shifts?.length ? h("ul", { class: "errs" }, ...c.shifts.map((s: any) => h("li", {}, shiftLine(s))))
    : c.links?.length ? h("div", { class: "tbl linktbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...[T("Εγγραφή", "Record"), T("Σύνδεση", "Link"), T("Εύρημα", "Finding"), T("Αρχείο", "File"), T("Βεβαιότητα", "Confidence")].map(x => h("th", {}, x)))),
      longRows("tbody", {}, c.links, (f: any) => h("tr", {}, h("td", {}, f.record), h("td", {}, linkName(f)), h("td", {}, linkValue(f)), h("td", { title: T(`Εγγραφή ${f.row}, byte ${f.offset} του αρχείου`, `Record ${f.row}, byte ${f.offset} of the file`) }, `${f.file} #${f.row}`),
        h("td", {}, CONF_T[f.confidence] ? T(CONF_T[f.confidence][0], CONF_T[f.confidence][1]) : f.confidence)), "check-" + c.id, c.count)))
    : longRows("ul", { class: "errs" }, c.items as string[], (x: string) => h("li", {}, x), "check-" + c.id, c.count);
  return h("details", { open: open ? "" : undefined, ontoggle: (e: any) => { e.target.open ? checkState.open.add(c.id) : checkState.open.delete(c.id); } }, h("summary", { class: "small" }, head), body);
}
/** the whole result as a file, in the language of the screen */
async function saveCheckReport() {
  const f = await cm.pickSave(T("Αναφορά ελέγχου", "Check report"), inLastDir("check_report.xlsx"), [{ name: "XLSX", extensions: ["xlsx"] }, { name: "CSV", extensions: ["csv"] }]); if (!f) return;
  state.lastDir = dirOf(f);
  const el = lang === "el", res = checkState.res!;
  const texts = { byHand: T("Με το χέρι", "By hand"), severity: { stop: T("Σταματά το παιχνίδι", "Stops the game"), warn: T("Προσοχή", "Attention"), info: T("Τακτοποίηση", "Tidy-up") },
    columns: { severity: T("Σοβαρότητα", "Severity"), check: T("Έλεγχος", "Check"), finding: T("Εύρημα", "Finding"), file: T("Αρχείο", "File"), record: T("Αριθμός Εγγραφής", "Record Number"), field: T("Πεδίο", "Field"), file_offset: T("Byte Στο Αρχείο", "Byte In File"), value: T("Τιμή", "Value"), table_size: T("Μέγεθος Πίνακα", "Table Size"), confidence: T("Βεβαιότητα", "Confidence"), correction: T("Διόρθωση", "Correction"), side_effects: T("Παρενέργειες", "Side Effects"), explanation: T("Εξήγηση", "Explanation") },
    checks: Object.fromEntries(res.map(c => [c.id, { title: CHECK_T[c.id] ? T(CHECK_T[c.id][0], CHECK_T[c.id][1]) : undefined, info: el ? INFO_T[c.id] : undefined, fix: FIX_T[c.id] ? T(FIX_T[c.id][0], FIX_T[c.id][1]) : undefined, sideEffects: el ? SIDE_T[c.id] : undefined }])),
    items: Object.fromEntries(res.filter(c => c.links?.length || c.shifts?.length).map(c => [c.id, c.shifts?.length ? c.shifts.map(shiftLine) : c.links.map((x: any) => `${x.record}, ${linkName(x)}: ${linkValue(x)}`)])) };
  try { const n = await core("edCheckReport", T("Γράφεται η αναφορά…", "Writing the report…"), res, f, texts); toast(T(`Η αναφορά αποθηκεύτηκε: ${num(n)} ευρήματα.`, `The report was saved: ${num(n)} findings.`), { label: T("Εμφάνιση αρχείου", "Show file"), fn: () => cm.show(f) }); }
  catch (e: any) { toast(e.message); }
}
const LEVEL_T: Record<string, [string, string]> = { stop: ["⛔ σταματά το παιχνίδι", "⛔ stops the game"], warn: ["⚠ προσοχή", "⚠ attention"], info: ["ℹ τακτοποίηση", "ℹ tidy-up"] };
/** the verdict: can a new game start with this database? */
function readyBanner(res: any[]): HTMLElement {
  const stop = res.filter(c => c.level === "stop" && c.count), warn = res.filter(c => c.level === "warn" && c.count);
  const nm = checkName;
  if (stop.length) return h("div", { class: "msg bad ready" }, h("b", {}, T(`⛔ Η βάση δεν είναι έτοιμη: ${stop.reduce((n, c) => n + c.count, 0)} προβλήματα μπορούν να σταματήσουν το παιχνίδι.`, `⛔ Not ready: ${stop.reduce((n, c) => n + c.count, 0)} problems can stop the game.`)),
    h("div", { class: "small" }, stop.map(c => `${nm(c)} (${num(c.count)})`).join(" · ")));
  return h("div", { class: "msg ok ready" }, h("b", {}, T("✅ Έτοιμη για νέο παιχνίδι: δεν βρέθηκε τίποτα από όσα ξέρουμε ότι σταματούν το παιχνίδι.", "✅ Ready for a new game: nothing we know of that stops the game was found.")),
    warn.length ? h("div", { class: "small" }, T("Αξίζει μια ματιά: ", "Worth a look: ") + warn.map(c => `${nm(c)} (${num(c.count)})`).join(" · ")) : "");
}
/** the Database screen's button: check and show the verdict */
async function readyCheck() { dupState.tab = "check"; go("check"); await runCheck(); }
/** the findings with their ways out, and the recommended way of each one chosen */
function takeProblems(r: any) { checkState.res = r.checks; checkState.ways = r.ways; checkState.auto = r.auto; checkState.needsGame = r.needsGame; checkState.pick = Object.fromEntries(Object.entries(r.ways as Record<string, any>).map(([k, v]) => [k, v.recommended])); }
async function runCheck() {
  checkState.running = true; render();
  checkState.notes = [];
  try { takeProblems(await core("dbProblems", T("Έλεγχος βάσης…", "Checking the database…"), state.dir, state.adapt.game || undefined, checkState.target)); } catch (e: any) { toast(e.message); }
  checkState.running = false; render();
}
const dupState = { tab: "check", sub: "exact", groups: null as any[][] | null, move: true, sel: new Set<number>(), last: -1 };
// a list of groups of people shown side by side, where one is kept and the others are deleted (exact duplicates and similar names)
interface DupSrc { groups: any[][] | null; sel: Set<number>; last: number; reasons?: string[]; reload: () => Promise<void> }
const dupSrc: DupSrc = { groups: null, sel: new Set(), last: -1, reload: () => loadDups() };
const simSrc: DupSrc = { groups: null, sel: new Set(), last: -1, reasons: [], reload: async () => { await simSearch(); } };
async function loadDups() { dupSrc.sel.clear(); dupSrc.last = -1; try { dupSrc.groups = await core("edDuplicates", T("Αναζήτηση διπλών…", "Looking for duplicates…"), state.dir); } catch (e: any) { toast(e.message); } dupState.groups = dupSrc.groups; render(); }
async function simSearch(out?: string) {
  const t = state.tools;
  try {
    t.sim = await core("findSimilarPeople", T("Αναζήτηση παρόμοιων ονομάτων…", "Searching similar names…"), state.dir, t.simKind, { yobTolerance: t.simTol, maxDistance: t.simDist, sameNation: t.simNation, synonymsFile: t.simSyn || undefined, outFile: out });
    const list = t.sim.list ?? [];
    simSrc.groups = await core("edPeopleCards", T("Ανάγνωση στοιχείων…", "Reading the details…"), state.dir, list.map((g: any) => g.people.map((p: any) => p.id)));
    simSrc.reasons = list.filter((g: any) => new Set(g.people.map((p: any) => p.id)).size > 1).map((g: any) => g.reason);
  } catch (e: any) { t.sim = { error: e.message }; simSrc.groups = null; }
  simSrc.sel.clear(); simSrc.last = -1; render();
}
function viewDups(m: HTMLElement) {
  if (!dupSrc.groups) { m.append(h("button", { class: "btn primary", onclick: loadDups }, T("Εύρεση διπλών", "Find duplicates"))); return; }
  m.append(h("div", { class: "row" }, h("span", { class: "small grow" }, T(`${dupSrc.groups.length} ομάδες με ίδιο όνομα και ημερομηνία γέννησης. Πάτα «Κράτα αυτόν» στο σωστό· οι υπόλοιποι της ομάδας διαγράφονται.`, `${dupSrc.groups.length} groups with the same name and date of birth. Press “Keep this one” on the right one; the others of the group are deleted.`)),
    moveHistBox(), h("button", { class: "btn small", onclick: loadDups }, T("Ανανέωση", "Refresh"))));
  viewDupGroups(m, dupSrc);
}
const moveHistBox = () => h("label", { class: "small" }, h("input", { type: "checkbox", checked: dupState.move, onchange: (e: any) => { dupState.move = e.target.checked; } }), T(" μετέφερε το ιστορικό καριέρας τους σε αυτόν που μένει", " move their career history to the one who stays"));
async function afterMerge(src: DupSrc) {
  state.info = await core("dbInfo", null, state.dir); resetAfterPeopleChange();
  // staff_ids after the deleted ones moved: every list of groups is stale
  dupSrc.groups = null; dupState.groups = null;
  if (src === simSrc) await simSearch(); else { simSrc.groups = null; await loadDups(); }
}
function viewDupGroups(m: HTMLElement, src: DupSrc) {
  const G = src.groups!;
  m.append(dupBulkBar(src));
  const F: [string, string][] = [["staff_id", "staff_id"], ["first_name", T("Όνομα", "First name")], ["second_name", T("Επώνυμο", "Second name")], ["common_name", "Common name"], ["dob", T("Γέννηση", "Born")],
    ["nation", T("Έθνος", "Nation")], ["club", T("Σύλλογος", "Club")], ["job", T("Θέση", "Job")], ["ca", "CA"], ["pa", "PA"], ["value", T("Αξία", "Value")], ["contract_end", T("Συμβόλαιο", "Contract")], ["history", T("Ιστορικό", "History")]];
  const card = (g: any[], gi: number): HTMLElement => {
    const most = Math.max(2, g.length);
    const box = h("input", { type: "checkbox", checked: src.sel.has(gi), title: T("Shift+κλικ = διάστημα", "Shift+click = range"), onclick: (e: any) => {
      const on = e.target.checked;
      if (e.shiftKey && src.last >= 0) { const [a, b] = [Math.min(src.last, gi), Math.max(src.last, gi)]; for (let i = a; i <= b; i++) on ? src.sel.add(i) : src.sel.delete(i); }
      else on ? src.sel.add(gi) : src.sel.delete(gi);
      src.last = gi; render();
    } });
    const keepBtn = (p: any) => h("button", { class: "btn small primary", onclick: async () => {
      if (!savedFirst()) return;
      const others = g.filter((x: any) => x.staff_id !== p.staff_id).map((x: any) => x.staff_id);
      if (!(await ask(T(`Να μείνει ο ${p.name} (staff_id ${p.staff_id}) και να διαγραφούν οι ${others.join(", ")};${dupState.move ? " Το ιστορικό τους μεταφέρεται σε αυτόν." : ""}`, `Keep ${p.name} (staff_id ${p.staff_id}) and delete ${others.join(", ")}?${dupState.move ? " Their history is moved to the one kept." : ""}`)))) return;
      try {
        const r = await core("edMerge", T("Συγχώνευση και επαλήθευση…", "Merging and verifying…"), state.dir, p.staff_id, others, dupState.move);
        logged("merge", `${p.name}: kept staff_id ${p.staff_id}, deleted ${others.join(", ")}, moved ${r.moved} history lines`, r.backup);
        toast(T(`Έγινε. Μεταφέρθηκαν ${r.moved} γραμμές ιστορικού. Αντίγραφο: ${r.backup}`, `Done. ${r.moved} history lines moved. Backup: ${r.backup}`));
        await afterMerge(src);
      } catch (e: any) { toast(e.message); }
    } }, T("Κράτα αυτόν", "Keep this one"));
    const cols = h("colgroup", {}, h("col", { class: "dlab" }), ...Array.from({ length: most }, () => h("col", {})));
    if (most > 4) cols.dataset.wide = String(150 + most * 200);
    const t = h("table", { class: "duptable" }, cols,
      h("thead", {}, h("tr", {}, h("th", {}), ...Array.from({ length: most }, (_, i) => h("th", {}, g[i] ? keepBtn(g[i]) : "")))),
      h("tbody", {}, ...F.map(([k, l]) => { const vals = g.map((p: any) => String(p[k] ?? "")); const differ = new Set(vals).size > 1;
        return h("tr", { class: differ ? "differ" : "" }, h("td", { class: "small" }, l), ...Array.from({ length: most }, (_, i) => { const v = vals[i];
          return h("td", { title: v ?? "" }, v === undefined ? "" : k === "value" && v ? "£" + num(Number(v)) : (k === "contract_end" || k === "dob") ? dmy(v) : v); })); })));
    if (cols.dataset.wide) t.style.minWidth = cols.dataset.wide + "px";   // many people: scroll sideways instead of squeezing
    return h("div", { class: "card" + (src.sel.has(gi) ? " dupon" : "") },
      h("label", { class: "dupsel duphead" }, box, h("b", {}, `${g[0].name}`), g[0].dob ? h("span", { class: "small" }, ` · ${dmy(String(g[0].dob))}`) : "", g.length > 2 ? h("span", { class: "small" }, T(` · ${g.length} άτομα`, ` · ${g.length} people`)) : "", src.reasons?.[gi] ? h("span", { class: "chip" }, src.reasons[gi]) : ""),
      h("div", { class: "tbl" }, t));
  };
  m.append(longRows("div", { class: "duplist" }, G, card, src === simSrc ? "similar" : "dups", G.length));
}
function dupBulkBar(src: DupSrc): HTMLElement {
  const G = src.groups!, sel = src.sel;
  const run = async (which: number) => {
    const groups = [...sel].sort((a, b) => a - b).map(i => G[i]).filter(Boolean);
    const ok = groups.filter(g => g.length > which);
    if (!savedFirst()) return;
    const del = ok.reduce((n, g) => n + g.length - 1, 0);
    if (!ok.length) { toast(T("Καμία επιλεγμένη ομάδα δεν έχει τόσα άτομα.", "No selected group has that many people.")); return; }
    if (!(await ask(T(`Σε ${num(ok.length)} ομάδες θα μείνει ο ${which ? "2ος" : "1ος"} (κατά staff_id, όπως οι στήλες) και θα διαγραφούν ${num(del)} άτομα.${dupState.move ? " Το ιστορικό τους μεταφέρεται σε αυτόν που μένει." : ""} Συνέχεια;`,
      `In ${num(ok.length)} groups the ${which ? "2nd" : "1st"} (by staff_id, as the columns show) stays and ${num(del)} people are deleted.${dupState.move ? " Their history moves to the one kept." : ""} Go on?`)))) return;
    try {
      const r = await core("edMergeMany", T("Συγχώνευση και επαλήθευση…", "Merging and verifying…"), state.dir, ok.map(g => g.map((p: any) => p.staff_id)), which, dupState.move);
      logged("merge", `Bulk merge${src === simSrc ? " (similar names)" : ""}: kept the ${which ? "2nd" : "1st"} in ${r.groups} groups, deleted ${r.removed}, moved ${r.moved} history lines`, r.backup);
      toast(T(`Έγινε: διαγράφηκαν ${num(r.removed)}, μεταφέρθηκαν ${num(r.moved)} γραμμές ιστορικού. Αντίγραφο: ${r.backup}`, `Done: ${num(r.removed)} deleted, ${num(r.moved)} history lines moved. Backup: ${r.backup}`));
      await afterMerge(src);
    } catch (e: any) { toast(e.message); }
  };
  return h("div", { class: "selbar dupbar" }, h("span", { class: "small" }, T("Επιλογή:", "Select:")),
    h("button", { class: "btn small", onclick: () => { G.forEach((_, i) => sel.add(i)); render(); } }, T(`όλες (${num(G.length)})`, `all (${num(G.length)})`)),
    sel.size ? h("button", { class: "btn small", onclick: () => { sel.clear(); render(); } }, T("καμία", "none")) : "",
    h("span", { class: "sep" }),
    sel.size ? h("b", { class: "selcount" }, T(`${num(sel.size)} ομάδες`, `${num(sel.size)} groups`)) : h("span", { class: "small" }, T("Shift+κλικ = διάστημα", "Shift+click = range")),
    sel.size ? h("button", { class: "btn small primary", onclick: () => run(0) }, T("Κράτα τον 1ο", "Keep the 1st")) : "",
    sel.size ? h("button", { class: "btn small primary", onclick: () => run(1) }, T("Κράτα τον 2ο", "Keep the 2nd")) : "");
}
/** a long explanation: its first sentence, and the rest when it is asked for */
function explain(text: string): HTMLElement {
  const m = text.length > 190 ? /^.{40,}?[.!·;)]\s(?=[A-ZΑ-ΩΆ-Ώ“«"0-9])/su.exec(text) : null;
  if (!m) return h("div", { class: "small" }, text);
  const rest = h("span", { hidden: "" }, text.slice(m[0].length));
  const more = h("button", { class: "linkbtn", onclick: () => { rest.hidden = false; more.remove(); } }, T("περισσότερα…", "more…"));
  return h("div", { class: "small" }, m[0], rest, more);
}
const WAY_T: Record<string, [string, string, string, string]> = {
  fix: ["Επιδιόρθωση", "Repair", "", ""],
  complete: ["Συμπλήρωση από το CM 01/02", "Complete From CM 01/02", "Ό,τι λείπει έρχεται από τη βάση του παιχνιδιού που διάλεξες. Οι άνθρωποι και οι σύλλογοι της βάσης μένουν.", "What is missing comes from the database of the game that you chose. The people and clubs of this database stay."],
  set: ["Μικρή αλλαγή", "Small Change", "Αλλάζει μόνο όσο χρειάζεται για να φύγει το πρόβλημα.", "Changes only as much as it takes to end the problem."],
  leave: ["Μένει όπως είναι", "Leave As It Is", "Το παιχνίδι ξεκινά και έτσι.", "The game starts with it."],
  hand: ["Με το χέρι", "By Hand", "Μόνο εσύ ξέρεις τη σωστή τιμή: διόρθωσέ το στις σελίδες της επεξεργασίας.", "Only you know the right value: correct it on the editing pages."],
};
const NOTE_T: [RegExp, string][] = [[/^(\d+) made-up players for (\d+) clubs of the American Major League$/, "$1 φτιαχτοί παίκτες για $2 συλλόγους του American Major League, γιατί το παιχνίδι τους θέλει για τους All-Stars"], [/^Completed from CM 01\/02$/, "Συμπληρώθηκε από το CM 01/02"], [/^Completed from CM 01\/02: (.*) competitions, (.*) names, (.*) clubs added, (.*) clubs moved$/, "Συμπληρώθηκε από το CM 01/02: $1 διοργανώσεις, $2 ονόματα, $3 νέοι σύλλογοι, $4 σύλλογοι άλλαξαν θέση"],
  [/^(\d+) nations have a reputation that the game can read$/, "$1 έθνη πήραν φήμη που διαβάζει το παιχνίδι"], [/^(\d+) nations without clubs left Europe: /, "$1 έθνη χωρίς συλλόγους έφυγαν από την Ευρώπη: "], [/^(\d+) clubs left the Conference: /, "$1 σύλλογοι έφυγαν από το Conference: "],
  [/^(\d+) common names are shorter$/, "$1 common names έγιναν πιο σύντομα"], [/^(\d+) players added for the national teams$/, "$1 παίκτες προστέθηκαν για τις εθνικές"], [/^(\d+) players found no club with room$/, "$1 παίκτες δεν βρήκαν σύλλογο με θέση"],
  [/^People shown with the name that is known/, "Άτομα που φαίνονται με το γνωστό όνομα"], [/^Links corrected/, "Σύνδεσμοι που διορθώθηκαν"], [/^Career history lines removed/, "Γραμμές ιστορικού καριέρας που έφυγαν"], [/^People who are coaches now/, "Άτομα που έγιναν προπονητές"], [/^People who got player data/, "Άτομα που πήραν στοιχεία παίκτη"], [/^Player or staff data added/, "Στοιχεία παίκτη ή staff που προστέθηκαν"],
  [/^Double places in a squad removed/, "Διπλές θέσεις σε ρόστερ που έφυγαν"], [/^Clubs that got a nation/, "Σύλλογοι που πήραν έθνος"], [/^People who are plain players now/, "Άτομα που έγιναν απλοί παίκτες"], [/^People who left their club/, "Άτομα που έφυγαν από τον σύλλογο"], [/^Dates of birth corrected/, "Ημερομηνίες γέννησης που διορθώθηκαν"],
  [/^Lines of player_setup\.cfg corrected/, "Γραμμές του player_setup.cfg που διορθώθηκαν"], [/^Loans removed/, "Δανεισμοί που έφυγαν"], [/^Club lists and counters recounted/, "Λίστες και μετρητές που ξαναμετρήθηκαν"], [/^Clubs moved into divisions/, "Σύλλογοι που μπήκαν σε κατηγορίες"], [/^Nations that got their continent back/, "Έθνη που ξαναπήραν την ήπειρό τους"],
  [/^Headers of euro\.cfg removed/, "Επικεφαλίδες του euro.cfg που έφυγαν"], [/^Winners added to the history/, "Νικητές που μπήκαν στο ιστορικό"], [/^English clubs with a higher reputation/, "Αγγλικοί σύλλογοι με υψηλότερη φήμη"], [/^Young players added for under-21 sides/, "Νέοι παίκτες για τις ομάδες κάτω των 21"], [/^Young players added for reserve sides/, "Νέοι παίκτες για τις δεύτερες ομάδες"],
  [/^Names repaired/, "Ονόματα που διορθώθηκαν"], [/^Names in player_setup\.cfg repaired/, "Ονόματα στο player_setup.cfg που διορθώθηκαν"], [/^Name groups put together/, "Ομάδες ονομάτων που ενώθηκαν"]];
const doneText = (n: string) => lang === "el" ? NOTE_T.reduce((t, [r, g]) => t.replace(r, g), n) : n;
const picksDo = () => Object.values(checkState.pick).some(w => w !== "leave" && w !== "hand");
const picksRecommended = () => Object.entries(checkState.ways).every(([k, v]) => checkState.pick[k] === v.recommended);
/** does the way that is chosen for each finding. The recommended ones: what comes up afterwards gets its recommended way too */
async function solveNow() {
  const all = picksRecommended();
  if (!savedFirst()) return;
  if (!(await ask(all ? T(`Να γίνουν οι προτεινόμενες λύσεις σε ${num(checkState.auto)} ευρήματα; Κρατιέται αντίγραφο και μία Αναίρεση τα γυρίζει όλα πίσω.`, `Do the recommended ways for ${num(checkState.auto)} findings? A backup is kept, and one Undo takes it all back.`)
    : T("Να γίνει ό,τι διάλεξες; Κρατιέται αντίγραφο και μία Αναίρεση τα γυρίζει όλα πίσω.", "Do what you chose? A backup is kept, and one Undo takes it all back.")))) return;
  try {
    const r = await core("dbSolve", T("Διόρθωση και νέος έλεγχος…", "Fixing and checking again…"), state.dir, { picks: checkState.pick, game: state.adapt.game || undefined, target: checkState.target, all });
    takeProblems(r); checkState.notes = r.notes;
    logged("check", `Check database: ${r.notes.join("; ")}`.slice(0, 2000), r.backups);
    toast(T("Έγινε. Η Αναίρεση τα γυρίζει όλα πίσω.", "Done. Undo takes all of it back."));
    state.info = await core("dbInfo", null, state.dir);
    for (const k of ["players", "nonplayers"] as Kind[]) state.list[k].res = null;
  } catch (e: any) { toast(e.message); }
  render();
}
async function pickGameData() { const f = await cm.pickFolder(T("Φάκελος Data του CM0102", "Data folder of CM0102"), state.adapt.game || undefined); if (!f) return false; state.adapt.game = await core("dataFolder", null, f).catch(() => f); localStorage.setItem("cm.adaptGame", state.adapt.game); return true; }
/** the ways out of one finding, the recommended one marked */
function waysOf(c: any): HTMLElement | string {
  const s = checkState.ways[c.id]; if (!s) return "";
  if (s.ways.length === 1 && s.recommended === "leave") return "";
  return h("div", { class: "ways" }, ...s.ways.map(w => { const t = WAY_T[w], rec = w === s.recommended;
    const text = w === "fix" ? (FIX_T[c.id] ? T(FIX_T[c.id][0], FIX_T[c.id][1]) : c.fix) : w === "leave" && c.level === "stop" ? "" : T(t[2], t[3]);
    return h("label", { class: "way" + (rec ? " rec" : "") }, h("input", { type: "radio", name: "way_" + c.id, checked: checkState.pick[c.id] === w, onchange: () => { checkState.pick[c.id] = w; render(); } }), h("b", {}, T(t[0], t[1])), rec ? h("span", { class: "chip ok" }, T("Προτείνεται", "Recommended")) : "", h("span", { class: "small" }, text)); }));
}
function viewCheck(m: HTMLElement) {
  m.append(h("div", { class: "row ed-head" }, h("h1", { class: "grow" }, T("Έλεγχος βάσης", "Check database")),
    state.info && dupState.tab === "check" ? h("label", { class: "small", title: T("Για ποιο παιχνίδι είναι η βάση. «Αυτόματα»: Bosman Edition αν ο φάκελος βρίσκεται μέσα σε φάκελο παιχνιδιού Bosman.", "Which game the database is for. “Automatic”: Bosman Edition when the folder is inside a Bosman Edition game folder.") },
      T("Παιχνίδι ", "Game "), h("select", { onchange: (e: any) => { checkState.target = e.target.value; if (checkState.res) runCheck(); } },
        ...([["auto", T("Αυτόματα", "Automatic")], ["original", "Original / patched"], ["bosman", "Bosman Edition"]] as [string, string][]).map(([v, l]) => h("option", { value: v, selected: checkState.target === v ? "" : undefined }, l)))) : "",
    state.info && dupState.tab === "check" && checkState.res?.some(c => c.count) ? h("button", { class: "btn", onclick: saveCheckReport }, T("Αποθήκευση αναφοράς…", "Save report…")) : "",
    state.info && dupState.tab === "check" ? h("button", { class: "btn primary", onclick: runCheck }, checkState.res ? T("Νέος έλεγχος", "Check again") : T("Έλεγχος", "Check")) : ""));
  m.append(h("div", { class: "ed-tabs" }, ...[["check", T("Έλεγχος και διορθώσεις", "Check and fixes")], ["index", T("Ευρετήρια", "Indexes")], ["quality", T("Αναφορά ποιότητας", "Quality report")], ["repair", T("Επιδιόρθωση", "Repair")]].map(([id, l]) => h("button", { class: dupState.tab === id ? "on" : "", onclick: () => { dupState.tab = id; render(); } }, l))));
  if (dupState.tab !== "check") { toolSections(m, [dupState.tab]); return; }
  const res = checkState.res;
  if (!res) { m.append(h("div", { class: "card choose" }, h("div", { class: "big" }, T("Θα ξεκινήσει το παιχνίδι με αυτή τη βάση;", "Will The Game Start With This Database?")),
    h("p", {}, T("Ο έλεγχος κρατά λίγα δευτερόλεπτα και δεν αλλάζει τίποτα.", "The check takes a few seconds and changes nothing.")), h("div", {}, h("button", { class: "btn primary big", onclick: runCheck }, T("Έλεγχος", "Check"))))); return; }
  m.append(readyBanner(res));
  if (checkState.notes.length) m.append(h("div", { class: "card" }, h("h3", {}, T("Τι έγινε", "What Was Done")), h("ul", {}, ...checkState.notes.map(n => h("li", {}, doneText(n))))));
  const found = res.filter((c: any) => c.count && c.level !== "info").length, hand = Object.values(checkState.ways).filter(w => w.recommended === "hand").length, same = picksRecommended();
  if (picksDo() || !same || checkState.auto) m.append(h("div", { class: "row fixbar" },
    h("span", { class: "small grow" }, checkState.auto ? T(`${num(checkState.auto)} από ${num(found)} ευρήματα διορθώνονται με μία κίνηση, με τις λύσεις που έχουν το «Προτείνεται». Μπορείς να αλλάξεις όποια θέλεις.`, `${num(checkState.auto)} of ${num(found)} findings are repaired in one go with the ways marked Recommended. You can change any of them.`) + (hand ? T(` ${num(hand)} θέλουν εσένα.`, ` ${num(hand)} need you.`) : "") : ""),
    !same ? h("button", { class: "btn", onclick: () => { for (const [k, v] of Object.entries(checkState.ways)) checkState.pick[k] = v.recommended; render(); } }, T("Ξανά τα προτεινόμενα", "Choose The Recommended Again")) : "",
    h("button", { class: "btn primary", disabled: !picksDo(), onclick: solveNow }, same ? T("Κάνε όλα τα προτεινόμενα", "Do All Recommended") : T("Κάνε ό,τι διάλεξα", "Do What Is Chosen"))));
  if (checkState.needsGame) m.append(h("div", { class: "msg warn" }, T("Για κάποια από όσα σταματούν το παιχνίδι υπάρχει λύση, αν διαλέξεις τον φάκελο Data του CM 01/02: ό,τι λείπει έρχεται από εκεί. ", "Some of what stops the game has a way out when you choose the Data folder of CM 01/02: what is missing comes from there. "),
    h("button", { class: "btn small", onclick: async () => { if (await pickGameData()) await runCheck(); } }, T("Επιλογή φακέλου…", "Choose Folder…"))));
  const RANK: Record<string, number> = { stop: 0, warn: 1, info: 2 };
  const sorted = [...res].sort((a: any, b: any) => (a.count ? 0 : 1) - (b.count ? 0 : 1) || RANK[a.level] - RANK[b.level]);
  const fine: HTMLElement[] = [];
  for (const c of sorted) {
    const bosmanLoans = c.id === "setup_stop" && c.level === "info";
    const t = bosmanLoans ? T("Δανεισμοί που σταματούν το αρχικό παιχνίδι (το Bosman Edition τους προσπερνά)", "Loans that stop the original game (Bosman Edition skips them)") : CHECK_T[c.id] ? T(CHECK_T[c.id][0], CHECK_T[c.id][1]) : c.title, ok = c.count === 0;
    const put = (x: HTMLElement) => ok ? fine.push(x) : m.append(x);
    put(h("div", { class: "card checkcard" + (ok ? " ok" : " lvlcard-" + c.level) },
      h("div", { class: "row" },
        h("span", { class: "chk" }, ok ? "✔" : "ℹ"),
        h("b", { class: "grow" }, t), ok ? "" : h("span", { class: "chip lvl-" + c.level }, LEVEL_T[c.level] ? T(LEVEL_T[c.level][0], LEVEL_T[c.level][1]) : c.level),
        h("span", { class: "chip " + (ok ? "ok" : c.fix ? "warn" : "") }, ok ? T("εντάξει", "fine") : num(c.count))),
      explain((bosmanLoans && lang === "el" ? "Η βάση βρίσκεται σε φάκελο CM 01/02 Bosman Edition, που προσπερνά μόνο του αυτές τις γραμμές, άρα εδώ είναι πληροφορία. Το αρχικό cm0102.exe και οι patched εκδόσεις του θα σταματούσαν. " : "") + (lang === "el" && INFO_T[c.id] ? INFO_T[c.id] : c.info)),
      !ok && c.fix && c.sideEffects ? h("div", { class: "small" }, h("b", {}, T("Παρενέργειες: ", "Side effects: ")), lang === "el" && SIDE_T[c.id] ? SIDE_T[c.id] : c.sideEffects) : "",
      ok ? "" : waysOf(c),
      findings(c)));
  }
  if (fine.length) m.append(fold("finechecks", T(`Εντάξει: ${fine.length} έλεγχοι`, `Fine: ${fine.length} checks`), ...fine));
}

// ================================================================ shared pickers
let peopleIdx: string[] | null = null;
async function people(): Promise<string[]> { if (!peopleIdx) peopleIdx = (await core("edPeopleIndex", T("Φόρτωση ονομάτων…", "Loading names…"), state.dir) as string[]).filter(Boolean); return peopleIdx; }
let stadiumLk: { stadiums: string[]; cities: string[] } | null = null;
async function stadiumLookups() { if (!stadiumLk) stadiumLk = await core("edStadiumLookups", null, state.dir); return stadiumLk!; }
const rgb = (c: any) => c ? `rgb(${c.r},${c.g},${c.b})` : "transparent";
/** list box for a colour with a swatch */
function colourSelect(colours: any[], cur: number, on: (v: number) => void): HTMLElement {
  const sw = h("span", { class: "swatch", style: `background:${rgb(colours[cur])}` });
  const sel = h("select", { onchange: (e: any) => { const v = Number(e.target.value); sw.style.background = rgb(colours[v]); on(v); } },
    ...(cur < 0 ? [h("option", { value: String(cur), selected: "" }, "—")] : []), ...colours.map((c: any) => h("option", { value: String(c.colour_id), selected: c.colour_id === cur ? "" : undefined }, c.name)));
  return h("span", { class: "colsel" }, sw, sel);
}

// ================================================================ club: kit, stadium, favourite / disliked people, rivals
const kitState = { cid: -1, data: null as any, draft: {} as any, stadium: "" };
function clubKitPanel(c: any): HTMLElement {
  const box = h("div", {});
  if (kitState.cid !== c.club_id || !kitState.data) {
    kitState.cid = c.club_id; kitState.data = null; kitState.draft = {}; kitState.stadium = "";
    Promise.all([core("edClubExtras", null, state.dir, c.club_id), people(), stadiumLookups()]).then(([d]) => { kitState.data = d; render(); }).catch(e => toast(e.message));
    box.append(h("div", { class: "small" }, T("Φόρτωση…", "Loading…"))); return box;
  }
  if (!peopleIdx || !stadiumLk) {   // read again after a save elsewhere; what is typed here stays
    Promise.all([people(), stadiumLookups()]).then(() => render()).catch(e => toast(e.message));
    box.append(h("div", { class: "small" }, T("Φόρτωση…", "Loading…"))); return box;
  }
  const d = kitState.data, dr = kitState.draft;
  const KL: Record<string, [string, string]> = { home_fg: ["Εντός: γράμματα", "Home: text"], home_bg: ["Εντός: φανέλα", "Home: shirt"], home_trim: ["Εντός: ρέλι", "Home: trim"], away_fg: ["Εκτός: γράμματα", "Away: text"], away_bg: ["Εκτός: φανέλα", "Away: shirt"], away_trim: ["Εκτός: ρέλι", "Away: trim"] };
  const kitCur = (k: string) => (dr.kit && k in dr.kit ? dr.kit[k] : d.kit[k]);
  const shirt = (side: string) => h("div", { class: "kitprev", style: `background:${rgb(d.colours[kitCur(side + "_bg")])};color:${rgb(d.colours[kitCur(side + "_fg")])};border-color:${rgb(d.colours[kitCur(side + "_trim")])}` }, side === "home" ? T("Εντός", "Home") : T("Εκτός", "Away"));
  const prevBox = h("div", { class: "row" }, shirt("home"), shirt("away"));
  box.append(h("h4", {}, T("Χρώματα φανέλας", "Kit colours")), prevBox,
    h("div", { class: "fgrid" }, ...Object.keys(KL).map(k => h("label", { class: "fld" }, h("span", {}, T(KL[k][0], KL[k][1])),
      colourSelect(d.colours, kitCur(k), v => { (dr.kit ??= {})[k] = v; prevBox.replaceChildren(shirt("home"), shirt("away")); })))));
  const list = (key: "favourite" | "disliked" | "rivals", items: string[], ph: string) => h("div", { class: "fgrid" }, ...[0, 1, 2].map(i => {
    const cur = dr[key]?.[i] ?? d[key][i] ?? "";
    return h("label", { class: "fld" }, h("span", {}, `${i + 1}`), combo(cur, items, ph, v => { (dr[key] ??= [...d[key]])[i] = v; }, "", true));
  }));
  box.append(h("h4", {}, T("Γήπεδο", "Stadium")), h("div", { class: "row" }, h("div", { class: "grow" }, combo(kitState.stadium || (c.stadium ? stadiumLk!.stadiums.find(x => x.startsWith(c.stadium.name + " — ")) ?? "" : ""), stadiumLk!.stadiums, T("Γήπεδο", "Stadium"), v => { kitState.stadium = v; })),
      h("span", { class: "small" }, T("Το γήπεδο αλλάζει με το «Αποθήκευση» αυτής της καρτέλας.", "The stadium changes with this tab's “Save”."))),
    h("h4", {}, T("Αγαπημένα πρόσωπα του συλλόγου", "Favourite people of the club")), list("favourite", peopleIdx!, T("άτομο", "person")),
    h("h4", {}, T("Αντιπαθή πρόσωπα", "Disliked people")), list("disliked", peopleIdx!, T("άτομο", "person")),
    h("h4", {}, T("Αντίπαλοι", "Rivals")), list("rivals", state.lookups!.clubs, T("σύλλογος", "club")),
    h("div", { class: "row" }, h("span", { class: "grow" }), h("button", { class: "btn primary", onclick: async () => {
      try {
        let backup = "";
        if (Object.keys(dr).length) {
          const r = await core("edClubExtrasSave", T("Αποθήκευση…", "Saving…"), state.dir, c.club_id, dr);
          if (!r.ok) { clubState.errors = r.errors; render(); return; }
          backup = r.backup;
        }
        const cur = c.stadium ? (await stadiumLookups()).stadiums.find(x => x.startsWith(c.stadium.name + " — ")) : "";
        if (kitState.stadium && kitState.stadium !== cur) { const r = await core("edClubSetStadium", T("Αποθήκευση…", "Saving…"), state.dir, c.club_id, kitState.stadium); backup = r.backup; }
        if (backup) { logged("club", `${c.row.long_name}: kit / stadium / relations`, backup); toast(T("Αποθηκεύτηκε. Αντίγραφο: ", "Saved. Backup: ") + backup); }
        else toast(T("Καμία αλλαγή.", "No changes."));
        kitState.data = null; await openClub(c.club_id);
      } catch (e: any) { clubState.errors = [e.message]; render(); }
    } }, T("Αποθήκευση", "Save"))));
  return box;
}

// ================================================================ stadiums, awards, officials, colours
const moreState = { sub: "stadiums" as "stadiums" | "cities" | "awards" | "officials" | "colours", weather: [] as { id: number; name: string }[], q: "", list: [] as any[], cur: null as any, draft: {} as Record<string, string>, hist: null as any[] | null, errors: [] as string[] };
async function moreLoad() {
  const fn = { stadiums: "edStadiumList", cities: "edCityList", awards: "edAwardList", officials: "edOfficialList", colours: "edColours" }[moreState.sub];
  try { moreState.list = await core(fn, null, state.dir, ...(moreState.sub === "colours" || moreState.sub === "awards" || moreState.sub === "cities" ? [] : [""])); } catch (e: any) { toast(e.message); }
  if (moreState.sub === "stadiums") await stadiumLookups();
  if (moreState.sub === "cities") try { moreState.weather = await core("edWeatherRegions", null, state.dir); } catch { moreState.weather = []; }
  if (moreState.sub === "awards") await people();
  render();
}
async function openMore(id: number) {
  moreState.draft = {}; moreState.hist = null; moreState.errors = [];
  try {
    if (moreState.sub === "stadiums") moreState.cur = moreState.list.find(x => x.stadium_id === id);
    else if (moreState.sub === "cities") moreState.cur = moreState.list.find(x => x.city_id === id);
    else if (moreState.sub === "colours") moreState.cur = moreState.list.find(x => x.colour_id === id);
    else if (moreState.sub === "awards") moreState.cur = await core("edAwardGet", null, state.dir, id);
    else { moreState.cur = await core("edOfficialGet", null, state.dir, id); await stadiumLookups(); }
  } catch (e: any) { toast(e.message); }
  render();
}
function viewMore(m: HTMLElement) {
  m.append(h("div", { class: "row ed-head" }, h("h1", { class: "grow" }, T("Γήπεδα, πόλεις, βραβεία, διαιτητές, χρώματα", "Stadiums, cities, awards, officials, colours"))));
  const subs: [typeof moreState.sub, string][] = [["stadiums", T("Γήπεδα", "Stadiums")], ["cities", T("Πόλεις", "Cities")], ["awards", T("Βραβεία", "Awards")], ["officials", T("Διαιτητές", "Officials")], ["colours", T("Χρώματα", "Colours")]];
  m.append(h("div", { class: "ed-tabs" }, ...subs.map(([id, l]) => h("button", { class: moreState.sub === id ? "on" : "", onclick: () => { moreState.sub = id; moreState.cur = null; moreState.q = ""; moreState.list = []; render(); moreLoad(); } }, l))));
  const q = norm2(moreState.q), sub = moreState.sub;
  const idKey = { stadiums: "stadium_id", cities: "city_id", awards: "award_id", officials: "official_id", colours: "colour_id" }[sub];
  const cols: [string, string][] = sub === "stadiums" ? [["name", T("Γήπεδο", "Stadium")], ["city", T("Πόλη", "City")], ["capacity", T("Χωρητικότητα", "Capacity")], ["clubs", T("Σύλλογοι", "Clubs")]]
    : sub === "cities" ? [["name", T("Πόλη", "City")], ["nation", T("Έθνος", "Nation")], ["attraction", T("Ελκυστικότητα", "Attraction")], ["weather_name", T("Καιρός", "Weather")]]
    : sub === "awards" ? [["name", T("Βραβείο", "Award")], ["history", T("Χρονιές", "Years")]]
    : sub === "officials" ? [["name", T("Διαιτητής", "Official")], ["nation", T("Έθνος", "Nation")], ["ca", "CA"], ["reputation", T("Φήμη", "Rep.")]]
    : [["name", T("Χρώμα", "Colour")], ["rgb", "RGB"]];
  const rows = moreState.list.filter((x: any) => !q || norm2(x.name).includes(q) || norm2(x.city ?? "").includes(q) || norm2(x.nation ?? "").includes(q) || (x.clubs ?? []).some((c: string) => norm2(c).includes(q)));
  const body = longRows("tbody", {}, rows, (x: any) => h("tr", { class: "click" + (moreState.cur && moreState.cur[idKey] === x[idKey] ? " hl" : ""), onclick: () => openMore(x[idKey]) },
    ...cols.map(([k]) => h("td", {}, k === "rgb" ? h("span", { class: "row" }, h("span", { class: "swatch", style: `background:${rgb(x)}` }), `${x.r}, ${x.g}, ${x.b}`) : k === "clubs" ? (x.clubs ?? []).join(", ") : k === "capacity" ? num(x[k]) : String(x[k] ?? "")))), "more:" + sub, q);
  const left = h("div", { class: "ed-list card" },
    h("div", { class: "combo has-x" }, h("input", { type: "text", id: "mq", value: moreState.q, placeholder: T("Αναζήτηση…", "Search…"), oninput: (e: any) => { moreState.q = e.target.value; clearTimeout(clubTimer); clubTimer = setTimeout(() => { render(); const i = $("mq") as HTMLInputElement; i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } }),
      h("button", { class: "clearx", onclick: () => { moreState.q = ""; render(); } }, "✕")),
    h("div", { class: "small" }, moreState.list.length ? T(`${num(rows.length)} αποτελέσματα`, `${num(rows.length)} results`) : T("Φόρτωση…", "Loading…")),
    h("div", { class: "tbl ed-tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...cols.map(([, l]) => h("th", {}, l)))), body)));
  m.append(h("div", { class: "ed-split" }, left, h("div", { class: "ed-panel card" }, morePanel())));
}
function morePanel(): HTMLElement {
  const c = moreState.cur, sub = moreState.sub, d = moreState.draft, box = h("div", {});
  if (!c) return h("div", { class: "small ed-empty" }, T("Διάλεξε από τη λίστα.", "Pick one from the list."));
  const LB: Record<string, [string, string]> = { name: ["Όνομα", "Name"], city: ["Πόλη", "City"], capacity: ["Χωρητικότητα", "Capacity"], seating: ["Καθίσματα", "Seating"], expansion: ["Δυνατότητα επέκτασης", "Expansion"],
    first_name: ["Όνομα", "First name"], second_name: ["Επώνυμο", "Second name"], dob: ["Ημ. γέννησης", "Date of birth"], nation: ["Έθνος", "Nation"], ca: ["Τρέχουσα ικανότητα (CA)", "Current ability (CA)"], pa: ["Δυνατότητα (PA)", "Potential ability (PA)"], reputation: ["Φήμη", "Reputation"],
    allowing_flow: ["Allowing flow", "Allowing flow"], discipline: ["Discipline (Harshness)", "Discipline (Harshness)"], running_line: ["Running line", "Running line"], refereeing: ["Refereeing", "Refereeing"],
    important_matches: ["Important matches", "Important matches"], pressure: ["Pressure", "Pressure"], time_keeping: ["Time keeping", "Time keeping"],
    nearby: ["Κοντινό γήπεδο", "Nearby stadium"], roof: ["Συρόμενη οροφή", "Retractable roof"], heating: ["Θέρμανση αγωνιστικού χώρου", "Under-soil heating"],
    latitude: ["Γεωγρ. πλάτος (°)", "Latitude (°)"], longitude: ["Γεωγρ. μήκος (°)", "Longitude (°)"], attraction: ["Ελκυστικότητα (0–20)", "Attraction (0–20)"], weather: ["Περιοχή καιρού", "Weather region"],
    r: ["Κόκκινο (0–255)", "Red (0–255)"], g: ["Πράσινο (0–255)", "Green (0–255)"], b: ["Μπλε (0–255)", "Blue (0–255)"] };
  const fld = (k: string, type = "text", list?: string[], cls = "") => {
    const orig = String(c[k] ?? ""), wrap = h("label", { class: "fld " + cls + (k in d ? " changed" : "") }, h("span", {}, T(LB[k][0], LB[k][1])));
    const on = (v: string) => { if (v === orig) delete d[k]; else d[k] = v; wrap.classList.toggle("changed", k in d); };
    wrap.append(list ? combo(k in d ? d[k] : orig, list, "", on, "", k === "city" || k === "nearby") : h("input", { type, value: k in d ? d[k] : k === "dob" ? dmy(orig) : orig, oninput: (e: any) => on(e.target.value) }));
    return wrap;
  };
  const chk = (k: string) => {
    const orig = String(c[k] ?? "0"), wrap = h("label", { class: "fld chk" + (k in d ? " changed" : "") });
    wrap.append(h("input", { type: "checkbox", checked: (k in d ? d[k] : orig) === "1", onchange: (e: any) => { const v = e.target.checked ? "1" : "0"; if (v === orig) delete d[k]; else d[k] = v; wrap.classList.toggle("changed", k in d); } }), h("span", {}, T(LB[k][0], LB[k][1])));
    return wrap;
  };
  const save = async () => {
    try {
      const id = c[{ stadiums: "stadium_id", cities: "city_id", awards: "award_id", officials: "official_id", colours: "colour_id" }[sub]];
      const fn = { stadiums: "edStadiumSave", cities: "edCitySave", awards: "edAwardSave", officials: "edOfficialSave", colours: "edColourSave" }[sub];
      const args: any[] = [state.dir, id, d]; if (sub === "awards") args.push(moreState.hist ?? undefined);
      const r = await core(fn, T("Αποθήκευση και επαλήθευση…", "Saving and verifying…"), ...args);
      if (!r.ok) { moreState.errors = r.errors; render(); return; }
      logged(sub, `${c.name ?? `${c.first_name} ${c.second_name}`}: ${[...Object.entries(d).map(([k, v]) => `${k}=${v}`), ...(moreState.hist ? [`history (${moreState.hist.length} years)`] : [])].join(", ")}`, r.backup);
      toast(T("Αποθηκεύτηκε. Αντίγραφο: ", "Saved. Backup: ") + r.backup);
      if (sub === "stadiums" || sub === "cities") stadiumLk = null;
      await moreLoad(); await openMore(id);
    } catch (e: any) { moreState.errors = [e.message]; render(); }
  };
  const title = c.name ?? `${c.first_name} ${c.second_name}`;
  box.append(h("div", { class: "row" }, h("div", { class: "ed-name grow" }, title), sub === "stadiums" || sub === "cities" ? h("button", { class: "btn danger", id: "delrow", onclick: () => deleteRow(sub === "stadiums" ? "stadia" : "cities", sub === "stadiums" ? c.stadium_id : c.city_id, title) }, T("Διαγραφή…", "Delete…")) : "", h("button", { class: "btn primary", onclick: () => save() }, T("Αποθήκευση", "Save"))));
  if (sub === "stadiums") box.append(h("div", { class: "fgrid" }, fld("name"), fld("city", "text", stadiumLk?.cities ?? []), fld("capacity", "number"), fld("seating", "number"), fld("expansion", "number"),
      fld("nearby", "text", (stadiumLk?.stadiums ?? []).filter(x => !x.endsWith(`(#${c.stadium_id})`)))),
    h("div", { class: "row" }, chk("roof"), chk("heating")),
    h("div", { class: "small" }, T("Κοντινό γήπεδο: δύο σύλλογοι που τα γήπεδά τους δείχνουν το ένα το άλλο δεν παίζουν εντός έδρας την ίδια μέρα (π.χ. Villa Park ↔ St Andrews). Οροφή και θέρμανση φαίνονται στο Finances & Info του συλλόγου.",
      "Nearby stadium: two clubs whose stadiums point at each other do not play at home on the same day (e.g. Villa Park ↔ St Andrews). Roof and heating show on the club's Finances & Info screen.")),
    h("div", { class: "small" }, (c.clubs.length ? T("Γήπεδο των: ", "Home of: ") + c.clubs.join(", ") + ". " : "") + T("Το γήπεδο ενός συλλόγου αλλάζει στο «Σύλλογοι» → «Χρώματα, γήπεδο, σχέσεις».", "A club's stadium is changed in “Clubs” → “Kit, stadium, relations”.")));
  else if (sub === "cities") {
    const wl = moreState.weather.map(w => `${w.id} ${w.name}`), cur = String(c.weather);
    if (!moreState.weather.some(w => String(w.id) === cur)) wl.unshift(cur === "-2" ? T("-2 (κανένας)", "-2 (none)") : cur);
    const wv = "weather" in d ? d.weather : wl.find(x => x.split(" ")[0] === cur) ?? cur;
    const wwrap = h("label", { class: "fld" + ("weather" in d ? " changed" : "") }, h("span", {}, T(LB.weather[0], LB.weather[1])));
    wwrap.append(h("select", { onchange: (e: any) => { const v = e.target.value; if (v.split(" ")[0] === cur) delete d.weather; else d.weather = v; wwrap.classList.toggle("changed", "weather" in d); } }, ...wl.map(x => h("option", { value: x, selected: x === wv }, x))));
    box.append(h("div", { class: "fgrid" }, fld("name"), fld("nation", "text", state.lookups!.nations), fld("latitude"), fld("longitude"), fld("attraction", "number"), wwrap),
      h("div", { class: "small" }, T(`Γήπεδα σε αυτή την πόλη: ${c.stadiums}. Οι συντεταγμένες μετράνε για τις αποστάσεις (π.χ. ταξίδια). Η ελκυστικότητα δείχνει πόσο θέλει το προσωπικό να δουλέψει εκεί. Η περιοχή καιρού είναι γραμμή του Data/weather.cfg.`,
        `Stadiums in this city: ${c.stadiums}. The coordinates count for distances (e.g. travel). Attraction is how much staff want a job there. The weather region is a row of Data/weather.cfg.`)));
  } else if (sub === "colours") box.append(h("div", { class: "row" }, h("span", { class: "swatch big", style: `background:${rgb({ r: d.r ?? c.r, g: d.g ?? c.g, b: d.b ?? c.b })}` })), h("div", { class: "fgrid" }, lockName(fld("name"), "colour", c.name), fld("r", "number"), fld("g", "number"), fld("b", "number")),
    h("div", { class: "small" }, T("Η αλλαγή ενός χρώματος αλλάζει τις φανέλες όλων των συλλόγων που το χρησιμοποιούν.", "Changing a colour changes the kits of every club that uses it.")));
  else if (sub === "officials") {
    const city = c.city;
    box.append(h("div", { class: "fgrid" }, fld("first_name"), fld("second_name"), fld("dob"), fld("nation", "text", state.lookups!.nations), fld("city", "text", stadiumLk?.cities ?? []), fld("ca", "number"), fld("pa", "number"), fld("reputation", "number")),
      h("h4", {}, T("Χαρακτηριστικά (0–20)", "Attributes (0–20)")), h("div", { class: "fgrid small-f" }, ...["allowing_flow", "discipline", "important_matches", "pressure", "refereeing", "running_line", "time_keeping"].map(k => fld(k, "number"))),
      h("div", { class: "small" }, T("Από τον κώδικα του παιχνιδιού: Allowing flow = πόσο συχνά αφήνει το παιχνίδι να συνεχίσει μετά από τάκλιν. Discipline = αυστηρότητα στις κάρτες (Harshness στο Official Stats: Harsh από 19, Strict από 13, Fair από 6). Refereeing = πόσο σπάνια χάνει φάουλ. Running line = πόσο σπάνια χάνει οφσάιντ. Τα bytes 38, 39 και 42 έχουν κι αυτά τιμές 0–20, αλλά δεν ξέρουμε τι κάνουν.",
        "From the game's code: Allowing flow = how often play goes on after a tackle. Discipline = how harsh the cards are (Harshness on Official Stats: Harsh from 19, Strict from 13, Fair from 6). Refereeing = how rarely he misses a foul. Running line = how rarely he misses an offside. Bytes 38, 39 and 42 hold 0–20 values too, but what they do is not known.")));
    void city;
  } else {
    // awards: name and the winners per year
    box.append(h("div", { class: "fgrid" }, lockName(fld("name"), "award", c.name)), isKey("award", c.name) ? KEY_NOTE() : "");
    const lines = moreState.hist ?? c.history.map((x: any) => ({ year: x.year, places: x.places.map((p: any) => ({ person: p.person, value: p.value })) }));
    const touch = () => { moreState.hist = lines; };
    const body = h("tbody", {});
    lines.forEach((ln: any, i: number) => body.append(h("tr", {},
      h("td", {}, h("input", { type: "number", class: "num", value: String(ln.year), oninput: (e: any) => { ln.year = e.target.value; touch(); } })),
      ...[0, 1, 2].map(k => h("td", {}, h("div", { class: "awcell" }, combo(ln.places[k]?.person ?? "", peopleIdx ?? [], "", v => { (ln.places[k] ??= { person: "", value: 0 }).person = v; touch(); }, "h-combo", true),
        h("input", { type: "number", class: "num", title: T("Ψήφοι / γκολ / βαθμοί", "Votes / goals / points"), value: String(ln.places[k]?.value ?? 0), oninput: (e: any) => { (ln.places[k] ??= { person: "", value: 0 }).value = e.target.value; touch(); } })))),
      h("td", {}, h("button", { class: "btn small", onclick: () => { lines.splice(i, 1); touch(); render(); } }, "✕")))));
    box.append(h("h4", {}, T("Νικητές ανά χρονιά (άτομο και ψήφοι / γκολ)", "Winners per year (person and votes / goals)") + (moreState.hist ? " •" : "")),
      h("div", { class: "tbl" }, h("table", { class: "hist chist awtable" }, h("thead", {}, h("tr", {}, ...[T("Χρονιά", "Year"), "1ος", "2ος", "3ος", ""].map(x => h("th", {}, x)))), body)),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: () => { lines.unshift({ year: String((Number(lines[0]?.year) || 2000) + 1), places: [{ person: "", value: 0 }, { person: "", value: 0 }, { person: "", value: 0 }] }); touch(); render(); } }, T("+ Προσθήκη χρονιάς", "+ Add year")),
        h("span", { class: "small" }, T("Διάλεξε το άτομο από τη λίστα (γράψε μέρος του ονόματος). Οι τίτλοι φαίνονται και στο άτομο.", "Pick the person from the list (type part of the name). The titles also show on the person."))));
  }
  if (moreState.errors.length) box.append(h("div", { class: "msg bad" }, h("ul", { class: "errs" }, ...moreState.errors.map(e => h("li", {}, e)))));
  return box;
}

// ================================================================ backups and change log
const bkState = { list: [] as any[], log: [] as any[], tab: "backups" };
async function backupsLoad() {
  try { bkState.list = await core("edBackups", null, state.dir); bkState.log = await core("edLog", null, state.dir, 500); } catch (e: any) { toast(e.message); }
  render();
}
function viewBackups(m: HTMLElement) {
  m.append(h("div", { class: "row ed-head" }, h("h1", { class: "grow" }, T("Αντίγραφα ασφαλείας & ιστορικό αλλαγών", "Backups & change log")), h("button", { class: "btn", onclick: backupsLoad }, T("Ανανέωση", "Refresh"))));
  m.append(h("div", { class: "ed-tabs" }, ...[["backups", T("Αντίγραφα ασφαλείας", "Backups")], ["log", T("Ιστορικό αλλαγών", "Change log")]].map(([id, l]) => h("button", { class: bkState.tab === id ? "on" : "", onclick: () => { bkState.tab = id; render(); } }, l))));
  if (bkState.tab === "log") {
    if (!bkState.log.length) { m.append(h("div", { class: "small" }, T("Καμία καταγεγραμμένη αλλαγή ακόμα (καταγράφονται από την έκδοση 1.4.0).", "No changes logged yet (logged from version 1.4.0 on)."))); return; }
    m.append(h("div", { class: "card" }, h("div", { class: "tbl", style: "max-height:calc(100vh - 220px)" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, T("Πότε", "When")), h("th", {}, T("Τι", "What")), h("th", {}, T("Αντίγραφο", "Backup")))),
      h("tbody", {}, ...bkState.log.map((e: any) => h("tr", {}, h("td", { style: "white-space:nowrap" }, new Date(e.when).toLocaleString(lang === "el" ? "el" : "en")), h("td", {}, e.summary), h("td", { class: "small" }, e.backup))))))));
    return;
  }
  if (!bkState.list.length) { m.append(h("div", { class: "small" }, T("Κανένα αντίγραφο.", "No backups."))); return; }
  if (bkState.list.length > 1) m.append(pruneCard());
  const mb = (n: number) => (n / 1048576).toFixed(1) + " MB";
  const restore = async (b: any) => {
    if (!(await ask(T(`Επαναφορά του αντιγράφου ${b.when}; Τα αρχεία ${b.files.join(", ")} θα γυρίσουν όπως ήταν πριν από εκείνη την αλλαγή. Οι μεταγενέστερες αλλαγές σε αυτά τα αρχεία χάνονται (κρατιέται αντίγραφο των τωρινών).`, `Restore the backup of ${b.when}? The files ${b.files.join(", ")} go back to how they were before that change. Later changes to these files are lost (a copy of the current ones is kept).`)))) return;
    try {
      const r = await core("restoreBackup", T("Επαναφορά…", "Restoring…"), state.dir, b.name);
      logged("restore", `Restored backup ${b.name} (${r.restored.join(", ")})`, r.backup);
      toast(T("Έγινε επαναφορά. Αντίγραφο των προηγούμενων: ", "Restored. Copy of the previous files: ") + r.backup);
      resetEdits(); await openDb(state.dir);
    } catch (e: any) { toast(e.message); }
  };
  const rowOf = (b: any) => h("tr", {}, h("td", { style: "white-space:nowrap" }, b.when), h("td", {}, b.what.length ? b.what.join(" | ") : h("span", { class: "small" }, "—")),
    h("td", { class: "small" }, b.files.join(", ")), h("td", { class: "small" }, mb(b.bytes)), h("td", {}, h("button", { class: "btn small", onclick: () => restore(b) }, T("Επαναφορά", "Restore"))));
  const head = h("tr", {}, ...[T("Πότε", "When"), T("Τι άλλαξε μετά", "What changed then"), T("Αρχεία", "Files"), T("Μέγεθος", "Size"), ""].map(x => h("th", {}, x)));
  m.append(h("div", { class: "card" }, h("div", { class: "tbl", style: "max-height:calc(100vh - 260px)" }, h("table", {}, h("thead", {}, head), h("tbody", {}, ...bkState.list.map(rowOf))))));
}


// ---------------------------------------------------------------- screens made of the CM Database Tool 2.x sections
function viewDupsScreen(m: HTMLElement) {
  m.append(h("h1", {}, T("Διπλά & παρόμοια", "Duplicates & similar")));
  m.append(h("div", { class: "ed-tabs" }, ...[["exact", T("Ίδιο όνομα και γέννηση", "Same name and birth")], ["similar", T("Παρόμοια ονόματα", "Similar names")]].map(([id, l]) => h("button", { class: dupState.sub === id ? "on" : "", onclick: () => { dupState.sub = id; render(); if (id === "exact" && !dupSrc.groups) loadDups(); } }, l))));
  if (dupState.sub === "similar") toolSections(m, ["similar"]); else viewDups(m);
}
function viewCompare(m: HTMLElement) {
  m.append(h("h1", {}, T("Σύγκριση βάσεων", "Compare databases")));
  toolSections(m, ["compare"]);
}
function viewTemplates(m: HTMLElement) {
  m.append(h("h1", {}, T("Πρότυπα XLSX", "XLSX templates")));
  toolSections(m, ["templates"]);
}
/** keep only the newest backups (from CM Database Tool 2.x) */
function pruneCard(): HTMLElement {
  const t = state.tools, list = bkState.list;
  const total = list.reduce((a: number, b: any) => a + b.bytes, 0) / 1048576;
  return h("div", { class: "card" }, h("div", { class: "row wrap" },
    h("span", { class: "small" }, T(`${list.length} αντίγραφα, ${total.toFixed(0)} MB. Κράτα μόνο τα τελευταία`, `${list.length} backups, ${total.toFixed(0)} MB. Keep only the newest`)),
    h("input", { type: "number", min: "1", max: "999", value: String(t.keepN), class: "num", onchange: (e: any) => { t.keepN = Math.max(1, Number(e.target.value) || 1); } }),
    twoStep(T("Διαγραφή παλαιότερων", "Delete older ones"), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), async () => {
      try { const r = await core("pruneBackups", T("Καθαρισμός…", "Cleaning up…"), state.dir, t.keepN); toast(T(`Διαγράφηκαν ${r.deleted} αντίγραφα (${(r.freedBytes / 1048576).toFixed(0)} MB).`, `${r.deleted} backups deleted (${(r.freedBytes / 1048576).toFixed(0)} MB).`)); await refreshUndo(); }
      catch (e: any) { toast(e.message); }
      await backupsLoad();
    }, "btn small danger")),
    h("div", { class: "small" }, T("Η «Αναίρεση τελευταίας αλλαγής» χρειάζεται το αντίγραφο της αλλαγής· όσες αλλαγές χάσουν το αντίγραφό τους δεν αναιρούνται πια.", "“Undo last change” needs the change's backup; changes whose backup is deleted can no longer be undone.")));
}

// ================================================================ screens that came from CM Database Tool 2.x
// ---------------------------------------------------------------- export tab
/** the kinds that go out and come in with every field of the record, beside people, clubs and histories. The last three can also get new records */
const WORLD_TILES = (): [string, string, string][] => [
  ["nations", T("Έθνη", "Nations"), T("Ονόματα, ήπειρος, φήμη, χρώματα εθνικής.", "Names, continent, reputation, team colours.")],
  ["club_competitions", T("Διοργανώσεις συλλόγων", "Club Competitions"), T("Πρωταθλήματα και κύπελλα: ονόματα, έθνος, φήμη.", "Leagues and cups: names, nation, reputation.")],
  ["nation_competitions", T("Διεθνείς διοργανώσεις", "International Competitions"), T("Διοργανώσεις εθνικών ομάδων.", "Competitions of national teams.")],
  ["referees", T("Διαιτητές", "Referees"), T("Όλα τα στοιχεία: έθνος, πόλη, ικανότητα και τα επτά χαρακτηριστικά.", "Every field: nation, city, ability and the seven attributes.")],
  ["cities", T("Πόλεις", "Cities"), T("Ονόματα, έθνος, θέση στον χάρτη, καιρός.", "Names, nation, place on the map, weather.")],
  ["stadiums", T("Γήπεδα", "Stadiums"), T("Ονόματα, πόλη, θέσεις.", "Names, city, seats.")],
];
const isWorld = (k: string) => WORLD_TILES().some(x => x[0] === k), CAN_ADD = ["referees", "cities", "stadiums"];
const EXPORT_KINDS = (): [string, string, string][] => [
  ["players", T("Παίκτες", "Players"), T("Όλα τα χαρακτηριστικά, θέσεις, φήμες, συμβόλαιο, αξία, μισθός.", "All attributes, positions, reputations, contract, value, wage.")],
  ["nonplayers", T("Staff (μη παίκτες)", "Staff (non-players)"), T("Προπονητές, manager, πρόεδροι, σκάουτ, φυσιοθεραπευτές με τα χαρακτηριστικά τους.", "Coaches, managers, chairmen, scouts, physios with their ratings.")],
  ["staff", T("Όλο το staff (βασικά στοιχεία)", "All people (basic data)"), T("Όλα τα άτομα, παίκτες και μη, μόνο με τα κοινά στοιχεία.", "Every person, players and non-players, with the common data only.")],
  ["clubs", T("Σύλλογοι", "Clubs"), T("Φήμη, ταμείο, κατηγορίες, προπόνηση, προσέλευση.", "Reputation, cash, divisions, training, attendance.")],
  ...WORLD_TILES(),
  ["comp_history", T("Ιστορικό διοργανώσεων", "Competition History"), T("Ποιος κέρδισε κάθε διοργάνωση, κάθε χρονιά (σύλλογοι και εθνικές).", "Who won each competition, year by year (clubs and national teams).")],
  ["award_history", T("Ιστορικό βραβείων", "Award History"), T("Οι τρεις πρώτοι κάθε βραβείου, κάθε χρονιά.", "The first three of each award, year by year.")],
  ["career_history", T("Ιστορικό καριέρας", "Career History"), T("Σεζόν, σύλλογοι, συμμετοχές και γκολ κάθε ατόμου.", "Seasons, clubs, matches and goals of each person.")],
];
const FMTS = (): [string, string][] => [["xlsx", T("Excel (.xlsx) — ομαδοποιημένες, χρωματιστές στήλες", "Excel (.xlsx) — grouped, coloured columns")], ["csv;", T("CSV με ελληνικό διαχωριστικό ;", "CSV with ; separator")], ["csv,", T("CSV με κόμμα ,", "CSV with comma ,")]];
function tiles(items: [string, string, string][], cur: string, set: (v: string) => void): HTMLElement {
  return h("div", { class: "grid tiles" }, ...items.map(([id, t, d]) => h("div", { class: "tile" + (cur === id ? " sel" : ""), onclick: () => set(id) }, h("div", { class: "t" }, t), h("div", { class: "d" }, d))));
}
const isHist = (k: string) => k.endsWith("_history") || k === "history";
function viewExport(m: HTMLElement) {
  m.append(h("h1", {}, T("Εξαγωγή", "Export")));
  const src = state.exportDir || state.dir, hist = isHist(state.exportKind);
  const other = async () => {
    const d = await cm.pickFolder(T("Φάκελος του παιχνιδιού ή Data", "Game folder or Data folder"), state.exportDir || state.dir || undefined); if (!d) return;
    try { const dir = await core("dataFolder", null, d); state.exportInfo = await core("dbInfo", T("Άνοιγμα βάσης…", "Opening the database…"), dir); state.exportLk = await core("lookups", null, dir); state.exportDir = dir; state.exportNation = ""; state.exportClub = ""; } catch (e: any) { toast(T("Η βάση δεν φορτώθηκε: ", "The database could not be loaded: ") + e.message); }
    render();
  };
  m.append(h("div", { class: "card" }, h("h3", {}, T("Από ποια βάση", "From Which Database")),
    h("div", { class: "row wrap" }, h("div", { class: "path" }, src), state.exportDir && h("span", { class: "small" }, `${state.exportInfo?.game ? state.exportInfo.game + " · " : ""}${num(state.exportInfo?.staff ?? 0)} ${T("άτομα", "people")}`),
      h("button", { class: "btn small", onclick: other }, T("Άλλη βάση…", "Another Database…")), state.exportDir && h("button", { class: "btn small", onclick: () => { state.exportDir = ""; state.exportNation = ""; state.exportClub = ""; render(); } }, T("Η ανοιχτή βάση", "The Open Database"))),
    h("p", { class: "d" }, T("Διαβάζει και τις βάσεις των CM3 98/99, CM 99/00 και CM 00/01: διάλεξε τον φάκελο του παιχνιδιού. Η ανοιχτή βάση δεν αλλάζει.", "Reads the databases of CM3 98/99, CM 99/00 and CM 00/01 too: choose the folder of the game. The open database does not change."))));
  m.append(h("div", { class: "card" }, h("h3", {}, T("1. Τι θέλεις να εξαγάγεις", "1. What to export")), tiles(EXPORT_KINDS(), state.exportKind, v => { state.exportKind = v; render(); })));
  m.append(h("div", { class: "card" }, h("h3", {}, T("2. Μορφή αρχείου", "2. File format")), h("div", { class: "grid tiles" }, ...FMTS().map(([id, t]) => h("div", { class: "tile" + (state.exportFmt === id ? " sel" : ""), onclick: () => { state.exportFmt = id; render(); } }, h("div", { class: "t" }, t)))),
    state.exportFmt === "xlsx" && fold("xlsxcols", T("Πώς είναι το αρχείο Excel", "What the Excel file looks like"), h("p", { class: "d" }, T("Στο Excel οι στήλες είναι χωρισμένες σε ομάδες με διαφορετικό χρώμα κεφαλίδας (στοιχεία, έθνος, σύλλογος/συμβόλαιο, ικανότητα/φήμη, κρυφά χαρακτηριστικά, θέσεις, τεχνικά, ψυχικά, σωματικά, τερματοφύλακα). Με τα κουμπιά [−] / [+] πάνω από τις στήλες κλείνεις ή ανοίγεις κάθε ομάδα. Η πρώτη γραμμή και η στήλη staff_id μένουν σταθερές όταν κυλάς.", "In Excel the columns are split into groups with different header colours (identity, nationality, club/contract, ability/reputation, hidden attributes, positions, technical, mental, physical, goalkeeping). Use the [−] / [+] buttons above the columns to collapse or expand each group. The first row and the staff_id column stay in place while you scroll.")))));
  if (["players", "nonplayers", "staff", "clubs", "career_history", "nations", "club_competitions", "referees", "cities", "stadiums"].includes(state.exportKind)) {
    if (!state.exportDir) ensureLookups();
    const lk = state.exportDir ? state.exportLk : state.lookups;
    m.append(h("div", { class: "card" }, h("h3", {}, T("3. Μόνο ένα έθνος ή ένας σύλλογος (προαιρετικό)", "3. Only one nation or club (optional)")),
      h("p", { class: "d" }, T("Άφησέ τα κενά για να εξαχθούν όλα. Γράψε για να φιλτράρεται η λίστα και διάλεξε ακριβές όνομα (βελάκια + Enter ή κλικ).", "Leave them empty to export everything. Type to narrow the list and pick an exact name (arrows + Enter, or click).")),
      h("div", { class: "row wrap" },
        h("label", { class: "d" }, T("Έθνος: ", "Nation: "), combo(state.exportNation, lk ? lk.nations : [], T("π.χ. Greece", "e.g. Greece"), v => { state.exportNation = v; })),
        !isWorld(state.exportKind) && state.exportKind !== "clubs" && h("label", { class: "d" }, T("Σύλλογος: ", "Club: "), combo(state.exportClub, lk ? lk.clubs : [], T("π.χ. Panathinaikos", "e.g. Panathinaikos"), v => { state.exportClub = v; })),
        h("button", { class: "btn small", onclick: () => { state.exportNation = ""; state.exportClub = ""; render(); } }, T("Καθαρισμός", "Clear"))),
      state.exportKind === "nonplayers" && h("label", { class: "opt" }, h("input", { type: "checkbox", checked: state.pureStaff, onchange: (e: any) => { state.pureStaff = e.target.checked; } }),
        h("div", {}, T("Μόνο καθαρό staff (χωρίς παίκτες και άτομα που είναι και παίκτες, job 11–15)", "Pure staff only (leave out players and people who are also players, jobs 11–15)"), h("div", { class: "d" }, T("Ιδανικό όταν η βάση προορισμού έχει ήδη τους παίκτες. Αν λείπει κάποιος με θέση Player που έχει μόνο στοιχεία προπονητή, ο «Έλεγχος βάσης» τον βρίσκει και τον διορθώνει.", "Ideal when the target database already contains the players. People with the job Player who have only a coach's data are left out: Check Database finds and corrects them.")))),
      ));
  }
  m.append(h("button", { class: "btn primary", onclick: async () => {
    const ext = state.exportFmt === "xlsx" ? "xlsx" : "csv";
    const f = await cm.pickSave(T("Αποθήκευση εξαγωγής", "Save export"), inLastDir(`${state.exportKind}.${ext}`), [{ name: ext.toUpperCase(), extensions: [ext] }]);
    if (!f) return;
    state.lastDir = dirOf(f);
    const filter = { nation: !["nation_competitions", "comp_history", "award_history"].includes(state.exportKind) ? state.exportNation.trim() : "", club: ["players", "nonplayers", "staff", "career_history"].includes(state.exportKind) ? state.exportClub.trim() : "", pureStaff: state.pureStaff };
    try {
      const n = isWorld(state.exportKind) ? (await core("exportWorld", T("Εξαγωγή δεδομένων…", "Exporting data…"), src, state.exportKind, f, { nation: filter.nation || undefined, delimiter: state.exportFmt === "csv," ? "," : ";" })).rows : await core(hist ? "exportHistory" : "exportTable", T("Εξαγωγή δεδομένων…", "Exporting data…"), src, state.exportKind, f, state.exportFmt === "csv," ? "," : ";", filter);
      toast(T(`Εξήχθησαν ${num(n)} γραμμές.`, `${num(n)} rows exported.`), { label: T("Εμφάνιση αρχείου", "Show file"), fn: () => cm.show(f) });
    } catch (e: any) { toast(T("Σφάλμα: ", "Error: ") + e.message); }
  } }, T("Εξαγωγή…", "Export…")));
}

async function ensureLookups() {
  if (state.lookups || !state.dir) return;
  state.lookups = { nations: [], clubs: [] } as any;
  try { const r = await cm.call("lookups", state.dir); if (r.ok) { state.lookups = r.result; if (state.tab === "export") render(); } } catch { /* ignore */ }
}

// ---------------------------------------------------------------- import tab
const IMPORT_KINDS = (): [string, string, string][] => [
  ["players", T("Παίκτες", "Players"), T("Αλλαγές σε υπάρχοντες παίκτες και δημιουργία νέων.", "Edit existing players and create new ones.")],
  ["nonplayers", T("Staff (μη παίκτες)", "Staff (non-players)"), T("Αλλαγές και δημιουργία προπονητών, manager, προέδρων κ.λπ.", "Edit and create coaches, managers, chairmen, etc.")],
  ["staff", T("Όλο το staff (βασικά)", "All people (basic)"), T("Μόνο κοινά στοιχεία για όλα τα άτομα, χωρίς δημιουργία.", "Common data of every person only, no creation.")],
  ["clubs", T("Σύλλογοι", "Clubs"), T("Αλλαγές σε υπάρχοντες συλλόγους.", "Edit existing clubs.")],
  ...WORLD_TILES(),
  ["history", T("Ιστορικά", "Histories"), T("Νικητές διοργανώσεων και βραβείων, ιστορικό καριέρας.", "Winners of competitions and awards, career history.")],
];
function folderBtn(path: string) { return h("button", { class: "btn small", onclick: async () => { const err = await cm.open(path); if (err) toast(T("Δεν άνοιξε ο φάκελος: ", "Could not open the folder: ") + err); } }, T("Άνοιγμα φακέλου", "Open folder")); }
/** the notes of the core about numbers that are not those of this database, in the language of the screen */
function noteText(n: string): string {
  const k = /^(\d+)/.exec(n)?.[1] ?? "", w: Record<string, string> = { club: "συλλόγου", nation: "έθνους", division: "κατηγορίας" }, what = w[/the (club|nation|division) number/.exec(n)?.[1] ?? ""] ?? "";
  if (/so the name was used/.test(n)) return T(`${k} γραμμές: ο αριθμός ${what} του αρχείου δεν είναι ο ίδιος στη βάση σου, γι' αυτό χρησιμοποιήθηκε το όνομα.`, n);
  if (/the number was used/.test(n)) return T(`${k} γραμμές: ο αριθμός ${what} και το όνομα δεν ταιριάζουν· χρησιμοποιήθηκε ο αριθμός.`, n);
  if (/looked up by name and date of birth/.test(n)) return T(`${k} γραμμές: το staff_id του αρχείου ανήκει σε άλλον στη βάση σου, γι' αυτό το άτομο αναζητήθηκε με όνομα και ημερομηνία γέννησης.`, n);
  let x: RegExpExecArray | null;   // the import from an older game
  if ((x = /^(\d+) rows: (\d+) people are here already( and take the values of the file)?.*, (\d+) are added/.exec(n))) return T(`${x[1]} γραμμές: ${x[2]} άτομα υπάρχουν ήδη ${x[3] ? "και παίρνουν τα στοιχεία του αρχείου" : "και μένουν όπως είναι"}, ${x[4]} προστίθενται.`, n);
  if (/players of the file are staff here/.test(n)) return T(`${k} παίκτες του αρχείου είναι staff στη βάση σου ${/player data too/.test(n) ? "και παίρνουν και στοιχεία παίκτη" : "και μένουν όπως είναι"}.`, n);
  if (/staff of the file are players here/.test(n)) return T(`${k} άτομα του staff είναι παίκτες στη βάση σου ${/staff data too/.test(n) ? "και παίρνουν και στοιχεία staff" : "και μένουν όπως είναι"}.`, n);
  if (/somebody with the same name and nation is here/.test(n)) return T(`${k} άτομα έμειναν έξω: υπάρχει κάποιος με ίδιο όνομα και έθνος, χωρίς ημερομηνία γέννησης ή με διαφορά έως έναν χρόνο.`, n);
  if (/their club is not in this database/.test(n)) return T(`${k} άτομα: ο σύλλογός τους δεν υπάρχει στη βάση σου. Οι νέοι μπαίνουν χωρίς σύλλογο, οι υπόλοιποι μένουν εκεί που είναι.`, n);
  if (/found no free place in their club/.test(n)) return T(`${k} άτομα δεν βρήκαν θέση στον σύλλογό τους. Οι νέοι μπαίνουν χωρίς σύλλογο, οι υπόλοιποι μένουν εκεί που είναι.`, n);
  if (/clubs of the file are not in this database/.test(n)) return T(`${k} σύλλογοι του αρχείου δεν υπάρχουν στη βάση σου. Οι κατηγορίες του αρχείου δεν χρησιμοποιήθηκαν, γιατί οι λίγκες του παιχνιδιού έχουν σταθερό μέγεθος.`, n);
  if (/^Only the first \d+ changed rows/.test(n)) return T("Φαίνονται μόνο οι πρώτες 200 αλλαγμένες γραμμές.", n);
  if (/^Nothing to do/.test(n)) return T("Δεν χρειάζεται καμία αλλαγή: το αρχείο συμφωνεί με τη βάση.", n);
  if (/so the records are found by their names/.test(n)) return T("Οι αριθμοί του αρχείου ανήκουν σε άλλη βάση, γι' αυτό οι εγγραφές βρίσκονται με το όνομά τους.", n);
  if (/records of the file are not in the database/.test(n)) return T(`${k} εγγραφές του αρχείου δεν υπάρχουν στη βάση και έμειναν έξω: ${n.slice(n.indexOf(": ") + 2)}`, n);
  if (/preferred players of managers/.test(n)) return T(`${k} προτιμώμενοι παίκτες προπονητών έμειναν έξω: οι αριθμοί τους δεν είναι της βάσης σου.`, n);
  return n;
}
const dmyText = (d: string) => d.split("-").reverse().join("/");
function renderReport(r: any): HTMLElement {
  const box = h("div", {});
  box.append(h("div", { class: "grid stats" }, stat(r.rowsRead, T("γραμμές στο αρχείο", "rows in the file")), stat(r.rowsToChange, T("γραμμές με αλλαγές", "rows with changes")), stat(r.rowsToCreate, isWorld(r.kind) ? T("νέες εγγραφές", "new records") : T("νέα άτομα", "new people")), stat(r.fieldsToChange, T("πεδία προς αλλαγή", "fields to change")), stat(r.errors.length, T("λάθη", "errors"), r.errors.length ? "bad" : "ok")));
  if (r.ignoredColumns?.length) box.append(h("div", { class: "msg warn" }, T("Οι παρακάτω στήλες δεν αναγνωρίστηκαν και αγνοήθηκαν: ", "These columns were not recognised and were ignored: ") + r.ignoredColumns.join(", ")));
  for (const n of r.notes) box.append(h("div", { class: "msg warn" }, noteText(n)));
  const more = (title: string, rows: string[], total: number) => rows.length ? box.append(h("details", { class: "msg ok" }, h("summary", {}, `${title} (${num(total)})`), h("ul", { class: "errs" }, ...rows.map(t => h("li", {}, t)), total > rows.length ? h("li", {}, "…") : ""))) : undefined;
  if (r.similar) more(T("Πιθανόν υπάρχουν ήδη", "Probably Here Already"), r.similar.map((x: any) => `${T("γραμμή", "row")} ${x.row}: ${x.name}, ${x.dob ? dmyText(x.dob) : T("χωρίς ημερομηνία", "no date")} / ${T("στη βάση", "in the database")}: ${x.here ? dmyText(x.here) : T("χωρίς ημερομηνία", "no date")} (ID ${x.id})`), r.similarCount);
  if (r.noPlace) more(T("Δεν βρήκαν θέση", "No Free Place"), r.noPlace.map((x: any) => `${T("γραμμή", "row")} ${x.row}: ${x.name}, ${x.club}${x.stays ? T(" (μένει εκεί που είναι)", " (stays where they are)") : ""}`), r.noPlaceCount);
  if (r.fixes && r.fixes.length) box.append(h("div", { class: "msg ok" }, T("Αυτόματες διορθώσεις (πόσες γραμμές/τιμές):", "Automatic repairs (rows/values):"), h("ul", { class: "errs" }, ...r.fixes.map((f: any) => h("li", {}, `${f.what}: ${num(f.count)}`)))));
  if (r.dupSkipped) box.append(h("div", { class: "msg ok" }, T(`Αφέθηκαν έξω ${num(r.dupSkipped)} διπλές γραμμές${r.similar ? "" : " (δες «Διπλές εγγραφές» πιο πάνω)"}.`, `${num(r.dupSkipped)} duplicate rows were left out${r.similar ? "" : " (see “Duplicate rows” above)"}.`)));
  if (r.rowsSkipped) box.append(h("div", { class: "msg warn" }, T(`Παραλείφθηκαν ${num(r.rowsSkipped)} γραμμές που δεν διορθώνονται (δεν θα εισαχθούν):`, `${num(r.rowsSkipped)} rows that cannot be repaired were left out (they will not be imported):`), h("ul", { class: "errs" }, ...r.skipped.map((e: string) => h("li", {}, e)))));
  if (r.errors.length) box.append(h("div", { class: "msg bad" }, T("Δεν θα γραφτεί ΤΙΠΟΤΑ μέχρι να διορθωθούν τα λάθη (είτε αποθηκεύεται όλο είτε τίποτα):", "NOTHING will be written until the errors are fixed (everything or nothing is saved):"), " ", copyBtn(() => r.errors.slice(0, 200).join("\n")), errorGroups(r.errors)));
  if (r.applied) box.append(h("div", { class: "msg ok" }, T("✔ Οι αλλαγές γράφτηκαν. ", "✔ The changes were written. ") + (r.verified || ""),
    r.backup ? h("div", { class: "small" }, T("Αντίγραφο ασφαλείας των αρχικών αρχείων: ", "Backup of the original files: ") + r.backup, " ", folderBtn(r.backup)) : "",
    r.backup && r.applied ? undoBtn(r.backup) : "",
    r.newIds?.length ? h("div", { class: "small" }, `${T("Νέα staff_id", "New staff_id")}: ${r.newIds.slice(0, 20).join(", ")}${r.newIds.length > 20 ? " …" : ""}`) : ""));
  if (r.creates.length) box.append(h("h3", { class: "small" }, isWorld(r.kind) ? T("Νέες εγγραφές", "New records") : T("Νέα άτομα", "New people")), h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...[T("Γραμμή", "Row"), T("Όνομα", "Name"), T("Έθνος", "Nation"), T("Σύλλογος", "Club"), T("Ρόλος", "Role")].map(x => h("th", {}, x)))),
    h("tbody", {}, ...r.creates.map((c: any) => h("tr", {}, h("td", {}, String(c.row)), h("td", {}, c.title), h("td", {}, c.nation), h("td", {}, c.club), h("td", {}, c.job)))))));
  if (r.changes.length) box.append(h("h3", { class: "small" }, T("Αλλαγές", "Changes")), h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...[T("Γραμμή", "Row"), "ID", T("Όνομα", "Name"), T("Πεδία", "Fields")].map(x => h("th", {}, x)))),
    h("tbody", {}, ...r.changes.map((c: any) => h("tr", {}, h("td", {}, String(c.row)), h("td", {}, String(c.id)), h("td", {}, c.title),
      h("td", {}, ...c.fields.map((f: any) => h("span", { class: "fchip" }, f.name + ": ", h("span", { class: "old" }, String(f.old)), h("span", { class: "arrow" }, "→"), h("span", { class: "new" }, String(f.new)))))))))));
  return box;
}
/** the report of referees, cities, stadiums, competitions and nations in the form of the others */
function worldReport(r: any): any { return { fixes: [], skipped: [], rowsSkipped: 0, duplicates: [], dupSkipped: 0, unknown: [], ...r, creates: r.creates.map((c: any) => ({ nation: "", club: "", job: "", ...c })) }; }
function viewImport(m: HTMLElement) {
  m.append(h("h1", {}, T("Εισαγωγή", "Import")));
  const k = state.importKind, canCreate = (k === "players" || k === "nonplayers") && state.info.canCreatePeople;
  const reset = () => { state.report = null; state.annotated = null; state.skipRows = null; state.aliases = {}; state.dupTicks = {}; };
  m.append(h("div", { class: "card" }, h("h3", {}, T("1. Τι περιέχει το αρχείο", "1. What the file contains")), tiles(IMPORT_KINDS(), k, v => { state.importKind = v; reset(); render(); })));
  if (k === "history") { viewImportHistory(m); return; }
  m.append(h("div", { class: "card" }, h("h3", {}, T("2. Αρχείο", "2. File")), h("div", { class: "row" },
    h("div", { class: "path" + (state.importFile ? "" : " empty") }, state.importFile || T("Δεν έχει επιλεγεί αρχείο", "No file selected")),
    h("div", { class: "d" }, T("ή σύρε το αρχείο πάνω στο παράθυρο", "or drag the file onto the window")),
    h("button", { class: "btn", onclick: async () => { const f = await cm.pickOpen(T("Αρχείο εισαγωγής", "Import file"), [{ name: "Excel / CSV", extensions: ["xlsx", "csv"] }]); if (f) { setImportFile(f); } } }, T("Επιλογή αρχείου…", "Choose file…")))));
  // ---- simple "what should happen" choice instead of a pile of checkboxes
  const peopleKind = k === "players" || k === "nonplayers";
  if (peopleKind && !state.mode) state.mode = state.info.players + state.info.nonPlayers <= 5 ? "add" : "update";
  const mode: string = canCreate ? state.mode : "update";
  const modes: [string, string, string][] = [
    ["add", T("Προσθήκη νέων", "Add as new"), T("Όλες οι γραμμές του αρχείου γίνονται ΝΕΑ άτομα με νέα ID. Το staff_id του αρχείου αγνοείται. Ιδανικό για κενή βάση.", "Every row of the file becomes a NEW person with a new ID. The staff_id of the file is ignored. Ideal for a blank database.")],
    ["update", T("Ενημέρωση υπαρχόντων", "Update existing"), T("Οι γραμμές αλλάζουν τα άτομα με το ίδιο staff_id. Δεν δημιουργείται κανείς νέος.", "Rows change the people with the same staff_id. Nobody new is created.")],
    ["both", T("Ενημέρωση + προσθήκη", "Update + add"), T("Αν το staff_id υπάρχει στη βάση, ενημερώνεται. Αν λείπει ή δεν υπάρχει, δημιουργείται νέο άτομο.", "If the staff_id exists in the database the person is updated. If it is missing or unknown, a new person is created.")],
    ["old", T("Από παλιότερο παιχνίδι", "From An Older Game"), T("Για εξαγωγή από CM3 98/99, CM 99/00, CM 00/01 ή άλλη βάση. Άτομα, σύλλογοι και έθνη βρίσκονται με το όνομα, όχι με τον αριθμό.", "For an export from CM3 98/99, CM 99/00, CM 00/01 or another database. People, clubs and nations are found by name, not by number.")],
  ];
  const modeCard = peopleKind
    ? h("div", { class: "card" }, h("h3", {}, T("3. Τι να γίνει με τις γραμμές", "3. What should happen to the rows")),
        canCreate ? tiles(modes, mode, v => { state.mode = v; reset(); render(); }) : h("div", { class: "msg warn" }, T("Η δημιουργία νέων ατόμων δεν είναι διαθέσιμη σε αυτή τη βάση· οι γραμμές θα ενημερώσουν υπάρχοντα άτομα.", "Creating new people is not available in this database; rows will update existing people.")),
        canCreate && state.info.players + state.info.nonPlayers <= 5 && mode === "add" && h("p", { class: "d" }, T("Η βάση είναι σχεδόν κενή, γι' αυτό προτείνεται η «Προσθήκη νέων».", "The database is almost empty, so “Add as new” is suggested.")))
    : h("div", { class: "card" }, h("h3", {}, T("3. Τι θα γίνει", "3. What will happen")), h("p", { class: "d" }, isWorld(k) ? T("Οι γραμμές ενημερώνουν την εγγραφή με τον ίδιο αριθμό (ID). Σε αρχείο από άλλη βάση, ή χωρίς αριθμό, η εγγραφή βρίσκεται με το όνομα. Ένα κενό κελί αφήνει την τιμή που υπάρχει.", "Rows update the record with the same number (ID). In a file from another database, or without a number, the record is found by name. An empty cell keeps the value that is there.") : k === "clubs" ? T("Οι γραμμές ενημερώνουν υπάρχοντες συλλόγους (με club_id ή όνομα).", "Rows update existing clubs (by club_id or name).") : T("Οι γραμμές ενημερώνουν τα κοινά στοιχεία υπαρχόντων ατόμων (με staff_id). Δεν δημιουργούνται νέα άτομα.", "Rows update the common data of existing people (by staff_id). Nobody new is created.")));
  m.append(modeCard);
  const sw = (key: string, title: string, desc: string, enabled = true) =>
    h("label", { class: "opt" + (enabled ? "" : " dis") }, h("input", { type: "checkbox", checked: enabled && state.opt[key], disabled: !enabled, onchange: (e: any) => { state.opt[key] = e.target.checked; reset(); render(); } }), h("div", {}, h("div", {}, title), h("div", { class: "d" }, desc)));
  const oldClubs = k === "clubs" && !!state.opt.oldClubs, old = peopleKind && mode === "old", creating = canCreate && mode !== "update" && !old;
  if (old) m.append(h("div", { class: "card" }, h("h3", {}, T("4. Από παλιότερο παιχνίδι", "4. From An Older Game")),
    tiles([["missing", T("Μόνο όσοι λείπουν", "Only Those Who Are Missing"), T("Μπαίνουν μόνο άτομα που δεν υπάρχουν στη βάση. Όσοι υπάρχουν δεν αλλάζουν.", "Only people who are not in the database are added. Those who are here do not change.")],
      ["merge", T("Προσθήκη και ενημέρωση", "Add And Update"), T("Όσοι υπάρχουν παίρνουν και τα στοιχεία του αρχείου: ικανότητες, σύλλογο, συμβόλαιο. Ένα 0 δεν αλλάζει τίποτα.", "Those who are here also take the values of the file: attributes, club, contract. A 0 changes nothing.")]], state.opt.oldMode, v => { state.opt.oldMode = v; reset(); render(); }),
    h("div", { class: "opts", style: "margin-top:12px" }, h("label", { class: "d" }, T("Χρόνια που προστίθενται στα συμβόλαια: ", "Years Added To The Contracts: "), h("input", { type: "number", min: "0", max: "50", style: "width:80px", value: String(state.opt.contractYears), onchange: (e: any) => { state.opt.contractYears = Math.max(0, Math.min(50, Math.trunc(Number(e.target.value)) || 0)); reset(); render(); } }), T("  98/99: 3, 99/00: 2, 00/01: 1. Με 0 μένουν όπως είναι και πολλά έχουν λήξει.", "  98/99: 3, 99/00: 2, 00/01: 1. With 0 they stay as they are, and many have ended.")),
      sw("addSimilar", T("Προσθήκη και όσων πιθανόν υπάρχουν ήδη", "Also Add Those Who Are Probably Here"), T("Άτομα με ίδιο όνομα και έθνος με κάποιον της βάσης, όπου λείπει η μία ημερομηνία γέννησης ή διαφέρει έως έναν χρόνο. Αλλιώς μένουν έξω και φαίνονται σε λίστα.", "People with the name and nation of somebody in the database, where one date of birth is missing or they are at most a year apart. Otherwise they are left out and listed.")))));
  const adv = h("details", { class: "card adv", open: state.advOpen ? "" : undefined, ontoggle: (e: any) => { state.advOpen = e.target.open; } }, h("summary", {}, T("Σύνθετες επιλογές", "Advanced options")), h("div", { class: "opts" },
    creating && sw("autoFix", T("Αυτόματη διόρθωση ελλιπών στοιχείων (προτείνεται)", "Repair missing data automatically (recommended)"), T("Συμπληρώνει ό,τι λείπει στα νέα άτομα (έθνος, ημερομηνία γέννησης, όνομα), φέρνει τιμές εκτός ορίων στα όρια και αφαιρεί χαρακτήρες που το παιχνίδι δεν δείχνει. Όλα καταγράφονται στο αποτέλεσμα.", "Fills in what is missing for new people (nation, date of birth, name), brings out-of-range values into range and removes characters the game cannot display. Everything is listed in the result.")),
    creating && state.opt.autoFix && h("div", { class: "row", style: "gap:12px;flex-wrap:wrap" },
      h("label", { class: "d" }, T("Έθνος όταν δεν υπάρχει ούτε σύλλογος: ", "Nation when there is no club either: "), h("input", { type: "text", value: state.opt.fallbackNation, placeholder: "England", oninput: (e: any) => { state.opt.fallbackNation = e.target.value; reset(); } })),
      h("label", { class: "d" }, T("Ημερομηνία γέννησης όταν λείπει εντελώς: ", "Date of birth when it is completely missing: "), h("input", { type: "text", value: state.opt.defaultDob, placeholder: "01/01/1980", oninput: (e: any) => { state.opt.defaultDob = e.target.value; reset(); } }))),
    k === "clubs" && sw("oldClubs", T("Από παλιότερο παιχνίδι", "From An Older Game"), T("Για εξαγωγή συλλόγων από CM3 98/99, CM 99/00, CM 00/01 ή άλλη βάση. Οι σύλλογοι βρίσκονται με το όνομα, όσοι δεν υπάρχουν μένουν έξω και οι κατηγορίες δεν αλλάζουν.", "For an export of clubs from CM3 98/99, CM 99/00, CM 00/01 or another database. Clubs are found by name, those that are not here are left out, and the divisions do not change.")),
    peopleKind && mode !== "add" && sw("matchByName", T("Αντιστοίχιση με όνομα + ημερομηνία γέννησης", "Match by name + date of birth"), T("Για αρχεία χωρίς στήλη staff_id (π.χ. από το TransferTool).", "For files without a staff_id column (e.g. from TransferTool).")),
    k === "players" && sw("deriveFromValue", T("Υπολογισμός φήμης και μισθού από την αξία", "Derive reputation and wage from the value"), T("Αν δοθεί value αλλά όχι world_rep / wage, συμπληρώνονται αυτόματα.", "If a value is given but no world_rep / wage, they are filled in automatically.")),
    CAN_ADD.includes(k) && sw("addRecords", T("Προσθήκη όσων δεν υπάρχουν", "Add Those That Are Not Here"), T("Γραμμές χωρίς αριθμό (ID), ή από άλλη βάση, που δεν ταιριάζουν με καμία εγγραφή προστίθενται. Αλλιώς μένουν έξω.", "Rows without a number (ID), or from another database, that fit no record are added. Otherwise they are left out.")),
    k !== "clubs" && !isWorld(k) && sw("skipInvalid", T("Παράλειψη γραμμών με λάθη", "Skip rows with errors"), T("Οι γραμμές που έχουν λάθος αφήνονται έξω και αναφέρονται, αντί να μπλοκάρουν όλη την εισαγωγή.", "Rows that have an error are left out and listed, instead of blocking the whole import."))));
  if (!old) m.append(adv);
  const curKey = () => JSON.stringify([state.dir, k, state.importFile, state.opt, mode, state.skipRows, state.aliases]);
  const effOpt = () => ({ ...state.opt, skipRows: state.skipRows ?? undefined, aliases: state.aliases, allowCreate: canCreate && mode !== "update", ignoreStaffId: canCreate && mode === "add", matchByName: peopleKind && mode !== "add" && state.opt.matchByName, autoFix: canCreate && mode !== "update" && state.opt.autoFix, deriveFromValue: k === "players" && state.opt.deriveFromValue });
  const run = async (apply: boolean) => {
    if (!state.importFile) { toast(T("Διάλεξε πρώτα αρχείο.", "Choose a file first.")); return; }
    try {
      const r = isWorld(k) ? worldReport(await core("importWorld", apply ? T("Εγγραφή και επαλήθευση…", "Writing and verifying…") : T("Έλεγχος αρχείου…", "Checking the file…"), state.dir, k, state.importFile, { add: CAN_ADD.includes(k) && !!state.opt.addRecords }, apply)) : old ? await core("importOldPeople", apply ? T("Εγγραφή και επαλήθευση…", "Writing and verifying…") : T("Έλεγχος αρχείου…", "Checking the file…"), state.dir, k, state.importFile, { mode: state.opt.oldMode, contractYears: state.opt.contractYears, addSimilar: !!state.opt.addSimilar, aliases: state.aliases }, apply)
        : oldClubs ? await core("importOldClubs", apply ? T("Εγγραφή και επαλήθευση…", "Writing and verifying…") : T("Έλεγχος αρχείου…", "Checking the file…"), state.dir, state.importFile, apply) : await core("importFile", apply ? T("Εγγραφή και επαλήθευση…", "Writing and verifying…") : T("Έλεγχος αρχείου…", "Checking the file…"), state.dir, k, state.importFile, effOpt(), apply);
      state.report = r; state.previewKey = curKey(); state.annotated = null; if (!state.skipRows) state.dupTicks = {};
      if (apply && r.applied) { await refreshInfoQuiet(); resetAfterPeopleChange(); state.lookups = await core("edLookups", null, state.dir); clubState.res = null; logged("import", `Import ${k}: ${state.importFile.split(/[\\/]/).pop()} (${r.rowsToChange ?? ""} rows)`, r.backup); }
    } catch (e: any) { state.report = { fatal: e.message }; }
    render();
  };
  const annotate = async () => {
    const base = state.importFile.replace(/\.[^.\\/]+$/, "").split(/[\\/]/).pop();
    const f = await cm.pickSave(T("Αποθήκευση αρχείου με σημειωμένα προβλήματα", "Save the file with the problems marked"), `${base}_problems.xlsx`, [{ name: "XLSX", extensions: ["xlsx"] }]);
    if (!f) return;
    try {
      state.annotated = await core("exportAnnotated", T("Δημιουργία αρχείου με σημειωμένα προβλήματα…", "Creating the file with problems marked…"), state.dir, k, state.importFile, effOpt(), f, state.onlyProblems);
      state.annotated.file = f;
    } catch (e: any) { state.annotated = { error: e.message }; }
    render();
  };
  const r = state.report, fresh = r && !r.fatal && state.previewKey === curKey();
  m.append(h("div", { class: "row" }, h("button", { class: "btn primary", onclick: () => run(false) }, T("Προεπισκόπηση (δεν γράφει)", "Preview (writes nothing)")),
    h("button", { class: "btn danger", disabled: !(fresh && r.ok && !r.applied && (r.rowsToChange || r.rowsToCreate)), onclick: () => run(true) }, T("Εφαρμογή αλλαγών", "Apply changes")),
    fresh ? "" : h("span", { class: "small" }, state.importFile ? T("Η εφαρμογή ανοίγει μετά την προεπισκόπηση.", "Apply opens after the preview.") : T("Διάλεξε πρώτα αρχείο.", "Choose a file first."))));
  if (r && !r.fatal && !isWorld(k) && !old && !oldClubs && (r.errors.length || r.rowsSkipped || (r.fixes && r.fixes.length))) {
    m.append(h("div", { class: "card" }, h("h3", {}, T("Αρχείο με σημειωμένα προβλήματα (XLSX)", "File with the problems marked (XLSX)")),
      h("p", { class: "d" }, T("Δημιουργεί αντίγραφο του αρχείου σου όπου οι γραμμές με πρόβλημα είναι χρωματισμένες: κόκκινο = λάθος (τα κελιά που φταίνε πιο έντονα), πορτοκαλί = παραλείφθηκε, κίτρινο = διορθώθηκε αυτόματα. Οι στήλες _row, _status και _problems εξηγούν τι να αλλάξεις· τις διορθώνεις και ξανακάνεις εισαγωγή.", "Creates a copy of your file in which the rows with problems are coloured: red = error (the guilty cells in a stronger red), orange = left out, yellow = repaired automatically. The _row, _status and _problems columns say what to change; fix them and import again.")),
      h("label", { class: "opt" }, h("input", { type: "checkbox", checked: state.onlyProblems, onchange: (e: any) => { state.onlyProblems = e.target.checked; } }), h("div", {}, h("div", {}, T("Μόνο οι γραμμές με πρόβλημα", "Only the rows with problems")), h("div", { class: "d" }, T("Αλλιώς γράφονται και οι σωστές γραμμές (πολύ μεγαλύτερο αρχείο).", "Otherwise the correct rows are written too (a much bigger file).")))),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: annotate }, T("Δημιουργία αρχείου XLSX…", "Create XLSX file…")),
        state.annotated && !state.annotated.error && h("button", { class: "btn", onclick: () => cm.show(state.annotated.file) }, T("Εμφάνιση αρχείου", "Show file"))),
      state.annotated && (state.annotated.error ? errBox(state.annotated.error) : h("div", { class: "msg ok" }, T(`✔ Γράφτηκαν ${num(state.annotated.rows)} γραμμές: ${num(state.annotated.errors)} με λάθος, ${num(state.annotated.skipped)} παραλείφθηκαν, ${num(state.annotated.fixed)} διορθώθηκαν.`, `✔ ${num(state.annotated.rows)} rows written: ${num(state.annotated.errors)} with errors, ${num(state.annotated.skipped)} left out, ${num(state.annotated.fixed)} repaired.`)))));
  }
  const rerun = () => { state.report = state.report; run(false); };
  if (r && !r.fatal && r.duplicates && r.duplicates.length) m.append(dupCard(r, rerun));
  if (r && !r.fatal && r.unknown && r.unknown.length && !oldClubs) m.append(unknownCard(r, rerun));
  if (r) { const out = h("div", {}); out.append(r.fatal ? errBox(r.fatal) : renderReport(r)); m.append(h("div", { class: "card" }, h("h3", {}, T("Αποτέλεσμα", "Result")), out)); }
}
/** what the core says about histories, in the language of the screen */
function histNote(n: string): string {
  const k = /^(\d+)/.exec(n)?.[1] ?? ""; let x: RegExpExecArray | null;
  if (/history stays as it was/.test(n)) return T(`${k} διοργανώσεις, βραβεία ή άτομα έχουν γραμμή με πρόβλημα: το ιστορικό τους έμεινε όπως ήταν.`, n);
  if (/found by name and date of birth/.test(n)) return T(`${k} γραμμές: το staff_id ανήκει σε άλλον στη βάση σου, γι' αυτό το άτομο βρέθηκε με όνομα και ημερομηνία γέννησης.`, n);
  if ((x = /^People in awards: (\d+) are in the database, (\d+)/.exec(n))) return T(`Άτομα στα βραβεία: ${x[1]} υπάρχουν στη βάση, ${x[2]} μπαίνουν μόνο ως ονόματα.`, n);
  return noteText(n);
}
function viewImportHistory(m: HTMLElement) {
  const s = state.hist, key = () => JSON.stringify([state.dir, s.file, s.mode, s.skip, s.correct]), clear = () => { s.rep = null; s.plan = null; s.err = ""; s.done = ""; };
  const setFile = async (f: string) => { clear(); s.file = f; s.kind = ""; try { s.kind = await core("historyFileKind", T("Έλεγχος αρχείου…", "Checking the file…"), f); } catch (e: any) { s.err = e.message; } render(); };
  const OWN = "*winners2001", own = s.file === OWN;
  if (state.importFile && state.importFile !== s.file) { void setFile(state.importFile); return; }   // a file that was dropped on the window
  const win = s.kind === "winners", names: Record<string, string> = { comp_history: T("Ιστορικό διοργανώσεων", "Competition History"), award_history: T("Ιστορικό βραβείων", "Award History"), career_history: T("Ιστορικό καριέρας", "Career History"), winners: T("Λίστα πραγματικών νικητών", "List Of Real Winners") };
  m.append(h("div", { class: "card" }, h("h3", {}, T("2. Αρχείο", "2. File")), h("div", { class: "row wrap" }, h("div", { class: "path" + (s.file ? "" : " empty") }, own ? T("Νικητές ως το 2001, από το πρόγραμμα", "Winners Up To 2001, From The Program") : s.file || T("Δεν έχει επιλεγεί αρχείο", "No file selected")), s.kind ? h("span", { class: "small" }, names[s.kind]) : "",
    h("button", { class: "btn" + (own ? " primary" : ""), onclick: () => { clear(); state.importFile = ""; s.file = OWN; s.kind = "winners"; s.correct = true; render(); } }, T("Έτοιμοι νικητές ως το 2001", "Ready Winners Up To 2001")),
    h("button", { class: "btn", onclick: async () => { const f = await cm.pickOpen(T("Αρχείο εισαγωγής", "Import file"), [{ name: "Excel / CSV", extensions: ["xlsx", "csv"] }]); if (f) { s.correct = false; state.importFile = f; await setFile(f); } } }, T("Επιλογή αρχείου…", "Choose file…"))),
    h("p", { class: "d" }, T("Το πρόγραμμα έχει εκατοντάδες νικητές και πρώτους σκόρερ ως το 2001 που λείπουν από την αρχική βάση: πάτησε «Έτοιμοι νικητές ως το 2001». Ή ένα αρχείο από την «Εξαγωγή» (ιστορικό διοργανώσεων, βραβείων ή καριέρας) ή μια λίστα πραγματικών νικητών με στήλες Competition ή Award, Season, 1st, 2nd, 3rd.", "The program has hundreds of winners and top scorers up to 2001 that the original database lacks: press Ready Winners Up To 2001. Or a file from Export (competition, award or career history), or a list of real winners with the columns Competition or Award, Season, 1st, 2nd, 3rd."))));
  const opt = (k: "skip" | "correct", t: string, d: string) => h("label", { class: "opt" }, h("input", { type: "checkbox", checked: s[k], onchange: (e: any) => { s[k] = e.target.checked; clear(); render(); } }), h("div", {}, h("div", {}, t), h("div", { class: "d" }, d)));
  if (s.kind) m.append(h("div", { class: "card" }, h("h3", {}, T("3. Τι να γίνει με τις γραμμές", "3. What should happen to the rows")), win
    ? h("div", { class: "opts" }, h("p", { class: "d" }, T("Συμπληρώνει χρονιές και θέσεις που λείπουν. Βρίσκει μόνο του πώς μετράει τις χρονιές κάθε διοργάνωση. Ο τελευταίος νικητής κάθε διοργάνωσης μένει, γιατί από αυτόν παίρνει ομάδες το παιχνίδι για τα κύπελλα.", "Fills in seasons and places that are missing. It finds out by itself how each competition counts its years. The newest winner of every competition stays, because the game takes teams for its cups from it.")),
        opt("correct", T("Διόρθωση και λάθος νικητών", "Correct Wrong Winners Too"), T("Αλλιώς οι χρονιές που έχουν ήδη νικητή δεν αλλάζουν.", "Otherwise years that already have a winner do not change.")))
    : h("div", {}, tiles([["add", T("Προσθήκη και αλλαγή", "Add And Change"), T("Προσθέτει όσα λείπουν και αλλάζει όσα διαφέρουν. Δεν σβήνει τίποτα.", "Adds what is missing and changes what is different. Deletes nothing.")], ["replace", T("Αντικατάσταση", "Replace"), T("Κάθε διοργάνωση, βραβείο ή άτομο του αρχείου έχει μετά ακριβώς τις γραμμές του αρχείου. Τα υπόλοιπα δεν αλλάζουν.", "Every competition, award or person in the file then has exactly the rows of the file. The others do not change.")]], s.mode, v => { s.mode = v; clear(); render(); }),
        h("div", { class: "opts" }, opt("skip", T("Παράλειψη γραμμών με λάθη", "Skip Rows With Errors"), T("Χρήσιμο για αρχείο από άλλη βάση: όποιος σύλλογος ή άτομο δεν υπάρχει εδώ μένει έξω και αναφέρεται.", "Useful for a file from another database: clubs and people that are not here are left out and listed."))))));
  const run = async (apply: boolean) => {
    const what = apply ? T("Εγγραφή και επαλήθευση…", "Writing and verifying…") : T("Έλεγχος αρχείου…", "Checking the file…"); s.err = ""; s.done = "";
    try {
      if (win) {
        const a = { correct: s.correct }; if (!apply) s.plan = await core("previewHistory", what, state.dir, s.file, a);
        else { const r = await core("importHistory", what, state.dir, s.file, a); s.plan = r.plan; s.done = r.backup; }
      } else { s.rep = await core("importHistoryRows", what, state.dir, s.file, { mode: s.mode, skipProblems: s.skip }, apply); if (s.rep.applied) s.done = s.rep.backup; }
      s.key = key();
      if (s.done) { logged("import", `Import ${s.kind}: ${own ? "Ready Winners Up To 2001" : s.file.split(/[\\/]/).pop()}`, s.done); await refreshInfoQuiet(); resetAfterPeopleChange(); }
    } catch (e: any) { s.rep = null; s.plan = null; s.err = e.message; }
    render();
  };
  const r = s.rep, p = s.plan, fresh = s.key === key(), can = fresh && !s.done && (win ? !!p?.lines.length : !!r?.ok && r.added + r.changed + r.removed > 0);
  if (s.kind) m.append(h("div", { class: "row" }, h("button", { class: "btn primary", onclick: () => run(false) }, T("Προεπισκόπηση (δεν γράφει)", "Preview (writes nothing)")), h("button", { class: "btn danger", disabled: !can, onclick: () => run(true) }, T("Εφαρμογή αλλαγών", "Apply changes")),
    r || p ? "" : h("span", { class: "small" }, T("Η εφαρμογή ανοίγει μετά την προεπισκόπηση.", "Apply opens after the preview."))));
  if (s.err) m.append(h("div", { class: "card" }, errBox(s.err)));
  if (!r && !p) return;
  const box = h("div", { class: "card" }, h("h3", {}, T("Αποτέλεσμα", "Result"))), table = (head: string[], rows: (string | number)[][]) => h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...head.map(x => h("th", {}, x)))), h("tbody", {}, ...rows.map(l => h("tr", {}, ...l.map(x => h("td", {}, String(x))))))));
  if (s.done) box.append(h("div", { class: "msg ok" }, T("✔ Οι αλλαγές γράφτηκαν. ", "✔ The changes were written. "), h("div", { class: "small" }, T("Αντίγραφο ασφαλείας των αρχικών αρχείων: ", "Backup of the original files: ") + s.done, " ", folderBtn(s.done)), undoBtn(s.done)));
  if (r) {
    box.append(h("div", { class: "grid stats" }, stat(r.rowsRead, T("γραμμές στο αρχείο", "rows in the file")), stat(r.added, T("νέες γραμμές", "new rows")), stat(r.changed, T("γραμμές που αλλάζουν", "rows that change")), stat(r.removed, T("γραμμές που φεύγουν", "rows that go")), stat(r.errorCount, T("λάθη", "errors"), r.errorCount ? "bad" : "ok")));
    if (r.ok && !(r.added + r.changed + r.removed)) box.append(h("div", { class: "msg ok" }, T("Η βάση έχει ήδη ό,τι λέει το αρχείο.", "The database already has everything that the file says.")));
    for (const n of r.notes) box.append(h("div", { class: "msg warn" }, histNote(n)));
    if (r.errorCount) box.append(h("div", { class: "msg bad" }, T("Δεν θα γραφτεί τίποτα μέχρι να διορθωθούν τα λάθη, ή διάλεξε «Παράλειψη γραμμών με λάθη».", "Nothing will be written until the errors are fixed, or choose “Skip Rows With Errors”."), " ", copyBtn(() => r.errors.join("\n")), errorGroups(r.errors)));
    if (r.skippedCount) box.append(h("div", { class: "msg warn" }, T(`${num(r.skippedCount)} γραμμές έμειναν έξω:`, `${num(r.skippedCount)} rows were left out:`), " ", copyBtn(() => r.skipped.join("\n")), errorGroups(r.skipped)));
    if (r.lines.length) box.append(table([T("Ποιο", "Which"), T("Τώρα", "Now"), T("Μετά", "After")], r.lines.map((l: any) => [l.title, l.old || "—", l.new || "—"])));
    if (r.added + r.changed + r.removed > r.lines.length) box.append(h("p", { class: "small" }, T(`Φαίνονται οι πρώτες ${r.lines.length} αλλαγές.`, `The first ${r.lines.length} changes are shown.`)));
  } else {
    box.append(h("div", { class: "grid stats" }, stat(p.added, T("νέες χρονιές", "seasons added")), stat(p.filled, T("συμπληρώθηκαν", "filled in")), stat(p.corrected, T("διορθώθηκαν", "corrected")), stat(p.missing.length, T("σύλλογοι που λείπουν", "clubs not here")), stat(p.skipped.length, T("διοργανώσεις που δεν ταιριάζουν", "competitions that do not match"))));
    if (!p.lines.length) box.append(h("div", { class: "msg ok" }, T("Η βάση τα έχει ήδη όλα.", "The database already has all of them.")));
    const list = (t: string, l: string[]) => l.length ? box.append(fold("h" + t, `${t} (${num(l.length)})`, h("p", { class: "d" }, l.join(", ")))) : 0;
    if (p.lines.length) box.append(table([T("Διοργάνωση ή βραβείο", "Competition Or Award"), T("Νέες", "Added"), T("Συμπληρώθηκαν", "Filled In"), T("Διορθώθηκαν", "Corrected"), T("Τελευταίος νικητής", "Last Holder")], p.lines.map((l: any) => [l.name, l.added, l.filled, l.corrected, l.changed ? `${l.before} → ${l.after}` : l.after])));
    list(T("Σύλλογοι που δεν υπάρχουν στη βάση", "Clubs That Are Not In The Database"), p.missing.map((x: any) => `${x.name} (${x.competition}, ${x.rows})`)); list(T("Διοργανώσεις που δεν ταιριάζουν με το αρχείο", "Competitions That Do Not Match The File"), p.skipped); list(T("Ονόματα που η βάση δεν έχει", "Names That The Database Does Not Have"), p.unknown);
  }
  m.append(box);
}
async function refreshInfoQuiet() { try { state.info = (await cm.call("dbInfo", state.dir)).result; } catch { /* ignore */ } }

// ---------------------------------------------------------------- blank database tab
function viewBlank(m: HTMLElement) {
  const b = state.blank;
  m.append(h("h1", {}, T("Κενή βάση", "Blank database")));
  const pick = (label: string, val: string, set: (v: string) => void, title: string) => h("div", { class: "card" }, h("h3", {}, label), h("div", { class: "row" },
    h("div", { class: "path" + (val ? "" : " empty") }, val || T("Δεν έχει επιλεγεί φάκελος", "No folder selected")),
    h("button", { class: "btn", onclick: async () => { const d = await cm.pickFolder(title, val || undefined); if (d) { set(d); render(); } } }, T("Επιλογή φακέλου…", "Choose folder…"))));
  m.append(pick(T("Πρότυπο (υπάρχουσα βάση, π.χ. Data Update 2021, μορφή V2)", "Template (an existing database, e.g. Data Update 2021, V2 format)"), b.src, v => b.src = v, T("Φάκελος προτύπου", "Template folder")), pick(T("Νέος (άδειος) φάκελος προορισμού", "New (empty) destination folder"), b.dst, v => b.dst = v, T("Φάκελος προορισμού", "Destination folder")));
  const cb = (key: "eraseStaff" | "eraseHistory", t: string, d: string) => h("label", { class: "opt" }, h("input", { type: "checkbox", checked: b[key], onchange: (e: any) => { b[key] = e.target.checked; } }), h("div", {}, h("div", {}, t), h("div", { class: "d" }, d)));
  m.append(h("div", { class: "card" }, h("h3", {}, T("Τι αφαιρείται", "What is removed")), h("div", { class: "opts" },
    cb("eraseStaff", T("Όλοι οι παίκτες και το staff", "All players and staff"), T("Καθαρίζονται και τα ρόστερ των συλλόγων, οι μετρητές ονομάτων και εθνών, και τα ιστορικά καριέρας των ατόμων (είναι απαραίτητο, αφού τα άτομα φεύγουν). Μένει ένα «placeholder» πρόσωπο, γιατί ο Editor κρασάρει με πίνακες χωρίς εγγραφές.", "Club rosters, name and nation counters and the people's career history are cleared as well (this is required because the people are removed). One placeholder person is kept, because the Editor crashes on tables with no records.")),
    b.eraseStaff && h("label", { class: "opt" }, h("input", { type: "checkbox", checked: b.keepPlayers, onchange: (e: any) => { b.keepPlayers = e.target.checked; render(); } }),
      h("div", {}, h("div", {}, T("Κράτα τους παίκτες (αφαίρεσε μόνο το staff)", "Keep the players (remove only the staff)")), h("div", { class: "d" }, T("Οι παίκτες μένουν, μαζί με τα στοιχεία προπονητή όσων είναι και player-manager. Οι αριθμοί (staff_id) των ατόμων αλλάζουν. Το ιστορικό καριέρας καθαρίζεται.", "Players stay, together with the staff data of those who are also player-managers. The staff_id numbers change. Career history is cleared.")))),
    cb("eraseHistory", T("Ιστορικά διοργανώσεων (σύλλογοι / έθνη)", "Competition history (clubs / nations)"), T("Αδειάζει το ιστορικό νικητών των διοργανώσεων. Προαιρετικό· από προεπιλογή ΔΕΝ διαγράφεται.", "Empties the winners history of the competitions. Optional; it is NOT deleted by default.")))));
  m.append(h("button", { class: "btn primary", onclick: async () => {
    if (!b.src || !b.dst) { toast(T("Διάλεξε πρότυπο και φάκελο προορισμού.", "Choose a template and a destination folder.")); return; }
    try { b.result = await core("createBlank", T("Δημιουργία κενής βάσης…", "Creating the blank database…"), b.src, b.dst, { eraseStaff: b.eraseStaff, keepPlayers: b.eraseStaff && b.keepPlayers, eraseHistory: b.eraseHistory }); } catch (e: any) { b.result = { error: e.message }; }
    render();
  } }, T("Δημιουργία κενής βάσης", "Create blank database")));
  if (b.result) m.append(h("div", { class: "card" }, b.result.error ? errBox(b.result.error) : h("div", {}, h("div", { class: "msg ok" }, T("✔ Η κενή βάση δημιουργήθηκε στο ", "✔ The blank database was created in ") + b.dst, h("ul", {}, ...b.result.summary.map((s: string) => h("li", {}, s)))),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: () => openDb(b.dst) }, T("Άνοιγμα αυτής της βάσης", "Open this database")), h("button", { class: "btn", onclick: () => cm.open(b.dst) }, T("Εμφάνιση φακέλου", "Show folder"))))));
}

// ---------------------------------------------------------------- adapt an older database (CM 98/99, 99/00, 00/01 ...) to the CM0102 exe
/** the database of CM3 98/99, 99/00 or 00/01 as a whole Data folder for CM 01/02, in one go */
function wholeCard(a: typeof state.adapt): HTMLElement {
  const season = `${a.old}-${String((a.old + 1) % 100).padStart(2, "0")}`, r = a.whole;
  const row = (label: string, val: string, empty: string, pick: () => Promise<unknown>) => h("div", {}, h("div", { class: "small" }, label), h("div", { class: "row wrap" }, h("div", { class: "path" + (val ? "" : " empty") }, val || empty), h("button", { class: "btn", onclick: async () => { await pick(); render(); } }, T("Επιλογή…", "Choose…"))));
  return h("div", { class: "card" }, h("h3", {}, T(`Ολόκληρο παιχνίδι της σεζόν ${season} για το CM 01/02`, `The Whole ${season} Game For CM 01/02`), " ", h("span", { class: "chip ok" }, T("Προτείνεται", "Recommended"))),
    h("p", { class: "d" }, T(`Αυτή είναι η αρχική βάση της σεζόν ${season}. Με μία κίνηση γίνεται πλήρης φάκελος Data για το CM 01/02: τα πρωταθλήματα που δεν είχε το παλιό παιχνίδι συμπληρώνονται από το CM 01/02, παίζουν και οι 27 χώρες, και γίνονται οι προτεινόμενες διορθώσεις. Με exe, ένα αντίγραφό του ξεκινά το ${a.old}. Τα αρχικά δεν αλλάζουν.`,
      `This is the original database of ${season}. In one go it becomes a full Data folder for CM 01/02: the leagues that the older game did not have are filled from CM 01/02, all 27 nations play, and the recommended repairs are done. With an exe, a copy of it starts in ${a.old}. The originals do not change.`)),
    row(T("Φάκελος Data του CM 01/02", "Data Folder Of CM 01/02"), a.game, T("Δεν έχει επιλεγεί φάκελος", "No folder selected"), async () => { if (await pickGameData()) { a.plan = null; a.res = null; } }),
    row(T("cm0102.exe 3.9.68 (προαιρετικό)", "cm0102.exe 3.9.68 (Optional)"), a.exe, T("Δεν έχει επιλεγεί exe", "No exe selected"), async () => { const f = await cm.pickOpen(T("Το cm0102.exe", "The cm0102.exe"), [{ name: "EXE", extensions: ["exe"] }]); if (f) { a.exe = f; localStorage.setItem("cm.adaptExe", f); } }),
    row(T("Νέος ή άδειος φάκελος", "New Or Empty Folder"), a.wholeOut, T("Δεν έχει επιλεγεί φάκελος", "No folder selected"), async () => { const f = await cm.pickFolder(T("Νέος ή άδειος φάκελος", "New or empty folder"), a.wholeOut || undefined); if (f) a.wholeOut = f; }),
    h("div", { class: "row" }, h("button", { class: "btn primary", disabled: !a.game || !a.wholeOut, onclick: async () => {
      a.whole = null; a.wholeErr = "";
      try { a.whole = await core("wholeGame", T("Φτιάχνεται το παιχνίδι…", "Making the game…"), a.src, a.wholeOut, a.game, a.exe || undefined); } catch (e: any) { a.wholeErr = e.message; }
      render();
    } }, T("Φτιάξε το", "Make It"))),
    a.wholeErr ? errBox(a.wholeErr) : "",
    r ? h("div", { class: "msg ok" }, T(`✔ Έτοιμο: ${num(r.people)} άτομα, ${num(r.clubs)} σύλλογοι. `, `✔ Ready: ${num(r.people)} people, ${num(r.clubs)} clubs. `), h("ul", {}, ...r.notes.map((n: string) => h("li", {}, doneText(n)))), r.left.length ? h("div", {}, T("Θέλουν ματιά: ", "Worth a look: ") + r.left.join("; ")) : "",
      h("div", { class: "small" }, T("Αντίγραψε τον φάκελο Data (και τον exe) πάνω σε ένα αντίγραφο του CM 01/02 και ξεκίνα νέο παιχνίδι.", "Copy the Data folder (and the exe) over a copy of CM 01/02 and start a new game.")),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: () => openDb(r.dataDir) }, T("Άνοιγμα αυτής της βάσης", "Open this database")), h("button", { class: "btn", onclick: () => cm.open(a.wholeOut) }, T("Εμφάνιση φακέλου", "Show folder")))) : "");
}
function viewAdapt(m: HTMLElement) {
  const a = state.adapt;
  m.append(h("h1", {}, T("Προσαρμογή στο CM0102", "Adapt to CM0102")));
  if (!a.src && state.dir) a.src = state.dir;
  const pathRow = (val: string, empty: string) => h("div", { class: "path" + (val ? "" : " empty") }, val || empty);
  m.append(h("div", { class: "card" }, h("h3", {}, T("1. Η βάση που θα προσαρμοστεί (φάκελος Data)", "1. The Database To Adapt (Data Folder)")),
    h("p", { class: "d" }, T("Δεν χρειάζεται να είναι ανοιχτή στο πρόγραμμα: αρκεί ο φάκελος (δουλεύει και με βάσεις που το πρόγραμμα δεν μπορεί να ανοίξει, π.χ. το αρχικό CM 98/99).", "It does not have to be open in the program: the folder is enough (it also works with databases the program cannot open, e.g. the original CM 98/99).")),
    h("div", { class: "row wrap" }, pathRow(a.src, T("Δεν έχει επιλεγεί φάκελος", "No folder selected")),
      h("button", { class: "btn", onclick: async () => { const f = await cm.pickFolder(T("Φάκελος Data της βάσης", "Data folder of the database"), a.src || undefined); if (f) { a.src = f; a.plan = null; a.res = null; render(); } } }, T("Επιλογή φακέλου…", "Choose Folder…")))));
  if (a.oldOf !== a.src) { a.oldOf = a.src; a.old = 0; if (a.src) void core("oldGameYear", null, a.src).then(y => { if (a.old !== y) { a.old = y; render(); } }).catch(() => {}); }
  if (a.old) m.append(wholeCard(a));
  const analyse = async () => {
    a.err = ""; a.res = null; longListReset("adapt");
    try { a.plan = await core("adaptPlan", T("Ανάλυση ονομάτων…", "Analysing the names…"), a.src, a.game || undefined, undefined, a.playOld); } catch (e: any) { a.plan = null; a.err = e.message; }
    render();
  };
  m.append(h("div", { class: "card" }, h("h3", {}, T("2. Φάκελος Data του CM0102 (προτείνεται)", "2. The Data Folder Of CM0102 (Recommended)")),
    h("p", { class: "d" }, T("Από εκεί αντιγράφονται τα αρχεία κειμένου που χρειάζεται ο exe (events_*.cfg, *.lng, language.ldb, pundit.cfg, savechip.rgn) διαβάζονται τα έθνη των συλλόγων και συμπληρώνεται ό,τι λείπει για να ξεκινήσει το παιχνίδι. Τα δικά της βάσης (euro.cfg, player_setup.cfg, weather.cfg) μένουν.", "The text files the exe needs (events_*.cfg, *.lng, language.ldb, pundit.cfg, savechip.rgn) are copied from there, the nations of the clubs are read from it, and what is missing for the game to start is completed from it. The database's own files (euro.cfg, player_setup.cfg, weather.cfg) stay.")),
    h("div", { class: "row wrap" }, pathRow(a.game, T("Δεν έχει επιλεγεί φάκελος", "No folder selected")),
      h("button", { class: "btn", onclick: async () => { if (await pickGameData()) { a.plan = null; a.res = null; render(); } } }, T("Επιλογή φακέλου…", "Choose Folder…")),
      a.game && h("button", { class: "btn", onclick: () => { a.game = ""; localStorage.removeItem("cm.adaptGame"); a.plan = null; render(); } }, T("Καθαρισμός", "Clear"))),
    h("div", { class: "row" }, h("button", { class: "btn primary", disabled: !a.src, onclick: () => { a.off = {}; a.place = {}; return analyse(); } }, T("Ανάλυση", "Analyse")))));
  if (a.err) m.append(errBox(a.err));
  const p = a.plan;
  if (!p) return;
  const on = (it: any) => a.off[it.id] === undefined ? it.on : a.off[it.id];
  m.append(h("div", { class: "card" }, h("h3", {}, T("Τι βρέθηκε", "What Was Found")),
    h("div", { class: "grid stats" }, stat(p.keys, T("ονόματα που ψάχνει ο exe", "names the exe looks for")), stat(p.missing, T("λείπουν", "missing"), p.missing ? "warn" : "ok"),
      stat(p.counts.add, T("νέες άδειες εγγραφές", "new empty rows")), stat(p.counts.rename, T("μετονομασίες ίδιων πραγμάτων", "renames of the same thing")),
      stat(p.counts.filler, T("σύλλογοι (άδειοι)", "clubs (empty ones)")), stat(p.counts.cannot, T("δεν γίνονται εδώ", "cannot be done here"), p.counts.cannot ? "warn" : "")),
    p.dbExe && h("div", { class: "msg ok" }, T(`✔ Βρέθηκε ο exe της βάσης (${p.dbExe.file.split(/[\\/]/).pop()}): άλλαξε ${p.dbExe.changed} ονόματα και ${p.dbExe.matched} από τα ${p.dbExe.checked} που λείπουν αντιστοιχίστηκαν ακριβώς με βάση αυτόν (πρώτα αυτά, μετά οι εικασίες).`, `✔ The database's own exe was found (${p.dbExe.file.split(/[\\/]/).pop()}): it changed ${p.dbExe.changed} names, and ${p.dbExe.matched} of the ${p.dbExe.checked} missing ones were matched exactly with it (these first, guesses after).`)),
    p.blockers.length > 0 && h("div", { class: "msg bad" }, "⚠ " + p.blockers.join("; ")),
    p.missing === 0 && h("div", { class: "msg ok" }, T("✔ Δεν λείπει κανένα όνομα: η βάση ταιριάζει ήδη με τον exe. Μπορεί να χρειάζονται μόνο τα αρχεία κειμένου.", "✔ No name is missing: the database already fits the exe. Maybe only the text files are needed.")),
    p.missing > 150 && h("div", { class: "msg warn" }, T("Πολλά ονόματα λείπουν: πιθανόν η βάση φτιάχτηκε για δικό της exe (π.χ. Saturn, ρετρό βάσεις). Η προσαρμογή τη φέρνει στα ονόματα του απλού CM0102, όχι στον δικό της exe.", "Many names are missing: the database was probably made for an exe of its own (e.g. Saturn, retro databases). This brings it to the names of the plain CM0102, not to its own exe.")),
    p.unresolved.length > 0 && h("div", { class: "msg warn" }, T("Δεν γίνονται εδώ (μένουν στο «Fix names» του CM Start Year, που αλλάζει τον exe): ", "Not possible here (left to CM Start Year's \"Fix names\", which changes the exe): "), p.unresolved.slice(0, 12).join(", ") + (p.unresolved.length > 12 ? ` … +${p.unresolved.length - 12}` : "")),
    p.items.length > 0 && fold("adaptnames", T(`Δες και άλλαξε κάθε όνομα (${num(p.items.length)})`, `See and change every name (${num(p.items.length)})`), h("div", { class: "tablewrap" }, h("table", { class: "adtable" }, h("thead", {}, h("tr", {}, ...[T("Τι", "Kind"), T("Όνομα που ψάχνει ο exe", "Name The Exe Looks For"), T("Ενέργεια", "Action"), T("Λεπτομέρειες", "Details"), T("Ναι", "Do")].map(x => h("th", {}, x)))),
      longRows("tbody", {}, p.items, (it: any) => h("tr", {},
        h("td", {}, it.kind), h("td", {}, it.name),
        h("td", {}, it.action === "add" && it.kind === "nation" ? T("νέο έθνος + 2 εθνικές", "new nation + 2 teams") : it.action === "add" && it.kind === "club" ? T("νέος άδειος σύλλογος", "new empty club") : it.action === "add" ? T("νέα άδεια εγγραφή", "new empty row") : it.action === "rename" ? T("μετονομασία «", "rename \"") + (it.target?.name ?? "") + (lang === "el" ? "»" : "\"") : it.action === "filler" ? T("άδειος σύλλογος «", "empty club \"") + (it.target?.name ?? "") + (lang === "el" ? "»" : "\"") : T("δεν γίνεται", "cannot")),
        h("td", { class: "d" }, it.reason),
        h("td", {}, (it.action === "rename" || it.action === "filler" || (it.action === "add" && (it.kind === "nation" || it.kind === "club"))) ? h("input", { type: "checkbox", checked: on(it), onchange: (e: any) => { a.off[it.id] = e.target.checked; } }) : "")), "adapt"))),
      h("p", { class: "d" }, T("Μια μετονομασία που κλείνεις γίνεται νέα άδεια εγγραφή (σύλλογοι: μένει όπως είναι). Μετονομάζονται μόνο εγγραφές της ίδιας χώρας με τις ίδιες λέξεις· οι σύλλογοι παίρνουν μόνο άδειες θέσεις χωρίς παίκτες.", "A rename that you turn off becomes a new empty row (clubs: left as they are). Only rows of the same nation with the same words are renamed; clubs only take empty places that have no players.")))));
  if (p.text.length) m.append(h("div", { class: "card" }, h("h3", {}, T("Αρχεία κειμένου του παιχνιδιού", "Text Files Of The Game")),
    h("p", { class: "d" }, T(`Από τον φάκελο του CM0102: ${p.text.filter((x: any) => x.status === "copy").length} αντικαθίστανται (άλλο μέγεθος), ${p.text.filter((x: any) => x.status === "new").length} λείπουν από τη βάση, ${p.text.filter((x: any) => x.status === "same").length} είναι ήδη ίδια.`,
      `From the CM0102 folder: ${p.text.filter((x: any) => x.status === "copy").length} differ and are replaced, ${p.text.filter((x: any) => x.status === "new").length} are missing in the database, ${p.text.filter((x: any) => x.status === "same").length} are already the same.`)),
    h("label", { class: "opt" }, h("input", { type: "checkbox", checked: a.text, onchange: (e: any) => { a.text = e.target.checked; } }), h("div", {}, T("Αντίγραψε τα αρχεία κειμένου (μεγάλο αρχείο: language.ldb περίπου 200 MB)", "Copy The Text Files (Big: language.ldb Is About 200 MB)")))));
  const lg = (p.leagues ?? []) as { nation: string; clubs: number; playable: boolean; switches: number; reason?: string }[];
  const gl = (p.globals ?? []) as { label: string; name: string }[];
  const glOn = (g: { label: string }) => a.glOff[g.label] === undefined ? true : a.glOff[g.label];
  const lgOn = (l: { nation: string; playable: boolean }) => a.lgOff[l.nation] === undefined ? !l.playable : a.lgOff[l.nation];
  // old databases: West Germany and the Soviet Union play in the leagues of Germany and Russia (the names of the analysis follow, so it runs again)
  const old = (p.oldNations ?? []) as { main: string; old: string; clubs: number }[];
  const oldNames = (k: "main" | "old") => old.map(x => x[k]).join(T(" και ", " and "));
  // ... and other nations of the time that have squads but no league in the exe: each can take the place of a nation that is not needed (only with an exe)
  const places = (p.places ?? []) as { nation: string; slot: string; clubs: number; slotClubs: number; on: boolean }[];
  const placeOn = (x: { nation: string; on: boolean }) => !!a.exe && (a.place[x.nation] ?? x.on);
  const placeOf = (nation: string) => places.find(x => x.slot === nation && placeOn(x));
  if (old.length || places.length) m.append(h("div", { class: "card" }, h("h3", {}, T("Χώρες της εποχής", "Nations Of The Time")),
    old.length > 0 && h("label", { class: "opt" }, h("input", { type: "checkbox", checked: a.playOld, onchange: (e: any) => { a.playOld = e.target.checked; return analyse(); } }),
      h("div", {}, h("div", {}, T(`Παίξε με ${oldNames("old")}`, `Play With ${old.map(x => x.old).join(" And ")}`)),
        h("div", { class: "d" }, T(`Οι ομάδες και οι παίκτες τους μπαίνουν στα πρωταθλήματα που έχει το exe για ${oldNames("main")}. Αν διαλέξεις exe πιο κάτω, στο παιχνίδι φαίνονται με το δικό τους όνομα, αλλιώς ως ${oldNames("main")}.`,
          `Their clubs and players go into the leagues that the exe has for ${oldNames("main")}. When you choose an exe below, the game shows them under their own names, otherwise as ${oldNames("main")}.`)))),
    places.length > 0 && h("p", { class: "d" }, T("Αυτές οι χώρες έχουν ομάδες με παίκτες στη βάση, αλλά το exe δεν έχει πρωτάθλημα γι' αυτές. Όποια διαλέξεις παίρνει τη θέση μιας άλλης χώρας: παίζει με τον αριθμό ομάδων, τις ημερομηνίες και τους κανόνες εκείνης, με τις δικές της ομάδες, διοργανώσεις και βραβεία.", "These nations have clubs with players in the database, but the exe has no league for them. Each one you choose takes the place of another nation: it plays with that nation's number of clubs, dates and rules, with its own clubs, competitions and awards.") + (a.exe ? "" : T(" Χρειάζεται exe: διάλεξέ το πιο κάτω, στο βήμα 3.", " This needs an exe: choose it below, in step 3."))),
    ...places.map(x => h("label", { class: "opt" }, h("input", { type: "checkbox", checked: placeOn(x), disabled: !a.exe, onchange: (e: any) => { a.place[x.nation] = e.target.checked; render(); } }),
      h("div", {}, h("div", {}, T(`${x.nation} (στη θέση: ${x.slot})`, `${x.nation} (In The Place Of ${x.slot})`)),
        h("div", { class: "d" }, T(`${x.clubs} σύλλογοι με παίκτες στη βάση (${x.slot}: ${x.slotClubs})`, `${x.clubs} clubs with players in the database (${x.slot}: ${x.slotClubs})`)))))));
  if (lg.length) m.append(h("div", { class: "card" }, h("h3", {}, T("3. Πρωταθλήματα που παίζονται (προαιρετικό: αλλάζει τον exe)", "3. Playable Leagues (Optional: Changes The Exe)")),
    h("p", { class: "d" }, T("Κάθε παιχνίδι είχε άλλα πρωταθλήματα που παίζονταν (π.χ. το CM 98/99 και 99/00 δεν παίζουν Ελλάδα, Φινλανδία, Πολωνία, Κροατία, Ρωσία, Τουρκία, Ουαλία, Ιρλανδία). Ο exe του CM0102 θέλει σύλλογους σε όλα τα πρωταθλήματα και σταματά με σφάλματα (π.χ. gre_second..cpp 80). Εδώ βγαίνει ένα αντίγραφο του exe με αυτά τα πρωταθλήματα κλειστά (διακόπτες του «Big On-Off Switch» του John Locke). Το αρχικό δεν αλλάζει.", "Each game had other leagues that were played (e.g. CM 98/99 and 99/00 do not play Greece, Finland, Poland, Croatia, Russia, Turkey, Wales, Ireland). The CM0102 exe wants clubs in all leagues and stops with errors (e.g. gre_second..cpp 80). This makes a copy of the exe with those leagues switched off (switches of John Locke's \"Big On-Off Switch\"). The original is not changed.")),
    h("div", { class: "row wrap" }, pathRow(a.exe, T("Δεν έχει επιλεγεί exe (cm0102.exe 3.9.68)", "No exe selected (cm0102.exe 3.9.68)")),
      h("button", { class: "btn", onclick: async () => { const f = await cm.pickOpen(T("Το cm0102.exe", "The cm0102.exe"), [{ name: "EXE", extensions: ["exe"] }]); if (f) { a.exe = f; localStorage.setItem("cm.adaptExe", f); render(); } } }, T("Επιλογή exe…", "Choose Exe…")),
      a.exe && h("button", { class: "btn", onclick: () => { a.exe = ""; localStorage.removeItem("cm.adaptExe"); render(); } }, T("Καθαρισμός", "Clear"))),
    a.exe && h("div", { class: "tablewrap" }, h("table", { class: "adtable" }, h("thead", {}, h("tr", {}, ...[T("Χώρα", "Nation"), T("Σύλλογοι σε πρωταθλήματα της χώρας", "Clubs In Leagues Of The Nation"), T("Διακόπτες", "Switches"), T("Λόγος", "Reason"), T("Κλείσε", "Switch Off")].map(x => h("th", {}, x)))),
      h("tbody", {}, ...lg.map(l => placeOf(l.nation) ? h("tr", {}, h("td", {}, T(`${placeOf(l.nation)!.nation} (στη θέση: ${l.nation})`, `${placeOf(l.nation)!.nation} (In The Place Of ${l.nation})`)), h("td", {}, String(placeOf(l.nation)!.clubs)), h("td", {}, String(l.switches)), h("td", {}, T("διαλέχτηκε πιο πάνω", "chosen above")), h("td", {})) : h("tr", {}, h("td", {}, (l as any).old ? T(`${(l as any).old} (στη θέση: ${l.nation})`, `${(l as any).old} (In The Place Of ${l.nation})`) : l.nation), h("td", {}, String(l.clubs)), h("td", {}, String(l.switches)), h("td", {}, l.reason === "none" ? T("κανένας σύλλογος στη βάση", "no club in the database") : l.reason === "few" ? T("λιγότεροι από 8 σύλλογοι", "fewer than 8 clubs") : l.reason === "nosquads" ? T(`μόνο ${(l as any).withPeople} σύλλογοι με ομάδα (χρειάζονται 12)`, `only ${(l as any).withPeople} clubs with a squad (needs 12)`) : T("αρκετοί σύλλογοι", "enough clubs")),
        h("td", {}, h("input", { type: "checkbox", checked: lgOn(l), onchange: (e: any) => { a.lgOff[l.nation] = e.target.checked; if (l.nation === "Brazil") render(); } }))))))),
    a.exe && !a.hide && lg.some(l => l.nation === "Brazil" && lgOn(l)) && h("div", { class: "msg warn", id: "brawarn" }, T("⚠ Βραζιλία: με κλειστό το «Brazilian Champions Cup» το παιχνίδι κλείνει χωρίς μήνυμα μόλις διαλέξεις τη Βραζιλία σε νέο παιχνίδι. Τσέκαρε το «Κρύψε τα κλειστά πρωταθλήματα» από κάτω, για να μη φαίνεται στην επιλογή, ή άφησε τη Βραζιλία ανοιχτή.",
      "⚠ Brazil: with the Brazilian Champions Cup switched off, the game closes without a message as soon as you choose Brazil for a new game. Tick “Also Hide The Switched-Off Leagues” below, so that it cannot be chosen, or leave Brazil on.")),
    a.exe && gl.length > 0 && h("div", { class: "tablewrap" }, h("table", { class: "adtable" }, h("thead", {}, h("tr", {}, ...[T("Διοργάνωση χωρίς χώρα που λείπει από τη βάση", "Competition Without A Nation That The Database Lacks"), T("Κλείσε", "Switch Off")].map(x => h("th", {}, x)))),
      h("tbody", {}, ...gl.map(g => h("tr", {}, h("td", {}, g.name + " (" + g.label + ")"), h("td", {}, h("input", { type: "checkbox", checked: glOn(g), onchange: (e: any) => { a.glOff[g.label] = e.target.checked; } }))))))),
    a.exe && h("label", { class: "opt" }, h("input", { type: "checkbox", checked: a.hide, onchange: (e: any) => { a.hide = e.target.checked; render(); } }), h("div", {}, T("Κρύψε τα κλειστά πρωταθλήματα και από την οθόνη επιλογής πρωταθλημάτων (νέο παιχνίδι)", "Also Hide The Switched-Off Leagues On The League Selection Screen (New Game)"))),
    a.exe && fold("adaptmore", T("Σπάνιες επιλογές", "Options that few need"), h("label", { class: "opt" }, h("input", { type: "checkbox", checked: a.keepNames, onchange: (e: any) => { a.keepNames = e.target.checked; } }), h("div", {}, T("Κράτα τα ονόματα της βάσης: τα έθνη, τα πρωταθλήματα και τα βραβεία δεν μετονομάζονται (π.χ. German Bundesliga, Soviet Top League)· το exe αλλάζει και ψάχνει τα ονόματα της βάσης. Παίξε το παιχνίδι στα αγγλικά.", "Keep the database's names: nations, competitions and awards are not renamed (e.g. German Bundesliga, Soviet Top League); the exe is changed to look for the names of the database. Play the game in English."))),
      h("label", { class: "opt" }, h("input", { type: "checkbox", checked: a.offShort, onchange: (e: any) => { a.offShort = e.target.checked; } }), h("div", {}, T("Κλείσε ένα πρωτάθλημα που δεν γεμίζει (λιγότεροι σύλλογοι από όσους θέλει το exe) αντί να προσθέσεις κενούς συλλόγους. Δεν έχει δοκιμαστεί: κύπελλα και άνοδοι της χώρας μπορεί να μείνουν χωρίς σύλλογο.", "Switch off a league that cannot be filled (fewer clubs than the exe needs) instead of adding empty clubs. Untested: the cups and promotions of that nation may be left without clubs.")))),
    a.exe && h("p", { class: "d" }, T("Προεπιλογή: κλειστά όσα δεν έχουν σχεδόν καθόλου συλλόγους στη βάση.", "Default: switched off when the database has hardly any clubs there."))));
  m.append(h("div", { class: "card" }, h("h3", {}, T("4. Δημιουργία αρχείων", "4. Make The Files")),
    h("div", { class: "opts" },
      h("label", { class: "opt" }, h("input", { type: "radio", name: "adfull", checked: !a.full, onchange: () => { a.full = false; } }), h("div", {}, T("Μόνο τα αρχεία που αλλάζουν (για επικόλληση πάνω στον φάκελο Data της ίδιας βάσης, «αντικατάσταση»)", "Only The Files That Change (To Paste Over The Data Folder Of The Same Database, \"Replace\")"))),
      h("label", { class: "opt" }, h("input", { type: "radio", name: "adfull", checked: a.full, onchange: () => { a.full = true; } }), h("div", {}, T("Ολόκληρος ο φάκελος Data (προτείνεται): παίρνει τη θέση του Data του παιχνιδιού", "The Whole Data Folder (Recommended): It Takes The Place Of The Game's Data Folder")))),
    h("label", { class: "opt" }, h("input", { type: "checkbox", checked: a.fix, onchange: (e: any) => { a.fix = e.target.checked; } }), h("div", {}, h("div", {}, T("Διόρθωσε ό,τι σταματά το παιχνίδι (προτείνεται)", "Repair What Stops The Game (Recommended)")),
      h("div", { class: "d" }, T("Μετά την προσαρμογή γίνεται ο έλεγχος και κάθε πρόβλημα λύνεται με τον προτεινόμενο τρόπο (euro.cfg, σύλλογοι του MLS, Conference, δανεισμοί). Χωρίς αυτό το παιχνίδι μπορεί να κολλήσει στο «Initialising Game Data».", "After the names the check runs, and every problem is solved in the recommended way (euro.cfg, MLS clubs, Conference, loans). Without it the game can hang at \"Initialising Game Data\".") + (a.game ? "" : T(" Διάλεξε και τον φάκελο Data του CM0102 στο βήμα 2: από εκεί έρχονται όσα λείπουν.", " Choose the Data folder of CM0102 in step 2 too: what is missing comes from there."))))),
    h("label", { class: "opt" }, h("input", { type: "checkbox", checked: a.move, onchange: (e: any) => { a.move = e.target.checked; } }), h("div", {}, h("div", {}, T("Βάλε τους συλλόγους των κοινών πρωταθλημάτων (π.χ. «A Premier Division» χωρίς χώρα) στα νέα πρωταθλήματα της χώρας τους", "Move The Clubs Of Shared Leagues (E.G. \"A Premier Division\" With No Nation) Into The New Leagues Of Their Nation")), h("div", { class: "d" }, T("Στο CM 98/99 και 99/00 η Ελλάδα, η Φινλανδία, η Πολωνία, η Κροατία, η Ρωσία, η Τουρκία, η Ουαλία κ.ά. παίζουν σε κοινά πρωταθλήματα. Χωρίς αυτό, τα νέα πρωταθλήματα θα έμεναν άδεια.", "In CM 98/99 and 99/00 Greece, Finland, Poland, Croatia, Russia, Turkey, Wales and others play in shared leagues. Without this the new leagues would stay empty.")))),
    h("div", { class: "row wrap" }, pathRow(a.out, T("Δεν έχει επιλεγεί φάκελος αποτελέσματος (νέος, άδειος)", "No result folder selected (new, empty)")),
      h("button", { class: "btn", onclick: async () => { const f = await cm.pickFolder(T("Νέος άδειος φάκελος για το αποτέλεσμα", "New empty folder for the result"), a.out || undefined); if (f) { a.out = f; render(); } } }, T("Επιλογή φακέλου…", "Choose Folder…"))),
    h("div", { class: "row" }, h("button", { class: "btn primary", disabled: !a.out || p.blockers.length > 0, onclick: async () => {
      a.err = ""; a.res = null;
      const choices: Record<string, boolean> = {}; for (const it of p.items) choices[it.id] = on(it);
      try { a.res = await core(a.fix ? "adaptSolve" : "adaptApply", T("Δημιουργία αρχείων… (τα μεγάλα αρχεία θέλουν λίγο)", "Making the files… (the big files take a moment)"), a.src, a.out, choices, { gameData: a.game || undefined, dbExe: p.dbExe ? p.dbExe.file : undefined, full: a.full, text: a.text && p.text.length > 0, moveClubs: a.move, exe: a.exe || undefined, hideLeagues: a.hide, offShort: a.offShort, keepNames: a.keepNames, playOld: a.playOld, places: places.filter(placeOn).map(x => x.nation), leaguesOff: a.exe ? lg.filter(l => lgOn(l) && !placeOf(l.nation)).map(l => l.nation) : undefined, compsOff: a.exe ? gl.filter(glOn).map(g => g.label) : undefined }); } catch (e: any) { a.err = e.message; }
      render();
    } }, T("Δημιουργία αρχείων", "Make The Files")))));
  const r = a.res;
  if (r) m.append(h("div", { class: "card" }, h("div", { class: "msg ok" }, T(`✔ Έτοιμα ${r.written.length} αρχεία στο ${r.outDir}: ${r.added.comps} νέες διοργανώσεις, ${r.added.awards} βραβεία, ${r.added.colours} χρώματα, ${r.renamed} μετονομασίες, ${r.fillers} σύλλογοι, ${r.moved} σύλλογοι μετακινήθηκαν σε νέα πρωταθλήματα, ${r.nations} έθνη, ${r.activated || 0} έθνη ενεργοποιήθηκαν (πήραν ήπειρο), ${r.clubs} νέοι σύλλογοι.` + (r.exe ? ` Exe: ${r.exe.off} διοργανώσεις κλειστές${r.exe.note ? " (" + r.exe.note + ")" : ""}.` : ""), `✔ ${r.written.length} files ready in ${r.outDir}: ${r.added.comps} new competitions, ${r.added.awards} awards, ${r.added.colours} colours, ${r.renamed} renames, ${r.fillers} clubs, ${r.moved} clubs moved into new leagues, ${r.nations} nations, ${r.activated || 0} nations switched on (given a continent), ${r.clubs} new clubs.` + (r.exe ? ` Exe: ${r.exe.off} competitions switched off${r.exe.note ? " (" + r.exe.note + ")" : ""}.` : ""))),
    r.repaired && r.repaired.length + r.notes.length > 0 && h("div", { class: "msg ok" }, h("b", {}, T("Διορθώθηκαν, για να ξεκινά το παιχνίδι:", "Repaired, so that the game starts:")), h("ul", {}, ...r.repaired.map((c: any) => h("li", {}, `${checkName(c)} (${num(c.count)})`)), ...r.notes.map((n: string) => h("li", {}, doneText(n))))),
    r.repaired && !r.left.length && h("div", { class: "msg ok" }, T("✔ Ο έλεγχος δεν βρίσκει τίποτα που να σταματά το παιχνίδι.", "✔ The check finds nothing that stops the game.")),
    r.repaired && r.left.length > 0 && h("div", { class: "msg bad" }, T("⚠ Μένουν προβλήματα που σταματούν το παιχνίδι: ", "⚠ These problems still stop the game: ") + r.left.map(checkName).join("; ") + ". " + (r.needsGame ? T("Διάλεξε τον φάκελο Data του CM0102 στο βήμα 2 και ξανακάνε τα αρχεία.", "Choose the Data folder of CM0102 in step 2 and make the files again.") : T("Άνοιξε τη βάση που βγήκε και δες τον «Έλεγχο βάσης»: δείχνει κάθε λύση.", "Open the new database and look at Check Database: it shows every way out."))),
    !r.repaired && h("div", { class: "msg warn" }, T("⚠ Η βάση δεν ελέγχθηκε για προβλήματα που σταματούν το παιχνίδι.", "⚠ The database was not checked for problems that stop the game.")),
    r.year && r.year !== 2001 && h("div", { class: "msg warn" }, T(`⚠ Η βάση ξεκινά το ${r.year}, το αρχικό exe το 2001. Βάλε στο exe αυτό το έτος με το CM Start Year.`, `⚠ This database starts in ${r.year}, the original exe in 2001. Set that year in the exe with CM Start Year.`)),
    r.season > 0 && h("div", { class: "msg ok" }, T(`Προτείνεται: ξεκίνα το παιχνίδι το ${r.season}. Η βάση είναι ενημέρωση της σεζόν ${r.season}/${String((r.season + 1) % 100).padStart(2, "0")} με τις ημερομηνίες του 2001. Το CM Start Year βάζει τη χρονιά και μετακινεί τις ημερομηνίες. Παίζει και το 2001.`, `Recommended: start the game in ${r.season}. This database is an update for the season ${r.season}/${String((r.season + 1) % 100).padStart(2, "0")} with the dates of 2001. CM Start Year sets the year and moves the dates. It plays in 2001 too.`)),
    h("p", { class: "d" }, T("Τα αρχεία της βάσης είναι στον φάκελο «Data» μέσα στον φάκελο αποτελέσματος και το νέο exe, αν το ζήτησες, δίπλα στο Data. Σε αντίγραφο του παιχνιδιού βάλε αυτόν τον φάκελο στη θέση του δικού του Data (μην ανακατεύεις αρχεία δύο βάσεων) ή χρησιμοποίησε τον φάκελο Data ως βάση. Η αναφορά είναι στο «adapt report.txt».", "The database files are in a \"Data\" folder inside the result folder, and the new exe, if you asked for one, sits beside Data. In a copy of the game put this folder in the place of its Data folder (do not mix the files of two databases), or use the Data folder as the database. The report is in \"adapt report.txt\".")),
    h("div", { class: "row wrap" }, h("button", { class: "btn", onclick: () => cm.open(r.outDir) }, T("Εμφάνιση φακέλου", "Show The Folder")), h("button", { class: "btn", onclick: () => openDb(r.dataDir) }, T("Άνοιγμα ως βάση", "Open As Database"))),
    h("pre", { class: "log scroll" }, r.report.join("\n"))));
}

// ---------------------------------------------------------------- guide tab
const JOBS: [number, string, string, string, string][] = [
  [1, "Chairman", "Πρόεδρος", "1 θέση ανά σύλλογο", "1 place per club"],
  [2, "Managing Director", "Διευθύνων σύμβουλος", "3 θέσεις διευθυντών (2, 3, 4 μαζί)", "3 director places shared by 2, 3 and 4"],
  [3, "General Manager", "Γενικός διευθυντής", "ίδιες 3 θέσεις διευθυντών", "same 3 director places"],
  [4, "Director of Football", "Αθλητικός διευθυντής", "ίδιες 3 θέσεις διευθυντών", "same 3 director places"],
  [5, "Manager", "Προπονητής (manager) της ομάδας", "1 θέση manager", "1 manager place"],
  [6, "Assistant Manager", "Βοηθός προπονητή", "1 θέση βοηθού", "1 assistant place"],
  [7, "Reserve Team Manager", "Προπονητής ομάδας αποθεμάτων", "χρησιμοποιεί τη θέση του manager", "uses the manager place"],
  [8, "Coach", "Προπονητής (coach)", "5 θέσεις coach", "5 coach places"],
  [9, "Scout", "Σκάουτ", "7 θέσεις", "7 places"],
  [10, "Physio", "Φυσιοθεραπευτής", "3 θέσεις", "3 places"],
  [11, "Player", "Παίκτης", "μέχρι 50 στην αποστολή", "up to 50 in the squad"],
  [12, "Player/Manager", "Παίκτης που είναι και manager της ομάδας", "θέση manager + θέση στην αποστολή", "manager place + a squad place"],
  [13, "Player/Assistant Manager", "Παίκτης που είναι και βοηθός προπονητή", "θέση βοηθού + θέση στην αποστολή", "assistant place + a squad place"],
  [14, "Player/Reserve Team Manager", "Παίκτης που προπονεί και την ομάδα αποθεμάτων", "θέση manager + θέση στην αποστολή", "manager place + a squad place"],
  [15, "Player/Coach", "Παίκτης που είναι και coach", "θέση coach + θέση στην αποστολή", "coach place + a squad place"],
  [17, "Media Pundit", "Σχολιαστής στα ΜΜΕ", "δεν πιάνει θέση", "takes no place"],
];
function viewHelp(m: HTMLElement) {
  const sec = (title: string, ...kids: (HTMLElement | string)[]) => h("details", { class: "fold help" }, h("summary", {}, title), ...kids);
  const ul = (...items: (HTMLElement | string)[]) => h("ul", {}, ...items.map(i => h("li", {}, i)));
  const ol = (...items: (HTMLElement | string)[]) => h("ol", {}, ...items.map(i => h("li", {}, i)));
  const c = (s: string) => h("code", {}, s);
  // first what somebody wants to do, step by step; under it the details, all closed. The search box opens what matches
  const how = (title: string, tab: string, steps: string[], open = false) => h("details", { class: "fold help", open: open ? "" : undefined }, h("summary", {}, title), ol(...steps),
    tab ? h("button", { class: "btn small", onclick: () => startTask(tab) }, T("Άνοιξε τη σελίδα", "Open the page")) : "");
  const jobs = TASKS.flatMap(([, x]) => x).map(([id, t]) => { const g = GUIDE[id === "ready" ? "check" : id]; return how(T(...t), id, g.steps.map(x => T(...x)), helpFrom === (id === "ready" ? "check" : id)); });
  const others = ["import", "more", "templates"].map(id => how(NAV().flatMap(([, x]) => x).find(([t]) => t === id)![1], id, GUIDE[id].steps.map(x => T(...x)), helpFrom === id));
  const found = h("p", { class: "small" });
  const q = h("input", { type: "text", class: "efilter", placeholder: T("Ψάξε στις οδηγίες…", "Search the guide…"), oninput: (e: any) => {
    const words = plain(e.target.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const d of m.querySelectorAll<HTMLDetailsElement>("details.help")) { const hit = words.every(w => plain(d.textContent ?? "").includes(w)); d.hidden = !hit; if (words.length) d.open = hit; if (hit) n++; }
    found.textContent = words.length ? T(`${n} θέματα`, `${n} topics`) : "";
  } });
  m.append(h("h1", {}, T("Οδηγίες", "Guide")), q, found,
    h("h2", {}, T("Πώς γίνεται", "How to")), ...[...EXTRA_HOW.map(([t, steps]) => how(T(...t), "", steps.map(x => T(...x)))), ...jobs, ...others].sort((a, b) => Number(b.hasAttribute("open")) - Number(a.hasAttribute("open"))),   // the page F1 was pressed on comes first
    h("h2", {}, T("Λεπτομέρειες", "Details")),
    sec(T("Εργαλεία και λειτουργίες", "Tools and features"),
      ul(T("Διπλές εγγραφές στο αρχείο εισαγωγής: μετά την προεπισκόπηση εμφανίζονται ομάδες γραμμών που μοιάζουν με το ίδιο άτομο. Κρατιέται η πρώτη, αλλά μπορείς να τσεκάρεις όποιες θέλεις (και όλες) και να πατήσεις «Εφαρμογή επιλογών».", "Duplicate rows in the import file: after the preview, groups of rows that look like the same person are shown. The first is kept, but you can tick any rows you like (all of them too) and press “Apply choices”."),
        T("Παρόμοια ονόματα (Διπλά & παρόμοια → Παρόμοια ονόματα): ξεχωριστή αναζήτηση για πιθανούς διπλούς που ΔΕΝ είναι ίδιοι. Βρίσκει συνώνυμα μικρά ονόματα (Alex/Alexander), ίδιο common name και ονόματα με 1-2 γράμματα διαφορά, αρκεί να έχουν κοντινό έτος γέννησης (ρυθμίζεται) ή ίδιο σύλλογο. Μπορείς να δώσεις δικό σου αρχείο συνωνύμων. Πολλά αποτελέσματα θα είναι διαφορετικά άτομα, γι' αυτό η διαγραφή είναι πάντα δική σου επιλογή.", "Similar names (Duplicates & similar → Similar names): a separate search for possible duplicates that are NOT identical. It finds synonym first names (Alex/Alexander), the same common name and names that differ by 1-2 letters, as long as the year of birth is close (adjustable) or the club is the same. You can supply your own synonyms file. Many results will be different people, so deleting is always your own choice."),
        T("Διπλά άτομα (Διπλά & παρόμοια → Ίδιο όνομα και γέννηση): σε κάθε ομάδα διαλέγεις ποιος μένει, ή μαζικά «Κράτα τον 1ο/2ο»· το ιστορικό καριέρας των υπολοίπων μπορεί να μεταφερθεί σε αυτόν. Μετά τη διαγραφή αλλάζουν τα staff_id όσων έρχονται μετά· υπάρχει αντίγραφο ασφαλείας και αναίρεση.", "Duplicate people (Duplicates & similar → Same name and birth): pick who stays in each group, or in bulk “Keep the 1st/2nd”; the others' career history can move to the one kept. After deleting, the staff_ids of the people after them change; a backup is made and the change can be undone."),
        T("Επιδιόρθωση: ξαναϋπολογίζει ρόστερ και μετρητές με αντίγραφο ασφαλείας. Αντίγραφα: λίστα και επαναφορά με ένα κλικ (πρώτα κρατιέται η τωρινή κατάσταση).", "Repair: recomputes rosters and counters with a backup. Backups: list and one-click restore (the current state is kept first)."),
        T("Σύγκριση: ταιριάζει τα ίδια άτομα ακόμα κι αν άλλαξε το staff_id (όνομα + γέννηση + έθνος, μετά όνομα), έχει φίλτρο κατηγορίας και κουμπιά «όλοι» που περνούν ολόκληρη την κατηγορία. Η «Αυτόματη διόρθωση» παραλείπει άκυρες τιμές και δεν αλλάζει σύλλογο/ρόλο όπου δεν υπάρχει θέση.", "Compare: pairs the same people even when the staff_id differs (name + birth + nation, then name), has a category filter and “all” buttons that apply the whole category. “Auto-fix” skips invalid values and leaves club/job unchanged where there is no free place."),
        T("Ασφάλεια εγγραφής: αν κλείσεις το πρόγραμμα την ώρα που γράφει, ρωτά πρώτα. Αν μια εγγραφή διακοπεί (π.χ. διακοπή ρεύματος), στο επόμενο άνοιγμα εμφανίζεται προειδοποίηση με κουμπί επαναφοράς του αντιγράφου. Στο «Αντίγραφα & ιστορικό» υπάρχει και καθαρισμός παλιών αντιγράφων (κρατάς τα τελευταία N).", "Write safety: closing the program while it writes asks first. If a write is interrupted (e.g. power cut), the next start shows a warning with a button that restores the backup. “Backups & log” also has a clean-up of old backups (keep the newest N)."),
        T("CSV από το Excel: αν το αρχείο δεν είναι UTF-8 διαβάζεται ως Windows-1253/1252 με σχετική σημείωση· προτίμησε «CSV UTF-8» ή XLSX για να μη χαθούν τονούμενα γράμματα.", "CSV from Excel: if the file is not UTF-8 it is read as Windows-1253/1252 with a note; prefer “CSV UTF-8” or XLSX so accented letters are not lost."),
        T("Εξαγωγή με φίλτρο έθνους/συλλόγου. Σύρε αρχείο .xlsx/.csv στο παράθυρο για εισαγωγή. Οι ρυθμίσεις θυμούνται.", "Export with a nation/club filter. Drag an .xlsx/.csv file onto the window to import. Your settings are remembered."),
        T("Player-managers (job 12–15) που υπάρχουν μόνο ως παίκτες παίρνουν εγγραφή staff όταν τα εισάγεις από αρχείο staff. Στην Κενή βάση: «Κράτα τους παίκτες». Στη Σύγκριση βάσεων τσεκάρεις ποιες διαφορές θα περάσουν στην τρέχουσα βάση. Τα σφάλματα «no free place» έχουν πλέον πρόταση λύσης.", "Player-managers (job 12–15) that exist only as players get a staff record when you import them from a staff file. Blank database: “Keep the players”. In Compare databases you tick which differences move into the current database. “No free place” errors now come with a suggested fix."),
        T("Μετά από κάθε εισαγωγή υπάρχει «↶ Αναίρεση αυτής της εισαγωγής» (επαναφορά από το αντίγραφο ασφαλείας). Θέμα Σκούρο/Ανοιχτό κάτω αριστερά.", "After every import there is “↶ Undo this import” (restores from the backup). Dark/Light theme is at the bottom left."),
        T("Σύγκριση δύο βάσεων και επεξεργασία κάθε ατόμου, συλλόγου και έθνους μέσα στο πρόγραμμα.", "Compare two databases, and edit every person, club and nation inside the program."),
        T("Στα σφάλματα εισαγωγής, τα ίδια λάθη ομαδοποιούνται (με φίλτρο). Για άγνωστους συλλόγους/έθνη προτείνονται τα πιο κοντινά ονόματα της βάσης με ένα κλικ.", "Import errors are grouped (with a filter). For unknown clubs/nations the closest names in the database are offered with one click."))),
    sec(T("Έλεγχος βάσης: ευρετήρια και αναφορά ποιότητας", "Check Database: indexes and quality report"),
      ul(T("Έλεγχος ευρετηρίων: βλέπει αν κάθε άτομο δείχνει στη σωστή εγγραφή παίκτη, staff και προτιμήσεων, και αν δύο άτομα μοιράζονται την ίδια εγγραφή. Μόνο διαβάζει. Οι «ορφανές» εγγραφές (που δεν ανήκουν σε κανέναν) είναι φυσιολογικές σε πολλές κοινοτικές βάσεις και ακίνδυνες. Οτιδήποτε άλλο σημαίνει σπασμένη βάση: δούλεψε σε αντίγραφο και μην εισάγεις πάνω της.", "Index check: tests whether every person points to the right player, staff and preferences record, and whether two people share one record. Read only. “Orphan” records (that belong to nobody) are normal in many community databases and harmless. Anything else means a damaged database: work on a copy and do not import into it."),
        T("Αναφορά ποιότητας: ψάχνει ύποπτα δεδομένα (χωρίς έθνος ή γέννηση, year_of_birth που δεν ταιριάζει, CA πάνω από PA, μηδενικές φήμες, συμβόλαιο που λήγει πριν αρχίσει, διπλός αριθμός φανέλας, κενά μέσα στα ονόματα). Μόνο διαβάζει. Είναι ενδείξεις και όχι πάντα λάθη: οι παλιές βάσεις έχουν πολλά πεδία άδεια. Το αρχείο XLSX έχει κάθε άτομο και τον λόγο.", "Quality report: looks for suspicious data (no nation or birth date, a year_of_birth that does not match, CA above PA, zero reputations, a contract that ends before it starts, a repeated squad number, stray spaces in names). Read only. These are hints, not always errors: old databases leave many fields empty. The XLSX file lists every person and the reason."),
        T("Αντιγραφή σφάλματος: δίπλα σε κάθε μήνυμα σφάλματος υπάρχει κουμπί που αντιγράφει το κείμενο (με την έκδοση και τη μορφή V1/V2) για να το στείλεις.", "Copy error: next to every error message there is a button that copies the text (with the version and the V1/V2 format) so you can send it on.")),
      ),
    sec(T("Μορφές βάσης: V1 και V2", "Database formats: V1 and V2"),
      ul(T("V1: η αρχική μορφή αρχείων του Championship Manager 01/02 (staff.dat με εγγραφές 157 byte).", "V1: the original Championship Manager 01/02 file format (staff.dat with 157-byte records)."),
        T("V2: η μορφή των Data Updates 2016 και μετά, όπως η Data Update 2021 ή η April 2024 (staff.dat με εγγραφές 110 byte και πίνακα προτιμήσεων).", "V2: the format of the 2016 and later Data Updates, such as Data Update 2021 or April 2024 (staff.dat with 110-byte records and a preferences table)."),
        T("Η μορφή της ανοιγμένης βάσης φαίνεται στην καρτέλα «Βάση δεδομένων». Και οι δύο μορφές διαβάζονται, γράφονται και δέχονται νέα άτομα.", "The format of the opened database is shown on the Database tab. Both formats can be read, written and receive new people."))),
    sec(T("Εξαγωγή σε XLSX: ομάδες στηλών", "XLSX export: column groups"),
      T("Οι στήλες είναι χωρισμένες σε ομάδες με δικό τους χρώμα κεφαλίδας: στοιχεία ατόμου, έθνος, σύλλογος/συμβόλαιο, ικανότητα/φήμη, κρυφά χαρακτηριστικά, θέσεις, τερματοφύλακας, τεχνικά, ψυχικά, σωματικά (και για staff: χαρακτηριστικά staff και προτιμώμενο μοντέλο). Στο Excel, πάνω από τα γράμματα των στηλών, υπάρχουν κουμπιά [−] / [+] για να κλείνεις ή να ανοίγεις κάθε ομάδα. Το κλείσιμο ομάδας δεν επηρεάζει την εισαγωγή.", "The columns are split into groups, each with its own header colour: identity, nationality, club/contract, ability/reputation, hidden attributes, positions, goalkeeping, technical, mental, physical (and for staff: staff ratings and preferred model). In Excel, above the column letters, there are [−] / [+] buttons to collapse or expand each group. Collapsing a group does not affect the import.")),
    sec(T("Εισαγωγή: βήμα προς βήμα", "Import: step by step"),
      ol(T("Διάλεξε τι εισάγεις (Παίκτες, Staff, Όλο το staff ή Σύλλογοι).", "Choose what you import (Players, Staff, All people or Clubs)."),
        T("Διάλεξε το αρχείο .xlsx ή .csv. Η πρώτη γραμμή πρέπει να έχει τα ονόματα των στηλών (όπως στην εξαγωγή). Στήλες που δεν αναγνωρίζονται αγνοούνται και αναφέρονται.", "Choose the .xlsx or .csv file. The first row must contain the column names (as in the export). Unknown columns are ignored and reported."),
        T("Διάλεξε τι θα γίνει με τις γραμμές: «Προσθήκη νέων» (όλες γίνονται νέα άτομα, τα staff_id αγνοούνται, ιδανικό για κενή βάση), «Ενημέρωση υπαρχόντων» (αλλάζει άτομα με το ίδιο staff_id) ή «Ενημέρωση + προσθήκη» (ό,τι δεν υπάρχει στη βάση δημιουργείται νέο). Στις «Σύνθετες επιλογές» υπάρχουν η αυτόματη διόρθωση και η παράλειψη γραμμών με λάθη.", "Choose what happens to the rows: “Add as new” (every row becomes a new person, staff_ids are ignored, ideal for a blank database), “Update existing” (changes people with the same staff_id) or “Update + add” (anything not in the database is created as new). “Advanced options” holds the automatic repair and the skipping of rows with errors."),
        T("Πάτα «Προεπισκόπηση». Δεν γράφεται τίποτα. Βλέπεις πόσες γραμμές αλλάζουν, ποια νέα άτομα θα δημιουργηθούν, ποιες διορθώσεις έγιναν και τα λάθη.", "Press “Preview”. Nothing is written. You see how many rows change, which new people will be created, which repairs were made and the errors."),
        T("Αν υπάρχουν λάθη, πάτα «Δημιουργία αρχείου XLSX…» στο πλαίσιο «Αρχείο με σημειωμένα προβλήματα». Θα πάρεις αντίγραφο με χρωματισμένες γραμμές και στήλη _problems που λέει τι φταίει. Διόρθωσε και ξαναεισήγαγε.", "If there are errors, press “Create XLSX file…” in the “File with the problems marked” box. You get a copy with coloured rows and a _problems column that says what is wrong. Fix it and import again."),
        T("Όταν η προεπισκόπηση δεν έχει λάθη, πάτα «Εφαρμογή αλλαγών». Φαίνεται μπάρα προόδου. Γίνεται αντίγραφο ασφαλείας, εγγραφή και επαλήθευση από το δίσκο.", "When the preview has no errors, press “Apply changes”. A progress bar is shown. A backup is made, then the files are written and verified from disk."))),
    sec(T("Στήλες και επιτρεπτές τιμές", "Columns and allowed values"),
      ul(T("staff_id: το αναγνωριστικό του ατόμου. Κενό = νέο άτομο (αν επιτρέπεται η δημιουργία).", "staff_id: the person's identifier. Empty = new person (if creation is allowed)."),
        h("span", {}, c("club"), " / ", c("club_id"), T(": γράφεις το ένα από τα δύο. Αν υπάρχουν και τα δύο, το ID ισχύει μόνο όταν ταιριάζει με το όνομα στη βάση σου· σε αρχείο από άλλη βάση ισχύει το όνομα. Για να αλλάξεις σύλλογο, άδειασε το ένα και γράψε το άλλο. Ίδιο για nation1, nation2, division.", ": write one of the two. When both are there, the ID counts only when it fits the name in your database; in a file of another database the name counts. To change the club, empty one and write the other. Same for nation1, nation2, division.")),
        T("Ημερομηνίες (dob, contract_start, contract_end): ΗΗ/ΜΜ/ΕΕΕΕ (π.χ. 31/12/1999). Δεκτά και ΗΗ.ΜΜ.ΕΕΕΕ, ΕΕΕΕ-ΜΜ-ΗΗ ή κανονικό κελί ημερομηνίας του Excel.", "Dates (dob, contract_start, contract_end): DD/MM/YYYY (e.g. 31/12/1999). DD.MM.YYYY, YYYY-MM-DD or a normal Excel date cell are accepted too."),
        T("Χαρακτηριστικά παικτών και θέσεις: 0–20. Κρυφά χαρακτηριστικά (adaptability, ambition...): 0–20.", "Player attributes and positions: 0–20. Hidden attributes (adaptability, ambition...): 0–20."),
        T("ca (τρέχουσα ικανότητα): 0–200. pa (δυναμικό): -2 έως 200 (οι αρνητικές τιμές είναι ειδικοί κωδικοί του παιχνιδιού· άφησέ τες όπως εξάγονται).", "ca (current ability): 0–200. pa (potential): -2 to 200 (negative values are special codes of the game; leave them as exported)."),
        T("home_rep, current_rep, world_rep: 1–200. squad_number: 0–50 (0 = χωρίς αριθμό).", "home_rep, current_rep, world_rep: 1–200. squad_number: 0–50 (0 = no number)."),
        T("value και wage: ακέραιοι ≥ 0.", "value and wage: whole numbers ≥ 0."))),
    sec(T("Οι θέσεις εργασίας (club_job) 1–15", "Jobs (club_job) 1–15"),
      T("Η στήλη club_job λέει τι δουλειά κάνει το άτομο στον σύλλογο. Κάθε σύλλογος έχει περιορισμένες θέσεις· αν μια αλλαγή δεν χωράει, η εισαγωγή απορρίπτεται με σαφές μήνυμα. Οι θέσεις 12–15 είναι παίκτες με δεύτερο ρόλο: μετράνε και στην αποστολή (μέχρι 50) και στη θέση του ρόλου τους.", "The club_job column says what job the person has at the club. Each club has a limited number of places; if a change does not fit, the import is rejected with a clear message. Jobs 12–15 are players with a second role: they count both in the squad (up to 50) and in the place of their role."),
      h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...["club_job", T("Ρόλος (αγγλικά)", "Role"), T("Τι είναι", "What it is"), T("Χωρητικότητα ανά σύλλογο", "Capacity per club")].map(x => h("th", {}, x)))),
        h("tbody", {}, ...JOBS.map(([id, en, el, capEl, capEn]) => h("tr", { class: id >= 12 ? "hl" : "" }, h("td", {}, String(id)), h("td", {}, en), h("td", {}, T(el, en)), h("td", {}, T(capEl, capEn))))))),
      h("p", { class: "d" }, T("Υπάρχουν και οι ρόλοι 16 (Retired Player, αποσυρμένος παίκτης) και 17 (Media Pundit, σχολιαστής στα ΜΜΕ). Δεν πιάνουν θέση στον σύλλογο και επιτρέπονται στην εισαγωγή staff. Για παίκτη χωρίς σύλλογο άφησε κενό το club (club_id -1): ο ρόλος δεν χρειάζεται.", "The game also has roles 16 (Retired Player) and 17 (Media Pundit). They take no place in the club and are allowed when importing staff. For a player without a club leave club empty (club_id -1): no role is needed."))),
    sec(T("Νέα άτομα", "New people"),
      ul(T("Αφήνεις κενό το staff_id. Χρειάζονται: όνομα (first_name + second_name ή common_name), ημερομηνία γέννησης και nation1. Για άτομο σε σύλλογο χρειάζεται και club_job (παίκτης: 11–15).", "Leave staff_id empty. Required: a name (first_name + second_name, or common_name), date of birth and nation1. For a person at a club club_job is also required (player: 11–15)."),
        T("Ό,τι δεν δώσεις παίρνει προεπιλογή: χαρακτηριστικά 10, θέσεις 1 (οι 8 πρώτες), μισθός 100, φήμες 1, κρυφά χαρακτηριστικά 10.", "Anything you do not give gets a default: attributes 10, positions 1 (the first 8), wage 100, reputations 1, hidden attributes 10."),
        T("Τα ονόματα πρέπει να χωράνε στη γραμματοσειρά του παιχνιδιού: λατινικά, τονούμενα και τσεχικά/πολωνικά γράμματα, όχι ελληνικά. Μέχρι 50 χαρακτήρες.", "Names must fit the game's font: Latin, accented and Czech/Polish letters, not Greek. Up to 50 characters."),
        T("Η δημιουργία δουλεύει και σε βάσεις V1 και σε βάσεις V2.", "Creation works in both V1 and V2 databases."),
        T("Για να περάσεις μια ολόκληρη εξαγωγή σε κενή βάση: σβήσε τη στήλη staff_id (ή άφησέ τη κενή) και κάνε εισαγωγή με «Προσθήκη νέων».", "To move a whole export into a blank database: clear the staff_id column (or leave it empty) and import with “Add as new”."))),
    sec(T("Πρότυπα XLSX", "XLSX templates"),
      ul(T("Κάθε πρότυπο είναι άδειο αρχείο Excel με τις σωστές στήλες, φύλλο «Notes» (τι σημαίνει κάθε στήλη και ποιες τιμές δέχεται), φύλλο «Jobs» και, αν έχεις επιλέξει βάση, φύλλα «Nations» και «Clubs» με τα ονόματα που αναγνωρίζει η βάση σου. Αντίγραψε από εκεί τα ονόματα ακριβώς όπως είναι.", "Every template is an empty Excel file with the right columns, a “Notes” sheet (what each column means and which values it accepts), a “Jobs” sheet and, if a database is selected, “Nations” and “Clubs” sheets with the names your database recognises. Copy the names from there exactly as they are."),
        T("Βασικό = ταυτότητα, εθνικότητες, σύλλογος/ρόλος/συμβόλαιο, μισθός/αξία, διεθνείς εμφανίσεις και γκολ (Int. Caps/Goals), CA/PA, φήμες, θέσεις και πλευρές (για staff: τα βασικά χαρακτηριστικά staff). Πλήρες = όλες οι στήλες, με όλα τα χαρακτηριστικά.", "Basic = identity, nationalities, club/job/contract, wage/value, international caps and goals (Int. Caps/Goals), CA/PA, reputations, positions and sides (for staff: the main staff attributes). Full = all columns with every attribute."),
        T("Νέα άτομα: χωρίς staff_id. Στην Εισαγωγή διάλεξε το αρχείο και πάτα «Προσθήκη νέων»· προτείνεται και η αυτόματη διόρθωση.", "New people: no staff_id. In Import choose the file and press “Add as new”; the automatic repair is recommended too."),
        T("Διόρθωση υπαρχόντων: η πρώτη στήλη είναι το staff_id. Συμπλήρωσε μόνο όσες στήλες αλλάζουν και άφησε τα άλλα κενά (κενό = καμία αλλαγή). Αλλάζουν και τα ονόματα (first_name, second_name, common_name· λατινικά γράμματα)· αν αφήσεις κενό όνομα, μένει το τωρινό. Τα staff_id τα βρίσκεις στις λίστες Παίκτες/Staff ή από μια εξαγωγή.", "Correct existing people: the first column is staff_id. Fill only the columns that change and leave the others empty (empty = no change). Names can be changed too (first_name, second_name, common_name; Latin letters); an empty name cell keeps the current name. You find the staff_ids in the Players/Staff lists or in an export."),
        T("Μπορείς να σβήσεις στήλες που δεν χρειάζεσαι, αλλά όχι να τις μετονομάσεις. Ημερομηνίες γράφονται ΗΗ/ΜΜ/ΕΕΕΕ.", "You may delete columns you do not need but not rename them. Dates are written DD/MM/YYYY."))),
    sec(T("Αυτόματη διόρθωση", "Automatic repair"),
      ul(T("Έθνος που λείπει: παίρνεται από τον σύλλογο· αν δεν υπάρχει σύλλογος, από το «Έθνος όταν δεν υπάρχει ούτε σύλλογος» που ορίζεις.", "Missing nation: taken from the club; if there is no club, from the “Nation when there is no club either” field you set."),
        T("Ημερομηνία γέννησης που λείπει: από το year_of_birth (1η Ιανουαρίου)· αλλιώς η ημερομηνία που ορίζεις (προεπιλογή 01/01/1980).", "Missing date of birth: from year_of_birth (1 January); otherwise the date you set (default 01/01/1980)."),
        T("Μόνο επώνυμο (ή μόνο όνομα): γίνεται common_name.", "Only a surname (or only a first name): it becomes common_name."),
        T("Τιμές εκτός ορίων μπαίνουν στο κοντινότερο όριο (π.χ. φήμη 0 → 1). Ο αριθμός φανέλας εκτός ορίων γίνεται 0.", "Out-of-range values are moved to the nearest limit (e.g. reputation 0 → 1). A squad number out of range becomes 0."),
        T("Δεν διορθώνονται τα λάθη σε υπάρχοντα άτομα ούτε οι ονομασίες συλλόγων/εθνών που δεν υπάρχουν στη βάση.", "Errors in existing people and club/nation names that do not exist in the database are not repaired."))),
    sec(T("Κενή βάση", "Blank database"),
      ul(T("Επιλέγεις πρότυπο (π.χ. Data Update 2021) και νέο, άδειο φάκελο. Το πρότυπο δεν αλλάζει.", "You choose a template (e.g. Data Update 2021) and a new, empty folder. The template is not changed."),
        T("Μένει ένα «placeholder» πρόσωπο και μία εγγραφή σε κάθε πίνακα ιστορικού και officials. Χωρίς αυτά ο Editor κρασάρει («Access violation»).", "One placeholder person and one record in each history table and in officials are kept. Without them the Editor crashes (“Access violation”)."),
        T("Η νέα βάση γράφεται στη μορφή V2.", "The new database is written in the V2 format."),
        T("Η διαγραφή ιστορικών διοργανώσεων είναι προαιρετική και από προεπιλογή απενεργοποιημένη.", "Deleting competition history is optional and off by default."))),
    sec(T("Αντίγραφα ασφαλείας", "Backups"),
      ul(T("Πριν από κάθε εγγραφή, τα αρχεία που θα αλλάξουν αντιγράφονται στον υποφάκελο cm0102db_backup μέσα στον φάκελο της βάσης, σε φάκελο με την ώρα (π.χ. 20261211_110542).", "Before every write the files that will change are copied to the cm0102db_backup sub-folder inside the database folder, into a folder named with the time (e.g. 20261211_110542)."),
        T("Για να επαναφέρεις: «Αναίρεση τελευταίας αλλαγής» στο πλάι, ή «Αντίγραφα & ιστορικό» → «Επαναφορά» (πρώτα κρατιέται η τωρινή κατάσταση). Χειροκίνητα: αντίγραψε τα αρχεία πίσω με το πρόγραμμα κλειστό.", "To restore: “Undo last change” at the side, or “Backups & log” → “Restore” (the current state is kept first). By hand: copy the files back with the program closed."),
        T("Τα αντίγραφα μεγαλώνουν με κάθε εγγραφή (το staff.dat είναι δεκάδες MB). Στο «Αντίγραφα & ιστορικό» υπάρχει «Διαγραφή παλαιότερων» που κρατά τα τελευταία N (όσες αλλαγές χάσουν το αντίγραφό τους δεν αναιρούνται πια).", "Backups grow with every write (staff.dat is tens of MB). “Backups & log” has “Delete older ones”, which keeps the newest N (changes whose backup is deleted can no longer be undone)."),
        T("Αν μια εγγραφή διακοπεί (κλείσιμο, διακοπή ρεύματος) εμφανίζεται κόκκινη προειδοποίηση στη «Βάση δεδομένων» με κουμπί επαναφοράς. Μέχρι τότε νέες εγγραφές μπλοκάρονται.", "If a write is interrupted (closing, power cut) a red warning appears in “Database” with a restore button. New writes are blocked until then."))),
    sec(T("Προβλήματα και λύσεις", "Troubleshooting"),
      ul(T("«Out of memory» ή πολύ αργό XLSX σε μεγάλα αρχεία: χρησιμοποίησε CSV, είναι πολύ πιο γρήγορο. Για 140.000 παίκτες το XLSX θέλει ~30 δευτερόλεπτα στην εξαγωγή και ~20 στην ανάγνωση.", "Out of memory or a slow XLSX on big files: use CSV, it is much faster. For 140,000 players XLSX takes ~30 s to export and ~20 s to read."),
        T("Ο Editor κρασάρει στη βάση: δες ότι δεν υπάρχουν άδειοι πίνακες (χρησιμοποίησε την καρτέλα «Κενή βάση») και ότι δοκίμασες σε αντίγραφο.", "The Editor crashes on the database: make sure there are no empty tables (use the “Blank database” tab) and that you tested a copy."),
        T("Δεν δημιουργούνται νέοι σύλλογοι. Άτομα διαγράφονται από τις λίστες Παίκτες/Staff ή από το «Διπλά & παρόμοια» (αλλάζουν τα staff_id όσων έρχονται μετά).", "New clubs are not created. People are deleted from the Players/Staff lists or in “Duplicates & similar” (the staff_ids of the people after them change)."),
        T("«no free place» σε σύλλογο: η θέση (π.χ. manager, βοηθός, 5 προπονητές) είναι ήδη πιασμένη ή η λίστα του συλλόγου είναι γεμάτη. Το μήνυμα λέει ποιος την κρατά και τι να κάνεις (άλλος ρόλος, ή αφαίρεση της γραμμής).", "“no free place” at a club: the place (e.g. manager, assistant, 5 coaches) is already taken or the club's list is full. The message says who holds it and what to do (another job, or leave the row out)."),
        T("«EPERM / rename» στα Windows: κλείσε τον Editor και το παιχνίδι, έλεγξε ότι τα αρχεία δεν είναι μόνο για ανάγνωση και ότι ο φάκελος (π.χ. Desktop) δεν προστατεύεται από «Controlled folder access» του Defender.", "“EPERM / rename” on Windows: close the Editor and the game, check the files are not read-only and the folder (e.g. Desktop) is not protected by Defender's “Controlled folder access”."),
        T("CSV από το Excel με περίεργα γράμματα: αποθήκευσε ως «CSV UTF-8» ή χρησιμοποίησε XLSX. Τα ελληνικά γράμματα δεν χωράνε στη βάση του παιχνιδιού.", "CSV from Excel with odd letters: save as “CSV UTF-8” or use XLSX. Greek letters do not fit in the game's database."),
        T("Τα Windows (SmartScreen) ή το antivirus προειδοποιούν για το exe: το πρόγραμμα δεν είναι ψηφιακά υπογεγραμμένο. Αν το κατέβασες από την επίσημη ανάρτηση, επέλεξε «Περισσότερες πληροφορίες → Εκτέλεση ούτως ή άλλως».", "Windows (SmartScreen) or antivirus warns about the exe: the program is not digitally signed. If you downloaded it from the official post, choose “More info → Run anyway”."))));
}

// ---------------------------------------------------------------- import helpers: file, duplicates, unknown names, grouped errors
function resetImport() { longListReset("importdups"); dupQuery = ""; state.report = null; state.annotated = null; state.skipRows = null; state.aliases = {}; state.dupTicks = {}; }
function setImportFile(f: string) { state.importFile = f; resetImport(); state.lastDir = dirOf(f) || state.lastDir; state.tab = "import"; render(); }

let dupQuery = "";
let undoMsg: any = null;
/** puts the files back that this write replaced (after a confirmation click) */
function undoBtn(_backup: string): HTMLElement {
  return h("div", { class: "row wrap" }, h("button", { class: "btn small", onclick: () => doUndo() }, T("↶ Αναίρεση αυτής της εισαγωγής", "↶ Undo this import")),
    h("span", { class: "small" }, T("(ή από το «Αναίρεση τελευταίας αλλαγής» στο πλάι)", "(or with “Undo last change” at the side)")));
}
function dupCard(r: any, rerun: () => void): HTMLElement {
  const all: any[] = r.duplicates;
  const q = dupQuery.trim().toLowerCase();
  const groups: any[] = q ? all.filter(g => g.rows.some((x: any) => x.summary.toLowerCase().includes(q) || String(x.row) === q)) : all;
  const kept = (row: any) => state.dupTicks[row.row] ?? row.kept;
  const applyTicks = () => { state.skipRows = all.flatMap(g => g.rows.filter((x: any) => !kept(x)).map((x: any) => x.row)); rerun(); };
  return h("div", { class: "card" }, h("h3", {}, T(`Διπλές εγγραφές στο αρχείο (${num(groups.length)} ομάδες)`, `Duplicate rows in the file (${num(groups.length)} groups)`)),
    h("p", { class: "d" }, T("Οι γραμμές κάθε ομάδας φαίνονται να είναι το ίδιο άτομο (ίδιο staff_id ή ίδιο όνομα + ημερομηνία γέννησης + έθνος). Από προεπιλογή κρατιέται η πρώτη. Διάλεξε ποιες γραμμές θα κρατήσεις (μπορείς και όλες) και πάτα «Εφαρμογή επιλογών».", "The rows of each group look like the same person (same staff_id, or same name + date of birth + nation). By default the first one is kept. Choose which rows to keep (you can keep all of them) and press “Apply choices”.")),
    h("div", { class: "row wrap" },
      h("button", { class: "btn small", onclick: () => { for (const g of all) g.rows.forEach((x: any, i: number) => { state.dupTicks[x.row] = i === 0; }); render(); } }, T("Μόνο η πρώτη παντού", "Only the first everywhere")),
      h("button", { class: "btn small", onclick: () => { for (const g of all) for (const x of g.rows) state.dupTicks[x.row] = true; render(); } }, T("Κράτα όλες (και τις δύο)", "Keep all (both)")),
      h("button", { class: "btn primary small", onclick: applyTicks }, T("Εφαρμογή επιλογών", "Apply choices"))),
    h("input", { type: "text", class: "efilter", value: dupQuery, placeholder: T("Αναζήτηση ονόματος ή αριθμού γραμμής…", "Search name or row number…"), onchange: (e: any) => { dupQuery = e.target.value; render(); } }),
    h("div", { class: "dups" }, longRows("div", {}, groups, (g: any) => h("div", { class: "dupgroup" }, h("div", { class: "d" }, (g.reason === "same staff_id" ? T("Ίδιο staff_id", "Same staff_id") : T("Ίδιο όνομα, ημερομηνία γέννησης, έθνος", "Same name, date of birth, nation"))),
      ...g.rows.map((x: any) => h("label", { class: "opt" }, h("input", { type: "checkbox", checked: kept(x), onchange: (e: any) => { state.dupTicks[x.row] = e.target.checked; } }), h("div", {}, `${T("γραμμή", "row")} ${x.row}: ${x.summary}`)))), "importdups", q)));
}

function unknownCard(r: any, rerun: () => void): HTMLElement {
  const list: any[] = r.unknown;
  const chosen = Object.keys(state.aliases).length;
  const chip = (u: any, target: string, label: string) => h("button", { class: "btn small chip" + (state.aliases[u.key] === target ? " on" : ""), onclick: () => { if (state.aliases[u.key] === target) delete state.aliases[u.key]; else state.aliases[u.key] = target; render(); } }, label);
  return h("div", { class: "card" }, h("h3", {}, T(`Ονόματα που δεν βρέθηκαν στη βάση (${num(list.length)})`, `Names not found in the database (${num(list.length)})`)),
    h("p", { class: "d" }, T("Για κάθε όνομα διάλεξε με ένα κλικ το σωστό από τις προτάσεις (οι πιο κοντινές ονομασίες της βάσης) και πάτα «Νέα προεπισκόπηση». Η επιλογή ισχύει για όλες τις γραμμές με αυτό το όνομα.", "For each name pick the right one from the suggestions (the closest names in the database) with one click, then press “Preview again”. The choice applies to every row with that name.")),
    h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...[T("Τύπος", "Type"), T("Όνομα στο αρχείο", "Name in the file"), T("Γραμμές", "Rows"), T("Πρόταση", "Suggestion")].map(x => h("th", {}, x)))),
      h("tbody", {}, ...list.map(u => h("tr", {}, h("td", {}, u.label === "club" ? T("Σύλλογος", "Club") : T("Έθνος", "Nation")), h("td", {}, u.value), h("td", {}, `${num(u.count)} (${u.rows.join(", ")}${u.count > u.rows.length ? "…" : ""})`),
        h("td", {}, ...(u.suggestions.length ? u.suggestions.map((sg: string) => chip(u, sg, sg)) : [h("span", { class: "d" }, T("καμία πρόταση", "no suggestion"))]), u.label === "club" ? chip(u, "-", T("Χωρίς σύλλογο", "No club")) : "")))))),
    h("div", { class: "row" }, h("button", { class: "btn primary small", disabled: !chosen, onclick: rerun }, T(`Νέα προεπισκόπηση (${chosen} επιλογές)`, `Preview again (${chosen} choices)`))));
}

function errorGroups(errors: string[]): HTMLElement {
  const groups = new Map<string, string[]>(), general: string[] = [];
  for (const e of errors) {
    const m = /^row (\d+): (.*)$/.exec(e);
    if (!m) { general.push(e); continue; }
    const key = m[2].replace(/"[^"]*"/g, '"…"').replace(/-?\d+/g, "#");
    const a = groups.get(key); if (a) a.push(`${T("γραμμή", "row")} ${m[1]}: ${m[2]}`); else groups.set(key, [`${T("γραμμή", "row")} ${m[1]}: ${m[2]}`]);
  }
  const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  const box = h("div", { class: "errgroups" });
  const body = h("div", {});
  const draw = (q: string) => {
    body.replaceChildren();
    const f = q.trim().toLowerCase();
    for (const [key, items] of sorted) {
      const its = f ? items.filter(x => x.toLowerCase().includes(f)) : items;
      if (!its.length) continue;
      body.append(h("details", { class: "eg", open: sorted.length <= 3 || f ? "" : undefined }, h("summary", {}, `${key}  ×${num(its.length)}`), longRows("ul", { class: "errs" }, its, x => h("li", {}, x))));
    }
    for (const g of general) if (!f || g.toLowerCase().includes(f)) body.append(h("div", { class: "d" }, g));
  };
  box.append(h("input", { type: "text", class: "efilter", placeholder: T("Φίλτρο σφαλμάτων…", "Filter errors…"), oninput: (e: any) => draw(e.target.value) }), body);
  draw("");
  return box;
}

// ---------------------------------------------------------------- search tab
async function loadBackups() {
  try { const r = await cm.call("listBackups", state.dir); state.tools.backups = r.ok ? r.result : []; } catch { state.tools.backups = []; }
  render();
}
function toolSections(m: HTMLElement, only: string[]) {
  const t = state.tools, i = state.info, d = i.derived;
  if (only.includes("repair")) {
  // 1. repair
  const bad = d.rosters + d.names + d.nations;
  m.append(h("div", { class: "card" }, h("h3", {}, T("Επιδιόρθωση ασυνεπειών", "Repair inconsistencies")),
    h("p", { class: "d" }, T("Ξαναυπολογίζει από τα άτομα τα ρόστερ των συλλόγων και τους μετρητές ονομάτων και εθνών. Παίρνεται πρώτα αντίγραφο ασφαλείας και μετά η βάση ξαναδιαβάζεται για έλεγχο.", "Recomputes the club rosters and the name and nation counters from the people. A backup is taken first and the database is re-read afterwards to check it.")),
    bad ? h("div", { class: "msg warn" }, T(`Τώρα: ρόστερ ${num(d.rosters)}, μετρητές ονομάτων ${num(d.names)}, μετρητές εθνών ${num(d.nations)}.`, `Now: rosters ${num(d.rosters)}, name counters ${num(d.names)}, nation counters ${num(d.nations)}.`)) : h("div", { class: "msg ok" }, T("✔ Δεν υπάρχουν ασυνέπειες.", "✔ No inconsistencies.")),
    h("div", { class: "row" }, h("button", { class: "btn primary", disabled: !bad, onclick: async () => {
      try { t.repair = await core("repairDb", T("Επιδιόρθωση…", "Repairing…"), state.dir); logged("repair", "Repair: rosters and counters recounted", t.repair?.backup); await refreshInfoQuiet(); } catch (e: any) { t.repair = { error: e.message }; }
      render();
    } }, T("Επιδιόρθωση τώρα", "Repair now"))),
    t.repair && (t.repair.error ? errBox(t.repair.error) : h("div", { class: "msg ok" }, T(`✔ Διορθώθηκαν: ρόστερ ${num(t.repair.fixed.rosters)}, μετρητές ονομάτων ${num(t.repair.fixed.names)}, μετρητές εθνών ${num(t.repair.fixed.nations)}. Απομένουν: ${num(t.repair.after.rosters + t.repair.after.names + t.repair.after.nations)}.`, `✔ Fixed: rosters ${num(t.repair.fixed.rosters)}, name counters ${num(t.repair.fixed.names)}, nation counters ${num(t.repair.fixed.nations)}. Remaining: ${num(t.repair.after.rosters + t.repair.after.names + t.repair.after.nations)}.`), t.repair.backup ? h("div", { class: "small" }, T("Αντίγραφο ασφαλείας: ", "Backup: ") + t.repair.backup, " ", folderBtn(t.repair.backup)) : ""))));
  }
  if (only.includes("backups")) {
  // 2. backups
  if (t.backups === null) loadBackups();
  m.append(h("div", { class: "card" }, h("h3", {}, T("Αντίγραφα ασφαλείας", "Backups")),
    h("p", { class: "d" }, T("Τα αντίγραφα που έχει κάνει το πρόγραμμα πριν από κάθε εγγραφή. Η επαναφορά βάζει τα αρχεία πίσω και πρώτα κρατά αντίγραφο της τωρινής κατάστασης.", "The copies the program made before every write. Restoring puts the files back and first keeps a copy of the current state.")),
    t.backups === null ? h("p", { class: "d" }, "…") : !t.backups.length ? h("p", { class: "d" }, T("Δεν υπάρχουν αντίγραφα ακόμα.", "There are no backups yet.")) :
    h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...[T("Ημερομηνία", "Date"), T("Αρχεία", "Files"), "MB", ""].map(x => h("th", {}, x)))),
      h("tbody", {}, ...t.backups.map((b: any) => h("tr", {}, h("td", {}, b.when), h("td", {}, b.files.join(", ")), h("td", {}, (b.bytes / 1048576).toFixed(1)),
        h("td", {}, folderBtn(b.path), " ", twoStep(T("Επαναφορά", "Restore"), T("Σίγουρα;", "Sure?"), async () => {
          try { t.restore = await core("restoreBackup", T("Επαναφορά…", "Restoring…"), state.dir, b.name); await refreshInfoQuiet(); t.repair = null; } catch (e: any) { t.restore = { error: e.message }; }
          t.backups = null; render();
        }))))))),
    t.backups && t.backups.length > 1 ? h("div", { class: "row wrap" },
      h("span", { class: "d" }, T(`Σύνολο: ${(t.backups.reduce((a: number, b: any) => a + b.bytes, 0) / 1048576).toFixed(0)} MB. Κράτα μόνο τα τελευταία`, `Total: ${(t.backups.reduce((a: number, b: any) => a + b.bytes, 0) / 1048576).toFixed(0)} MB. Keep only the newest`)),
      h("input", { type: "number", min: "1", max: "999", value: String(t.keepN), class: "num", onchange: (e: any) => { t.keepN = Math.max(1, Number(e.target.value) || 1); } }),
      twoStep(T("Διαγραφή παλαιότερων αντιγράφων", "Delete older backups"), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), async () => {
        try { t.pruneRes = await core("pruneBackups", T("Καθαρισμός…", "Cleaning up…"), state.dir, t.keepN); } catch (e: any) { t.pruneRes = { error: e.message }; }
        t.backups = null; render();
      })) : "",
    t.pruneRes && (t.pruneRes.error ? errBox(t.pruneRes.error) : h("div", { class: "msg ok" }, T(`✔ Διαγράφηκαν ${t.pruneRes.deleted} αντίγραφα (${(t.pruneRes.freedBytes / 1048576).toFixed(0)} MB). Έμειναν ${t.pruneRes.kept}.`, `✔ ${t.pruneRes.deleted} backups deleted (${(t.pruneRes.freedBytes / 1048576).toFixed(0)} MB freed). ${t.pruneRes.kept} kept.`))),
    t.restore && (t.restore.error ? errBox(t.restore.error) : h("div", { class: "msg ok" }, T(`✔ Επαναφέρθηκαν ${t.restore.restored.length} αρχεία. Η προηγούμενη κατάσταση κρατήθηκε στο `, `✔ ${t.restore.restored.length} files restored. The previous state was kept in `) + t.restore.backup))));
  }
  if (only.includes("dupdb")) {
  // 3. duplicates in the database
  const dupRun = async (out?: string) => {
    try { t.dup = await core("findDbDuplicates", T("Έλεγχος διπλών…", "Checking for duplicates…"), state.dir, t.dupKind, out); } catch (e: any) { t.dup = { error: e.message }; }
    render();
  };
  const nDel = t.dup && t.dup.list ? t.dup.list.reduce((a: number, g: any) => a + g.people.filter((p: any) => t.dupDel[p.id]).length, 0) : 0;
  const delApply = async () => {
    if (!savedFirst()) return;
    const ids = Object.keys(t.dupDel).filter(k => t.dupDel[Number(k)]).map(Number);
    try { t.delRes = await core("deletePeople", T("Διαγραφή ατόμων…", "Deleting people…"), state.dir, ids); resetAfterPeopleChange(); await refreshInfoQuiet(); await dupRun(); return; } catch (e: any) { t.delRes = { error: e.message }; }
    render();
  };
  m.append(h("div", { class: "card" }, h("h3", {}, T("Διπλές εγγραφές στη βάση", "Duplicate records in the database")),
    h("p", { class: "d" }, T("Βρίσκει άτομα με ίδιο όνομα, ημερομηνία γέννησης και έθνος. Μπορείς να τσεκάρεις όποιον θέλεις να διαγραφεί (σε κάθε ομάδα πρέπει να μείνει τουλάχιστον ένας). ΠΡΟΣΟΧΗ: μετά τη διαγραφή τα staff_id των υπόλοιπων αλλάζουν και το ιστορικό καριέρας (staff_history) αδειάζει. Παίρνεται πρώτα αντίγραφο ασφαλείας.", "Finds people with the same name, date of birth and nation. Tick the ones to delete (at least one must stay in every group). NOTE: after deleting, the staff_id of everybody else changes and the career history (staff_history) is emptied. A backup is taken first.")),
    h("div", { class: "row wrap" },
      h("select", { onchange: (e: any) => { t.dupKind = e.target.value; } }, ...[["players", T("Παίκτες", "Players")], ["nonplayers", "Staff"], ["staff", T("Όλα τα άτομα", "Everyone")]].map(([v, l]) => h("option", { value: v, selected: t.dupKind === v ? "" : undefined }, l))),
      h("button", { class: "btn primary", onclick: () => dupRun() }, T("Έλεγχος", "Check")),
      t.dup && !t.dup.error && t.dup.groups > 0 && h("button", { class: "btn", onclick: async () => { const f = await cm.pickSave(T("Λίστα διπλών", "List of duplicates"), inLastDir("duplicates.xlsx"), [{ name: "XLSX", extensions: ["xlsx"] }]); if (f) { state.lastDir = dirOf(f); await dupRun(f); toast(T("Η λίστα αποθηκεύτηκε.", "The list was saved."), { label: T("Εμφάνιση αρχείου", "Show file"), fn: () => cm.show(f) }); } } }, T("Εξαγωγή σε XLSX…", "Export to XLSX…"))),
    t.dup && (t.dup.error ? errBox(t.dup.error) : h("div", {}, h("div", { class: "msg " + (t.dup.groups ? "warn" : "ok") }, t.dup.groups ? T(`Βρέθηκαν ${num(t.dup.groups)} ομάδες (${num(t.dup.people)} άτομα).`, `${num(t.dup.groups)} groups found (${num(t.dup.people)} people).`) : T("✔ Δεν βρέθηκαν διπλές εγγραφές.", "✔ No duplicates found.")),
      t.delRes && (t.delRes.error ? errBox(t.delRes.error) : h("div", { class: "msg ok" }, T(`✔ Διαγράφηκαν ${num(t.delRes.removed)} άτομα. Αντίγραφο ασφαλείας: ${t.delRes.backup}`, `✔ ${num(t.delRes.removed)} people deleted. Backup: ${t.delRes.backup}`), undoBtn(t.delRes.backup))),
      t.dup.groups ? h("div", { class: "row wrap" },
        h("button", { class: "btn small", onclick: () => { for (const g of t.dup.list) g.people.forEach((p: any, i: number) => { t.dupDel[p.id] = i > 0; }); render(); } }, T("Επέλεξε για διαγραφή όλους εκτός από τον πρώτο κάθε ομάδας", "Select all but the first of every group")),
        h("button", { class: "btn small", onclick: () => { t.dupDel = {}; render(); } }, T("Καθαρισμός", "Clear")),
        twoStep(T(`Διαγραφή ${num(nDel)} επιλεγμένων`, `Delete ${num(nDel)} selected`), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), () => { if (nDel) void delApply(); })) : "",
      t.dup.groups ? h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...["", "#", "staff_id", T("Όνομα", "Name"), T("Γέννηση", "Born"), T("Έθνος", "Nation"), T("Σύλλογος", "Club"), T("Ρόλος", "Role"), "CA"].map(x => h("th", {}, x)))),
        longRows("tbody", {}, t.dup.list.flatMap((g: any, gi: number) => g.people.map((p: any) => ({ g, gi, p }))), ({ g, gi, p }: any) => h("tr", {}, h("td", {}, h("input", { type: "checkbox", checked: !!t.dupDel[p.id], onchange: (e: any) => { const on = e.target.checked; if (on && g.people.filter((q: any) => t.dupDel[q.id] && q.id !== p.id).length >= g.people.length - 1) { e.target.checked = false; return; } t.dupDel[p.id] = on; render(); } })), h("td", {}, String(gi + 1)), h("td", {}, String(p.id)), h("td", {}, p.name), h("td", {}, dmyUi(p.dob)), h("td", {}, p.nation), h("td", {}, p.club), h("td", {}, p.job), h("td", {}, String(p.ca))), "duplist"))) : ""))));
  }
  if (only.includes("similar")) {
  // 3b. similar names
  const simRun = (out?: string) => simSearch(out);
  m.append(h("div", { class: "card" }, h("h3", {}, T("Πιθανοί διπλοί με παρόμοια ονόματα", "Possible duplicates with similar names")),
    h("p", { class: "d" }, T("Ξεχωριστή αναζήτηση από το «Ίδιο όνομα και γέννηση». Βρίσκει άτομα που μοιάζουν, όχι μόνο ίδια: συνώνυμα μικρά ονόματα (Alex/Alexander, Bob/Robert), ίδιο common name, και ονόματα που διαφέρουν κατά 1-2 γράμματα (Bobrovski/Bobrovsky). Χρειάζεται έτος γέννησης κοντά (ή ίδιος σύλλογος). Είναι ΜΟΝΟ πιθανοί διπλοί, πολλοί θα είναι διαφορετικά άτομα· κοίτα προσεκτικά πριν σβήσεις. Δεν αλλάζει τίποτα μέχρι να πατήσεις διαγραφή.", "A separate search from “Same name and birth”. It finds people who look alike, not only identical: synonym first names (Alex/Alexander, Bob/Robert), the same common name, and names that differ by 1-2 letters (Bobrovski/Bobrovsky). It needs a year of birth that is close (or the same club). These are only POSSIBLE duplicates, many will be different people, so look carefully before deleting. Nothing changes until you press delete.")),
    h("div", { class: "row wrap" },
      h("select", { onchange: (e: any) => { t.simKind = e.target.value; } }, ...[["players", T("Παίκτες", "Players")], ["nonplayers", "Staff"], ["staff", T("Όλα τα άτομα", "Everyone")]].map(([v, l]) => h("option", { value: v, selected: t.simKind === v ? "" : undefined }, l))),
      h("span", { class: "d" }, T("Ανοχή έτους γέννησης ±", "Year of birth tolerance ±")),
      h("input", { type: "number", min: "0", max: "10", value: String(t.simTol), class: "num", onchange: (e: any) => { t.simTol = Math.max(0, Math.min(10, Number(e.target.value) || 0)); } }),
      h("span", { class: "d" }, T("Διαφορά γραμμάτων έως", "Letters different up to")),
      h("select", { onchange: (e: any) => { t.simDist = Number(e.target.value); } }, ...[[1, "1"], [2, "2"]].map(([v, l]) => h("option", { value: String(v), selected: t.simDist === v ? "" : undefined }, String(l)))),
      h("label", { class: "chk" }, h("input", { type: "checkbox", checked: t.simNation, onchange: (e: any) => { t.simNation = e.target.checked; } }), T("ίδιο έθνος", "same nation"))),
    h("div", { class: "row wrap" }, h("div", { class: "path" + (t.simSyn ? "" : " empty") }, t.simSyn || T("Προαιρετικό αρχείο συνωνύμων (txt): μία γραμμή = ονόματα που ταυτίζονται, χωρισμένα με κόμμα", "Optional synonyms file (txt): one line = names that mean the same, separated by commas")),
      h("button", { class: "btn", onclick: async () => { const f = await cm.pickOpen(T("Αρχείο συνωνύμων", "Synonyms file"), [{ name: "Text", extensions: ["txt"] }]); if (f) { t.simSyn = f; render(); } } }, T("Επιλογή…", "Choose…")),
      t.simSyn && h("button", { class: "btn small", onclick: () => { t.simSyn = ""; render(); } }, T("Αφαίρεση", "Remove"))),
    h("div", { class: "row wrap" },
      h("button", { class: "btn primary", onclick: () => { t.simDel = {}; t.simRes = null; void simRun(); } }, T("Αναζήτηση", "Search")),
      t.sim && !t.sim.error && t.sim.groups > 0 && h("button", { class: "btn", onclick: async () => { const f = await cm.pickSave(T("Λίστα παρόμοιων", "List of similar names"), inLastDir("similar_names.xlsx"), [{ name: "XLSX", extensions: ["xlsx"] }]); if (f) { state.lastDir = dirOf(f); await simRun(f); toast(T("Η λίστα αποθηκεύτηκε.", "The list was saved.")); } } }, T("Αποθήκευση λίστας (XLSX)", "Save list (XLSX)"))),
    t.sim && (t.sim.error ? errBox(t.sim.error) : h("div", { class: "row wrap" }, h("div", { class: "msg grow " + (t.sim.groups ? "warn" : "ok") }, t.sim.groups ? T(`Βρέθηκαν ${num(t.sim.groups)} ομάδες (${num(t.sim.people)} άτομα).`, `${num(t.sim.groups)} groups found (${num(t.sim.people)} people).`) : T("✔ Δεν βρέθηκαν παρόμοια ονόματα.", "✔ No similar names found.")),
      t.sim.groups ? moveHistBox() : ""))));
  if (t.sim && !t.sim.error && simSrc.groups?.length) viewDupGroups(m, simSrc);
  }
  if (only.includes("compare")) {
  // 4. compare
  const cmpRun = async (out?: string) => {
    if (!out && !t.keepRes) { t.cmpAllNew = false; t.cmpAllChanged = false; t.cmpSel = {}; t.cmpRes = null; longListReset("compare"); } t.keepRes = false;
    try { t.cmp = await core("compareDbs", T("Σύγκριση…", "Comparing…"), t.cmpDir, state.dir, t.cmpKind, out); } catch (e: any) { t.cmp = { error: e.message }; }
    render();
  };
  m.append(h("div", { class: "card" }, h("h3", {}, T("Σύγκριση δύο βάσεων", "Compare two databases")),
    h("p", { class: "d" }, T("Συγκρίνει μια άλλη (παλιότερη) βάση με την τρέχουσα, με βάση το staff_id: νέα άτομα, άτομα που λείπουν και αλλαγές στα στοιχεία τους.", "Compares another (older) database with the current one by staff_id: new people, people that are missing and changes in their data.")),
    h("div", { class: "row wrap" }, h("div", { class: "path" + (t.cmpDir ? "" : " empty") }, t.cmpDir || T("Δεν έχει επιλεγεί παλιότερη βάση", "No older database selected")),
      h("button", { class: "btn", onclick: async () => { const f = await cm.pickFolder(T("Φάκελος της παλιότερης βάσης", "Folder of the older database"), t.cmpDir || undefined); if (f) { t.cmpDir = f; t.cmp = null; render(); } } }, T("Επιλογή φακέλου…", "Choose folder…"))),
    h("div", { class: "row wrap" },
      h("select", { onchange: (e: any) => { t.cmpKind = e.target.value; } }, ...[["players", T("Παίκτες", "Players")], ["nonplayers", "Staff"]].map(([v, l]) => h("option", { value: v, selected: t.cmpKind === v ? "" : undefined }, l))),
      h("button", { class: "btn primary", disabled: !t.cmpDir, onclick: () => cmpRun() }, T("Σύγκριση", "Compare")),
      t.cmp && !t.cmp.error && h("button", { class: "btn", onclick: async () => { const f = await cm.pickSave(T("Αποθήκευση σύγκρισης", "Save comparison"), inLastDir("comparison.xlsx"), [{ name: "XLSX", extensions: ["xlsx"] }]); if (f) { state.lastDir = dirOf(f); await cmpRun(f); toast(T("Η σύγκριση αποθηκεύτηκε.", "The comparison was saved."), { label: T("Εμφάνιση αρχείου", "Show file"), fn: () => cm.show(f) }); } } }, T("Εξαγωγή σε XLSX…", "Export to XLSX…"))),
    t.cmp && (t.cmp.error ? errBox(t.cmp.error) : h("div", {}, h("div", { class: "grid stats" }, stat(t.cmp.added, T("νέα", "new")), stat(t.cmp.removed, T("μόνο στην παλιά", "only in older")), stat(t.cmp.changed, T("με αλλαγές", "changed")), stat(t.cmp.same, T("ίδια", "identical"))),
      cmpTable(t, cmpRun)))));
  m.append(tableCompareCard(t));
  }
  if (only.includes("templates")) {
  // 5. import templates
  const mk = (kind: string, full: boolean, label: string, mode: string) => h("button", { class: "btn", onclick: async () => {
    const f = await cm.pickSave(T("Αποθήκευση προτύπου", "Save template"), inLastDir(`template_${mode}_${kind === "players" ? "players" : "staff"}_${full ? "full" : "basic"}.xlsx`), [{ name: "XLSX", extensions: ["xlsx"] }]);
    if (!f) return;
    try { const r = await core("makeTemplate", T("Δημιουργία προτύπου…", "Creating the template…"), f, kind, full, state.dir || undefined, mode); t.tplRes = { ok: true, file: f, columns: r.columns }; } catch (e: any) { t.tplRes = { error: e.message }; }
    render();
  } }, label);
  const four = (mode: string) => h("div", { class: "row wrap" },
    mk("players", false, T("Παίκτες — βασικό", "Players — basic"), mode), mk("players", true, T("Παίκτες — πλήρες", "Players — full"), mode),
    mk("nonplayers", false, T("Staff — βασικό", "Staff — basic"), mode), mk("nonplayers", true, T("Staff — πλήρες", "Staff — full"), mode));
  m.append(h("div", { class: "card" }, h("h3", {}, T("Πρότυπα XLSX για εισαγωγή", "XLSX templates for import")),
    h("p", { class: "d" }, T("Φτιάχνει ένα άδειο αρχείο Excel με τις σωστές στήλες. Περιλαμβάνει φύλλο «Notes» με οδηγίες και επιτρεπτές τιμές, φύλλο «Jobs» και, αν έχεις επιλέξει βάση, φύλλα «Nations» και «Clubs» με τα ονόματα της βάσης σου. Το αρχείο δεν ανοίγει μόνο του.", "Creates an empty Excel file with the right columns. It has a “Notes” sheet with instructions and allowed values, a “Jobs” sheet and, if a database is selected, “Nations” and “Clubs” sheets with the names of your database. The file does not open by itself.")),
    h("h4", {}, T("Νέα άτομα (χωρίς staff_id)", "New people (no staff_id)")),
    h("p", { class: "d" }, T("Εισαγωγή → επιλογή αρχείου → «Προσθήκη νέων».", "Import → choose the file → “Add as new”.")), four("new"),
    h("h4", {}, T("Διόρθωση υπαρχόντων (με staff_id)", "Correct existing people (with staff_id)")),
    h("p", { class: "d" }, T("Βάζεις το staff_id και μόνο τις στήλες που αλλάζουν· κενό κελί = καμία αλλαγή. Τα staff_id τα βρίσκεις από την Εξαγωγή ή τις λίστες Παίκτες/Staff.", "Enter the staff_id and only the columns you change; an empty cell = no change. You find the staff_ids with Export or in the Players/Staff lists.")), four("update"),
    t.tplRes && (t.tplRes.error ? errBox(t.tplRes.error) : h("div", { class: "msg ok" }, T(`✔ Δημιουργήθηκε (${t.tplRes.columns} στήλες): ${t.tplRes.file} `, `✔ Created (${t.tplRes.columns} columns): ${t.tplRes.file} `), h("button", { class: "btn small", onclick: () => cm.show(t.tplRes.file) }, T("Εμφάνιση αρχείου", "Show file"))))));
  }
  if (only.includes("index")) {
  // 6. index check
  const idxLabel: Record<string, [string, string]> = {
    "staff id differs from its position": ["Το staff_id δεν ταιριάζει με τη θέση της εγγραφής", "Staff id differs from its position"],
    "person without preferences": ["Άτομο χωρίς εγγραφή προτιμήσεων (V2)", "Person without a preferences record (V2)"],
    "orphan player records": ["Ορφανές εγγραφές παίκτη (δεν ανήκουν σε κανέναν)", "Orphan player records (belong to nobody)"],
    "orphan non-player records": ["Ορφανές εγγραφές staff (δεν ανήκουν σε κανέναν)", "Orphan non-player records (belong to nobody)"],
  };
  const lbl = (k: string) => { const l = idxLabel[k]; if (l) return T(l[0], l[1]); const m2 = /^(invalid|two people share one) (player|non-player|preferences)/.exec(k); if (m2) return k.startsWith("invalid") ? T(`Άκυρος δείκτης προς εγγραφή (${m2[2]})`, `Invalid pointer to a record (${m2[2]})`) : T(`Δύο άτομα μοιράζονται την ίδια εγγραφή (${m2[2]})`, `Two people share one record (${m2[2]})`); return k.includes("own index") ? T("Η εγγραφή έχει λάθος δικό της αριθμό: " + k.split(" ")[0], "The record has a wrong own number: " + k.split(" ")[0]) : k; };
  const idxRun = async () => { try { t.idx = await core("checkIndexes", T("Έλεγχος ευρετηρίων…", "Checking the indexes…"), state.dir); } catch (e: any) { t.idx = { error: e.message }; } render(); };
  m.append(h("div", { class: "card" }, h("h3", {}, T("Έλεγχος ευρετηρίων", "Index check")),
    h("p", { class: "d" }, T("Ελέγχει ότι κάθε άτομο δείχνει στη σωστή εγγραφή παίκτη, staff και προτιμήσεων, και ότι δύο άτομα δεν μοιράζονται την ίδια. Μόνο διαβάζει, δεν αλλάζει τίποτα. Οι ορφανές εγγραφές είναι άχρηστες αλλά ακίνδυνες (φεύγουν όταν διαγράφεις διπλούς). Άλλα λάθη εδώ σημαίνουν σπασμένη βάση: κράτα αντίγραφο και μην εισάγεις πάνω της.", "Checks that every person points to the right player, staff and preferences record, and that no two people share one. Read only, nothing is changed. Orphan records are useless but harmless (they disappear when you delete duplicates). Any other finding here means a damaged database: keep a copy and do not import into it.")),
    h("div", { class: "row wrap" }, h("button", { class: "btn primary", onclick: () => void idxRun() }, T("Έλεγχος", "Check"))),
    t.idx && (t.idx.error ? errBox(t.idx.error) : (() => { const keys = Object.keys(t.idx.counts); const serious = keys.filter(k => !k.startsWith("orphan"));
      return h("div", {}, h("div", { class: "msg " + (serious.length ? "bad" : "ok") }, serious.length ? T("⚠ Βρέθηκαν προβλήματα στα ευρετήρια.", "⚠ Problems found in the indexes.") : T(`✔ Τα ευρετήρια είναι σωστά (${num(t.idx.people)} άτομα, ${num(t.idx.players)} παίκτες, ${num(t.idx.nonplayers)} staff).`, `✔ The indexes are fine (${num(t.idx.people)} people, ${num(t.idx.players)} players, ${num(t.idx.nonplayers)} staff).`)),
        keys.length ? h("ul", { class: "errs" }, ...keys.map(k => h("li", {}, `${lbl(k)}: ${num(t.idx.counts[k])}` + (k.startsWith("orphan") ? "" : " — " + t.idx.examples[k].join("; "))))) : "",
        serious.length ? copyBtn(() => keys.map(k => `${k}: ${t.idx.counts[k]} (${t.idx.examples[k].join("; ")})`).join("\n")) : ""); })())));
  }
  if (only.includes("quality")) {
  // 7. quality report
  const QL: Record<string, [string, string]> = {
    no_name: ["Χωρίς κανένα όνομα", "No name at all"], stray_spaces: ["Κενά στην αρχή/τέλος ή διπλά κενά στο όνομα", "Stray spaces in a name"], no_nation: ["Χωρίς έθνος", "No nation"],
    no_dob: ["Χωρίς ημερομηνία γέννησης", "No date of birth"], yob_mismatch: ["Το year_of_birth δεν ταιριάζει με την ημερομηνία γέννησης", "year_of_birth differs from the date of birth"],
    contract_order: ["Το συμβόλαιο λήγει πριν αρχίσει", "Contract ends before it starts"], no_contract_end: ["Παίκτης σε σύλλογο χωρίς λήξη συμβολαίου", "Player at a club without a contract end"],
    ca_above_pa: ["CA μεγαλύτερο από PA", "CA above PA"], no_reputation: ["Μηδενικές φήμες (και οι τρεις)", "All three reputations are zero"], no_position: ["Καμία θέση με τιμή 10 ή πάνω", "No position rated 10 or more"],
    squad_over_50: ["Αριθμός φανέλας πάνω από 50", "Squad number above 50"], squad_twice: ["Ίδιος αριθμός φανέλας δύο φορές στον ίδιο σύλλογο", "The same squad number twice at a club"],
  };
  const qRun = async (out?: string) => { try { t.q = await core("qualityReport", T("Έλεγχος ποιότητας…", "Checking quality…"), state.dir, t.qKind, out); } catch (e: any) { t.q = { error: e.message }; } render(); };
  m.append(h("div", { class: "card" }, h("h3", {}, T("Αναφορά ποιότητας της βάσης", "Database quality report")),
    h("p", { class: "d" }, T("Ψάχνει ύποπτα δεδομένα: χωρίς έθνος ή γέννηση, CA πάνω από PA, μηδενικές φήμες, συμβόλαια ανάποδα, διπλούς αριθμούς φανέλας κ.λπ. Μόνο διαβάζει. Δεν είναι όλα λάθη (π.χ. στις παλιές βάσεις πολλά πεδία είναι άδεια), είναι ενδείξεις να κοιτάξεις. Το αρχείο XLSX έχει κάθε άτομο που βρέθηκε και τον λόγο.", "Looks for suspicious data: no nation or birth date, CA above PA, zero reputations, contracts the wrong way round, repeated squad numbers and so on. Read only. Not everything is an error (old databases leave many fields empty), these are hints to look at. The XLSX file lists every person found and the reason.")),
    h("div", { class: "row wrap" },
      h("select", { onchange: (e: any) => { t.qKind = e.target.value; } }, ...[["players", T("Παίκτες", "Players")], ["nonplayers", "Staff"]].map(([v, l]) => h("option", { value: v, selected: t.qKind === v ? "" : undefined }, l))),
      h("button", { class: "btn primary", onclick: () => void qRun() }, T("Έλεγχος", "Check")),
      t.q && !t.q.error && t.q.issues.length > 0 && h("button", { class: "btn", onclick: async () => { const f = await cm.pickSave(T("Αναφορά ποιότητας", "Quality report"), inLastDir("quality_report.xlsx"), [{ name: "XLSX", extensions: ["xlsx"] }]); if (f) { state.lastDir = dirOf(f); await qRun(f); toast(T("Η αναφορά αποθηκεύτηκε.", "The report was saved.")); } } }, T("Αποθήκευση αναφοράς (XLSX)", "Save report (XLSX)"))),
    t.q && (t.q.error ? errBox(t.q.error) : h("div", {}, h("div", { class: "msg " + (t.q.issues.length ? "warn" : "ok") }, t.q.issues.length ? T(`Ελέγχθηκαν ${num(t.q.people)} άτομα· ${num(t.q.flagged)} έχουν κάποια ένδειξη.`, `${num(t.q.people)} people checked; ${num(t.q.flagged)} have at least one finding.`) : T(`✔ Δεν βρέθηκε τίποτα ύποπτο σε ${num(t.q.people)} άτομα.`, `✔ Nothing suspicious in ${num(t.q.people)} people.`)),
      t.q.issues.length ? h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...[T("Ένδειξη", "Finding"), T("Πλήθος", "Count"), T("Παραδείγματα (staff_id όνομα)", "Examples (staff_id name)")].map(x => h("th", {}, x)))),
        h("tbody", {}, ...t.q.issues.map((q: any) => h("tr", {}, h("td", {}, T(...(QL[q.key] ?? [q.key, q.key]) as [string, string])), h("td", {}, num(q.count)), h("td", {}, q.examples.join(" · "))))))) : ""))));

  }
}
/** compare / merge of the tables that are not people: clubs, nations, competitions, stadiums, cities, officials, colours */
const TBL_NAMES: [string, string, string][] = [["clubs", "Σύλλογοι", "Clubs"], ["nations", "Έθνη", "Nations"], ["club_comps", "Διοργανώσεις συλλόγων", "Club competitions"], ["nation_comps", "Διοργανώσεις εθνικών", "National competitions"],
  ["stadiums", "Γήπεδα", "Stadiums"], ["cities", "Πόλεις", "Cities"], ["officials", "Διαιτητές", "Officials"], ["colours", "Χρώματα", "Colours"]];
function tableCompareCard(t: any): HTMLElement {
  t.tblName ??= "clubs"; t.tblSel ??= new Set<string>(); t.tblFilter ??= ""; t.tblStatus ??= "CHANGED";
  const run = async () => {
    t.tblSel = new Set<string>(); longListReset("tables"); t.tblMsg = null;
    try { t.tbl = await core("compareTable", T("Σύγκριση πίνακα…", "Comparing the table…"), t.cmpDir, state.dir, t.tblName); } catch (e: any) { t.tbl = { error: e.message }; }
    render();
  };
  const merge = async (keys: string[] | "all-changed") => {
    try {
      const r = await core("mergeTable", T("Εφαρμογή στην τρέχουσα βάση…", "Applying to the current database…"), t.cmpDir, state.dir, t.tblName, keys);
      t.tblMsg = { ok: true, ...r };
      logged("compare", `Table merge (${t.tblName}): ${r.updated} rows, ${r.fields} values`, r.backup); refreshUndo();
      if (r.updated) { state.info = await core("dbInfo", null, state.dir); resetAfterPeopleChange(); }
      t.tbl = await core("compareTable", null, t.cmpDir, state.dir, t.tblName); t.tblSel = new Set<string>();
    } catch (e: any) { t.tblMsg = { error: e.message }; }
    render();
  };
  const tb = t.tbl;
  const rows: any[] = tb && !tb.error ? tb.rows : [], q = String(t.tblFilter).trim().toLowerCase();
  const list = rows.filter(r => (!t.tblStatus || r.status === t.tblStatus) && (!q || r.name.toLowerCase().includes(q) || r.diffs.some((d: any) => d.field.includes(q) || d.a.toLowerCase().includes(q))));
  const nSel = [...t.tblSel].filter((k: string) => rows.some(r => r.key === k && r.status === "CHANGED")).length;
  const st = (x: string) => x === "CHANGED" ? T("Αλλαγμένο", "Changed") : x === "ONLY IN FIRST" ? T("Μόνο στην άλλη βάση", "Only in the other database") : T("Μόνο στην τρέχουσα", "Only in the current one");
  return h("div", { class: "card" }, h("h3", {}, T("Σύγκριση και συγχώνευση πινάκων", "Compare and merge tables")),
    h("p", { class: "d" }, T("Συγκρίνει τους πίνακες που δεν είναι άτομα (σύλλογοι, έθνη, διοργανώσεις, γήπεδα, πόλεις, διαιτητές, χρώματα) της βάσης που διάλεξες παραπάνω με την τρέχουσα, ανά γραμμή (με το όνομα). Κάθε σύνδεση φαίνεται με το όνομα αυτού που δείχνει. Η συγχώνευση περνά τις τιμές της άλλης βάσης στις γραμμές που υπάρχουν και στις δύο, με ένα αντίγραφο ασφαλείας· γραμμές που υπάρχουν μόνο στην άλλη βάση δεν προστίθενται (ένας νέος σύλλογος ή έθνος θέλει άτομα και ιστορικό από τις δικές του οθόνες). Σύλλογος που θα έβγαζε κατηγορία κάτω από τον σταθερό αριθμό ομάδων του παιχνιδιού δεν αλλάζει κατηγορία και αναφέρεται.",
      "Compares the tables that are not people (clubs, nations, competitions, stadiums, cities, officials, colours) of the database chosen above with the current one, row by row (by name). A link shows the name of what it points to. Merge brings the values of the other database into the rows that exist in both, with one backup; rows that exist only in the other database are not added (a new club or nation needs people and history that the editor's own screens make). A club that would take a division below the game's fixed club count keeps its division and is listed.")),
    h("div", { class: "row wrap" },
      h("select", { onchange: (e: any) => { t.tblName = e.target.value; t.tbl = null; render(); } }, ...TBL_NAMES.map(([v, el, en]) => h("option", { value: v, selected: t.tblName === v ? "" : undefined }, T(el, en)))),
      h("button", { class: "btn primary", disabled: !t.cmpDir, onclick: () => void run() }, T("Σύγκριση πίνακα", "Compare the table"))),
    t.tblMsg && (t.tblMsg.error ? errBox(t.tblMsg.error) : h("div", { class: "msg ok" }, T(`✔ Ενημερώθηκαν ${t.tblMsg.updated} γραμμές (${t.tblMsg.fields} τιμές). Αντίγραφο: ${t.tblMsg.backup}`, `✔ ${t.tblMsg.updated} rows updated (${t.tblMsg.fields} values). Backup: ${t.tblMsg.backup}`),
      ...(t.tblMsg.skipped?.length ? [h("details", {}, h("summary", { class: "small" }, T(`Δεν άλλαξαν (${t.tblMsg.skipped.length})`, `Left as they were (${t.tblMsg.skipped.length})`)), h("ul", { class: "errs" }, ...t.tblMsg.skipped.map((x: string) => h("li", {}, x))))] : []))),
    tb && (tb.error ? errBox(tb.error) : h("div", {},
      h("div", { class: "grid stats" }, stat(tb.changed, T("με αλλαγές", "changed")), stat(tb.onlyA, T("μόνο στην άλλη", "only in the other")), stat(tb.onlyB, T("μόνο στην τρέχουσα", "only in the current")), stat(tb.same, T("ίδια", "identical"))),
      h("div", { class: "row wrap" },
        h("select", { onchange: (e: any) => { t.tblStatus = e.target.value; render(); } }, ...[["CHANGED", st("CHANGED")], ["ONLY IN FIRST", st("ONLY IN FIRST")], ["ONLY IN CURRENT", st("ONLY IN CURRENT")], ["", T("Όλα", "All")]].map(([v, l]) => h("option", { value: v, selected: t.tblStatus === v ? "" : undefined }, l))),
        h("input", { type: "text", class: "grow", value: t.tblFilter, placeholder: T("Φίλτρο ονόματος ή τιμής…", "Filter by name or value…"), onchange: (e: any) => { t.tblFilter = e.target.value; render(); } }),
        h("button", { class: "btn small", onclick: () => { for (const r of rows) if (r.status === "CHANGED") t.tblSel.add(r.key); render(); } }, T(`Επιλογή όλων των αλλαγμένων (${tb.changed})`, `Tick all changed (${tb.changed})`)),
        h("button", { class: "btn small", onclick: () => { t.tblSel = new Set(); render(); } }, T("Καθαρισμός", "Clear")),
        twoStep(T(`Εφαρμογή ${nSel} επιλεγμένων`, `Apply ${nSel} ticked`), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), () => { if (nSel) void merge([...t.tblSel]); }),
        twoStep(T(`Εφαρμογή όλων των αλλαγμένων (${tb.changed})`, `Apply all changed (${tb.changed})`), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), () => { if (tb.changed) void merge("all-changed"); })),
      list.length ? h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...["", T("Όνομα", "Name"), T("Κατάσταση", "Status"), T("Τιμές: άλλη βάση | τρέχουσα", "Values: other | current")].map(x => h("th", {}, x)))),
        longRows("tbody", {}, list, (r: any) => h("tr", {}, h("td", {}, r.status === "CHANGED" ? h("input", { type: "checkbox", checked: t.tblSel.has(r.key), onchange: (e: any) => { e.target.checked ? t.tblSel.add(r.key) : t.tblSel.delete(r.key); render(); } }) : ""),
          h("td", {}, r.name), h("td", {}, st(r.status)), h("td", {}, r.diffs.map((d: any) => `${d.field}: ${d.a} | ${d.b}`).join("; "))), "tables", [t.tblName, t.tblStatus, q].join("|"))))
        : h("div", { class: "d" }, T("Καμία γραμμή.", "No rows.")))));
}
/** list of differences with check boxes: the ticked ones can be brought from the other database into the current one */
function cmpTable(t: any, rerun: (out?: string) => Promise<void>): HTMLElement {
  const all: any[] = t.cmp.list, usable = (x: any) => x.status === "CHANGED" || x.status === "ONLY IN FIRST";
  const q = t.cmpFilter.trim().toLowerCase();
  const byStatus = t.cmpStatus ? all.filter(x => x.status === t.cmpStatus) : all;
  const list = q ? byStatus.filter(x => x.name.toLowerCase().includes(q) || String(x.id) === q || x.summary.toLowerCase().includes(q)) : byStatus;
  const nSel0 = all.filter(x => t.cmpSel[x.id] && usable(x)).length;
  const nNewListed = all.filter(x => x.status === "ONLY IN FIRST").length, nChgListed = all.filter(x => x.status === "CHANGED").length;
  const nSel = nSel0 + (t.cmpAllNew ? Math.max(0, t.cmp.removed - all.filter(x => x.status === "ONLY IN FIRST" && t.cmpSel[x.id]).length) : 0) + (t.cmpAllChanged ? Math.max(0, t.cmp.changed - all.filter(x => x.status === "CHANGED" && t.cmpSel[x.id]).length) : 0);
  const pick = (f: (x: any) => boolean, on: boolean) => { for (const x of all) if (usable(x) && f(x)) t.cmpSel[x.id] = on; render(); };
  const stName = (st: string) => st === "CHANGED" ? T("Αλλαγμένος", "Changed") : st === "ONLY IN FIRST" ? T("Μόνο στην άλλη βάση", "Only in the other database") : T("Μόνο στην τρέχουσα", "Only in the current one");
  const doApply = async () => {
    const ids = all.filter(x => t.cmpSel[x.id] && usable(x)).map(x => x.id);
    try { t.cmpRes = await core("applyCompare", T("Εφαρμογή επιλεγμένων αλλαγών…", "Applying the selected changes…"), t.cmpDir, state.dir, t.cmpKind, ids, t.cmpFix, t.cmpAllNew, t.cmpAllChanged); if (t.cmpRes && !t.cmpRes.errors?.length) { resetAfterPeopleChange(); refreshUndo(); } if (t.cmpRes && !t.cmpRes.errors?.length) logged("compare", `Brought ${t.cmpRes.updated} changed and ${t.cmpRes.created} new ${t.cmpKind} from ${t.cmpDir}`, t.cmpRes.backup); await refreshInfoQuiet(); if (!t.cmpRes.errors.length) { t.cmpSel = {}; t.cmpAllNew = false; t.cmpAllChanged = false; t.keepRes = true; await rerun(); return; } } catch (e: any) { t.cmpRes = { errors: [e.message], updated: 0, created: 0 }; }
    render();
  };
  return h("div", {},
    h("p", { class: "d" }, T("Τσέκαρε ποιες διαφορές θέλεις να περάσουν από την άλλη βάση στην τρέχουσα: οι «Αλλαγμένοι» παίρνουν τις τιμές της άλλης βάσης, οι «Μόνο στην άλλη βάση» προστίθενται ως νέα άτομα. Πριν από την εγγραφή γίνονται όλοι οι έλεγχοι και κρατιέται αντίγραφο ασφαλείας.", "Tick the differences that should move from the other database into the current one: “Changed” people get the other database's values, “Only in the other database” people are added as new people. All checks run and a backup is taken before anything is written.")),
    h("label", { class: "chk" }, h("input", { type: "checkbox", checked: t.cmpFix, onchange: (e: any) => { t.cmpFix = e.target.checked; } }), " " + T("Αυτόματη διόρθωση: παράλειψη άκυρων τιμών και γραμμών, και όχι αλλαγή συλλόγου/ρόλου όπου δεν υπάρχει θέση", "Auto-fix: skip invalid values and rows, and leave club/job unchanged where there is no free place")),
    h("div", { class: "row wrap" },
      h("button", { class: "btn small", onclick: () => { t.cmpAllChanged = true; pick(x => x.status === "CHANGED", true); } }, T(`Όλοι οι αλλαγμένοι (${num(t.cmp.changed)})`, `All changed (${num(t.cmp.changed)})`)),
      h("button", { class: "btn small", onclick: () => { t.cmpAllNew = true; pick(x => x.status === "ONLY IN FIRST", true); } }, T(`Όλοι οι «μόνο στην άλλη» (${num(t.cmp.removed)})`, `All “only in the other” (${num(t.cmp.removed)})`)),
      h("button", { class: "btn small", onclick: () => { t.cmpAllNew = false; t.cmpAllChanged = false; pick(() => true, false); } }, T("Καθαρισμός επιλογής", "Clear selection")),
      h("select", { onchange: (e: any) => { t.cmpStatus = e.target.value; render(); } }, ...[["", T("Όλες οι διαφορές", "All differences")], ["ONLY IN FIRST", T("Μόνο στην άλλη βάση", "Only in the other database")], ["ADDED", T("Μόνο στην τρέχουσα", "Only in the current one")], ["CHANGED", T("Αλλαγές σε υπάρχοντες", "Changes to existing people")]].map(([v, l]) => h("option", { value: v, selected: t.cmpStatus === v ? "" : undefined }, l))),
      h("input", { type: "text", class: "grow", value: t.cmpFilter, placeholder: T("Φίλτρο ονόματος, αριθμού ή τιμής…", "Filter by name, number or value…"), onchange: (e: any) => { t.cmpFilter = e.target.value; render(); } }),
      twoStep(T(`Εφαρμογή ${nSel} επιλεγμένων στην τρέχουσα βάση`, `Apply ${nSel} selected to the current database`), T("Σίγουρα; Πάτα ξανά", "Sure? Click again"), () => { if (nSel) void doApply(); })),
    t.cmpRes && (t.cmpRes.errors.length ? h("div", { class: "msg bad" }, T("ΤΙΠΟΤΑ δεν γράφτηκε:", "NOTHING was written:"), " ", copyBtn(() => t.cmpRes.errors.slice(0, 200).join("\n")), h("ul", { class: "errs" }, ...t.cmpRes.errors.map((e: string) => h("li", {}, e)))) :
      h("div", { class: "msg ok" }, T(`✔ Ενημερώθηκαν ${t.cmpRes.updated}, προστέθηκαν ${t.cmpRes.created}. Αντίγραφο ασφαλείας: ${t.cmpRes.backup}`, `✔ ${t.cmpRes.updated} updated, ${t.cmpRes.created} added. Backup: ${t.cmpRes.backup}`), ...((t.cmpRes.skipped || []).length ? [h("div", {}, T(`Παραλείφθηκαν ${t.cmpRes.skipped.length} (λάθος τιμές / πλήρη ρόστερ):`, `${t.cmpRes.skipped.length} skipped (invalid values / full rosters):`)), h("ul", { class: "errs" }, ...t.cmpRes.skipped.map((e: string) => h("li", {}, e)))] : []))),
    list.length ? h("div", { class: "tbl" }, h("table", {}, h("thead", {}, h("tr", {}, ...["", "staff_id", T("Όνομα", "Name"), T("Κατάσταση", "Status"), T("Αλλαγές", "Details")].map(x => h("th", {}, x)))),
      longRows("tbody", {}, list, (x: any) => h("tr", {}, h("td", {}, usable(x) ? h("input", { type: "checkbox", checked: !!t.cmpSel[x.id], onchange: (e: any) => { t.cmpSel[x.id] = e.target.checked; render(); } }) : ""), h("td", {}, String(x.id)), h("td", {}, x.name), h("td", {}, stName(x.status)), h("td", {}, x.summary)), "compare", [t.cmpStatus, q].join("|")))) : "");
}
function dmyUi(v: string): string { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? `${m[3]}/${m[2]}/${m[1]}` : v; }

