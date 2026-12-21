export type Skill = { name: string; weight: number; required?: boolean };
export type CareerRole = { id: number; title: string; description: string; experience_level: string; category: string; skills: Skill[] };
export type Rec = { job_id: number; score: number; similarity: number; similarity_method: string; matched: string[]; missing: string[]; preferred_matched: string[]; preferred_missing: string[]; score_components: { skills: number; semantic: number; experience: number }; explanation: string[]; job: CareerRole };
export type Resource = { skill: string; title: string; url: string; resource_type: string; is_free: boolean };
export type Gap = { skill: string; roles: number; impact: number; priority: number; resources: Resource[] };
export type Opportunity = { id: number; role_title: string; company: string | null; source_url: string | null; status: string; notes: string; follow_up_at: string | null; created_at: string };
export type Profile = { id: number; name: string; email: string; role: string; headline?: string; profile_location?: string; graduation_year?: number; resume_profile: Record<string, any>; skills: string[] };
export type Resume = { id: number; filename: string; uploaded_at: string; parsed_profile: Record<string, any>; mime_type: string; file_size: number; preview: string };

let token = localStorage.getItem("token") || "";
export const setToken = (t: string) => { token = t; t ? localStorage.setItem("token", t) : localStorage.removeItem("token"); };
export const hasToken = () => !!token;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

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
  if (!r.ok) throw new ApiError(data.error || "Request failed", r.status);
  return data;
}

export const api = {
  register: (b: object) => req<{ token: string }>("/auth/register", { method: "POST", body: JSON.stringify(b) }),
  login: (b: object) => req<{ token: string }>("/auth/login", { method: "POST", body: JSON.stringify(b) }),
  resumePreview: (f: File) => { const fd = new FormData(); fd.append("resume", f); return req<{ filename: string; file_size: number; skills: string[]; technical_skills: string[]; soft_skills: string[]; profile: Record<string, any>; preview: string }>("/resume/preview", { method: "POST", body: fd }); },
  upload: (f: File, profile: Record<string, any>) => { const fd = new FormData(); fd.append("resume", f); fd.append("profile", JSON.stringify(profile)); return req<{ skills: string[]; profile: Record<string, any> }>("/resume", { method: "POST", body: fd }); },
  currentResume: () => req<Resume | null>("/resume/current"),
  skills: () => req<{ skills: string[] }>("/resume/skills"),
  recs: () => req<Rec[]>("/career-roles/matches"),
  gap: () => req<Gap[]>("/career-roles/skill-gaps"),
  profile: () => req<Profile>("/profile"),
  updateProfile: (body: { name: string; headline: string; location: string; graduation_year: number | "" }) => req<Omit<Profile, "resume_profile" | "skills">>("/profile", { method: "PATCH", body: JSON.stringify(body) }),
  opportunities: () => req<Opportunity[]>("/opportunities"),
  createOpportunity: (body: Pick<Opportunity, "role_title" | "company" | "source_url" | "status" | "notes" | "follow_up_at">) => req<Opportunity>("/opportunities", { method: "POST", body: JSON.stringify(body) }),
  updateOpportunity: (id: number, body: Pick<Opportunity, "status" | "notes" | "follow_up_at">) => req<Opportunity>(`/opportunities/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteOpportunity: (id: number) => req<void>(`/opportunities/${id}`, { method: "DELETE" }),
};
