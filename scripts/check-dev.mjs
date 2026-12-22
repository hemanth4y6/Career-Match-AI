import { setTimeout as delay } from "node:timers/promises";

const checks = [
  ["Frontend", "5173/", text => text.includes("<title>CareerMatch AI</title>")],
  ["Backend", "4000/api/health", database],
  ["Vite proxy", "5173/api/health", database],
  ["AI", "8000/health", text => {
    const data = JSON.parse(text);
    return data.ok && data.semantic_model;
  }],
];
function database(text) {
  const data = JSON.parse(text);
  return data.ok && data.database?.connected && data.database.mode;
}

async function check([name, path, inspect]) {
  const response = await fetch("http://127.0.0.1:" + path, {signal: AbortSignal.timeout(2500)});
  if (!response.ok) throw Error("HTTP " + response.status);
  const result = inspect(await response.text());
  if (!result) throw Error("unexpected response");
  return name + " OK" + (typeof result === "string" ? " (" + result + ")" : "");
}

const deadline = Date.now() + 60000;
let consecutive = 0;
while (consecutive < 2) {
  const results = await Promise.allSettled(checks.map(check));
  const errors = results.flatMap((r, i) => r.status === "rejected" ? [checks[i][0] + ": " + r.reason.message] : []);
  consecutive = errors.length ? 0 : consecutive + 1;
  if (consecutive === 2) {
    for (const result of results) console.log(result.value);
    break;
  }
  if (Date.now() >= deadline) {
    console.error(errors.join("\n") || "Services did not stabilize within 60 seconds.");
    process.exitCode = 1;
    break;
  }
  await delay(1000);
}
