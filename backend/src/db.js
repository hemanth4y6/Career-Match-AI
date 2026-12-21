import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import "dotenv/config";
import {
  acquirePgliteLock,
  resolvePgliteDataDir,
  validatePgliteDataDir,
} from "./database-lock.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const schemaSql = readFileSync(path.join(root, "database/schema.sql"), "utf8");
const seedSql = readFileSync(path.join(root, "database/seed.sql"), "utf8");
const migrationSql = readFileSync(path.join(root, "database/migrations/001_portfolio_features.sql"), "utf8");
const opportunityMigrationSql = readFileSync(path.join(root, "database/migrations/002_manual_opportunities.sql"), "utf8");
const extraJobsSql = readFileSync(path.join(root, "database/seed_more_jobs.sql"), "utf8");

function wrapPglite(db) {
  const query = (text, params) => db.query(text, params);
  return {
    query,
    pool: {
      async connect() {
        return { query, release() {} };
      },
    },
  };
}

async function ensureSchema({ query, exec }) {
  const { rows } = await query("SELECT to_regclass('public.users') AS t");
  if (!rows[0]?.t) {
    await exec(schemaSql);
    await exec(seedSql);
  }
  await exec(migrationSql);
  await exec(opportunityMigrationSql);
  await exec(extraJobsSql);
}

async function openPostgres() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DB_MODE=postgres requires DATABASE_URL.");
  }
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 2500,
    max: Number(process.env.POSTGRES_POOL_MAX || 10),
    idleTimeoutMillis: Number(process.env.POSTGRES_IDLE_TIMEOUT_MS || 30000),
  });
  try {
    await pool.query("SELECT 1");
    await ensureSchema({
      query: (text, params) => pool.query(text, params),
      exec: (sql) => pool.query(sql),
    });
    console.log("Database: PostgreSQL");
    return {
      query: (text, params) => pool.query(text, params),
      pool,
      close: () => pool.end(),
      mode: "postgres",
    };
  } catch (error) {
    await pool.end();
    throw new Error(`PostgreSQL initialization failed: ${error.message}`, { cause: error });
  }
}

async function openPglite() {
  const dataDir = resolvePgliteDataDir();
  validatePgliteDataDir(dataDir);
  const lock = await acquirePgliteLock(dataDir);
  let db;
  try {
    db = new PGlite(dataDir);
    await db.waitReady;
    await ensureSchema({
      query: (text, params) => db.query(text, params),
      exec: (sql) => db.exec(sql),
    });
    console.log(`Database: embedded PGlite (${dataDir})`);
    return {
      ...wrapPglite(db),
      close: () => db.close(),
      mode: "pglite",
      dataDir,
      lock,
    };
  } catch (error) {
    if (db) await db.close().catch(() => {});
    lock.release();
    throw new Error(`PGlite initialization failed for ${dataDir}: ${error.message}. The database was not reset.`, { cause: error });
  }
}

let impl = null;
let initialization = null;

export async function initializeDatabase() {
  if (impl) return impl;
  if (initialization) return initialization;

  const mode = (process.env.DB_MODE || "pglite").toLowerCase();
  initialization = (async () => {
    if (mode === "postgres") return openPostgres();
    if (mode === "pglite") return openPglite();
    throw new Error(`Unsupported DB_MODE "${mode}". Use "pglite" or "postgres".`);
  })();

  try {
    impl = await initialization;
    return impl;
  } catch (error) {
    initialization = null;
    throw error;
  }
}

export async function closeDatabase() {
  if (!impl && initialization) {
    try {
      await initialization;
    } catch {
      return;
    }
  }
  if (!impl) return;
  const current = impl;
  await current.close();
  impl = null;
  initialization = null;
  current.lock?.release();
}

export function getDatabaseInfo() {
  return {
    mode: impl?.mode || (process.env.DB_MODE || "pglite").toLowerCase(),
    dataDir: impl?.dataDir || resolvePgliteDataDir(),
  };
}

export function query(text, params) {
  if (!impl) throw new Error("Database has not been initialized.");
  return impl.query(text, params);
}

export const pool = {
  async connect() {
    if (!impl) throw new Error("Database has not been initialized.");
    return impl.pool.connect();
  },
};
