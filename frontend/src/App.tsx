import { FormEvent, ReactNode, useEffect, useState } from "react";
import { Link, NavLink, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { api, Gap, Profile, Rec, Resume, setToken } from "./api";
import OpportunityTracker from "./OpportunityTracker";

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal focus:ring-4 focus:ring-teal/10";
const softButton = "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal/40 hover:text-teal disabled:cursor-not-allowed disabled:opacity-50";
const primaryButton = "inline-flex items-center justify-center rounded-xl bg-teal px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal/90 disabled:cursor-not-allowed disabled:opacity-50";

function AuthForm({ onDone, initialMode = "login" }: { onDone: () => void; initialMode?: "login" | "register" }) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await (mode === "login" ? api.login(form) : api.register(form));
      setToken(response.token); onDone();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not sign in. Try again."); }
    finally { setBusy(false); }
  };
  return <main className="auth-scene min-h-screen px-5 py-12 sm:grid sm:place-items-center">
    <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-slate-900/10 md:grid-cols-[1.05fr_.95fr]">
      <section className="auth-art flex min-h-64 flex-col justify-between p-8 text-white sm:p-12">
        <Link to="/" className="flex items-center gap-3 font-semibold tracking-tight"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15 text-lg">cm</span> CareerMatch AI</Link>
        <div className="my-10 max-w-md"><p className="mb-4 text-xs font-bold uppercase tracking-[.24em] text-teal-100">Your next chapter, in focus</p><h1 className="text-4xl font-semibold leading-tight sm:text-5xl">Find the role that fits your potential.</h1><p className="mt-5 max-w-sm text-sm leading-6 text-white/75">Understand your strengths, explore career paths, and make a practical plan to close your skill gaps.</p></div>
        <p className="text-xs text-white/50">A clearer way to move your career forward.</p>
      </section>
      <section className="p-7 sm:p-12">
        <div className="mb-8"><p className="text-sm font-semibold text-teal">Welcome {mode === "login" ? "back" : "aboard"}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{mode === "login" ? "Sign in to your workspace" : "Create your account"}</h2><p className="mt-2 text-sm text-slate-500">Your career dashboard is a few details away.</p></div>
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && <label className="block text-sm font-medium text-slate-700">Full name<input autoComplete="name" className={`${inputClass} mt-1.5`} required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jordan Lee" /></label>}
          <label className="block text-sm font-medium text-slate-700">Email address<input autoComplete="email" type="email" className={`${inputClass} mt-1.5`} required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
          <label className="block text-sm font-medium text-slate-700">Password<input autoComplete={mode === "login" ? "current-password" : "new-password"} type="password" className={`${inputClass} mt-1.5`} required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="8+ characters, include a number" /></label>
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
          <button disabled={busy} className={`${primaryButton} w-full py-3`}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">{mode === "login" ? "New to CareerMatch?" : "Already have an account?"} <button className="font-semibold text-teal hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>
      </section>
    </div>
  </main>;
}

