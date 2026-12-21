import { execFileSync } from "child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { fileURLToPath } from "url";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const activeLocks = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isProcessAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

function processStartTime(pid) {
  try {
    if (process.platform === "linux") {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      const closingParen = stat.lastIndexOf(")");
      const fields = stat.slice(closingParen + 2).trim().split(/\s+/);
      return fields[19] || null;
    }
    if (process.platform === "win32") {
      const script = `(Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}" -ErrorAction Stop).CreationDate.ToUniversalTime().ToString("o")`;
      return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim() || null;
    }
  } catch {
    return null;
  }
  return null;
}

function lockOwnerIsAlive(metadata) {
  if (!metadata || !Number.isInteger(metadata.pid) || !isProcessAlive(metadata.pid)) return false;
  if (!metadata.processStartTime) return true;
  const currentStartTime = processStartTime(metadata.pid);
  return !currentStartTime || currentStartTime === metadata.processStartTime;
}

function lockDirectory(dataDir) {
  return `${path.resolve(dataDir)}.lock`;
}

function metadataPath(dataDir) {
  return path.join(lockDirectory(dataDir), "lock.json");
}

function readMetadata(dataDir) {
  try {
    return JSON.parse(readFileSync(metadataPath(dataDir), "utf8"));
  } catch {
    return null;
  }
}

function removeLockDirectory(dataDir) {
  rmSync(lockDirectory(dataDir), { recursive: true, force: true });
}

function writeMetadata(dataDir, metadata) {
  const tempPath = path.join(lockDirectory(dataDir), "lock.json.tmp");
  writeFileSync(tempPath, JSON.stringify(metadata), { mode: 0o600 });
  renameSync(tempPath, metadataPath(dataDir));
}

export function resolvePgliteDataDir(configuredDir = process.env.PGLITE_DATA_DIR) {
  const selected = configuredDir || "backend/data/pglite-live";
  return path.resolve(projectRoot, selected);
}

export function inspectPgliteLock(dataDir) {
  const lockDir = lockDirectory(dataDir);
  if (!existsSync(lockDir)) return { locked: false, stale: false };
  const metadata = readMetadata(dataDir);
  if (!metadata) return { locked: true, stale: false, unknown: true };
  if (lockOwnerIsAlive(metadata)) {
    return { locked: true, stale: false, metadata };
  }
  return { locked: false, stale: true, metadata };
}

function preparePglitePostmaster(dataDir) {
  const postmasterPath = path.join(path.resolve(dataDir), "postmaster.pid");
  if (!existsSync(postmasterPath)) return;

  let pidText;
  try {
    pidText = readFileSync(postmasterPath, "utf8").split(/\r?\n/, 1)[0].trim();
  } catch {
    throw new Error(`Could not read PGlite postmaster metadata at ${postmasterPath}.`);
  }

  if (pidText === "-42") return;

  const pid = Number(pidText);
  if (!Number.isInteger(pid)) {
    throw new Error(`PGlite postmaster metadata is invalid at ${postmasterPath}.`);
  }
  if (pid > 0 && !isProcessAlive(pid)) {
    rmSync(postmasterPath, { force: true });
    return;
  }

  throw new Error(`PGlite postmaster metadata is owned by a live process or is unsafe to remove at ${postmasterPath}.`);
}

export async function acquirePgliteLock(dataDir) {
  const resolvedDir = path.resolve(dataDir);
  const lockDir = lockDirectory(resolvedDir);
  mkdirSync(path.dirname(lockDir), { recursive: true });

  while (true) {
    try {
      mkdirSync(lockDir);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;

      let metadata = readMetadata(resolvedDir);
      if (!metadata) {
        await sleep(350);
        metadata = readMetadata(resolvedDir);
      }

      if (metadata && lockOwnerIsAlive(metadata)) {
        const owner = metadata.pid ? `PID ${metadata.pid}` : "another process";
        throw new Error(`PGlite database is already owned by ${owner}. Stop that backend process before starting another.`);
      }

      removeLockDirectory(resolvedDir);
      continue;
    }

    const token = randomBytes(18).toString("hex");
    const metadata = {
      pid: process.pid,
      processStartTime: processStartTime(process.pid),
      token,
      createdAt: new Date().toISOString(),
    };
    writeMetadata(resolvedDir, metadata);
    activeLocks.set(resolvedDir, token);
    try {
      preparePglitePostmaster(resolvedDir);
      return {
        dataDir: resolvedDir,
        token,
        release: () => releasePgliteLock(resolvedDir, token),
      };
    } catch (error) {
      releasePgliteLock(resolvedDir, token);
      throw error;
    }
  }
}

export function releasePgliteLock(dataDir, token) {
  const resolvedDir = path.resolve(dataDir);
  const activeToken = activeLocks.get(resolvedDir);
  if (token && activeToken && token !== activeToken) return;
  const metadata = readMetadata(resolvedDir);
  if (metadata && metadata.token && activeToken && metadata.token !== activeToken) return;
  removeLockDirectory(resolvedDir);
  activeLocks.delete(resolvedDir);
}

export function releasePgliteLockSync() {
  for (const [dataDir, token] of activeLocks) {
    releasePgliteLock(dataDir, token);
  }
}

export function validatePgliteDataDir(dataDir) {
  const resolvedDir = path.resolve(dataDir);
  if (!existsSync(resolvedDir)) {
    mkdirSync(resolvedDir, { recursive: true });
    return;
  }
  if (!statSync(resolvedDir).isDirectory()) {
    throw new Error(`PGlite data path is not a directory: ${resolvedDir}`);
  }
  if (existsSync(path.join(resolvedDir, "PG_VERSION"))) return;
  const entries = readdirSync(resolvedDir);
  if (entries.length) {
    throw new Error(`PGlite data directory is not recognizable and is not empty: ${resolvedDir}. The database was not reset.`);
  }
}
