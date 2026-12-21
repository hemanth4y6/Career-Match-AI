import "dotenv/config";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { fileURLToPath } from "url";
import { PGlite } from "@electric-sql/pglite";
import {
  acquirePgliteLock,
  resolvePgliteDataDir,
} from "../src/database-lock.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const backupsRoot = path.join(projectRoot, "backend/backups");
const originalDataDir = path.resolve(projectRoot, "backend/data/pglite-live");
const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, value] = arg.replace(/^--/, "").split("=", 2);
  return [key, value ?? "true"];
}));

function isWithin(parent, child) {
  const relative = path.relative(parent, child);
  return relative && !relative.startsWith("..") && !path.isAbsolute(relative);
}

async function verifyPgliteDirectory(directory) {
  const db = new PGlite(directory);
  try {
    await db.waitReady;
    const result = await db.query("SELECT COUNT(*)::int AS count FROM users");
    if (!Number.isInteger(result.rows[0]?.count)) throw new Error("The database did not return a valid user count.");
  } finally {
    await db.close();
  }
}

async function restoreArchive(archivePath, targetDir) {
  const blob = new Blob([readFileSync(archivePath)], { type: "application/x-tar" });
  const db = await PGlite.create(targetDir, { loadDataDir: blob });
  try {
    const result = await db.query("SELECT COUNT(*)::int AS count FROM users");
    if (!Number.isInteger(result.rows[0]?.count)) throw new Error("The restored database did not return a valid user count.");
  } finally {
    await db.close();
  }
}

async function main() {
  if ((process.env.DB_MODE || "pglite").toLowerCase() !== "pglite") {
    throw new Error("PGlite restore is only available when DB_MODE=pglite.");
  }
  if (args.confirm !== "RESTORE") {
    throw new Error('Restore requires --confirm=RESTORE. This command creates a separate database and never overwrites pglite-live.');
  }
  if (!args.backup) throw new Error("Specify --backup=<backup-file-or-directory-name>.");

  const backupPath = path.resolve(backupsRoot, args.backup);
  if (!isWithin(backupsRoot, backupPath) || !existsSync(backupPath)) {
    throw new Error(`Backup must exist inside ${backupsRoot}.`);
  }

  const defaultTarget = path.join(projectRoot, `backend/data/pglite-live-restored-${Date.now()}-${randomBytes(4).toString("hex")}`);
  const targetDir = args.target ? path.resolve(projectRoot, args.target) : defaultTarget;
  if (targetDir === originalDataDir || targetDir === resolvePgliteDataDir()) {
    throw new Error("Restore refused: the target is the original active database. Choose a separate target directory.");
  }
  if (existsSync(targetDir)) {
    throw new Error(`Restore target already exists: ${targetDir}. Choose a new target; existing data was not overwritten.`);
  }

  const lock = await acquirePgliteLock(targetDir);
  try {
    mkdirSync(targetDir);
    if (backupPath.endsWith(".tar")) {
      await restoreArchive(backupPath, targetDir);
    } else {
      cpSync(backupPath, targetDir, { recursive: true, force: false, errorOnExist: true });
      await verifyPgliteDirectory(targetDir);
    }
    console.log(`Restore created and verified: ${targetDir}`);
    console.log(`Set PGLITE_DATA_DIR=${targetDir} when starting the backend to use it.`);
  } catch (error) {
    rmSync(targetDir, { recursive: true, force: true });
    throw error;
  } finally {
    lock.release();
  }
}

main().catch((error) => {
  console.error(`Restore failed: ${error.message}`);
  process.exitCode = 1;
});
