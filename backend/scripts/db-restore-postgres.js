import "dotenv/config";
import { execFileSync } from "child_process";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const backupsRoot = path.join(projectRoot, "backend/backups");
const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, value] = arg.replace(/^--/, "").split("=", 2);
  return [key, value ?? "true"];
}));

function postgresEnvironment(databaseUrl, databaseName) {
  const url = new URL(databaseUrl);
  return {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: databaseName || decodeURIComponent(url.pathname.slice(1)),
  };
}

function targetDatabaseUrl(databaseUrl, databaseName) {
  const url = new URL(databaseUrl);
  url.pathname = `/${databaseName}`;
  return url.toString();
}

async function verifyTarget(databaseUrl, databaseName) {
  const pool = new pg.Pool({
    connectionString: targetDatabaseUrl(databaseUrl, databaseName),
    connectionTimeoutMillis: 2500,
  });
  try {
    const result = await pool.query("SELECT COUNT(*)::int AS count FROM users");
    if (!Number.isInteger(result.rows[0]?.count)) throw new Error("Restored database did not return a valid user count.");
  } finally {
    await pool.end();
  }
}

async function main() {
  if ((process.env.DB_MODE || "pglite").toLowerCase() !== "postgres") {
    throw new Error("PostgreSQL restore requires DB_MODE=postgres.");
  }
  if (args.confirm !== "RESTORE") throw new Error("Restore requires --confirm=RESTORE.");
  if (!args.backup) throw new Error("Specify --backup=<backup-file-name>.");
  if (!args["target-db"]) throw new Error("Specify --target-db=<new-database-name>.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  if (!/^[A-Za-z0-9_-]{1,63}$/.test(args["target-db"])) {
    throw new Error("Target database name must contain only letters, numbers, underscores, or hyphens.");
  }

  const backupPath = path.resolve(backupsRoot, args.backup);
  const relative = path.relative(backupsRoot, backupPath);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative) || !existsSync(backupPath)) {
    throw new Error(`Backup must exist inside ${backupsRoot}.`);
  }

  const env = postgresEnvironment(process.env.DATABASE_URL);
  execFileSync("pg_restore", ["--list", backupPath], {
    env,
    stdio: ["ignore", "ignore", "pipe"],
  });
  execFileSync("createdb", [args["target-db"]], {
    env: postgresEnvironment(process.env.DATABASE_URL, "postgres"),
    stdio: ["ignore", "ignore", "pipe"],
  });
  execFileSync("pg_restore", ["--dbname", args["target-db"], "--no-owner", "--no-privileges", backupPath], {
    env,
    stdio: ["ignore", "ignore", "pipe"],
  });
  await verifyTarget(process.env.DATABASE_URL, args["target-db"]);
  console.log(`PostgreSQL restore created and verified database: ${args["target-db"]}`);
}

main().catch((error) => {
  console.error(`PostgreSQL restore failed: ${error.message}`);
  process.exitCode = 1;
});
