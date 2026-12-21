import "dotenv/config";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
import {
  acquirePgliteLock,
  resolvePgliteDataDir,
  validatePgliteDataDir,
} from "../src/database-lock.js";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const originalDataDir = path.resolve(projectRoot, "backend/data/pglite-live");
const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, value] = arg.replace(/^--/, "").split("=", 2);
  return [key, value ?? "true"];
}));

const schemaSql = readFileSync(path.join(projectRoot, "database/schema.sql"), "utf8");
const seedSql = readFileSync(path.join(projectRoot, "database/seed.sql"), "utf8");
const migrationOneSql = readFileSync(path.join(projectRoot, "database/migrations/001_portfolio_features.sql"), "utf8");
const migrationTwoSql = readFileSync(path.join(projectRoot, "database/migrations/002_manual_opportunities.sql"), "utf8");
const extraJobsSql = readFileSync(path.join(projectRoot, "database/seed_more_jobs.sql"), "utf8");

const tableSpecs = [
  ["skills", ["id", "name", "category"]],
  ["users", ["id", "name", "email", "password_hash", "role", "headline", "profile_location", "graduation_year", "created_at"]],
  ["resumes", ["id", "user_id", "filename", "raw_text", "uploaded_at", "parsed_profile", "mime_type", "file_size", "is_active"]],
  ["user_skills", ["user_id", "skill_id", "resume_id", "proficiency", "source"]],
  ["jobs", ["id", "title", "company", "location", "description", "job_type", "experience_level", "category", "salary_min", "salary_max", "application_url", "is_active", "created_at"]],
  ["job_skills", ["job_id", "skill_id", "weight", "required"]],
  ["matches", ["user_id", "job_id", "score", "similarity", "score_components", "explanation", "computed_at"]],
  ["applications", ["id", "user_id", "job_id", "status", "created_at", "applied_at", "notes", "interview_at"]],
  ["learning_resources", ["id", "skill_id", "title", "url", "resource_type", "is_free"]],
  ["opportunities", ["id", "user_id", "role_title", "company", "source_url", "status", "notes", "follow_up_at", "legacy_application_id", "created_at", "updated_at"]],
];

const expectedIndexes = [
  ["idx_job_skills_job", "job_skills", "(job_id)", false],
  ["idx_user_skills_user", "user_skills", "(user_id)", false],
  ["idx_jobs_active_category_location", "jobs", "(is_active, category, location)", false],
  ["idx_applications_user_created", "applications", "(user_id, created_at DESC)", false],
  ["idx_jobs_title_company_unique", "jobs", "(title, company)", true],
  ["idx_learning_resources_skill", "learning_resources", "(skill_id)", false],
  ["idx_learning_resources_skill_title", "learning_resources", "(skill_id, title)", true],
  ["idx_opportunities_user_created", "opportunities", "(user_id, created_at DESC)", false],
];

const expectedConstraintTypes = {
  users: { p: 1, u: 1, c: 1 },
  resumes: { p: 1, f: 1 },
  skills: { p: 1, u: 1 },
  user_skills: { p: 1, f: 3 },
  jobs: { p: 1 },
  job_skills: { p: 1, f: 2, c: 1 },
  matches: { p: 1, f: 2 },
  applications: { p: 1, u: 1, f: 2, c: 1 },
  learning_resources: { p: 1, f: 1 },
  opportunities: { p: 1, u: 1, f: 1, c: 1 },
};

const foreignKeyChecks = [
  ["resumes", "user_id", "users", "id"],
  ["user_skills", "user_id", "users", "id"],
  ["user_skills", "skill_id", "skills", "id"],
  ["user_skills", "resume_id", "resumes", "id"],
  ["job_skills", "job_id", "jobs", "id"],
  ["job_skills", "skill_id", "skills", "id"],
  ["matches", "user_id", "users", "id"],
  ["matches", "job_id", "jobs", "id"],
  ["applications", "user_id", "users", "id"],
  ["applications", "job_id", "jobs", "id"],
  ["learning_resources", "skill_id", "skills", "id"],
  ["opportunities", "user_id", "users", "id"],
];

function sourceOrder(table) {
  if (table === "matches") return "user_id,job_id";
  if (table === "user_skills") return "user_id,skill_id";
  if (table === "job_skills") return "job_id,skill_id";
  return "id";
}

async function ensureSourceSchema(db) {
  const { rows } = await db.query("SELECT to_regclass('public.users') AS table_name");
  if (!rows[0]?.table_name) {
    await db.exec(schemaSql);
    await db.exec(seedSql);
  }
  await db.exec(migrationOneSql);
  await db.exec(migrationTwoSql);
  await db.exec(extraJobsSql);
}

