import { parentPort, workerData } from "worker_threads";
import * as fs from "fs";
import * as api from "../core/api";

async function run(fn: string, args: unknown[]): Promise<void> {
  try {
    const f = (api as any)[fn];
    if (typeof f !== "function") throw new Error("unknown function " + fn);
    // Cancel: the work stops at its next report, and its function puts back what it changed. While files are being written nothing stops it
    const stop = (workerData as any).stop ? new Int32Array((workerData as any).stop) : null, tell = (p: unknown) => parentPort!.postMessage({ progress: p });
    api.setProgressSink(p => { tell(p); if (stop && p.stage !== "save" && Atomics.load(stop, 0) === 1) { Atomics.store(stop, 0, 2); api.setProgressSink(tell); throw new Error("CANCELLED"); } });
    // the worker writes its trace lines to the log itself: they reach the file even when the window's process is busy
    const logPath: string = (workerData as any).logPath || "";
    api.setTraceSink(m => {
      if (!logPath) return;
      const d = new Date(), z = (n: number, w = 2) => String(n).padStart(w, "0");
      try { fs.appendFileSync(logPath, `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}.${z(d.getMilliseconds(), 3)}   [worker] ${m}\r\n`); } catch { /* ignore */ }
    });
    api.useStartYear(fn, args[0]);
    const result = await f(...args);
    parentPort!.postMessage({ ok: true, result });
  } catch (e: any) {
    parentPort!.postMessage({ ok: false, error: String(e?.message ?? e), kind: e?.name ?? "Error" });
  }
}

const { fn, args, keep } = workerData as { fn: string; args: unknown[]; keep?: boolean };
// a "kept" worker stays alive after its first answer (the import preview) and can be asked again: the Apply click then reuses the checked plan
if (keep) parentPort!.on("message", (m: any) => { if (m && m.fn) void run(m.fn, m.args); });
void run(fn, args);
