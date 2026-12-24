import { importFile } from "../src/cm0102-core/db/api";
(async () => {
  const r = await importFile("/tmp/dbg/a", "players", "/tmp/dbg/new.csv", { allowCreate: true, matchByName: false, deriveFromValue: false }, true);
  console.log(r.applied, r.errors, r.newIds);
})();
