import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import { inspectPgliteLock, resolvePgliteDataDir } from "../src/database-lock.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const mode = (process.env.DB_MODE || "pglite").toLowerCase();

if (mode === "postgres") {
  console.log("Database mode: PostgreSQL");
  console.log("DATABASE_URL: configured");
  process.exit(0);
}

if (mode !== "pglite") {
  console.error(`Unsupported DB_MODE "${mode}".`);
  process.exit(1);
}

const dataDir = resolvePgliteDataDir();
const lock = inspectPgliteLock(dataDir);
console.log(`Database mode: PGlite`);
console.log(`Data directory: ${dataDir}`);
console.log(`Project root: ${projectRoot}`);
if (!lock.locked) {
  console.log(lock.stale ? "Lock: stale (safe to recover)" : "Lock: available");
} else if (lock.unknown) {
  console.log("Lock: present but metadata is unavailable");
} else {
  console.log(`Lock: owned by PID ${lock.metadata.pid}`);
}
