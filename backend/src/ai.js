const base = () => process.env.AI_SERVICE_URL || "http://localhost:8000";

async function post(path, body) {
  const r = await fetch(base() + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw Object.assign(new Error(e.detail || "AI service error"), { status: r.status === 400 ? 400 : 502 });
  }
  return r.json();
}

export const analyzeResume = (filename, buffer) =>
  post("/analyze-resume", { filename, content_b64: buffer.toString("base64") });
export const matchJobs = (payload) => post("/match", payload);

