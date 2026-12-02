ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'student';
ALTER TABLE users ADD COLUMN IF NOT EXISTS headline VARCHAR(160);
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_location VARCHAR(120);
ALTER TABLE users ADD COLUMN IF NOT EXISTS graduation_year INT;

ALTER TABLE resumes ADD COLUMN IF NOT EXISTS parsed_profile JSONB NOT NULL DEFAULT '{}';
ALTER TABLE resumes ADD COLUMN IF NOT EXISTS mime_type VARCHAR(120);
ALTER TABLE resumes ADD COLUMN IF NOT EXISTS file_size INT;
ALTER TABLE resumes ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE user_skills ADD COLUMN IF NOT EXISTS proficiency INT NOT NULL DEFAULT 3;
ALTER TABLE user_skills ADD COLUMN IF NOT EXISTS source VARCHAR(30) NOT NULL DEFAULT 'resume';

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS job_type VARCHAR(40) NOT NULL DEFAULT 'Internship';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_level VARCHAR(40) NOT NULL DEFAULT 'Entry-level';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS category VARCHAR(80) NOT NULL DEFAULT 'Technology';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_min INT;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary_max INT;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS application_url TEXT;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE job_skills ADD COLUMN IF NOT EXISTS required BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS score_components JSONB NOT NULL DEFAULT '{}';
ALTER TABLE matches ADD COLUMN IF NOT EXISTS explanation JSONB NOT NULL DEFAULT '[]';

ALTER TABLE applications ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE applications ALTER COLUMN applied_at DROP NOT NULL;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT '';
ALTER TABLE applications ADD COLUMN IF NOT EXISTS interview_at TIMESTAMPTZ;
UPDATE applications SET applied_at = NULL WHERE status = 'saved';
UPDATE job_skills SET required=FALSE WHERE weight=1;
UPDATE jobs SET category=CASE
  WHEN title ILIKE '%AI/%' OR title ILIKE '%machine learning%' THEN 'AI and Machine Learning'
  WHEN title ILIKE '%frontend%' THEN 'Frontend'
  WHEN title ILIKE '%full stack%' THEN 'Full Stack'
  WHEN title ILIKE '%data analyst%' THEN 'Data and Analytics'
  ELSE 'Software Engineering' END,
  job_type=CASE WHEN title ILIKE '%intern%' THEN 'Internship' ELSE job_type END,
  experience_level=CASE WHEN title ILIKE '%intern%' THEN 'Internship' ELSE 'Entry-level' END;
UPDATE jobs SET category=CASE title
  WHEN 'Junior Backend Engineer' THEN 'Backend'
  WHEN 'Data Engineer Intern' THEN 'Data Engineering'
  WHEN 'Cloud Support Associate' THEN 'Cloud and DevOps'
  WHEN 'Product Analytics Intern' THEN 'Data and Analytics'
  WHEN 'Machine Learning Intern' THEN 'AI and Machine Learning'
  WHEN 'QA Automation Trainee' THEN 'Quality Engineering'
  WHEN 'DevOps Trainee' THEN 'Cloud and DevOps'
  WHEN 'Mobile Developer Intern' THEN 'Mobile Development'
  WHEN 'Full Stack Developer Trainee' THEN 'Full Stack'
  WHEN 'Security Operations Analyst Intern' THEN 'Cybersecurity'
  ELSE category END,
  job_type=CASE WHEN title IN ('Junior Backend Engineer','Cloud Support Associate','DevOps Trainee','Full Stack Developer Trainee','QA Automation Trainee') THEN 'Full-time' ELSE 'Internship' END,
  experience_level=CASE WHEN title LIKE '%Intern%' THEN 'Internship' ELSE 'Entry-level' END
WHERE title IN ('Junior Backend Engineer','Data Engineer Intern','Cloud Support Associate','Product Analytics Intern',
  'Machine Learning Intern','QA Automation Trainee','DevOps Trainee','Mobile Developer Intern',
  'Full Stack Developer Trainee','Security Operations Analyst Intern');

