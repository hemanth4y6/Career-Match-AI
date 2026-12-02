INSERT INTO skills(name, category) VALUES
('Python','Language'),('Java','Language'),('JavaScript','Language'),('TypeScript','Language'),
('SQL','Database'),('PostgreSQL','Database'),('MongoDB','Database'),
('React','Frontend'),('HTML','Frontend'),('CSS','Frontend'),('Tailwind CSS','Frontend'),
('Node.js','Backend'),('Express','Backend'),('REST APIs','Backend'),('Spring Boot','Backend'),
('Data Structures','CS Fundamentals'),('Algorithms','CS Fundamentals'),('OOP','CS Fundamentals'),
('Machine Learning','AI/ML'),('TensorFlow','AI/ML'),('PyTorch','AI/ML'),('Pandas','AI/ML'),
('NumPy','AI/ML'),('Scikit-learn','AI/ML'),('NLP','AI/ML'),
('Git','Tools'),('Docker','Tools'),('AWS','Tools'),('Linux','Tools');

INSERT INTO jobs(title, company, location, description) VALUES
('Software Developer Intern','Nimbus Labs','Hyderabad','Build backend services in Java with SQL databases. Strong grasp of data structures, algorithms and OOP expected.'),
('AI/ML Intern','Vector Works','Bengaluru','Train and evaluate machine learning models using Python, Pandas and TensorFlow. NLP exposure is a plus.'),
('Frontend Developer Intern','Pixelforge','Remote','Develop responsive interfaces with React, JavaScript, HTML and CSS. Tailwind CSS and Git are a plus.'),
('Full Stack Developer Intern','Stackyard','Hyderabad','Work across React, Node.js, Express and PostgreSQL. Build and consume REST APIs and use Git daily.'),
('Data Analyst Intern','Insightly','Pune','Analyse datasets with SQL, Python, Pandas and NumPy. Communicate findings clearly.');

INSERT INTO job_skills(job_id, skill_id, weight)
SELECT j.id, s.id, v.w FROM (VALUES
 ('Software Developer Intern','Java',3),('Software Developer Intern','SQL',3),('Software Developer Intern','Data Structures',3),
 ('Software Developer Intern','Algorithms',2),('Software Developer Intern','OOP',2),('Software Developer Intern','Git',1),
 ('AI/ML Intern','Python',3),('AI/ML Intern','Machine Learning',3),('AI/ML Intern','TensorFlow',2),
 ('AI/ML Intern','Pandas',2),('AI/ML Intern','NumPy',2),('AI/ML Intern','NLP',1),
 ('Frontend Developer Intern','React',3),('Frontend Developer Intern','JavaScript',3),('Frontend Developer Intern','HTML',2),
 ('Frontend Developer Intern','CSS',2),('Frontend Developer Intern','Tailwind CSS',1),('Frontend Developer Intern','Git',1),
 ('Full Stack Developer Intern','React',3),('Full Stack Developer Intern','Node.js',3),('Full Stack Developer Intern','Express',2),
 ('Full Stack Developer Intern','PostgreSQL',2),('Full Stack Developer Intern','REST APIs',2),('Full Stack Developer Intern','Git',1),
 ('Data Analyst Intern','SQL',3),('Data Analyst Intern','Python',3),('Data Analyst Intern','Pandas',2),('Data Analyst Intern','NumPy',1)
) AS v(title, skill, w)
JOIN jobs j ON j.title = v.title JOIN skills s ON s.name = v.skill;

