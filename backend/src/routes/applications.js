import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../auth.js";

const r = Router();
const STATUSES = ["saved", "applied", "interview", "offer", "rejected"];
r.use(requireAuth);

r.get("/", async (req, res) => {
  const { rows } = await query(
    `SELECT a.id,a.status,a.created_at,a.applied_at,a.notes,a.interview_at,
            j.id AS job_id,j.title,j.company,j.location
     FROM applications a JOIN jobs j ON j.id=a.job_id
     WHERE a.user_id=$1 ORDER BY a.created_at DESC`, [req.user.id]
  );
  res.json(rows);
});

r.post("/", async (req, res) => {
  const jobId = Number(req.body.job_id);
  if (!Number.isInteger(jobId) || jobId < 1) return res.status(400).json({ error: "Choose a valid job to save." });
  const job = await query("SELECT id FROM jobs WHERE id=$1 AND is_active=TRUE", [jobId]);
  if (!job.rows[0]) return res.status(404).json({ error: "That job is no longer available." });
  const { rows } = await query(
    `INSERT INTO applications(user_id,job_id) VALUES($1,$2)
     ON CONFLICT (user_id,job_id) DO NOTHING RETURNING *`, [req.user.id, jobId]
  );
  res.status(rows[0] ? 201 : 200).json(rows[0] ?? { message: "This job is already in your applications." });
});

r.patch("/:id", async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Application ID must be a number." });
  const current = await query("SELECT status FROM applications WHERE id=$1 AND user_id=$2", [req.params.id, req.user.id]);
  if (!current.rows[0]) return res.status(404).json({ error: "Application not found." });
  const status = req.body.status === undefined ? current.rows[0].status : String(req.body.status);
  if (!STATUSES.includes(status)) return res.status(400).json({ error: "Choose a valid application status." });
  const notes = req.body.notes === undefined ? undefined : String(req.body.notes).trim();
  if (notes !== undefined && notes.length > 4000) return res.status(400).json({ error: "Notes must be 4,000 characters or fewer." });
  const interviewAt = req.body.interview_at === undefined ? undefined : req.body.interview_at || null;
  if (interviewAt && Number.isNaN(Date.parse(interviewAt))) return res.status(400).json({ error: "Enter a valid interview date." });
  const { rows } = await query(
    `UPDATE applications SET status=$1::varchar,
      applied_at=CASE WHEN $1::varchar='applied'::varchar THEN COALESCE(applied_at,now())
                      WHEN $1::varchar='saved'::varchar THEN NULL ELSE applied_at END,
      notes=COALESCE($2,notes),interview_at=COALESCE($3,interview_at)
     WHERE id=$4 AND user_id=$5 RETURNING *`,
    [status, notes ?? null, interviewAt ?? null, req.params.id, req.user.id]
  );
  res.json(rows[0]);
});

r.delete("/:id", async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Application ID must be a number." });
  const result = await query(
    "DELETE FROM applications WHERE id=$1 AND user_id=$2 RETURNING id",
    [req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Application not found." });
  res.status(204).end();
});

export default r;
