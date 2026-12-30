import { app, BrowserWindow, dialog, ipcMain, shell, Menu, nativeImage } from "electron";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { Worker } from "worker_threads";

let win: BrowserWindow | null = null;
let closeAnyway = false;

// ---------------------------------------------------------------- in-app message box
// The question is shown by the page in the app's own style (the renderer's "ask" box); the answer is the index of the
// pressed button, cancelId on Escape. Used instead of dialog.showMessageBox, as in CM Start Year 1.2.2.
interface AskOpts { type: "question" | "warning" | "info"; buttons: string[]; defaultId: number; cancelId: number; message: string; detail: string }
let askSeq = 0;
function askUi(o: AskOpts): Promise<number> {
  if (!win || win.isDestroyed()) return Promise.resolve(o.cancelId);
  const id = ++askSeq;
  return new Promise(resolve => {
    ipcMain.once("ask:answer:" + id, (_e, r) => resolve(Number.isInteger(r) && r >= 0 && r < o.buttons.length ? r : o.cancelId));
    win!.webContents.send("ask", { id, ...o });
    win!.focus();
  });
}

// ---------------------------------------------------------------- menu bar
// Built here, in the language and theme the page reports (menu:state); every item sends an action to the page.
let menuLang: "el" | "en" = "en", menuTheme: "dark" | "light" = "dark", menuSteps = true;
const send = (action: string) => { if (win && !win.isDestroyed()) win.webContents.send("menu", action); };
function buildMenu(): void {
  const L = (el: string, en: string) => menuLang === "el" ? el : en;
  const go = (tab: string, el: string, en: string, accelerator?: string): Electron.MenuItemConstructorOptions => ({ label: L(el, en), accelerator, click: () => send("tab:" + tab) });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: L("&Αρχείο", "&File"), submenu: [
      go("db", "Αρχική: τι θέλεις να κάνεις;", "&Home: What Do You Want To Do?", "Alt+Home"),
      { label: L("Άνοιγμα βάσης (φάκελος Data)…", "&Open Database (Data Folder)…"), accelerator: "CmdOrCtrl+O", click: () => send("open") },
      { label: L("Επαναφόρτωση βάσης", "&Reload Database"), accelerator: "F5", click: () => send("reload") },
      { label: L("Άνοιγμα φακέλου βάσης στην Εξερεύνηση", "Show Database &Folder"), click: () => send("openFolder") },
      { type: "separator" },
      { label: L("Αποθήκευση αλλαγών", "&Save Changes"), accelerator: "CmdOrCtrl+S", click: () => send("save") },
      { label: L("Αναίρεση τελευταίας αλλαγής…", "&Undo Last Change…"), click: () => send("undo") },
      { type: "separator" },
      { label: L("Έξοδος", "E&xit"), click: () => { if (win && !win.isDestroyed()) win.close(); } },
    ] },
    { label: L("&Επεξεργασία", "&Edit"), submenu: [
      go("players", "Παίκτες", "&Players", "CmdOrCtrl+1"), go("nonplayers", "Staff", "&Staff", "CmdOrCtrl+2"), go("clubs", "Σύλλογοι", "&Clubs", "CmdOrCtrl+3"),
      go("world", "Έθνη & Διοργανώσεις", "&Nations & Competitions", "CmdOrCtrl+4"), go("more", "Γήπεδα, πόλεις, βραβεία, διαιτητές", "Stadiums, Cities, Awards, &Officials", "CmdOrCtrl+5"),
      go("loans", "Δανεισμοί & μεταγραφές", "&Loans & Transfers", "CmdOrCtrl+6"),
    ] },
    { label: "E&xcel", submenu: [go("export", "Εξαγωγή", "&Export"), go("import", "Εισαγωγή", "&Import")] },
    { label: L("Έ&λεγχος και διόρθωση", "&Check And Fix"), submenu: [
      go("check", "Έλεγχος βάσης", "&Check Database"), go("dups", "Διπλά & παρόμοια", "&Duplicates && Similar"), go("backups", "Αντίγραφα & ιστορικό", "&Backups && Log"),
    ] },
    { label: L("&Περισσότερα εργαλεία", "&More Tools"), submenu: [
      go("adapt", "Προσαρμογή στο CM0102", "&Adapt To CM0102"), go("compare", "Σύγκριση βάσεων", "&Compare Databases"), go("blank", "Κενή βάση", "&Blank Database"), go("templates", "Πρότυπα XLSX", "XLSX &Templates"),
    ] },
    { label: L("&Προβολή", "&View"), submenu: [
      { label: L("Σκούρο θέμα", "&Dark Theme"), type: "radio", checked: menuTheme === "dark", click: () => send("theme:dark") },
      { label: L("Ανοιχτό θέμα", "&Light Theme"), type: "radio", checked: menuTheme === "light", click: () => send("theme:light") },
      { type: "separator" },
      { label: "Ελληνικά", type: "radio", checked: menuLang === "el", click: () => send("lang:el") },
      { label: "English", type: "radio", checked: menuLang === "en", click: () => send("lang:en") },
      { type: "separator" },
      { role: "zoomIn", label: L("Μεγέθυνση", "Zoom &In") }, { role: "zoomOut", label: L("Σμίκρυνση", "Zoom &Out") }, { role: "resetZoom", label: L("Κανονικό μέγεθος", "&Actual Size") },
    ] },
    { label: L("&Βοήθεια", "&Help"), submenu: [go("help", "Οδηγίες", "&Guide", "F1"), { label: L("Εμφάνιση οδηγιών σε κάθε σελίδα", "Show &Tips On Every Page"), type: "checkbox", checked: menuSteps, click: () => send("steps") }, { type: "separator" }, go("about", "Σχετικά με το CM Database Tool", "&About CM Database Tool")] },
  ]));
}

