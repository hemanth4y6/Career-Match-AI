import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../auth.js";
import { matchJobs } from "../ai.js";

const r = Router();
const JOBS_SQL = `
  SELECT j.id,j.title,j.company,j.location,j.description,j.job_type,j.experience_level,
         j.category,j.salary_min,j.salary_max,j.application_url,
         COALESCE(json_agg(json_build_object('name',s.name,'weight',js.weight,'required',js.required)
                  ORDER BY js.required DESC,js.weight DESC) FILTER (WHERE s.id IS NOT NULL),'[]') AS skills
  FROM jobs j
  LEFT JOIN job_skills js ON js.job_id=j.id
  LEFT JOIN skills s ON s.id=js.skill_id`;

r.get("/", async (req, res) => {
  const { q = "", location = "", category = "", type = "", experience = "", page = "1", limit = "12" } = req.query;
  const pageNum = Math.max(1, Math.min(10000, Number.parseInt(page, 10) || 1));
  const pageSize = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 12));
  const filters = ["j.is_active=TRUE"];
  const params = [];
  const add = (condition, value) => { params.push(value); filters.push(condition.replace("?", `$${params.length}`)); };
  if (String(q).trim()) {
    const first = params.length + 1;
    params.push(...Array(4).fill(`%${String(q).trim()}%`));
    filters.push(`(j.title ILIKE $${first} OR j.company ILIKE $${first + 1} OR j.description ILIKE $${first + 2} OR EXISTS (
      SELECT 1 FROM job_skills fjs JOIN skills fs ON fs.id=fjs.skill_id
      WHERE fjs.job_id=j.id AND fs.name ILIKE $${first + 3}))`);
  }
  if (String(location).trim()) add("j.location ILIKE ?", `%${String(location).trim()}%`);
  if (String(category).trim()) add("j.category = ?", String(category).trim());
  if (String(type).trim()) add("j.job_type = ?", String(type).trim());
  if (String(experience).trim()) add("j.experience_level = ?", String(experience).trim());
  const where = ` WHERE ${filters.join(" AND ")}`;
  const count = await query(`SELECT COUNT(*)::int AS total FROM jobs j${where}`, params);
  const limitParam = params.length + 1;
  const offsetParam = params.length + 2;
  const { rows } = await query(
    `${JOBS_SQL}${where} GROUP BY j.id ORDER BY j.created_at DESC,j.id DESC LIMIT $${limitParam} OFFSET $${offsetParam}`,
    [...params, pageSize, (pageNum - 1) * pageSize]
  );
  res.json({ jobs: rows, page: pageNum, limit: pageSize, total: count.rows[0].total, pages: Math.ceil(count.rows[0].total / pageSize) });
});

r.get("/options", async (_req, res) => {
  const [{ rows: categories }, { rows: locations }, { rows: types }, { rows: experience }] = await Promise.all([
    query("SELECT DISTINCT category AS value FROM jobs WHERE is_active=TRUE ORDER BY category"),
    query("SELECT DISTINCT location AS value FROM jobs WHERE is_active=TRUE AND location IS NOT NULL ORDER BY location"),
    query("SELECT DISTINCT job_type AS value FROM jobs WHERE is_active=TRUE ORDER BY job_type"),
    query("SELECT DISTINCT experience_level AS value FROM jobs WHERE is_active=TRUE ORDER BY experience_level"),
  ]);
  res.json({ categories: categories.map((row) => row.value), locations: locations.map((row) => row.value), types: types.map((row) => row.value), experience: experience.map((row) => row.value) });
});

async function computeRecommendations(userId) {
  const [{ rows: jobs }, { rows: us }, { rows: rt }] = await Promise.all([
    query(`${JOBS_SQL} WHERE j.is_active=TRUE GROUP BY j.id`),
    query("SELECT s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=$1", [userId]),
    query("SELECT raw_text FROM resumes WHERE user_id=$1 ORDER BY uploaded_at DESC LIMIT 1", [userId]),
  ]);
  if (!us.length) return null;
  const results = await matchJobs({ user_skills: us.map((row) => row.name), resume_text: rt[0]?.raw_text || "", jobs });
  const byId = Object.fromEntries(jobs.map((job) => [job.id, job]));
  if (results.length) {
    await query(
      `INSERT INTO matches(user_id,job_id,score,similarity,score_components,explanation)
       SELECT $1,x.job_id,x.score,x.similarity,x.score_components,x.explanation
       FROM jsonb_to_recordset($2::jsonb) AS x(job_id int,score numeric,similarity numeric,score_components jsonb,explanation jsonb)
       ON CONFLICT (user_id,job_id) DO UPDATE SET score=EXCLUDED.score,similarity=EXCLUDED.similarity,
         score_components=EXCLUDED.score_components,explanation=EXCLUDED.explanation,computed_at=now()`,
      [userId, JSON.stringify(results.map(({ job_id, score, similarity, score_components, explanation }) => ({ job_id, score, similarity, score_components, explanation })))]
    );
  }
  return results.map((match) => ({ ...match, job: byId[match.job_id] }));
}

r.get("/recommendations", requireAuth, async (req, res) => {
  const recs = await computeRecommendations(req.user.id);
  if (!recs) return res.status(400).json({ error: "Upload a resume first." });
  res.json(recs);
});

r.get("/skill-gap", requireAuth, async (req, res) => {
  const recs = await computeRecommendations(req.user.id);
  if (!recs) return res.status(400).json({ error: "Upload a resume first." });
  const gap = {};
  for (const rec of recs) {
    for (const name of rec.missing) {
      const weight = rec.job.skills.find((skill) => skill.name === name)?.weight ?? 1;
      gap[name] ??= { skill: name, jobs: 0, impact: 0 };
      gap[name].jobs += 1;
      gap[name].impact += weight;
    }
  }
  const skills = Object.keys(gap);
  const { rows: resources } = skills.length ? await query(
    `SELECT s.name AS skill,lr.title,lr.url,lr.resource_type,lr.is_free
     FROM learning_resources lr JOIN skills s ON s.id=lr.skill_id WHERE s.name=ANY($1::text[])
     ORDER BY s.name,lr.title`, [skills]
  ) : { rows: [] };
  const bySkill = resources.reduce((all, resource) => {
    (all[resource.skill] ??= []).push(resource); return all;
  }, {});
  res.json(Object.values(gap).map((item) => ({ ...item, priority: item.impact + item.jobs, resources: bySkill[item.skill] || [] }))
    .sort((a, b) => b.priority - a.priority));
});

r.get("/:id", async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Job ID must be a number." });
  const { rows } = await query(`${JOBS_SQL} WHERE j.id=$1 AND j.is_active=TRUE GROUP BY j.id`, [req.params.id]);
  rows[0] ? res.json(rows[0]) : res.status(404).json({ error: "Job not found." });
});

export default r;

