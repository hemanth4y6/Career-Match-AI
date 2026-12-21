import "dotenv/config";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { fileURLToPath } from "url";
import { PGlite } from "@electric-sql/pglite";
import {
  acquirePgliteLock,
  resolvePgliteDataDir,
  validatePgliteDataDir,
} from "../src/database-lock.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const backupsRoot = path.join(projectRoot, "backend/backups");
const dataDir = resolvePgliteDataDir();
const timestamp = new Date().toISOString().replace(/[-:.]/g, "").replace("T", "-").slice(0, 15);
const suffix = randomBytes(4).toString("hex");
const backupName = `pglite-live-${timestamp}-${suffix}.tar`;
const tempBackup = path.join(backupsRoot, `.${backupName}.tmp`);
const finalBackup = path.join(backupsRoot, backupName);
const verifyDir = path.join(backupsRoot, `.${backupName}.verify`);

async function readUserCount(db) {
  const result = await db.query("SELECT COUNT(*)::int AS count FROM users");
  const count = result.rows[0]?.count;
  if (!Number.isInteger(count)) throw new Error("The database did not return a valid user count.");
  return count;
}

async function verifyBackup(filePath) {
  const blob = new Blob([readFileSync(filePath)], { type: "application/x-tar" });
  let db;
  try {
    db = await PGlite.create(verifyDir, { loadDataDir: blob });
    return await readUserCount(db);
  } finally {
    if (db) await db.close();
    rmSync(verifyDir, { recursive: true, force: true });
  }
}

async function main() {
  if ((process.env.DB_MODE || "pglite").toLowerCase() !== "pglite") {
    throw new Error("PGlite backup is only available when DB_MODE=pglite.");
  }
  validatePgliteDataDir(dataDir);
  if (existsSync(finalBackup)) throw new Error(`Backup already exists: ${finalBackup}`);
  if (existsSync(verifyDir)) throw new Error(`Backup verification directory already exists: ${verifyDir}`);

  const lock = await acquirePgliteLock(dataDir);
  let db;
  try {
    db = new PGlite(dataDir);
    await db.waitReady;
    const sourceUsers = await readUserCount(db);
    const dump = await db.dumpDataDir("none");
    const bytes = Buffer.from(await dump.arrayBuffer());

    mkdirSync(backupsRoot, { recursive: true });
    writeFileSync(tempBackup, bytes, { flag: "wx" });
    const backupUsers = await verifyBackup(tempBackup);
    if (backupUsers !== sourceUsers) {
      throw new Error(`Backup verification failed: source had ${sourceUsers} users, backup had ${backupUsers}.`);
    }
    renameSync(tempBackup, finalBackup);
    console.log(`Backup created and verified: ${finalBackup}`);
    console.log(`Users preserved: ${backupUsers}`);
  } catch (error) {
    rmSync(tempBackup, { recursive: true, force: true });
    throw error;
  } finally {
    if (db) await db.close();
    lock.release();
  }
}

main().catch((error) => {
  console.error(`Backup failed: ${error.message}`);
  process.exitCode = 1;
});