async function readSource(sourceDir) {
  validatePgliteDataDir(sourceDir);
  const lock = await acquirePgliteLock(sourceDir);
  const db = new PGlite(sourceDir);
  try {
    await db.waitReady;
    await ensureSourceSchema(db);
    const userCount = (await db.query("SELECT COUNT(*)::int AS count FROM users")).rows[0].count;
    if (!userCount) throw new Error("The PGlite source contains zero user accounts. Refusing to migrate an empty database.");

    const data = {};
    for (const [table] of tableSpecs) {
      const result = await db.query(`SELECT * FROM ${table} ORDER BY ${sourceOrder(table)}`);
      data[table] = result.rows;
    }
    return { data, userCount };
  } finally {
    await db.close();
    lock.release();
  }
}

async function ensureTargetSchema(pool) {
  const { rows } = await pool.query("SELECT to_regclass('public.users') AS table_name");
  if (!rows[0]?.table_name) await pool.query(schemaSql);
  await pool.query(migrationOneSql);
  await pool.query(migrationTwoSql);
}

async function ensureTargetEmpty(pool) {
  const tableNames = tableSpecs.map(([table]) => table);
  const counts = {};
  for (const table of tableNames) {
    const result = await pool.query(`SELECT COUNT(*)::int AS count FROM ${table}`);
    counts[table] = result.rows[0].count;
  }
  const nonEmpty = Object.entries(counts).filter(([, count]) => count > 0);
  if (nonEmpty.length) {
    throw new Error(`Target PostgreSQL database is not empty (${nonEmpty.map(([table]) => table).join(", ")}). Migration refused to overwrite existing records.`);
  }
}

async function copyRows(client, table, columns, rows) {
  for (const row of rows) {
    const values = columns.map((column) => row[column]);
    const placeholders = values.map((_, index) => `$${index + 1}`).join(",");
    await client.query(
      `INSERT INTO ${table}(${columns.join(",")}) VALUES(${placeholders})`,
      values
    );
  }
}