CREATE INDEX IF NOT EXISTS idx_jobs_active_category_location ON jobs(is_active, category, location);
CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_title_company_unique ON jobs(title, company);
CREATE INDEX IF NOT EXISTS idx_applications_user_created ON applications(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS learning_resources (
  id SERIAL PRIMARY KEY,
  skill_id INT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  url TEXT NOT NULL,
  resource_type VARCHAR(40) NOT NULL DEFAULT 'Documentation',
  is_free BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_learning_resources_skill ON learning_resources(skill_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_resources_skill_title ON learning_resources(skill_id,title);

INSERT INTO skills(name, category) VALUES
 ('MySQL','Database'),('SQLite','Database'),('Keras','AI/ML'),('Azure','Cloud'),
 ('Google Cloud','Cloud'),('Kubernetes','DevOps'),('Terraform','DevOps'),('CI/CD','DevOps'),
 ('Apache Spark','Data Engineering'),('Apache Kafka','Data Engineering'),('Airflow','Data Engineering'),
 ('Snowflake','Data Engineering'),('Power BI','Analytics'),('Tableau','Analytics'),
 ('FastAPI','Backend'),('Django','Backend'),('Flask','Backend'),('Vue.js','Frontend'),
 ('Angular','Frontend'),('Next.js','Frontend'),('GraphQL','Backend'),('Redis','Database'),
 ('C++','Language'),('C#','Language'),('Go','Language'),('Rust','Language'),('Swift','Language'),
 ('Kotlin','Language'),('R','Language'),('Communication','Soft Skills'),('Leadership','Soft Skills'),
 ('Teamwork','Soft Skills'),('Problem Solving','Soft Skills')
ON CONFLICT (name) DO NOTHING;

INSERT INTO learning_resources(skill_id,title,url,resource_type)
SELECT id, CASE name
 WHEN 'Python' THEN 'Python Tutorial'
 WHEN 'JavaScript' THEN 'JavaScript Guide'
 WHEN 'React' THEN 'React Learn'
 WHEN 'SQL' THEN 'SQLBolt Interactive Lessons'
 WHEN 'PostgreSQL' THEN 'PostgreSQL Tutorial'
 WHEN 'Docker' THEN 'Docker Get Started'
 WHEN 'Machine Learning' THEN 'Google Machine Learning Crash Course'
 WHEN 'TensorFlow' THEN 'TensorFlow Tutorials'
 WHEN 'Scikit-learn' THEN 'Scikit-learn User Guide'
 WHEN 'AWS' THEN 'AWS Skill Builder'
 WHEN 'Kubernetes' THEN 'Kubernetes Basics'
 WHEN 'Git' THEN 'Git Book'
 ELSE name || ' Official Learning Resources' END,
 CASE name
 WHEN 'Python' THEN 'https://docs.python.org/3/tutorial/'
 WHEN 'JavaScript' THEN 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'
 WHEN 'React' THEN 'https://react.dev/learn'
 WHEN 'SQL' THEN 'https://sqlbolt.com/'
 WHEN 'PostgreSQL' THEN 'https://www.postgresql.org/docs/current/tutorial.html'
 WHEN 'Docker' THEN 'https://docs.docker.com/get-started/'
 WHEN 'Machine Learning' THEN 'https://developers.google.com/machine-learning/crash-course'
 WHEN 'TensorFlow' THEN 'https://www.tensorflow.org/tutorials'
 WHEN 'Scikit-learn' THEN 'https://scikit-learn.org/stable/user_guide.html'
 WHEN 'AWS' THEN 'https://skillbuilder.aws/'
 WHEN 'Kubernetes' THEN 'https://kubernetes.io/docs/tutorials/'
 WHEN 'Git' THEN 'https://git-scm.com/book/en/v2'
 ELSE 'https://www.google.com/search?q=' || replace(name, ' ', '+') || '+official+documentation' END,
 CASE WHEN name IN ('SQL','Machine Learning','AWS') THEN 'Course' ELSE 'Documentation' END
FROM skills
WHERE name IN ('Python','JavaScript','React','SQL','PostgreSQL','Docker','Machine Learning','TensorFlow','Scikit-learn','AWS','Kubernetes','Git')
ON CONFLICT DO NOTHING;

INSERT INTO learning_resources(skill_id,title,url,resource_type)
SELECT s.id,r.title,r.url,r.kind FROM (VALUES
 ('Java','Java Tutorials','https://dev.java/learn/','Documentation'),
 ('TypeScript','TypeScript Handbook','https://www.typescriptlang.org/docs/handbook/intro.html','Documentation'),
 ('Node.js','Node.js Learn','https://nodejs.org/en/learn','Documentation'),
 ('Express','Express Getting Started','https://expressjs.com/en/starter/installing.html','Documentation'),
 ('HTML','MDN HTML Learning Area','https://developer.mozilla.org/en-US/docs/Learn/HTML','Documentation'),
 ('CSS','MDN CSS Learning Area','https://developer.mozilla.org/en-US/docs/Learn/CSS','Documentation'),
 ('MongoDB','MongoDB University','https://learn.mongodb.com/','Course'),
 ('MySQL','MySQL Tutorial','https://dev.mysql.com/doc/mysql-tutorial-excerpt/8.0/en/','Documentation'),
 ('SQLite','SQLite Tutorial','https://www.sqlitetutorial.net/','Course'),
 ('Azure','Microsoft Learn: Azure','https://learn.microsoft.com/en-us/training/azure/','Course'),
 ('Google Cloud','Google Cloud Skills Boost','https://www.cloudskillsboost.google/','Course'),
 ('Terraform','HashiCorp Developer: Terraform','https://developer.hashicorp.com/terraform/tutorials','Documentation'),
 ('CI/CD','GitHub Actions Quickstart','https://docs.github.com/en/actions/writing-workflows/quickstart','Documentation'),
 ('Apache Spark','Apache Spark Quick Start','https://spark.apache.org/docs/latest/quick-start.html','Documentation'),
 ('Apache Kafka','Apache Kafka Quickstart','https://kafka.apache.org/quickstart','Documentation'),
 ('Airflow','Airflow Tutorial','https://airflow.apache.org/docs/apache-airflow/stable/tutorial/','Documentation'),
 ('Snowflake','Snowflake Hands-on Essentials','https://learn.snowflake.com/','Course'),
 ('Pandas','Pandas Getting Started','https://pandas.pydata.org/docs/getting_started/intro_tutorials/','Documentation'),
 ('NumPy','NumPy Learn','https://numpy.org/learn/','Documentation'),
 ('PyTorch','PyTorch Tutorials','https://pytorch.org/tutorials/','Documentation'),
 ('Keras','Keras Guides','https://keras.io/guides/','Documentation'),
 ('NLP','Hugging Face NLP Course','https://huggingface.co/learn/nlp-course/','Course'),
 ('FastAPI','FastAPI Tutorial','https://fastapi.tiangolo.com/tutorial/','Documentation'),
 ('Django','Django Getting Started','https://docs.djangoproject.com/en/stable/intro/','Documentation'),
 ('Flask','Flask Tutorial','https://flask.palletsprojects.com/en/stable/tutorial/','Documentation'),
 ('Vue.js','Vue Guide','https://vuejs.org/guide/introduction.html','Documentation'),
 ('Angular','Angular Tutorial','https://angular.dev/tutorials/learn-angular','Course'),
 ('Next.js','Next.js Learn','https://nextjs.org/learn','Course'),
 ('GraphQL','How to GraphQL','https://www.howtographql.com/','Course'),
 ('Redis','Redis University','https://university.redis.io/','Course'),
 ('C++','Learn C++','https://www.learncpp.com/','Course'),
 ('C#','Microsoft Learn: C#','https://learn.microsoft.com/en-us/dotnet/csharp/','Documentation'),
 ('Go','A Tour of Go','https://go.dev/tour/','Course'),
 ('Rust','The Rust Book','https://doc.rust-lang.org/book/','Course'),
 ('Swift','Swift Getting Started','https://www.swift.org/getting-started/','Documentation'),
 ('Kotlin','Kotlin Get Started','https://kotlinlang.org/docs/getting-started.html','Documentation'),
 ('R','R for Data Science','https://r4ds.hadley.nz/','Course'),
 ('Power BI','Microsoft Learn: Power BI','https://learn.microsoft.com/en-us/training/powerplatform/power-bi/','Course'),
 ('Tableau','Tableau Free Training Videos','https://www.tableau.com/learn/training','Course'),
 ('Leadership','Harvard ManageMentor: Leadership','https://pll.harvard.edu/subject/leadership','Course'),
 ('Communication','Purdue OWL: Professional Writing','https://owl.purdue.edu/owl/subject_specific_writing/professional_technical_writing/index.html','Guide'),
 ('Teamwork','Atlassian Team Playbook','https://www.atlassian.com/team-playbook','Guide'),
 ('Problem Solving','MIT OpenCourseWare: Problem Solving','https://ocw.mit.edu/','Course')
) AS r(skill,title,url,kind)
JOIN skills s ON s.name=r.skill
ON CONFLICT DO NOTHING;