// Settings (language, theme, options) and the log file live in %APPDATA%\CM Database Tool (Roaming), also for the
// portable exe (electron-builder sets PORTABLE_EXECUTABLE_DIR to its folder). The first time, the settings of an
// earlier version are copied over: from "CM Database Tool Data" next to the portable exe (3.0.6 to 3.0.12) or from
// %APPDATA%\cm-database-tool (3.0.5 and before). The old folders are left as they are.
const PORTABLE_DIR = process.env.PORTABLE_EXECUTABLE_DIR;
{
  const data = path.join(app.getPath("appData"), "CM Database Tool");
  try {
    if (!fs.existsSync(path.join(data, "Local Storage"))) {
      const olds = [PORTABLE_DIR ? path.join(PORTABLE_DIR, "CM Database Tool Data") : "", path.join(app.getPath("appData"), "cm-database-tool")].filter(Boolean);
      for (const old of olds) {
        const ls = path.join(old, "Local Storage");
        if (!fs.existsSync(ls)) continue;
        fs.mkdirSync(data, { recursive: true });
        try { fs.cpSync(ls, path.join(data, "Local Storage"), { recursive: true }); } catch { /* ignore */ }
        for (const f of ["CM Database Tool.log", "CM Database Tool.log.old"]) try { if (fs.existsSync(path.join(old, f))) fs.copyFileSync(path.join(old, f), path.join(data, f)); } catch { /* ignore */ }
        break;
      }
    }
    app.setPath("userData", data);
  } catch { /* keep Electron's default */ }
}

