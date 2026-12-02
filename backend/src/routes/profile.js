import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../auth.js";

const r = Router();
r.use(requireAuth);

r.get("/", async (req, res) => {
  const [{ rows: users }, { rows: resumes }, { rows: skills }] = await Promise.all([
    query("SELECT id,name,email,role,headline,profile_location,graduation_year FROM users WHERE id=$1", [req.user.id]),
    query("SELECT parsed_profile FROM resumes WHERE user_id=$1 AND is_active=TRUE ORDER BY uploaded_at DESC LIMIT 1", [req.user.id]),
    query("SELECT s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=$1 ORDER BY s.name", [req.user.id]),
  ]);
  res.json({ ...users[0], resume_profile: resumes[0]?.parsed_profile || {}, skills: skills.map((skill) => skill.name) });
});

r.patch("/", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const headline = String(req.body.headline || "").trim();
  const location = String(req.body.location || "").trim();
  const year = req.body.graduation_year === "" || req.body.graduation_year == null ? null : Number(req.body.graduation_year);
  if (name.length < 2 || name.length > 100) return res.status(400).json({ error: "Name must be 2 to 100 characters." });
  if (headline.length > 160 || location.length > 120) return res.status(400).json({ error: "Headline or location is too long." });
  if (year !== null && (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 10)) {
    return res.status(400).json({ error: "Enter a valid graduation year." });
  }
  const { rows } = await query(
    `UPDATE users SET name=$1,headline=$2,profile_location=$3,graduation_year=$4
     WHERE id=$5 RETURNING id,name,email,role,headline,profile_location,graduation_year`,
    [name, headline || null, location || null, year, req.user.id]
  );
  res.json(rows[0]);
});

export default r;

