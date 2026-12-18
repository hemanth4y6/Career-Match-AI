import { mkdirSync, readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import "dotenv/config";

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
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 2500,
  });
  await pool.query("SELECT 1");
  await ensureSchema({
    query: (text, params) => pool.query(text, params),
    exec: (sql) => pool.query(sql),
  });
  console.log("Database: PostgreSQL");
  return { query: (text, params) => pool.query(text, params), pool };
}

async function openPglite() {
  const dataDir = path.join(root, "backend/data/pglite-live");
  mkdirSync(dataDir, { recursive: true });
  const db = new PGlite(dataDir);
  await db.waitReady;
  await ensureSchema({
    query: (text, params) => db.query(text, params),
    exec: (sql) => db.exec(sql),
  });
  console.log("Database: embedded PGlite (no Docker required)");
  return wrapPglite(db);
}

let impl;
try {
  impl = await openPostgres();
} catch (err) {
  console.warn("PostgreSQL is not reachable (" + err.message + "). Using a local embedded database.");
  impl = await openPglite();
}

export const query = (text, params) => impl.query(text, params);
export const pool = impl.pool;