function createWindow(): void {
  win = new BrowserWindow({
    width: 1240, height: 820, minWidth: 980, minHeight: 640, backgroundColor: "#0f1626", title: "CM Database Tool",
    icon: nativeImage.createFromPath(path.join(__dirname, "..", "renderer", "icon.png")),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // closing while files are written, or with unsaved edits: asked with the app's own box (askUi), not a Windows box
  win.on("close", e => {
    if (writing > 0 && !closeAnyway && win) {
      e.preventDefault();
      void askUi({ type: "warning", buttons: ["Περίμενε να τελειώσει / Wait", "Κλείσιμο παρ' όλα / Close anyway"], defaultId: 0, cancelId: 0,
        message: "Τώρα γράφονται αρχεία στη βάση. / Files are being written to the database.",
        detail: "Αν κλείσεις τώρα, η βάση μπορεί να μείνει ημιτελής. Στο επόμενο άνοιγμα θα προταθεί επαναφορά από το αντίγραφο ασφαλείας.\nIf you close now the database may be left half-written; the next start will offer to restore the backup.",
      }).then(r => { if (r === 1 && win && !win.isDestroyed()) { closeAnyway = true; win.close(); } });
    }
  });
  // unsaved edits: the page blocks unloading; ask here, and close for good only on "Close without saving"
  win.webContents.on("will-prevent-unload", () => {
    void askUi({ type: "question", buttons: ["Μείνε / Stay", "Κλείσιμο χωρίς αποθήκευση / Close without saving"], defaultId: 0, cancelId: 0,
      message: "Υπάρχουν αλλαγές που δεν σώθηκαν. / There are unsaved changes.", detail: "" })
      .then(r => { if (r === 1 && win && !win.isDestroyed()) win.destroy(); else closeAnyway = false; });
  });
  buildMenu();
  win.loadFile(path.join(__dirname, "..", "renderer", "index.html"));
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  if (process.env.CM_DEVTOOLS) win.webContents.openDevTools({ mode: "detach" });
}

// Log file: every call to the core with its time, the progress and the trace lines of writes. Kept in the
// settings folder ("CM Database Tool Data" next to the portable exe), at most ~2 MB (then the older half is .old).
let logPath = "";
function log(line: string): void {
  try {
    if (!logPath) logPath = path.join(app.getPath("userData"), "CM Database Tool.log");
    if (!line) return;
    const d = new Date(), z = (n: number, w = 2) => String(n).padStart(w, "0");
    fs.appendFileSync(logPath, `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}.${z(d.getMilliseconds(), 3)} ${line}\r\n`);
    if (fs.statSync(logPath).size > 2 * 1024 * 1024) fs.renameSync(logPath, logPath + ".old");
  } catch { /* no log then */ }
}

let kept: { w: Worker; sig: string; timer: NodeJS.Timeout } | null = null;
function dropKept(): void { if (kept) { clearTimeout(kept.timer); void kept.w.terminate(); kept = null; } }

/** one request to a worker: resolves with its answer, forwards progress to the window */
function ask(w: Worker, first: { fn: string; args: unknown[] } | null): Promise<any> {
  return new Promise(resolve => {
    let done = false, lastMsg = Date.now();
    const t0 = Date.now();
    // every 15 s while the worker runs: proves in the log that the window's process is alive
    const beat = setInterval(() => log(`  still running after ${Math.round((Date.now() - t0) / 1000)} s, last message from the worker ${Math.round((Date.now() - lastMsg) / 1000)} s ago`), 15000);
    const finish = (m: any) => { if (done) return; done = true; clearInterval(beat); w.off("message", onMsg); w.off("error", onErr); w.off("exit", onExit); resolve(m); };
    const onMsg = (m: any) => {
      lastMsg = Date.now();
      if (m && m.trace) { log("  " + m.trace); return; }
      if (m && m.progress) { log(`  progress ${m.progress.stage} ${m.progress.done}/${m.progress.total}`); win?.webContents.send("core:progress", m.progress); return; }
      finish(m);
    };
    const onErr = (e: any) => { log("  worker error: " + String(e?.stack ?? e?.message ?? e)); finish({ ok: false, error: String(e?.message ?? e), kind: "Error" }); };
    const onExit = (code: number) => { log(`  worker stopped (code ${code})`); finish({ ok: false, error: `internal worker stopped (code ${code})`, kind: "Error" }); };
    w.on("message", onMsg); w.on("error", onErr); w.on("exit", onExit);
    if (first) w.postMessage(first);
  });
}
const sigOf = (fn: string, args: unknown[]) => JSON.stringify([fn, ...args.slice(0, 4)]);

// calls that write to a database: closing the window meanwhile could leave a half-written database
const WRITERS = new Set(["dbSolve", "wholeGame", "adaptSolve", "adaptApply", "importHistory", "edStadiumSave", "edCitySave", "edAwardSave", "edOfficialSave", "edColourSave", "edClubExtrasSave", "edClubSetStadium", "edMerge", "edMergeMany", "edSetupSave", "edUndo", "edHistoryDelete", "edLogAdd", "edSave", "edDelete", "deleteRows", "edBulk", "edClubSave", "edClubSwapDivision", "edNationSave", "edCompSave", "edValidateFix", "edRepairNameIndex", "edConvert", "applyCompare", "mergeTable", "deletePeople", "repairDb", "restoreBackup", "createBlank", "pruneBackups"]);
// jobs that Cancel can stop: they put back what they changed (dbSolve) or write only to a new folder (wholeGame, adaptSolve), and checks that write nothing
const CANCELS = new Set(["dbSolve", "wholeGame", "adaptSolve", "dbProblems"]);
let stopNow: Int32Array | null = null;
let writing = 0;
async function runCore(fn: string, args: unknown[]): Promise<unknown> {
  const isWrite = WRITERS.has(fn) || (fn === "importFile" && args[4] === true) || (fn === "importHistoryRows" && args[3] === true) || (fn === "importWorld" && args[4] === true) || (fn === "importOldPeople" && args[4] === true) || (fn === "importOldClubs" && args[2] === true);
  if (isWrite) writing++;
  const t0 = Date.now();
  log(`${fn} start${typeof args[0] === "string" ? " " + args[0] : ""}`);
  try {
    const r: any = await runCore0(fn, args);
    log(`${fn} ${r && r.ok === false ? "error: " + r.error : "done"} in ${Date.now() - t0} ms`);
    return r;
  } finally { if (isWrite) writing--; }
}
async function runCore0(fn: string, args: unknown[]): Promise<unknown> {
  // Apply right after an import preview with identical arguments: ask the worker that still holds the checked plan
  if ((fn === "importFile" || fn === "importOldPeople") && args[4] === true && kept && kept.sig === sigOf(fn, args)) {
    const k = kept; clearTimeout(k.timer); kept = null;
    const r = await ask(k.w, { fn, args });
    void k.w.terminate();
    return r;
  }
  dropKept();
  const keep = (fn === "importFile" || fn === "importOldPeople") && args[4] === false;
  log(""); // makes sure logPath is set
  const stop = CANCELS.has(fn) ? new SharedArrayBuffer(4) : undefined;
  if (stop) stopNow = new Int32Array(stop);
  const w = new Worker(path.join(__dirname, "worker.js"), { workerData: { fn, args, keep, logPath, stop }, resourceLimits: { maxOldGenerationSizeMb: 6144 } });
  const r = await ask(w, null);
  if (stop) stopNow = null;
  if (keep && r && r.ok && r.result && r.result.ok && (r.result.rowsToChange || r.result.rowsToCreate)) {
    kept = { w, sig: sigOf(fn, args), timer: setTimeout(dropKept, 10 * 60 * 1000) };   // free the memory after 10 idle minutes
    w.on("exit", () => { if (kept && kept.w === w) { clearTimeout(kept.timer); kept = null; } });
  } else void w.terminate();
  return r;
}

/** after a native dialog Windows sometimes leaves the page's text boxes unable to take focus; give the focus back */
function refocus(): void { if (win && !win.isDestroyed()) { win.blur(); win.focus(); win.webContents.focus(); } }
app.whenReady().then(() => {
  log(`CM Database Tool ${app.getVersion()} started${PORTABLE_DIR ? " (portable, " + PORTABLE_DIR + ")" : ""}, Windows ${process.getSystemVersion ? process.getSystemVersion() : ""}, ${Math.round(os.totalmem() / 1048576)} MB RAM`);
  ipcMain.handle("dialog:folder", async (_e, title: string, defaultPath?: string) => {
    const r = await dialog.showOpenDialog(win!, { title, defaultPath, properties: ["openDirectory", "createDirectory"] });
    refocus();
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle("dialog:open", async (_e, title: string, filters) => {
    const r = await dialog.showOpenDialog(win!, { title, filters, properties: ["openFile"] });
    refocus();
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle("dialog:save", async (_e, title: string, defaultPath: string, filters) => {
    const r = await dialog.showSaveDialog(win!, { title, defaultPath, filters });
    refocus();
    return r.canceled ? null : r.filePath;
  });
  ipcMain.handle("core:call", (_e, fn: string, args: unknown[]) => runCore(fn, args));
  ipcMain.handle("core:cancel", () => { if (stopNow) { log("cancel asked"); Atomics.store(stopNow, 0, 1); } });
  ipcMain.handle("shell:show", (_e, p: string) => { shell.showItemInFolder(p); });
  // opens a folder; falls back to the nearest existing parent (Windows cannot open paths ending with a dot or a space)
  ipcMain.handle("shell:url", async (_e, u: string) => { if (/^https:\/\/github\.com\/Executor21\//.test(String(u))) await shell.openExternal(String(u)); });
  ipcMain.handle("shell:open", async (_e, p: string) => {
    let q = path.normalize(String(p)).replace(/[. ]+$/, "");
    while (q && !fs.existsSync(q) && path.dirname(q) !== q) q = path.dirname(q);
    return q ? await shell.openPath(q) : "not found";
  });
  ipcMain.handle("app:version", () => app.getVersion().replace(/\.0$/, ""));
  ipcMain.on("menu:state", (_e, st: { lang?: string; theme?: string; steps?: boolean }) => {
    const l = st?.lang === "el" ? "el" : "en", t = st?.theme === "light" ? "light" : "dark";
    const s = st?.steps !== false;
    if (l !== menuLang || t !== menuTheme || s !== menuSteps) { menuLang = l; menuTheme = t; menuSteps = s; buildMenu(); }
  });
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { dropKept(); app.quit(); });
