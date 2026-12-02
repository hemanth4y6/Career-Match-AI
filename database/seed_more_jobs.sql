INSERT INTO jobs(title,company,location,description,job_type,experience_level,category) VALUES
 ('Junior Backend Engineer','Northstar Systems','Remote','Build APIs with Python, FastAPI, PostgreSQL and Redis. Work with Docker and Git. Entry-level applicants welcome.','Full-time','Entry-level','Backend'),
 ('Data Engineer Intern','Lakehouse Labs','Bengaluru','Create data pipelines with Python, SQL, Apache Spark, Kafka and Airflow. Familiarity with AWS is preferred.','Internship','Internship','Data Engineering'),
 ('Cloud Support Associate','Cloudsmith India','Hyderabad','Support cloud workloads on AWS and Azure. Use Linux, Docker and Kubernetes to diagnose deployment issues.','Full-time','Entry-level','Cloud and DevOps'),
 ('Product Analytics Intern','Signal & Co.','Remote','Use SQL, Python, Tableau and Power BI to explore product usage, build dashboards and communicate findings.','Internship','Internship','Data and Analytics'),
 ('Machine Learning Intern','Pattern Works','Pune','Prototype recommendation models using Python, scikit-learn, PyTorch and Pandas. TensorFlow is a preferred skill.','Internship','Internship','AI and Machine Learning'),
 ('QA Automation Trainee','Brightpath Software','Chennai','Write automated tests with JavaScript, Python and Playwright. Use REST APIs, Git and CI/CD pipelines.','Full-time','Entry-level','Quality Engineering'),
 ('DevOps Trainee','Orbit Infrastructure','Bengaluru','Automate cloud infrastructure using AWS, Linux, Terraform, Docker and Kubernetes. CI/CD experience is preferred.','Full-time','Entry-level','Cloud and DevOps'),
 ('Mobile Developer Intern','Maple Apps','Remote','Build Android features in Kotlin and Java. Collaborate with designers and use Git. Swift knowledge is preferred.','Internship','Internship','Mobile Development'),
 ('Full Stack Developer Trainee','Cedar Digital','Mumbai','Build user-facing features with React, TypeScript, Node.js and PostgreSQL. Use REST APIs and write clear tests.','Full-time','Entry-level','Full Stack'),
 ('Security Operations Analyst Intern','Sentinel Cyber','Remote','Review security alerts, investigate Linux systems and automate analysis with Python. AWS and communication skills are preferred.','Internship','Internship','Cybersecurity')
ON CONFLICT (title,company) DO NOTHING;

INSERT INTO job_skills(job_id,skill_id,weight,required)
SELECT j.id,s.id,v.weight,v.required FROM (VALUES
 ('Junior Backend Engineer','Python',3,true),('Junior Backend Engineer','FastAPI',3,true),('Junior Backend Engineer','PostgreSQL',2,true),('Junior Backend Engineer','Redis',2,true),('Junior Backend Engineer','Docker',1,false),('Junior Backend Engineer','Git',1,false),
 ('Data Engineer Intern','Python',3,true),('Data Engineer Intern','SQL',3,true),('Data Engineer Intern','Apache Spark',2,true),('Data Engineer Intern','Apache Kafka',2,true),('Data Engineer Intern','Airflow',2,true),('Data Engineer Intern','AWS',1,false),
 ('Cloud Support Associate','AWS',3,true),('Cloud Support Associate','Linux',3,true),('Cloud Support Associate','Docker',2,true),('Cloud Support Associate','Azure',1,false),('Cloud Support Associate','Kubernetes',1,false),
 ('Product Analytics Intern','SQL',3,true),('Product Analytics Intern','Python',2,true),('Product Analytics Intern','Tableau',2,true),('Product Analytics Intern','Power BI',1,false),('Product Analytics Intern','Communication',1,false),
 ('Machine Learning Intern','Python',3,true),('Machine Learning Intern','Machine Learning',3,true),('Machine Learning Intern','Scikit-learn',2,true),('Machine Learning Intern','PyTorch',2,true),('Machine Learning Intern','TensorFlow',1,false),('Machine Learning Intern','Pandas',1,false),
 ('QA Automation Trainee','JavaScript',3,true),('QA Automation Trainee','Python',2,true),('QA Automation Trainee','REST APIs',2,true),('QA Automation Trainee','Git',1,false),('QA Automation Trainee','CI/CD',1,false),
 ('DevOps Trainee','AWS',3,true),('DevOps Trainee','Linux',3,true),('DevOps Trainee','Terraform',2,true),('DevOps Trainee','Docker',2,true),('DevOps Trainee','Kubernetes',1,false),('DevOps Trainee','CI/CD',1,false),
 ('Mobile Developer Intern','Kotlin',3,true),('Mobile Developer Intern','Java',2,true),('Mobile Developer Intern','Git',1,false),('Mobile Developer Intern','Swift',1,false),
 ('Full Stack Developer Trainee','React',3,true),('Full Stack Developer Trainee','TypeScript',3,true),('Full Stack Developer Trainee','Node.js',2,true),('Full Stack Developer Trainee','PostgreSQL',2,true),('Full Stack Developer Trainee','REST APIs',1,false),
 ('Security Operations Analyst Intern','Linux',3,true),('Security Operations Analyst Intern','Python',2,true),('Security Operations Analyst Intern','AWS',1,false),('Security Operations Analyst Intern','Communication',1,false)
) AS v(title,skill,weight,required)
JOIN jobs j ON j.title=v.title
JOIN skills s ON s.name=v.skill
ON CONFLICT (job_id,skill_id) DO NOTHING;

