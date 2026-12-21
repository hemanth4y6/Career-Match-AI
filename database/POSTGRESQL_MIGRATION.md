# PGlite to PostgreSQL migration plan

PostgreSQL is the recommended database for this application because it supports concurrent backend instances, connection pooling, transactions, operational backups, and production recovery.

## Existing schema

The application schema contains:

- `users`, `resumes`, `skills`, `user_skills`
- `jobs`, `job_skills`, `matches`, `applications`
- `learning_resources`, `opportunities`

The schema and migrations preserve relationships, foreign keys, unique constraints, indexes, and serial identifiers. `database/schema.sql` creates the base schema. `database/migrations/001_portfolio_features.sql` adds portfolio fields and resources. `database/migrations/002_manual_opportunities.sql` creates manual opportunity records and migrates legacy applications.

## Safe migration sequence

1. Stop every backend process.
2. Create a separate PGlite copy. Never migrate from `backend/data/pglite-live` directly.
3. Verify the copy by opening it with PGlite and querying `users`.
4. Create a new, empty PostgreSQL database. Do not point the migration at a database containing existing users.
5. Run `npm run db:migrate-to-postgres -- --source=<copy> --confirm=MIGRATE`.
6. The script verifies that the source contains users, copies tables in dependency order, preserves password hashes and identifiers, resets serial sequences, applies migrations, and verifies row counts.
7. Keep the PGlite copy unchanged until PostgreSQL has been verified.
8. Set `DB_MODE=postgres` and `DATABASE_URL=<target>` in `backend/.env`.
9. Start the backend and verify registration, login, profile, resume, opportunities, and saved application records.

The migration script refuses:

- The original `pglite-live` directory as its source.
- A source containing zero users.
- A PostgreSQL target containing any application data.
- Missing `DATABASE_URL`.

## PostgreSQL local setup

From the project root:

```powershell
Copy-Item .env.example .env
docker compose up -d
docker compose ps
```

Set `DB_MODE=postgres` and `DATABASE_URL=postgres://careermatch:<password>@localhost:5432/careermatch` in `backend/.env`.

The Docker Compose database has a health check and a persistent named volume. The application uses `pg.Pool` and does not silently fall back to PGlite when PostgreSQL is unavailable.

## Data recovery limitation

If the original PGlite directory is inaccessible, do not overwrite it. Keep `pglite-live-recovery-20261220` or another verified copy and investigate PGlite recovery against that copy only. The current clean backup contains zero users and cannot restore old credentials.
