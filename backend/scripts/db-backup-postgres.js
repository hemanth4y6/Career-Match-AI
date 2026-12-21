import "dotenv/config";
import { execFileSync } from "child_process";
import { existsSync, mkdirSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { fileURLToPath } from "url";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const backupsRoot = path.join(projectRoot, "backend/backups");

function postgresEnvironment(databaseUrl) {
  const url = new URL(databaseUrl);
  return {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
  };
}

function main() {
  if ((process.env.DB_MODE || "pglite").toLowerCase() !== "postgres") {
    throw new Error("PostgreSQL backup requires DB_MODE=postgres.");
  }
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

  mkdirSync(backupsRoot, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[-:.]/g, "").replace("T", "-").slice(0, 15);
  const backupPath = path.join(backupsRoot, `postgres-${timestamp}-${randomBytes(4).toString("hex")}.dump`);
  if (existsSync(backupPath)) throw new Error(`Backup path already exists: ${backupPath}`);

  const env = postgresEnvironment(process.env.DATABASE_URL);
  execFileSync("pg_dump", ["--format=custom", "--file", backupPath], {
    env,
    stdio: ["ignore", "ignore", "pipe"],
  });
  execFileSync("pg_restore", ["--list", backupPath], {
    env,
    stdio: ["ignore", "ignore", "pipe"],
  });
  console.log(`PostgreSQL backup created and verified: ${backupPath}`);
}

try {
  main();
} catch (error) {
  console.error(`PostgreSQL backup failed: ${error.message}`);
  process.exitCode = 1;
}
