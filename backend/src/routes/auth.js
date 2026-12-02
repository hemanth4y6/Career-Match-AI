import { Router } from "express";
import bcrypt from "bcrypt";
import { query } from "../db.js";
import { signToken } from "../auth.js";
import { rateLimit } from "express-rate-limit";

const r = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: "draft-7", legacyHeaders: false });

r.post("/register", authLimiter, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: "Enter your name and a valid email address." });
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    return res.status(400).json({ error: "Password must be at least 8 characters and include a letter and a number." });
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email",
      [name, email.toLowerCase(), hash]
    );
    res.status(201).json({ user: rows[0], token: signToken(rows[0]) });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "That email is already registered." });
    throw e;
  }
});

r.post("/login", authLimiter, async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const { rows } = await query("SELECT * FROM users WHERE email=$1", [email]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash)))
    return res.status(401).json({ error: "Email or password is incorrect." });
  res.json({ user: { id: u.id, name: u.name, email: u.email }, token: signToken(u) });
});

export default r;

