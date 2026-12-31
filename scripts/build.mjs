import { build } from "esbuild";
import fs from "fs";

const W7 = process.argv.includes("win7"); // Windows 7/8 build: Electron 22 = Node 16, Chromium 108
const what = process.argv[2] || "all";
const tests = fs.existsSync("test") ? fs.readdirSync("test").filter(f => f.endsWith(".test.ts")).map(f => "test/" + f) : [];
if (what === "all" || what === "test") {
  fs.rmSync("dist-test", { recursive: true, force: true });
  await build({ entryPoints: tests, outdir: "dist-test", bundle: true, platform: "node", format: "cjs", target: "node22",
    external: ["exceljs", "electron"], logLevel: "warning" });
}
if (what === "all" || what === "app") {
  fs.rmSync("dist", { recursive: true, force: true });
  await build({ entryPoints: ["src/main/main.ts"], outfile: "dist/main/main.js", bundle: true, platform: "node", format: "cjs",
    target: W7 ? "node16" : "node20", external: ["electron"], logLevel: "warning" });
  await build({ entryPoints: ["src/main/worker.ts"], outfile: "dist/main/worker.js", bundle: true, platform: "node", format: "cjs",
    target: W7 ? "node16" : "node20", logLevel: "warning" });
  await build({ entryPoints: ["src/main/preload.ts"], outfile: "dist/main/preload.js", bundle: true, platform: "node", format: "cjs",
    target: W7 ? "node16" : "node20", external: ["electron"], logLevel: "warning" });
  await build({ entryPoints: ["src/renderer/editor-ui.ts"], outfile: "dist/renderer/renderer.js", bundle: true, platform: "browser",
    format: "iife", target: W7 ? "chrome108" : "chrome120", logLevel: "warning" });
  fs.cpSync("data", "dist/data", { recursive: true });
  fs.copyFileSync("src/renderer/index.html", "dist/renderer/index.html");
  fs.copyFileSync("src/renderer/style.css", "dist/renderer/style.css");
  fs.copyFileSync("src/renderer/icon.png", "dist/renderer/icon.png");
  fs.copyFileSync("src/renderer/titlecase.js", "dist/renderer/titlecase.js");
  fs.copyFileSync("src/renderer/longlist.js", "dist/renderer/longlist.js");
}
