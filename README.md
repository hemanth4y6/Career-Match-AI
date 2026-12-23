# CareerMatch AI

CareerMatch AI helps students compare a resume with career paths, see a role-fit score and matching or missing skills, and plan what to learn next. It is a career-fit tool, not a job board.

**Stack:** React, TypeScript, React Router, Tailwind, Express, PostgreSQL/PGlite, FastAPI, Sentence Transformers.

The app centers on Career Match, where a user selects a career role and reviews the resume-fit score, matched skills, and skill gaps. Role profiles are comparison examples, not live vacancies. The optional Opportunity Tracker is manual: users enter their own targets, source links, statuses, notes, and follow-up dates.

## Run locally

The backend uses embedded PGlite by default. Set `DB_MODE=postgres` to use PostgreSQL. The backend never silently switches database engines.

Open three terminals in the project root.

### Windows (PowerShell)

```powershell
# Optional: use PostgreSQL instead of embedded PGlite
docker compose up -d

# Terminal 1 — AI service
cd ai-service
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload

# Terminal 2 — API
cd backend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev

# Terminal 3 — frontend
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The first semantic match may download the `all-MiniLM-L6-v2` model. If the model package or download is unavailable, matching falls back to local TF-IDF similarity. Scanned pages are read locally, including in PDFs that also contain selectable text. The parser uses Tesseract when installed. On Windows it can also use the built-in OCR language pack through Windows PowerShell. Check the extracted text and skills before saving, especially for blurry scans or unusual layouts.

## Database modes and startup safety

`backend/.env.example` documents the available settings:

- `DB_MODE=pglite` uses `PGLITE_DATA_DIR`, defaulting to `backend/data/pglite-live`.
- `DB_MODE=postgres` requires `DATABASE_URL`.
- `PORT` defaults to `4000`.
- `POSTGRES_POOL_MAX` and `POSTGRES_IDLE_TIMEOUT_MS` configure the PostgreSQL pool.

The backend checks the port before opening a database. A PGlite lock directory prevents two processes from opening the same database. A duplicate backend exits with a clear error. Normal SIGINT/SIGTERM shutdown closes the database and releases the lock. After an unexpected termination, the next startup detects and removes only a stale lock.

Never run two backend processes against the same PGlite directory.

To start the backend:

```powershell
cd backend
npm run dev:once
```

Press Ctrl+C in the backend terminal to stop it gracefully. On Windows, `process.kill(..., "SIGTERM")` is forceful and does not run Node's SIGTERM handler; use Ctrl+C instead. On POSIX systems, SIGTERM is handled by the backend.

## Database commands

```powershell
cd backend
npm run db:status
npm run db:backup
npm run db:restore -- --backup=pglite-live-....tar --target=backend/data/pglite-live-restored-... --confirm=RESTORE
npm run db:backup:postgres
npm run db:restore:postgres -- --backup=postgres-...dump --target-db=careermatch_restore --confirm=RESTORE
npm run db:migrate-to-postgres -- --source=backend/data/pglite-live-recovery-20261220 --confirm=MIGRATE
```

PGlite backup uses PGlite's supported `dumpDataDir("none")` export and verifies the resulting `.tar` by loading it into a separate temporary database. Restore creates a separate restored directory and never overwrites `pglite-live`. Set `PGLITE_DATA_DIR` to the reported restored directory before starting the backend.

PostgreSQL backup uses `pg_dump` custom format and verifies it with `pg_restore --list`. PostgreSQL restore creates a new database and never overwrites an existing database.

For recovery details and PostgreSQL migration, see [database/POSTGRESQL_MIGRATION.md](database/POSTGRESQL_MIGRATION.md).

### macOS / Linux

```bash
# Optional: use PostgreSQL instead of embedded PGlite
docker compose up -d

# Terminal 1 — AI service
cd ai-service && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && uvicorn main:app --reload

# Terminal 2 — API
cd backend && cp .env.example .env && npm install && npm run dev

# Terminal 3 — frontend
cd frontend && npm install && npm run dev
```

## Matching and explanations

The score is a proposed starting formula, not a validated prediction:

`final = 0.70 × skill fit + 0.20 × resume/job similarity + 0.10 × experience fit`

Required skills use their listed weights. Preferred skills contribute half their weight and are shown separately. Results include the score components, matched and missing required skills, preferred skills, and short explanations. Experience relevance is a simple heuristic. Similarity uses Sentence Transformers when the model is available and TF-IDF as the offline fallback.

Skill gaps are ranked by their weighted demand across recommended roles. Curated documentation and course links are shown for common skills; progress checkmarks are saved in the current browser.

## API

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Create account or sign in |
| POST | `/api/resume/preview` | Parse and preview a resume before saving |
| POST, GET | `/api/resume`, `/api/resume/current`, `/api/resume/skills` | Save and view the active resume |
| GET | `/api/profile` | View profile |
| PATCH | `/api/profile` | Update profile fields |
| GET | `/api/career-roles/matches` | Compare resume skills with career role profiles and return scores and explanations |
| GET | `/api/career-roles/skill-gaps` | Rank skills to build and return learning resources |
| GET, POST, PATCH, DELETE | `/api/opportunities` | Manually track personal career targets and opportunities |

## Security and configuration

Copy `backend/.env.example` to `backend/.env`. Set `FRONTEND_ORIGIN` to the comma-separated frontend origins you use. Production deployments must set a random `JWT_SECRET` of at least 32 characters and configure the API, AI-service, and database URLs. Do not commit `.env` files.

The API uses Helmet, origin-restricted CORS, and request limits. Resume uploads are limited to 5 MB and checked by file type and content signature. Passwords must be at least 8 characters and contain a letter and a number.

## Checks

```powershell
cd frontend
npm run build

cd ..\backend
npm audit --omit=dev

cd ..\ai-service
.venv\Scripts\python.exe -m pytest
```

## Next steps

Before presenting this as a finished production service, add API and browser integration tests, allow users to delete their accounts and resume data, evaluate the scoring formula against representative resumes, and configure a production deployment. Career-role profiles are comparison examples and are not live vacancies. The opportunity tracker requires users to enter roles and links manually; importing external opportunities can be added later.

## Windows local development

From the project root, run `start-dev.bat`. It checks the three ports and required dependencies, then opens a separate terminal for the frontend (5173), API (4000), and AI service (8000), and polls their health endpoints. Use `stop-dev.bat` to stop only the terminal process trees recorded by this launcher.

The Windows launcher opens the existing database in `PGLITE_DATA_DIR` from `backend/.env`. Relative paths are resolved from the project root. If your data is outside the project, use its full path. The launcher refuses to create or replace a missing database. For a new installation, complete the manual setup above first. For an existing installation, confirm the path with `npm run db:status` in `backend` before starting.

Run `node scripts/check-dev.mjs` to check the frontend, API database connection, Vite proxy and AI service. The semantic model loads on the first match. The launcher keeps its logs and process records in `%LOCALAPPDATA%\CareerMatchAI\careermatch-ai\launcher`.
