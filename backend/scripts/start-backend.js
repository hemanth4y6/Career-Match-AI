import "./prepare-local-pglite.js";
import { existsSync } from "node:fs";
await import("../src/index.js");

// Use the API's existing shutdown handler so it can close PGlite and release its lock.
const stopFile = process.env.CAREERMATCH_STOP_FILE;
if (stopFile) {
  const timer = setInterval(() => {
    if (!existsSync(stopFile)) return;
    clearInterval(timer);
    process.emit("SIGTERM");
  }, 400);
  timer.unref();
}
