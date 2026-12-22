import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { inspectPgliteLock, resolvePgliteDataDir } from "../src/database-lock.js";

// The Windows launcher only opens an existing database. Never redirect it.
const mode = (process.env.DB_MODE || "pglite").toLowerCase();
if (mode === "pglite") {
  const dir = resolvePgliteDataDir();
  const version = path.join(dir, "PG_VERSION");
  if (!process.env.PGLITE_DATA_DIR || !existsSync(version) ||
      !/^\d+$/.test(readFileSync(version, "utf8").trim()) ||
      !existsSync(path.join(dir, "global", "pg_control"))) {
    throw Error("Check backend/.env PGLITE_DATA_DIR. No existing PGlite database found at " + dir);
  }
  console.log("Using configured PGlite directory: " + dir);
  const lock = inspectPgliteLock(dir);
  if (lock.locked) throw Error("Database lock is active or unreadable. Check npm run db:status before restarting.");
} else if (mode !== "postgres" || !process.env.DATABASE_URL) {
  throw Error("Check DB_MODE and DATABASE_URL in backend/.env.");
}
if (Number(process.env.PORT || 4000) !== 4000) throw Error("The Windows launcher requires PORT=4000.");
