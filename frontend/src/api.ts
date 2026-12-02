export type Skill = { name: string; weight: number; required?: boolean };
export type Job = { id: number; title: string; company: string; location: string; description: string; job_type: string; experience_level: string; category: string; salary_min?: number | null; salary_max?: number | null; application_url?: string | null; skills: Skill[] };
export type Rec = { job_id: number; score: number; similarity: number; similarity_method: string; matched: string[]; missing: string[]; preferred_matched: string[]; preferred_missing: string[]; score_components: { skills: number; semantic: number; experience: number }; explanation: string[]; job: Job };
export type Resource = { skill: string; title: string; url: string; resource_type: string; is_free: boolean };
export type Gap = { skill: string; jobs: number; impact: number; priority: number; resources: Resource[] };
export type App = { id: number; status: string; job_id: number; title: string; company: string; location: string; created_at: string; applied_at?: string | null; notes: string; interview_at?: string | null };
export type Profile = { id: number; name: string; email: string; role: string; headline?: string; profile_location?: string; graduation_year?: number; resume_profile: Record<string, any>; skills: string[] };
export type Resume = { id: number; filename: string; uploaded_at: string; parsed_profile: Record<string, any>; mime_type: string; file_size: number; preview: string };
export type JobPage = { jobs: Job[]; page: number; limit: number; total: number; pages: number };
export type JobOptions = { categories: string[]; locations: string[]; types: string[]; experience: string[] };

let token = localStorage.getItem("token") || "";
export const setToken = (t: string) => { token = t; t ? localStorage.setItem("token", t) : localStorage.removeItem("token"); };
export const hasToken = () => !!token;

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, ...(init.headers as any) };
  if (init.body && !(init.body instanceof FormData)) headers["Content-Type"] = "application/json";
  let r: Response;
  try {
    r = await fetch("/api" + path, { ...init, headers });
  } catch {
    throw new Error("Cannot reach the API. Start the backend on port 4000.");
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  register: (b: object) => req<{ token: string }>("/auth/register", { method: "POST", body: JSON.stringify(b) }),
  login: (b: object) => req<{ token: string }>("/auth/login", { method: "POST", body: JSON.stringify(b) }),
  resumePreview: (f: File) => { const fd = new FormData(); fd.append("resume", f); return req<{ filename: string; file_size: number; skills: string[]; technical_skills: string[]; soft_skills: string[]; profile: Record<string, any>; preview: string }>("/resume/preview", { method: "POST", body: fd }); },
  upload: (f: File, profile: Record<string, any>) => { const fd = new FormData(); fd.append("resume", f); fd.append("profile", JSON.stringify(profile)); return req<{ skills: string[]; profile: Record<string, any> }>("/resume", { method: "POST", body: fd }); },
  currentResume: () => req<Resume | null>("/resume/current"),
  skills: () => req<{ skills: string[] }>("/resume/skills"),
  recs: () => req<Rec[]>("/jobs/recommendations"),
  gap: () => req<Gap[]>("/jobs/skill-gap"),
  jobs: (filters: Record<string, string | number | undefined> = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== "") params.set(key, String(value)); });
    return req<JobPage>(`/jobs?${params.toString()}`);
  },
  jobOptions: () => req<JobOptions>("/jobs/options"),
  job: (id: number) => req<Job>(`/jobs/${id}`),
  profile: () => req<Profile>("/profile"),
  updateProfile: (body: { name: string; headline: string; location: string; graduation_year: number | "" }) => req<Omit<Profile, "resume_profile" | "skills">>("/profile", { method: "PATCH", body: JSON.stringify(body) }),
  track: (job_id: number) => req("/applications", { method: "POST", body: JSON.stringify({ job_id }) }),
  apps: () => req<App[]>("/applications"),
  setStatus: (id: number, status: string) => req(`/applications/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  updateApplication: (id: number, body: { status: string; notes: string; interview_at: string }) => req(`/applications/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
};