function Layout({ onLogout }: { onLogout: () => void }) {
  const links = [{ to: "/", label: "Career match", icon: "◎" }, { to: "/opportunities", label: "Opportunity tracker", icon: "▤" }, { to: "/learning", label: "Learning plan", icon: "↗" }, { to: "/resume", label: "Resume studio", icon: "▧" }, { to: "/profile", label: "My profile", icon: "◉" }];
  return <div className="min-h-screen bg-[#f5f7f8] text-slate-900">
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200/80 bg-white px-5 py-6 lg:flex">
      <Link to="/" className="mb-10 flex items-center gap-3 px-2"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-teal text-sm font-bold text-white">cm</span><span className="font-semibold tracking-tight">CareerMatch<span className="text-teal">.</span></span></Link>
      <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-400">Workspace</p>
      <nav className="space-y-1">{links.map((link) => <NavLink end={link.to === "/"} key={link.to} to={link.to} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? "bg-teal/10 text-teal" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}><span className="w-5 text-center text-base">{link.icon}</span>{link.label}</NavLink>)}</nav>
      <div className="mt-auto rounded-2xl bg-slate-50 p-4"><div className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-700">✦</div><p className="text-sm font-semibold">A little progress adds up</p><p className="mt-1 text-xs leading-5 text-slate-500">Compare your experience with career paths and see what to learn next.</p><Link to="/" className="mt-3 inline-flex text-xs font-semibold text-teal">Explore career fit →</Link></div>
      <button className="mt-5 flex items-center gap-3 px-3 py-2 text-left text-sm text-slate-500 hover:text-slate-900" onClick={onLogout}><span>↪</span> Sign out</button>
    </aside>
    <div className="lg:pl-64">
      <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur sm:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between"><Link to="/" className="flex items-center gap-2 font-semibold lg:hidden"><span className="grid h-8 w-8 place-items-center rounded-xl bg-teal text-xs text-white">cm</span>CareerMatch</Link><p className="hidden text-sm text-slate-500 sm:block">Understand how your skills fit the work you want to do.</p><div className="flex items-center gap-3"><Link to="/opportunities" className="hidden rounded-full bg-teal px-4 py-2 text-xs font-semibold text-white sm:inline-flex">Track an opportunity <span className="ml-2">↗</span></Link><button aria-label="Sign out" onClick={onLogout} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600 lg:hidden">↪</button><span className="hidden h-9 w-9 place-items-center rounded-full bg-teal/10 text-sm font-semibold text-teal sm:grid">CM</span></div></div>
      <nav className="-mb-3 mt-3 flex gap-1 overflow-x-auto pb-1 lg:hidden">{links.map((link) => <NavLink end={link.to === "/"} key={link.to} to={link.to} className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${isActive ? "bg-teal/10 text-teal" : "text-slate-500"}`}>{link.label}</NavLink>)}</nav></header>
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-10"><Outlet /></main>
    </div>
  </div>;
}

function PageTitle({ eyebrow, title, detail, action }: { eyebrow: string; title: string; detail?: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.22em] text-teal">{eyebrow}</p><h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>{detail && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{detail}</p>}</div>{action}</div>;
}

function Pill({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "teal" | "amber" | "rose" }) {
  const tones = { slate: "bg-slate-100 text-slate-600", teal: "bg-teal/10 text-teal", amber: "bg-amber-50 text-amber-700", rose: "bg-rose-50 text-rose-700" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

function Loading({ label = "Loading your workspace…" }: { label?: string }) { return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">{label}</div>; }
function Empty({ title, body, link, to }: { title: string; body: string; link?: string; to?: string }) { return <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center"><h3 className="font-semibold text-slate-800">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{body}</p>{link && to && <Link to={to} className="mt-4 inline-flex text-sm font-semibold text-teal">{link} →</Link>}</div>; }

type ResumeDraft = { name: string; email: string; phone: string; graduation_year: string };
function ResumeReview({ onSaved }: { onSaved: () => Promise<void> | void }) {
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<ResumeDraft>({ name: "", email: "", phone: "", graduation_year: "" });
  const [profileDraft, setProfileDraft] = useState<Record<string, any>>({});
  const [preview, setPreview] = useState(""); const [skills, setSkills] = useState<string[]>([]); const [softSkills, setSoftSkills] = useState<string[]>([]);
  const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false); const [dragging, setDragging] = useState(false);
  const analyze = async (chosen?: File) => {
    if (!chosen) return;
    setError(""); setMessage(""); setPreview(""); setFile(null); setSkills([]); setSoftSkills([]);
    if (!/\.(pdf|docx|txt)$/i.test(chosen.name)) { setError("Choose a PDF, DOCX or TXT file."); return; }
    if (chosen.size > 5 * 1024 * 1024) { setError("The file must be smaller than 5 MB."); return; }
    setFile(chosen); setBusy(true);
    try { const result = await api.resumePreview(chosen); setSkills(result.technical_skills); setSoftSkills(result.soft_skills); setPreview(result.preview); setProfileDraft(result.profile); setDraft({ name: result.profile.name || "", email: result.profile.email || "", phone: result.profile.phone || "", graduation_year: result.profile.graduation_year || "" }); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not read this resume."); }
    finally { setBusy(false); }
  };
  const save = async () => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      await api.upload(file, { ...profileDraft, ...draft });
      setFile(null); setPreview(""); setSkills([]); setSoftSkills([]);
      setMessage("Resume saved. Your career match and learning plan are updated.");
      await onSaved();
    }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save this resume."); }
    finally { setBusy(false); }
  };
  return <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-5 flex items-start justify-between gap-4"><div><h2 className="font-semibold text-slate-900">Resume analysis</h2><p className="mt-1 text-sm text-slate-500">Extract your skills and review profile details before saving.</p></div><span className="hidden rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold text-teal sm:inline-flex">PDF · DOCX · TXT · up to 5 MB</span></div>
    {!file && <label onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); void analyze(e.dataTransfer.files[0]); }} className={`flex cursor-pointer flex-col items-center rounded-2xl border border-dashed px-5 py-9 text-center transition ${dragging ? "border-teal bg-teal/5" : "border-slate-300 bg-slate-50/60 hover:border-teal/50 hover:bg-teal/[.025]"}`}><span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl text-teal shadow-sm">↑</span><span className="text-sm font-semibold text-slate-800">Drop your resume here, or <span className="text-teal">browse files</span></span><span className="mt-1 text-xs text-slate-400">Your document is analyzed by your local CareerMatch service.</span><input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => { void analyze(e.target.files?.[0]); e.currentTarget.value = ""; }} /></label>}
    {busy && <p className="mt-4 text-sm text-teal">Reading resume…</p>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="mt-4 rounded-xl bg-teal/10 p-3 text-sm text-teal">{message}</p>}
    {file && !preview && !busy && <button className={`${softButton} mt-4`} onClick={() => setFile(null)}>Choose a different file</button>}
    {file && preview && <div className="mt-5 space-y-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">File ready to review</p><p className="mt-1 text-sm font-medium text-slate-800">{file.name} <span className="font-normal text-slate-400">· {(file.size / 1024).toFixed(0)} KB</span></p></div><div className="grid gap-4 sm:grid-cols-2"><div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Technical skills</p><div className="flex flex-wrap gap-1.5">{skills.length ? skills.map((skill) => <Pill tone="teal" key={skill}>{skill}</Pill>) : <span className="text-sm text-slate-500">No technical skills detected.</span>}</div></div><div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Soft skills</p><div className="flex flex-wrap gap-1.5">{softSkills.length ? softSkills.map((skill) => <Pill tone="amber" key={skill}>{skill}</Pill>) : <span className="text-sm text-slate-500">No soft skills detected.</span>}</div></div></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Name<input className={`${inputClass} mt-1.5`} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Email<input className={`${inputClass} mt-1.5`} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Phone<input className={`${inputClass} mt-1.5`} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Graduation year<input className={`${inputClass} mt-1.5`} value={draft.graduation_year} onChange={(e) => setDraft({ ...draft, graduation_year: e.target.value })} placeholder="Optional" /></label></div><div className="grid gap-3 sm:grid-cols-2">{(["education", "projects", "experience", "certifications"] as const).map((section) => <label key={section} className="text-xs font-semibold capitalize text-slate-600">{section}<textarea rows={3} className={`${inputClass} mt-1.5 resize-y`} value={Array.isArray(profileDraft[section]) ? profileDraft[section].join("\n") : String(profileDraft[section] || "")} onChange={(e) => setProfileDraft({ ...profileDraft, [section]: e.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} placeholder={`Optional ${section} details`} /></label>)}</div><details className="rounded-xl border border-slate-200"><summary className="cursor-pointer px-4 py-3 text-sm font-medium text-slate-600">Preview extracted text</summary><pre className="max-h-56 overflow-auto whitespace-pre-wrap border-t border-slate-100 p-4 text-xs leading-5 text-slate-500">{preview}</pre></details><div className="flex flex-wrap gap-2"><button className={primaryButton} disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save resume and update matches"}</button><button className={softButton} disabled={busy} onClick={() => { setFile(null); setPreview(""); setSkills([]); setSoftSkills([]); }}>Choose another</button></div></div>}
  </section>;
}

function Dashboard() {
  const [profile,setProfile]=useState<Profile|null>(null),[recs,setRecs]=useState<Rec[]>([]),[selectedRole,setSelectedRole]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(true);
  const load=async()=>{setBusy(true);setError("");try{const current=await api.profile();setProfile(current);if(current.skills.length){const matches=await api.recs();setRecs(matches);setSelectedRole(chosen=>matches.some(m=>String(m.job_id)===chosen)?chosen:String(matches[0]?.job_id||""))}else{setRecs([]);setSelectedRole("")}}catch(e){setError(e instanceof Error?e.message:"Could not load your career matches.")}finally{setBusy(false)}};
  useEffect(()=>{void load()},[]);
  const selected=recs.find(match=>String(match.job_id)===selectedRole);
  if(busy&&!profile)return <Loading/>;
  return <><PageTitle eyebrow="Career fit" title={`Find a career that fits you${profile?.name ? `, ${profile.name.split(" ")[0]}` : ""}.`} detail="Choose a role to see how your resume lines up, which skills already match, and what to build next." action={<Link to="/opportunities" className={softButton}>Track an opportunity</Link>}/>
    {error&&<p role="alert" className="mb-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <div className="grid items-start gap-6 xl:grid-cols-[.85fr_1.15fr]"><div className="space-y-5"><section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wider text-teal">Resume status</p><h2 className="mt-2 font-semibold text-slate-900">{profile?.skills.length ? "Your resume is ready for matching" : "Add a resume to get started"}</h2><p className="mt-1 text-sm leading-6 text-slate-500">{profile?.skills.length ? `${profile.skills.length} skills are available to compare with career paths.` : "Upload and save your resume in Resume Studio to see skill matches and a personalized learning plan."}</p><Link to="/resume" className={`${primaryButton} mt-4`}>{profile?.skills.length ? "Review resume in Resume Studio" : "Open Resume Studio"}</Link></section><section className="rounded-2xl border border-slate-200/80 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">About career matching</p><p className="mt-2 text-sm leading-6 text-slate-600">Compare your resume with career role profiles. They are examples for fit analysis, not live vacancies.</p></section></div>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><div className="mb-5"><p className="text-xs font-semibold uppercase tracking-wider text-teal">Your career match</p><h2 className="mt-1 text-xl font-semibold">Choose a role to check your fit</h2></div>
        {!profile?.skills.length?<Empty title="Start with your resume" body="Upload and save a resume to compare your skills with career paths." link="Resume studio" to="/resume"/>:recs.length===0?<Empty title="No career profiles found" body="There are no role profiles available to compare right now."/>:<>
          <label className="block text-sm font-medium text-slate-700">Career role<select className={`${inputClass} mt-1.5`} value={selectedRole} onChange={e=>setSelectedRole(e.target.value)}>{recs.map(match=><option key={match.job_id} value={match.job_id}>{match.job.title}</option>)}</select></label>
          {selected&&<div className="mt-5 space-y-5"><article className="rounded-2xl bg-slate-900 p-5 text-white"><div className="flex flex-wrap items-start justify-between gap-4"><div><Pill tone="teal">{selected.job.category}</Pill><h3 className="mt-3 text-2xl font-semibold">{selected.job.title}</h3><p className="mt-2 max-w-xl text-sm leading-6 text-white/65">{selected.job.description}</p></div><div className="min-w-24 rounded-2xl bg-white/10 p-4 text-center"><p className="text-3xl font-semibold text-teal-200">{Math.round(selected.score)}%</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/55">resume fit</p></div></div></article>
            <div className="rounded-xl bg-slate-50 p-4"><p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">How this score is built</p><div className="grid grid-cols-3 gap-3">{[["Skill fit",selected.score_components.skills],["Role relevance",selected.score_components.semantic],["Experience",selected.score_components.experience]].map(([label,value])=><div key={String(label)}><div className="mb-1 flex justify-between gap-2 text-[11px] text-slate-500"><span>{label}</span><span>{value}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-teal" style={{width:`${Math.max(0,Math.min(100,Number(value)))}%`}}/></div></div>)}</div><p className="mt-3 text-[11px] text-slate-400">A helpful comparison, not a hiring prediction.</p></div>
            <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-teal/20 bg-teal/[.03] p-4"><h4 className="text-sm font-semibold text-slate-800">Skills you already have</h4><div className="mt-3 flex flex-wrap gap-1.5">{selected.matched.length?selected.matched.map(skill=><Pill tone="teal" key={skill}>✓ {skill}</Pill>):<p className="text-sm text-slate-500">No direct skill matches detected yet.</p>}</div></div><div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4"><h4 className="text-sm font-semibold text-slate-800">Skills to build</h4><div className="mt-3 flex flex-wrap gap-1.5">{selected.missing.length?selected.missing.map(skill=><Pill tone="amber" key={skill}>{skill}</Pill>):<p className="text-sm text-slate-500">All listed core skills matched.</p>}</div></div></div>
            {selected.preferred_matched.length>0&&<div><h4 className="text-sm font-semibold text-slate-700">Extra strengths</h4><div className="mt-2 flex flex-wrap gap-1.5">{selected.preferred_matched.map(skill=><Pill key={skill}>{skill}</Pill>)}</div></div>}
            <div className="flex flex-wrap gap-2"><Link to="/learning" className={primaryButton}>View learning plan →</Link><Link to="/opportunities" className={softButton}>Add a target manually</Link></div>
          </div>}
        </>}</section></div>
  </>;
}

function LearningPage() {
  const [gaps, setGaps] = useState<Gap[]>([]); const [error, setError] = useState(""); const [busy, setBusy] = useState(true); const [done, setDone] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("learning-done") || "[]");
      return Array.isArray(saved) ? saved.filter((skill): skill is string => typeof skill === "string") : [];
    } catch {
      return [];
    }
  });
  useEffect(() => { void api.gap().then(setGaps).catch((e) => setError(e.message)).finally(() => setBusy(false)); }, []);
  const toggle = (skill: string) => { const next = done.includes(skill) ? done.filter((item) => item !== skill) : [...done, skill]; setDone(next); localStorage.setItem("learning-done", JSON.stringify(next)); };
  const progress = gaps.length ? Math.round(done.filter((skill) => gaps.some((gap) => gap.skill === skill)).length / gaps.length * 100) : 0;
  return <><PageTitle eyebrow="Personalized learning roadmap" title="Turn skill gaps into a plan." detail="Priorities reflect how often each skill appears and its weight across your matched roles." action={gaps.length > 0 ? <Pill tone="teal">{progress}% complete</Pill> : undefined} />{busy ? <Loading /> : error ? <Empty title="Upload your resume to build a plan" body={error} link="Open resume studio" to="/resume" /> : gaps.length ? <div className="space-y-3">{gaps.map((gap, index) => <article key={gap.skill} className={`rounded-2xl border bg-white p-5 ${done.includes(gap.skill) ? "border-teal/30 opacity-70" : "border-slate-200/80"}`}><div className="flex items-start gap-4"><button aria-label={`Mark ${gap.skill} ${done.includes(gap.skill) ? "incomplete" : "complete"}`} onClick={() => toggle(gap.skill)} className={`mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-lg border text-xs ${done.includes(gap.skill) ? "border-teal bg-teal text-white" : "border-slate-300 text-transparent"}`}>✓</button><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-teal">Priority {index + 1}</span><Pill>{gap.roles} roles · impact {gap.impact}</Pill></div><h2 className={`mt-2 text-lg font-semibold ${done.includes(gap.skill) ? "line-through" : ""}`}>{gap.skill}</h2><p className="mt-1 text-sm text-slate-500">This skill appears in {gap.roles} roles you could pursue.</p>{gap.resources.length ? <div className="mt-4 flex flex-wrap gap-2">{gap.resources.map((resource) => <a key={resource.title} href={resource.url} target="_blank" rel="noreferrer" className={softButton}>{resource.title}<span className="ml-2 text-teal">↗</span></a>)}</div> : <p className="mt-4 text-xs text-slate-400">Add a course or official documentation for this skill to your learning resources.</p>}</div><span className="text-sm font-semibold text-slate-300">0{index + 1}</span></div></article>)}</div> : <Empty title="No skill gaps yet" body="Upload a resume to see which skills could unlock more roles." link="Open resume studio" to="/resume" />}</>;
}

function ResumePage() {
  const [resume, setResume] = useState<Resume | null>(null); const [skills, setSkills] = useState<string[]>([]); const [error, setError] = useState(""); const [busy, setBusy] = useState(true);
  const load = async () => {
    setError("");
    try {
      const [current, mine] = await Promise.all([api.currentResume(), api.skills()]);
      setResume(current); setSkills(mine.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your saved resume.");
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => { void load(); }, []);
  return <><PageTitle eyebrow="Resume studio" title="Put your experience into focus." detail="Review the extracted details and skills first. Your original document is used only to generate your analysis." />{error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{busy ? <Loading label="Loading your saved resume…" /> : <>{resume && <div className="mb-5 rounded-2xl border border-slate-200/80 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Current resume</p><p className="mt-1 font-semibold">{resume.filename}</p><p className="mt-1 text-xs text-slate-400">Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</p></div><Pill tone="teal">{skills.length} skills detected</Pill></div><div className="mt-4 flex flex-wrap gap-1.5">{skills.map((skill) => <Pill tone="teal" key={skill}>{skill}</Pill>)}</div></div>}<ResumeReview onSaved={load} /></>}</>;
}

function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null); const [form, setForm] = useState({ name: "", headline: "", location: "", graduation_year: "" as number | "" }); const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(true);
  useEffect(() => { void api.profile().then((p) => { setProfile(p); setForm({ name: p.name || "", headline: p.headline || "", location: p.profile_location || "", graduation_year: p.graduation_year || "" }); }).catch((e) => setError(e.message)).finally(() => setBusy(false)); }, []);
  const save = async (e: FormEvent) => { e.preventDefault(); setError(""); setMessage(""); try { const updated = await api.updateProfile(form); setProfile((current) => current ? { ...current, ...updated } : current); setMessage("Profile updated."); } catch (err) { setError(err instanceof Error ? err.message : "Could not update your profile."); } };
  if (busy) return <Loading />;
  return <><PageTitle eyebrow="Your profile" title="A profile that grows with you." detail="Your account details and resume suggestions stay together in one place." />{error && <p role="alert" className="mb-4 text-sm text-rose-700">{error}</p>}<div className="grid gap-5 xl:grid-cols-[1fr_.8fr]"><form onSubmit={save} className="rounded-2xl border border-slate-200/80 bg-white p-6"><h2 className="font-semibold">Career profile</h2><p className="mt-1 text-sm text-slate-500">Add details that help you stay focused on your next step.</p><div className="mt-5 space-y-4"><label className="block text-sm font-medium">Full name<input required minLength={2} className={`${inputClass} mt-1.5`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label className="block text-sm font-medium">Career headline<input maxLength={160} className={`${inputClass} mt-1.5`} placeholder="Computer science student · Aspiring data engineer" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Location<input className={`${inputClass} mt-1.5`} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label><label className="block text-sm font-medium">Graduation year<input type="number" min="1950" max={new Date().getFullYear() + 10} className={`${inputClass} mt-1.5`} value={form.graduation_year} onChange={(e) => setForm({ ...form, graduation_year: e.target.value ? Number(e.target.value) : "" })} /></label></div><div className="border-t border-slate-100 pt-4"><p className="text-sm text-slate-500">Account email</p><p className="mt-1 font-medium">{profile?.email}</p></div>{message && <p role="status" className="text-sm text-teal">{message}</p>}<button className={primaryButton}>Save profile</button></div></form><section className="rounded-2xl border border-slate-200/80 bg-white p-6"><h2 className="font-semibold">Resume details detected</h2><p className="mt-1 text-sm text-slate-500">These are suggestions from your latest resume. You can correct them any time in Resume Studio.</p>{profile?.resume_profile && <dl className="mt-5 space-y-4 text-sm">{[["Name", profile.resume_profile.name], ["Email", profile.resume_profile.email], ["Phone", profile.resume_profile.phone], ["Graduation year", profile.resume_profile.graduation_year]].filter(([, value]) => value).map(([label, value]) => <div key={label as string} className="flex justify-between gap-4 border-b border-slate-100 pb-3"><dt className="text-slate-400">{label}</dt><dd className="text-right font-medium text-slate-700">{value}</dd></div>)}</dl>}<Link to="/resume" className="mt-5 inline-flex text-sm font-semibold text-teal">Review resume analysis →</Link></section></div></>;
}

export default function App() {
  const [authed, setAuthed] = useState(Boolean(localStorage.getItem("token")));
  const navigate = useNavigate();
  const logout = () => { setToken(""); setAuthed(false); navigate("/login", { replace: true }); };
  const done = () => { setAuthed(true); navigate("/", { replace: true }); };
  return <Routes><Route path="/login" element={authed ? <NavigateHome /> : <AuthForm onDone={done} />} /><Route path="/register" element={authed ? <NavigateHome /> : <AuthForm initialMode="register" onDone={done} />} /><Route path="*" element={authed ? <Layout onLogout={logout} /> : <AuthForm onDone={done} />}>
    <Route index element={<Dashboard />} /><Route path="opportunities" element={<OpportunityTracker />} /><Route path="learning" element={<LearningPage />} /><Route path="resume" element={<ResumePage />} /><Route path="profile" element={<ProfilePage />} /><Route path="*" element={<NavigateHome />} />
  </Route></Routes>;
}

function NavigateHome() { const navigate = useNavigate(); useEffect(() => { navigate("/", { replace: true }); }, [navigate]); return null; }
