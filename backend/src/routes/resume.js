import { Router } from "express";
import multer from "multer";
import { pool, query } from "../db.js";
import { requireAuth } from "../auth.js";
import { analyzeResume } from "../ai.js";

const allowed = /\.(pdf|docx|txt)$/i;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, done) => done(allowed.test(file.originalname) ? null : new Error("Upload a PDF, DOCX or TXT file."), allowed.test(file.originalname)),
});
const r = Router();
r.use(requireAuth);

r.post("/preview", upload.single("resume"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Attach a PDF, DOCX or TXT file (max 5 MB)." });
  const analysis = await analyzeResume(req.file.originalname, req.file.buffer);
  res.json({ filename: req.file.originalname, file_size: req.file.size, skills: analysis.skills, technical_skills: analysis.technical_skills, soft_skills: analysis.soft_skills, profile: analysis.profile, preview: analysis.text.slice(0, 6000) });
});

r.post("/", upload.single("resume"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Attach a PDF, DOCX or TXT file (max 5 MB)." });
  const analysis = await analyzeResume(req.file.originalname, req.file.buffer);
  let profile = analysis.profile;
  if (req.body.profile) {
    try { profile = { ...profile, ...JSON.parse(req.body.profile) }; }
    catch { return res.status(400).json({ error: "Resume profile data must be valid JSON." }); }
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("UPDATE resumes SET is_active=FALSE WHERE user_id=$1", [req.user.id]);
    const resume = await client.query(
      `INSERT INTO resumes(user_id,filename,raw_text,parsed_profile,mime_type,file_size,is_active)
       VALUES($1,$2,$3,$4::jsonb,$5,$6,TRUE) RETURNING id`,
      [req.user.id, req.file.originalname, analysis.text, JSON.stringify(profile), req.file.mimetype, req.file.size]
    );
    await client.query("DELETE FROM user_skills WHERE user_id=$1", [req.user.id]);
    await client.query(
      `INSERT INTO user_skills(user_id,skill_id,resume_id,source)
       SELECT $1,id,$2,'resume' FROM skills WHERE name=ANY($3::text[])`,
      [req.user.id, resume.rows[0].id, analysis.skills]
    );
    await client.query("DELETE FROM matches WHERE user_id=$1", [req.user.id]);
    await client.query("COMMIT");
    res.status(201).json({ skills: analysis.skills, profile });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

r.get("/skills", async (req, res) => {
  const { rows } = await query(
    "SELECT s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=$1 ORDER BY s.name",
    [req.user.id]
  );
  res.json({ skills: rows.map((row) => row.name) });
});

r.get("/current", async (req, res) => {
  const { rows } = await query(
    "SELECT id,filename,uploaded_at,parsed_profile,mime_type,file_size,raw_text FROM resumes WHERE user_id=$1 AND is_active=TRUE ORDER BY uploaded_at DESC LIMIT 1",
    [req.user.id]
  );
  if (!rows[0]) return res.json(null);
  const { raw_text, ...resume } = rows[0];
  res.json({ ...resume, preview: raw_text.slice(0, 6000) });
});

export default r;