async function resetSequences(client) {
  for (const table of ["users", "resumes", "skills", "jobs", "applications", "learning_resources", "opportunities"]) {
    await client.query(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM ${table}`
    );
  }
}

function canonicalValue(value) {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).sort().map((key) => [key, canonicalValue(value[key])])
    );
  }
  return value;
}

function canonicalRows(rows) {
  return rows.map(canonicalValue);
}

function recordKey(table, row) {
  if (table === "matches") return `${row.user_id}:${row.job_id}`;
  if (table === "user_skills") return `${row.user_id}:${row.skill_id}`;
  if (table === "job_skills") return `${row.job_id}:${row.skill_id}`;
  return String(row.id);
}

function describeRecordDifferences(table, sourceRows, targetRows) {
  const sourceByKey = new Map(sourceRows.map((row) => [recordKey(table, row), row]));
  const targetByKey = new Map(targetRows.map((row) => [recordKey(table, row), row]));
  const missing = [...sourceByKey.keys()].filter((key) => !targetByKey.has(key));
  const extra = [...targetByKey.keys()].filter((key) => !sourceByKey.has(key));
  const mismatched = [...sourceByKey.keys()].filter((key) =>
    targetByKey.has(key) && JSON.stringify(sourceByKey.get(key)) !== JSON.stringify(targetByKey.get(key))
  );
  const details = [];
  if (missing.length) details.push(`missing IDs: ${missing.slice(0, 10).join(", ")}`);
  if (extra.length) details.push(`extra IDs: ${extra.slice(0, 10).join(", ")}`);
  if (mismatched.length) details.push(`mismatched IDs: ${mismatched.slice(0, 10).join(", ")}`);
  return details.join("; ");
}

async function verifyExactRecords(pool, sourceData) {
  const mismatches = [];
  for (const [table] of tableSpecs) {
    const result = await pool.query(`SELECT * FROM ${table} ORDER BY ${sourceOrder(table)}`);
    const sourceRows = canonicalRows(sourceData[table]);
    const targetRows = canonicalRows(result.rows);
    if (JSON.stringify(sourceRows) !== JSON.stringify(targetRows)) {
      mismatches.push(
        `${table}: source ${sourceRows.length}, target ${targetRows.length}; ` +
        describeRecordDifferences(table, sourceRows, targetRows)
      );
    }
  }
  if (mismatches.length) {
    throw new Error(`PostgreSQL exact-record verification failed:\n${mismatches.join("\n")}`);
  }
}

async function verifyPasswordHashes(pool, sourceData) {
  const sourceHashes = new Map(sourceData.users.map((user) => [user.id, user.password_hash]));
  const { rows } = await pool.query("SELECT id,password_hash FROM users ORDER BY id");
  const mismatches = rows.filter((row) => sourceHashes.get(row.id) !== row.password_hash);
  if (mismatches.length) {
    throw new Error(`Password hash verification failed for user IDs: ${mismatches.map((row) => row.id).join(", ")}`);
  }
  if (rows.length !== sourceHashes.size) {
    throw new Error(`Password hash verification failed: source ${sourceHashes.size}, target ${rows.length}`);
  }
}

async function verifyForeignKeys(pool) {
  const mismatches = [];
  for (const [table, column, parentTable, parentColumn] of foreignKeyChecks) {
    const result = await pool.query(
      `SELECT COUNT(*)::int AS count FROM ${table} t
       LEFT JOIN ${parentTable} p ON p.${parentColumn}=t.${column}
       WHERE t.${column} IS NOT NULL AND p.${parentColumn} IS NULL`
    );
    if (result.rows[0].count) {
      mismatches.push(`${table}.${column} -> ${parentTable}.${parentColumn}: ${result.rows[0].count} orphan(s)`);
    }
  }
  if (mismatches.length) {
    throw new Error(`PostgreSQL foreign-key verification failed:\n${mismatches.join("\n")}`);
  }
}

async function verifyConstraintsAndIndexes(pool) {
  const constraintResult = await pool.query(
    `SELECT c.relname AS table_name, con.contype
     FROM pg_constraint con
     JOIN pg_class c ON c.oid=con.conrelid
     JOIN pg_namespace n ON n.oid=c.relnamespace
     WHERE n.nspname='public'`
  );
  const constraintCounts = {};
  for (const row of constraintResult.rows) {
    const key = `${row.table_name}:${row.contype}`;
    constraintCounts[key] = (constraintCounts[key] || 0) + 1;
  }
  const missingConstraints = [];
  for (const [table, expected] of Object.entries(expectedConstraintTypes)) {
    for (const [type, count] of Object.entries(expected)) {
      const actual = constraintCounts[`${table}:${type}`] || 0;
      if (actual < count) missingConstraints.push(`${table}: ${type} expected ${count}, found ${actual}`);
    }
  }

  const indexResult = await pool.query(
    `SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public'`
  );
  const indexes = new Map(indexResult.rows.map((row) => [row.indexname, row.indexdef]));
  const missingIndexes = [];
  for (const [name, table, columns, unique] of expectedIndexes) {
    const definition = indexes.get(name);
    if (!definition) {
      missingIndexes.push(`Missing index: ${name}`);
      continue;
    }
    if (!definition.includes(`ON public.${table} `) ||
        !definition.includes(columns) ||
        (unique && !definition.startsWith("CREATE UNIQUE INDEX"))) {
      missingIndexes.push(`Incorrect index definition: ${name}`);
    }
  }
  if (missingConstraints.length || missingIndexes.length) {
    throw new Error(
      `PostgreSQL schema verification failed:\n` +
      `${missingConstraints.join("\n")}\n` +
      `${missingIndexes.map((name) => `Missing index: ${name}`).join("\n")}`
    );
  }
}

async function verifyTarget(pool, sourceData) {
  await verifyExactRecords(pool, sourceData);
  await verifyPasswordHashes(pool, sourceData);
  await verifyForeignKeys(pool);
  await verifyConstraintsAndIndexes(pool);
}

async function main() {
  if (args.confirm !== "MIGRATE") {
    throw new Error("Migration requires --confirm=MIGRATE.");
  }
  if (!args.source) throw new Error("Specify --source=<separate-PGlite-copy>.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for the PostgreSQL target.");

  const sourceDir = path.resolve(projectRoot, args.source);
  if (sourceDir === originalDataDir) {
    throw new Error("Migration refused: the source is the original pglite-live directory. Create and verify a separate copy first.");
  }

  const { data: sourceData, userCount } = await readSource(sourceDir);
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 2500,
    max: Number(process.env.POSTGRES_POOL_MAX || 10),
  });

  let client;
  try {
    await pool.query("SELECT 1");
    await ensureTargetSchema(pool);
    await ensureTargetEmpty(pool);
    client = await pool.connect();
    await client.query("BEGIN");
    for (const [table, columns] of tableSpecs) {
      await copyRows(client, table, columns, sourceData[table]);
    }
    await client.query(migrationOneSql);
    await client.query(migrationTwoSql);
    await client.query(extraJobsSql);
    await resetSequences(client);
    await client.query("COMMIT");
    await verifyTarget(pool, sourceData);
    console.log(`Migration verified: ${userCount} user accounts preserved.`);
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Preserve the original migration error.
      }
    }
    throw error;
  } finally {
    client?.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`PostgreSQL migration failed: ${error.message}`);
  process.exitCode = 1;
});
