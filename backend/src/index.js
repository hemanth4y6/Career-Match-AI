import "express-async-errors";
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import auth from "./routes/auth.js";
import resume from "./routes/resume.js";
import jobs from "./routes/jobs.js";
import opportunities from "./routes/opportunities.js";
import profile from "./routes/profile.js";

const app = express();
if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || /^(change-me|dev-only)/i.test(process.env.JWT_SECRET))) {
  throw new Error("JWT_SECRET must be set to a random value of at least 32 characters in production.");
}
const allowedOrigins = new Set((process.env.FRONTEND_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",").map((origin) => origin.trim()).filter(Boolean));
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    const error = new Error("This origin is not allowed.");
    error.status = 403;
    return callback(error);
  },
}));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

app.get("/api/health", (_q, res) => res.json({ ok: true }));
app.use("/api/auth", auth);
app.use("/api/resume", resume);
app.use("/api/career-roles", jobs);
app.use("/api/opportunities", opportunities);
app.use("/api/profile", profile);

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || (err.name === "MulterError" ? 400 : 500);
  res.status(status).json({ error: status < 500 ? err.message : "Something went wrong. Please try again." });
});

app.listen(process.env.PORT || 4000, () => console.log("API on :" + (process.env.PORT || 4000)));
