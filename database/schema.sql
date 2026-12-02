CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin')),
  headline VARCHAR(160),
  profile_location VARCHAR(120),
  graduation_year INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE resumes (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename VARCHAR(255) NOT NULL,
  raw_text TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT now(),
  parsed_profile JSONB NOT NULL DEFAULT '{}',
  mime_type VARCHAR(120),
  file_size INT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE skills (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) UNIQUE NOT NULL,
  category VARCHAR(50)
);

CREATE TABLE user_skills (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  skill_id INT REFERENCES skills(id) ON DELETE CASCADE,
  resume_id INT REFERENCES resumes(id) ON DELETE CASCADE,
  proficiency INT NOT NULL DEFAULT 3 CHECK (proficiency BETWEEN 1 AND 5),
  source VARCHAR(30) NOT NULL DEFAULT 'resume',
  PRIMARY KEY (user_id, skill_id)
);

CREATE TABLE jobs (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  company VARCHAR(120) NOT NULL,
  location VARCHAR(120),
  description TEXT NOT NULL,
  job_type VARCHAR(40) NOT NULL DEFAULT 'Internship',
  experience_level VARCHAR(40) NOT NULL DEFAULT 'Entry-level',
  category VARCHAR(80) NOT NULL DEFAULT 'Technology',
  salary_min INT,
  salary_max INT,
  application_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- weight: 1 = nice to have, 2 = important, 3 = core requirement
CREATE TABLE job_skills (
  job_id INT REFERENCES jobs(id) ON DELETE CASCADE,
  skill_id INT REFERENCES skills(id) ON DELETE CASCADE,
  weight INT NOT NULL DEFAULT 2 CHECK (weight BETWEEN 1 AND 3),
  required BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (job_id, skill_id)
);

CREATE TABLE matches (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  job_id INT REFERENCES jobs(id) ON DELETE CASCADE,
  score NUMERIC(5,2) NOT NULL,
  similarity NUMERIC(5,4),
  score_components JSONB NOT NULL DEFAULT '{}',
  explanation JSONB NOT NULL DEFAULT '[]',
  computed_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, job_id)
);

CREATE TABLE applications (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'saved'
    CHECK (status IN ('saved','applied','interview','offer','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  applied_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  interview_at TIMESTAMPTZ,
  UNIQUE (user_id, job_id)
);

CREATE INDEX idx_job_skills_job ON job_skills(job_id);
CREATE INDEX idx_user_skills_user ON user_skills(user_id);
CREATE INDEX idx_jobs_active_category_location ON jobs(is_active, category, location);
CREATE INDEX idx_applications_user_created ON applications(user_id, created_at DESC);

CREATE TABLE learning_resources (
  id SERIAL PRIMARY KEY,
  skill_id INT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  url TEXT NOT NULL,
  resource_type VARCHAR(40) NOT NULL DEFAULT 'Documentation',
  is_free BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_learning_resources_skill ON learning_resources(skill_id);
CREATE UNIQUE INDEX idx_learning_resources_skill_title ON learning_resources(skill_id,title);

