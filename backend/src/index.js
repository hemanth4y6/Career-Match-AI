import "express-async-errors";
import "dotenv/config";
import net from "net";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import auth from "./routes/auth.js";
import resume from "./routes/resume.js";
import jobs from "./routes/jobs.js";
import opportunities from "./routes/opportunities.js";
import profile from "./routes/profile.js";
import applications from "./routes/applications.js";
import { closeDatabase, getDatabaseInfo, initializeDatabase, query } from "./db.js";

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

app.get("/api/health", async (_q, res) => {
  try {
    await query("SELECT 1");
    res.json({ ok: true, database: { connected: true, mode: getDatabaseInfo().mode } });
  } catch (error) {
    res.status(503).json({ ok: false, database: { connected: false }, error: error.message });
  }
});
app.use("/api/auth", auth);
app.use("/api/resume", resume);
app.use("/api/career-roles", jobs);
app.use("/api/opportunities", opportunities);
app.use("/api/profile", profile);
app.use("/api/applications", applications);

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || (err.name === "MulterError" ? 400 : 500);
  res.status(status).json({ error: status < 500 ? err.message : "Something went wrong. Please try again." });
});

function parsePort() {
  const value = Number(process.env.PORT || 4000);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`Invalid PORT "${process.env.PORT}". Use a whole number from 1 to 65535.`);
  }
  return value;
}

function assertPortAvailable(port) {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        reject(new Error(`Port ${port} is already occupied by another process. Stop that process before starting CareerMatch.`));
        return;
      }
      reject(error);
    });
    probe.listen({ port }, () => {
      probe.close((error) => error ? reject(error) : resolve());
    });
  });
}

let server = null;
let shutdownPromise = null;

function shutdown(exitCode = 0) {
  if (shutdownPromise) return shutdownPromise;

  shutdownPromise = (async () => {
  const keepAlive = setInterval(() => {}, 1000);
  try {
    if (server) {
      const currentServer = server;
      server = null;
      currentServer.closeIdleConnections?.();
      await new Promise((resolve, reject) => {
        const forceCloseTimer = setTimeout(() => {
          currentServer.closeAllConnections?.();
          resolve();
        }, 10000);
        currentServer.close((error) => {
          clearTimeout(forceCloseTimer);
          if (error) reject(error);
          else resolve();
        });
      });
    }
    await closeDatabase();
  } catch (error) {
    console.error(`Shutdown failed: ${error.message}`);
    exitCode = 1;
  } finally {
    clearInterval(keepAlive);
    process.exitCode = exitCode;
    process.exit(exitCode);
  }
  })();

  return shutdownPromise;
}

async function start() {
  const port = parsePort();
  await assertPortAvailable(port);
  await initializeDatabase();
  if (shutdownPromise) return;

  await new Promise((resolve, reject) => {
    const listeningServer = app.listen(port, "127.0.0.1", () => {
      server = listeningServer;
      console.log(`API on :${port}`);
      resolve();
    });
    listeningServer.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        reject(new Error(`Port ${port} is already occupied by another process. Stop that process before starting CareerMatch.`));
        return;
      }
      reject(error);
    });
  });
}

process.once("SIGINT", () => void shutdown(0));
process.once("SIGTERM", () => void shutdown(0));
process.once("uncaughtException", (error) => {
  console.error(`Unexpected server error: ${error.message}`);
  void shutdown(1);
});
process.once("unhandledRejection", (error) => {
  console.error(`Unexpected async error: ${error instanceof Error ? error.message : String(error)}`);
  void shutdown(1);
});

start().catch(async (error) => {
  console.error(`Backend startup failed: ${error.message}`);
  await shutdown(1);
});
