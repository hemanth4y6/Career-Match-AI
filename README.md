# CareerMatch AI — Resume-to-Career Matching and Planning

CareerMatch AI helps students and early-career job seekers find roles that fit their skills, understand why each role is recommended, and decide what to learn next. It combines resume parsing, explainable job matching, skill-gap guidance, and application tracking in one web app.

The project includes a local sample job board so the complete experience can be explored without an external job-data account. Its sample descriptions are for development and are not live vacancies.

## Features

### Explainable job recommendations

- Compare a resume with entry-level roles using skills, resume/job similarity, and a simple experience-fit heuristic.
- Show match scores with their components, matched and missing required skills, preferred skills, and short explanations.
- Browse and filter sample roles by keyword, skill, location, category, job type, and experience level.

### Resume studio

- Preview a parsed resume before saving it to a profile.
- Extract text and skill suggestions from PDF, DOCX, and TXT files.
- Keep extracted profile details editable; scanned-PDF OCR is optional.

### Skill gaps and learning plan

- Rank skill gaps by their weighted demand across recommended roles.
- Offer curated documentation and course links for common skills.
- Save learning progress in the current browser.

### Applications and profile

- Create an account and maintain a candidate profile.
- Save interesting roles and track application status, notes, and interview dates.
- Review a dashboard with recommendations, applications, and learning priorities.

## Tech Stack

- **Frontend:** React, TypeScript, React Router, Vite, and Tailwind CSS
- **API:** Node.js, Express, JWT authentication, and PostgreSQL client
- **AI service:** Python, FastAPI, Sentence Transformers, and local TF-IDF fallback
- **Database:** PostgreSQL or embedded PGlite, with SQL schema, seed data, and versioned migrations
- **Resume parsing:** PyMuPDF, python-docx, and optional Tesseract OCR

## Project Structure

```text
Career-Match-AI/
├── ai-service/
│   ├── app/                 # Resume parsing, skill extraction, and matching logic
│   ├── tests/               # AI-service unit tests
│   ├── main.py              # FastAPI application
│   └── requirements.txt
├── backend/
│   ├── src/
│   │   ├── routes/          # Auth, resume, jobs, profile, and applications APIs
│   │   ├── ai.js
│   │   ├── auth.js
│   │   ├── db.js
│   │   └── index.js
│   └── .env.example         # Local API configuration template
├── database/
│   ├── migrations/          # Versioned database upgrades
│   ├── schema.sql
│   ├── seed.sql
│   └── seed_more_jobs.sql
├── frontend/
│   └── src/                 # React application and API client
├── docker-compose.yml       # Optional local PostgreSQL service
└── README.md
```

## How It Works

1. A user creates a profile and previews a resume upload.
2. The AI service extracts resume text, profile suggestions, and skills.
3. The API compares those skills and the resume text with the sample job catalogue.
4. Recommendations show a weighted skill score, text similarity, experience fit, and explanations.
5. Skill gaps are ranked and connected to learning resources.
6. Users save roles and track application progress in their dashboard.

## Run Locally

### Prerequisites

- Node.js and npm
- Python 3.10 or newer
- Docker only if you want PostgreSQL; the API can fall back to embedded PGlite
- Tesseract only if you want OCR for scanned PDF resumes

Clone the repository and open three terminals in the project root:

```bash
git clone https://github.com/hemanth4y6/Career-Match-AI.git
cd Career-Match-AI
```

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
Copy-Item .env.example .env
npm install
npm run dev

# Terminal 3 — frontend
cd frontend
npm install
npm run dev
```

### macOS / Linux

```bash
# Optional: use PostgreSQL instead of embedded PGlite
docker compose up -d

# Terminal 1 — AI service
cd ai-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload

# Terminal 2 — API
cd backend
cp .env.example .env
npm install
npm run dev

# Terminal 3 — frontend
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The frontend sends API requests through its Vite proxy to port 4000. The API listens on port 4000, and the AI service listens on port 8000.

The first semantic match may download the `all-MiniLM-L6-v2` model. If the model package or download is unavailable, matching falls back to local TF-IDF similarity. OCR for scanned PDFs is optional and also requires the Tesseract executable.

## Matching and Explanations

The current score is a proposed starting formula, not a validated prediction:

```text
final = 0.70 × skill fit + 0.20 × resume/job similarity + 0.10 × experience fit
```

Required skills use their listed weights. Preferred skills contribute half their weight. Similarity uses Sentence Transformers when the model is available and TF-IDF as a fallback. Experience relevance is a simple heuristic. Results include the score components, matched and missing skills, and short explanations.

## API

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Create an account or sign in |
| POST | `/api/resume/preview` | Parse and preview a resume before saving |
| POST, GET | `/api/resume`, `/api/resume/current`, `/api/resume/skills` | Save and view the active resume |
| GET, PATCH | `/api/profile` | View or update profile fields |
| GET | `/api/jobs` | Search and filter jobs |
| GET | `/api/jobs/options`, `/api/jobs/:id` | Filter choices and job details |
| GET | `/api/jobs/recommendations`, `/api/jobs/skill-gap` | Personalized matches and learning priorities |
| GET, POST, PATCH | `/api/applications` | Save roles and track status, notes, and interview dates |

## Security and Configuration

Copy `backend/.env.example` to `backend/.env` and adjust the values for your setup. Set `FRONTEND_ORIGIN` to the comma-separated frontend origins you use. Production deployments must use a random `JWT_SECRET` of at least 32 characters and configure the API, AI-service, and database URLs. Never commit `.env` files.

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

## Use Cases

- Exploring entry-level roles against a resume
- Understanding which skills strengthen a candidate's fit
- Planning learning priorities around a set of target roles
- Demonstrating explainable matching in a career-services or portfolio project
- Tracking applications during a job search

## Limitations and Future Work

The job descriptions are sample data, not live vacancies. Match scores are heuristic guidance and have not been validated as hiring predictions. Before using this as a production service, add API and browser integration tests, account and resume deletion, evaluate the scoring formula against representative resumes, and configure a production deployment.
