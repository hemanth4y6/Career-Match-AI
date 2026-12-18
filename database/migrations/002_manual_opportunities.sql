CREATE TABLE IF NOT EXISTS opportunities (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_title VARCHAR(160) NOT NULL,
  company VARCHAR(160),
  source_url TEXT,
  status VARCHAR(24) NOT NULL DEFAULT 'considering' CHECK (status IN ('considering','planning','applied','interviewing','offer','closed')),
  notes TEXT NOT NULL DEFAULT '',
  follow_up_at DATE,
  legacy_application_id INT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_opportunities_user_created ON opportunities(user_id,created_at DESC);

INSERT INTO opportunities(user_id,role_title,company,source_url,status,notes,follow_up_at,legacy_application_id,created_at)
SELECT a.user_id,j.title,NULLIF(j.company,''),NULLIF(j.application_url,''),
       CASE a.status WHEN 'saved' THEN 'considering' WHEN 'interview' THEN 'interviewing' WHEN 'rejected' THEN 'closed' ELSE a.status END,
       COALESCE(a.notes,''),a.interview_at::date,a.id,a.created_at
FROM applications a JOIN jobs j ON j.id=a.job_id
WHERE NOT EXISTS (SELECT 1 FROM opportunities o WHERE o.legacy_application_id=a.id);
