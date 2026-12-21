import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { api, ApiError, Gap, hasToken, Opportunity, Profile, Rec, Resume, setToken } from "./api";
import OpportunityTracker from "./OpportunityTracker";
import {
  Empty,
  ErrorAlert,
  Icon,
  IconName,
  Loading,
  PageTitle,
  Pill,
  ProgressBar,
  ScoreRing,
  inputClass,
  primaryButton,
  secondaryButton,
} from "./ui";

function getInitials(name?: string, email?: string) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  if (email) return email[0].toUpperCase();
  return "U";
}

function readLearningDone(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem("learning-done") || "[]");
    return Array.isArray(saved) ? saved.filter((skill): skill is string => typeof skill === "string") : [];
  } catch {
    return [];
  }
}

const navItems: Array<{ to: string; label: string; short: string; end: boolean; icon: IconName }> = [
  { to: "/", label: "Home", short: "Home", end: true, icon: "home" },
  { to: "/career-match", label: "Career match", short: "Match", end: false, icon: "target" },
  { to: "/resume", label: "Resume studio", short: "Resume", end: false, icon: "resume" },
  { to: "/learning", label: "Learning plan", short: "Learn", end: false, icon: "learning" },
  { to: "/opportunities", label: "Opportunity tracker", short: "Jobs", end: false, icon: "opportunity" },
];

const routeTitles: Record<string, string> = {
  "/career-match": "Career match",
  "/opportunities": "Opportunity tracker",
  "/learning": "Learning plan",
  "/resume": "Resume studio",
  "/profile": "My profile",
};

function AuthForm({ onDone, initialMode = "login" }: { onDone: () => void; initialMode?: "login" | "register" }) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await (mode === "login" ? api.login(form) : api.register(form));
      setToken(response.token);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-scene min-h-screen px-4 py-8 sm:px-6 sm:py-12 lg:grid lg:place-items-center">
      <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-hairline bg-elevated shadow-editorial lg:grid-cols-[1.05fr_.95fr]">
        <section className="auth-art relative flex min-h-[330px] flex-col justify-between overflow-hidden p-8 text-white sm:p-12">
          <div className="auth-geometry" aria-hidden="true" />
          <Link to="/" className="relative z-10 flex items-center gap-3 text-sm font-semibold tracking-tight">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/10 font-display text-lg">CM</span>
            CareerMatch AI
          </Link>
          <div className="relative z-10 my-12 max-w-xl">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-indigoSoft">Your next chapter, in focus</p>
            <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">Find the role that fits your potential.</h1>
            <p className="mt-5 max-w-lg text-sm leading-6 text-white/70 sm:text-base">
              Understand your strengths, explore career paths, and make a practical plan to close your skill gaps.
            </p>
          </div>
          <p className="relative z-10 text-xs text-white/45">A clearer way to move your career forward.</p>
        </section>

        <section className="p-7 sm:p-12 lg:p-14">
          <div className="mb-8">
            <p className="text-sm font-semibold text-accent">Welcome {mode === "login" ? "back" : "aboard"}</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">
              {mode === "login" ? "Sign in to your workspace" : "Create your account"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-secondary">Your career dashboard is a few details away.</p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            {mode === "register" && (
              <label className="block text-sm font-medium text-ink">
                Full name
                <input autoComplete="name" className={`${inputClass} mt-2`} required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jordan Lee" />
              </label>
            )}
            <label className="block text-sm font-medium text-ink">
              Email address
              <input autoComplete="email" type="email" className={`${inputClass} mt-2`} required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
            </label>
            <label className="block text-sm font-medium text-ink">
              Password
              <input autoComplete={mode === "login" ? "current-password" : "new-password"} type="password" className={`${inputClass} mt-2`} required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="8+ characters, include a number" />
            </label>
            {error && <ErrorAlert>{error}</ErrorAlert>}
            <button disabled={busy} className={`${primaryButton} w-full py-3`}>
              {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-secondary">
            {mode === "login" ? "New to CareerMatch?" : "Already have an account?"}{" "}
            <button className="font-semibold text-accent hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}

function Layout({ profile, onLogout }: { profile: Profile | null; onLogout: () => void }) {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const initials = getInitials(profile?.name, profile?.email);
  const pageTitle = routeTitles[pathname] || "";

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <aside aria-label="Primary navigation" className="fixed inset-y-0 left-0 z-40 hidden w-[74px] flex-col items-center border-r border-white/10 bg-rail py-5 md:flex">
        <Link to="/" aria-label="CareerMatch AI home" className="mb-6 grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[0.06] font-display text-sm font-semibold text-white">CM</Link>

        <nav className="flex flex-col items-center gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              aria-label={item.label}
              className={({ isActive }) => `group relative grid h-11 w-11 place-items-center rounded-xl text-white/55 transition duration-150 hover:bg-white/[0.08] hover:text-white ${isActive ? "rail-active bg-white/[0.14] text-white" : ""}`}
            >
              <Icon name={item.icon} />
              <span className="rail-tip absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-rail px-3 py-1.5 text-xs font-medium text-white shadow-lg">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex flex-col items-center gap-3">
          <NavLink
            to="/profile"
            aria-label={profile?.name ? `My profile (${profile.name})` : "My profile"}
            className={({ isActive }) => `group relative grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-accent text-sm font-bold text-white transition ${isActive ? "ring-2 ring-white" : "hover:ring-2 hover:ring-white/50"}`}
          >
            {initials}
            <span className="rail-tip absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-rail px-3 py-1.5 text-xs font-medium text-white shadow-lg">{profile?.name || "My profile"}</span>
          </NavLink>
          <button type="button" onClick={onLogout} aria-label="Sign out" className="group relative grid h-11 w-11 place-items-center rounded-xl text-white/55 transition hover:bg-white/[0.08] hover:text-white">
            <Icon name="logout" />
            <span className="rail-tip absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-rail px-3 py-1.5 text-xs font-medium text-white shadow-lg">Sign out</span>
          </button>
        </div>
      </aside>

      <div className="md:pl-[74px]">
        {!isHome && (
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hairline bg-canvas/95 px-4 backdrop-blur sm:px-8">
            <div className="flex items-center gap-2 text-sm">
              <Link to="/" className="font-medium text-muted transition hover:text-accent">CareerMatch</Link>
              <span className="text-muted/50">/</span>
              <span className="font-semibold text-ink">{pageTitle}</span>
            </div>
            <button type="button" onClick={onLogout} aria-label="Sign out" className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-secondary md:hidden">
              <Icon name="logout" className="h-4 w-4" />
              Sign out
            </button>
          </header>
        )}

        <main className={isHome ? "h-dvh" : "mx-auto max-w-6xl px-4 py-7 pb-24 sm:px-8 sm:py-10 md:pb-10"}>
          <Outlet />
        </main>
      </div>

      <nav aria-label="Mobile navigation" className="pb-safe fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-hairline bg-elevated/95 px-2 pt-2 backdrop-blur md:hidden">
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `flex min-w-[52px] flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-semibold transition ${isActive ? "bg-indigoSoft text-accent" : "text-muted"}`}>
            <Icon name={item.icon} className="h-5 w-5" />
            <span>{item.short}</span>
          </NavLink>
        ))}
        <NavLink to="/profile" className={({ isActive }) => `flex min-w-[52px] flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-semibold transition ${isActive ? "bg-indigoSoft text-accent" : "text-muted"}`}>
          <span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-[9px] font-bold text-white">{initials}</span>
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
}

const HOME_SLIDES = [
  { id: "home-welcome", label: "Welcome" },
  { id: "home-snapshot", label: "Live snapshot" },
  { id: "home-workspace", label: "Workspace" },
  { id: "home-focus", label: "Next focus" },
];

function HomePage({ profile, onProfileLoaded }: { profile: Profile | null; onProfileLoaded: (p: Profile) => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const [localProfile, setLocalProfile] = useState<Profile | null>(profile);
  const [resume, setResume] = useState<Resume | null>(null);
  const [recs, setRecs] = useState<Rec[]>([]);
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [doneSkills] = useState<string[]>(() => readLearningDone());

  useEffect(() => {
    setLocalProfile(profile);
  }, [profile]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const [profileRes, resumeRes, oppRes] = await Promise.allSettled([api.profile(), api.currentResume(), api.opportunities()]);
      if (cancelled) return;

      let currentProfile: Profile | null = profile;
      if (profileRes.status === "fulfilled") {
        currentProfile = profileRes.value;
        setLocalProfile(profileRes.value);
        onProfileLoaded(profileRes.value);
      }
      if (resumeRes.status === "fulfilled") setResume(resumeRes.value);
      if (oppRes.status === "fulfilled") setOpportunities(oppRes.value);

      if (currentProfile?.skills.length) {
        const [recsRes, gapsRes] = await Promise.allSettled([api.recs(), api.gap()]);
        if (cancelled) return;
        if (recsRes.status === "fulfilled") setRecs(recsRes.value);
        if (gapsRes.status === "fulfilled") setGaps(gapsRes.value);
      } else {
        setRecs([]);
        setGaps([]);
      }
      setLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, [onProfileLoaded]);

  const goToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(HOME_SLIDES.length - 1, index));
    const target = slideRefs.current[clamped];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveSlide(clamped);
    }
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const idx = Number((entry.target as HTMLElement).dataset.index);
          if (!Number.isNaN(idx)) setActiveSlide(idx);
        }
      });
    }, { root: stage, threshold: 0.55 });
    slideRefs.current.forEach((el) => { if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (event.target as HTMLElement | null)?.isContentEditable) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        goToSlide(activeSlide + 1);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        goToSlide(activeSlide - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSlide, goToSlide]);

  const hasResume = Boolean(localProfile?.skills.length);
  const firstName = localProfile?.name?.trim().split(/\s+/)[0] || "";
  const topRec = useMemo(
    () => (recs.length ? recs.reduce((best, current) => (current.score > best.score ? current : best), recs[0]) : null),
    [recs]
  );
  const topScore = topRec ? Math.round(topRec.score) : 0;
  const completedGaps = gaps.filter((gap) => doneSkills.includes(gap.skill)).length;
  const remainingGaps = Math.max(0, gaps.length - completedGaps);
  const learningProgress = gaps.length ? Math.round((completedGaps / gaps.length) * 100) : 0;
  const nextGap = gaps.find((gap) => !doneSkills.includes(gap.skill)) || gaps[0] || null;
  const activeOpportunities = opportunities.filter((item) => item.status !== "closed").length;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="pointer-events-none absolute left-5 top-4 z-20 flex items-center gap-2 text-xs sm:left-10 sm:top-5 md:left-14">
        <span className="rounded-full border border-hairline bg-elevated/90 px-3.5 py-1.5 font-semibold tracking-tight text-ink shadow-sm backdrop-blur">
          CareerMatch<span className="text-accent">.</span>
        </span>
        <span className="hidden rounded-full border border-hairline bg-elevated/80 px-3 py-1.5 font-medium text-muted backdrop-blur sm:inline-flex">
          0{activeSlide + 1} / {HOME_SLIDES[activeSlide].label}
        </span>
      </div>

      <nav aria-label="Home sections" className="absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-end gap-3 sm:right-6 sm:flex">
        {HOME_SLIDES.map((slide, index) => {
          const active = activeSlide === index;
          return (
            <button key={slide.id} type="button" onClick={() => goToSlide(index)} aria-label={`Jump to ${slide.label}`} className="group relative flex items-center gap-2 py-1 pl-2">
              <span className="dot-label whitespace-nowrap rounded-md border border-hairline bg-elevated px-2 py-0.5 text-xs font-medium text-secondary shadow-sm">{slide.label}</span>
              <span className={`block w-2 rounded-full transition-all duration-200 ${active ? "h-8 bg-accent" : "h-2 bg-muted/35 group-hover:bg-accent/60"}`} />
            </button>
          );
        })}
      </nav>

      <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2 sm:right-7">
        <button type="button" onClick={() => goToSlide(activeSlide - 1)} disabled={activeSlide === 0} aria-label="Previous section" className="grid h-10 w-10 place-items-center rounded-full border border-hairline bg-elevated/90 text-secondary shadow-sm backdrop-blur transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-35">
          <Icon name="arrowUp" className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => goToSlide(activeSlide + 1)} disabled={activeSlide === HOME_SLIDES.length - 1} aria-label="Next section" className="grid h-10 w-10 place-items-center rounded-full border border-hairline bg-elevated/90 text-secondary shadow-sm backdrop-blur transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-35">
          <Icon name="arrowDown" className="h-4 w-4" />
        </button>
      </div>

      <div ref={stageRef} className="snap-stage flex h-full w-full flex-col">
        <section id={HOME_SLIDES[0].id} data-index="0" ref={(el) => { slideRefs.current[0] = el; }} className={`snap-slide home-hero relative flex flex-col justify-center px-6 py-20 sm:px-10 md:px-14 ${activeSlide === 0 ? "is-active" : ""}`}>
          <div className="home-architecture" aria-hidden="true" />
          <div className="relative z-10 max-w-3xl">
            <p className="reveal text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Your career home</p>
            <h1 className="reveal reveal-delay-1 mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
              {hasResume ? `Welcome back${firstName ? `, ${firstName}` : ""}.` : `Let's map your next career move${firstName ? `, ${firstName}` : ""}.`}
            </h1>
            <p className="reveal reveal-delay-2 mt-6 max-w-2xl text-base leading-7 text-secondary sm:text-lg">
              {loading
                ? "Loading your personalized snapshot..."
                : hasResume
                  ? "Your resume is analyzed and your matches are ready. Move through your fit snapshot, workspace, and next recommended step."
                  : "Start calmly. Upload your resume to unlock role matches, a personal learning plan, and a clear next move."}
            </p>
            <div className="reveal reveal-delay-3 mt-8 flex flex-wrap gap-3">
              <Link to={hasResume ? "/career-match" : "/resume"} className={`${primaryButton} px-5 py-3`}>
                {hasResume ? "Open Career Match" : "Upload your resume"}
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <button type="button" onClick={() => goToSlide(1)} className={`${secondaryButton} px-5 py-3`}>
                Explore your workspace
                <Icon name="arrowDown" className="h-4 w-4" />
              </button>
            </div>
          </div>
          <button type="button" onClick={() => goToSlide(1)} className="bounce-cue absolute bottom-6 left-1/2 hidden items-center gap-2 text-xs font-medium text-muted sm:flex">
            Scroll or press down
            <Icon name="arrowDown" className="h-4 w-4" />
          </button>
        </section>

        <section id={HOME_SLIDES[1].id} data-index="1" ref={(el) => { slideRefs.current[1] = el; }} className={`snap-slide home-snapshot relative flex flex-col justify-center border-t border-hairline px-6 py-20 sm:px-10 md:px-14 ${activeSlide === 1 ? "is-active" : ""}`}>
          <div className="w-full max-w-5xl">
            <div className="reveal">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Live snapshot</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {hasResume ? "Where your career fit stands today" : "Your setup at a glance"}
              </h2>
            </div>

            <div className="reveal reveal-delay-1 mt-8 grid gap-5 md:grid-cols-[280px_1fr]">
              {hasResume && topRec ? (
                <div className="flex flex-col items-center justify-center rounded-[1.75rem] bg-rail p-7 text-center text-white shadow-editorial">
                  <ScoreRing value={topScore} label="Top role fit" />
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.12em] text-white/45">Top role fit</p>
                  <p className="mt-2 font-display text-xl font-semibold">{topRec.job.title}</p>
                  <Link to="/career-match" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigoSoft">
                    See score breakdown
                    <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="rounded-[1.75rem] border border-hairline bg-elevated p-7">
                  <div className="flex items-center justify-between text-sm font-semibold text-ink">
                    <span>Setup progress</span>
                    <span className="font-tabular text-accent">{hasResume ? "2 / 3" : "1 / 3"}</span>
                  </div>
                  <ProgressBar value={hasResume ? 66 : 33} />
                  <ul className="mt-5 space-y-3 text-sm text-secondary">
                    <li className="flex items-center gap-3"><span className="grid h-5 w-5 place-items-center rounded-full bg-sageFill text-sageInk"><Icon name="check" className="h-3.5 w-3.5" /></span>Account created</li>
                    <li className={`flex items-center gap-3 ${hasResume ? "" : "font-semibold text-ink"}`}>
                      <span className={`grid h-5 w-5 place-items-center rounded-full ${hasResume ? "bg-sageFill text-sageInk" : "border-2 border-accent"}`}>{hasResume && <Icon name="check" className="h-3.5 w-3.5" />}</span>
                      Upload your resume
                    </li>
                    <li className={`flex items-center gap-3 ${hasResume ? "font-semibold text-ink" : ""}`}>
                      <span className={`h-5 w-5 rounded-full border ${hasResume ? "border-2 border-accent" : "border-hairline"}`} />
                      Review your top matches
                    </li>
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {[
                  ["Skills detected", localProfile?.skills.length ?? 0, resume?.filename ? `From ${resume.filename}` : hasResume ? "Ready for matching" : "Add resume first"],
                  ["Top match score", topRec ? `${topScore}%` : "-", topRec ? topRec.job.title : "Waiting on skills"],
                  ["Learning progress", gaps.length ? `${learningProgress}%` : "0%", gaps.length ? `${completedGaps} of ${gaps.length} gaps done` : "Built after match"],
                  ["Tracked roles", opportunities.length, opportunities.length ? `${activeOpportunities} active` : "Add goals manually"],
                ].map(([label, value, detail]) => (
                  <div key={String(label)} className="flex min-h-36 flex-col justify-between rounded-2xl border border-hairline bg-elevated p-5">
                    <p className="text-xs font-semibold text-muted">{label}</p>
                    <p className="mt-3 font-display text-3xl font-semibold text-ink font-tabular">{value}</p>
                    <p className="mt-2 truncate text-xs text-muted">{detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id={HOME_SLIDES[2].id} data-index="2" ref={(el) => { slideRefs.current[2] = el; }} className={`snap-slide relative flex flex-col justify-center border-t border-hairline px-6 py-20 sm:px-10 md:px-14 ${activeSlide === 2 ? "is-active" : ""}`}>
          <div className="w-full max-w-6xl">
            <div className="reveal flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Your workspace</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Choose where you want to go</h2>
              </div>
              <p className="text-xs text-muted">Or use the slim navigation rail anytime</p>
            </div>

            <div className="reveal reveal-delay-1 mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { to: "/career-match", icon: "target" as IconName, title: "Career Match", body: "Compare skills against roles and inspect fit breakdowns.", badge: topRec ? `${topScore}% top` : "Step 2", tone: "indigo" as const },
                { to: "/resume", icon: "resume" as IconName, title: "Resume Studio", body: "Upload PDF, DOCX, or TXT and extract your skills.", badge: resume ? "Saved" : "Start here", tone: resume ? "sage" as const : "indigo" as const },
                { to: "/learning", icon: "learning" as IconName, title: "Learning Plan", body: "Prioritized skill gaps with direct study resources.", badge: gaps.length ? `${remainingGaps} left` : "Locked", tone: gaps.length ? "warning" as const : "slate" as const },
                { to: "/opportunities", icon: "opportunity" as IconName, title: "Opportunities", body: "Track companies, statuses, notes, and follow-up dates.", badge: opportunities.length ? `${activeOpportunities} active` : "0 saved", tone: "slate" as const },
              ].map((card) => (
                <Link key={card.to} to={card.to} className="group flex min-h-56 flex-col rounded-[1.5rem] border border-hairline bg-elevated p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-editorial">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigoSoft text-accent"><Icon name={card.icon} /></span>
                    <Pill tone={card.tone}>{card.badge}</Pill>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-semibold text-ink">{card.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-secondary">{card.body}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent">Open tool <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id={HOME_SLIDES[3].id} data-index="3" ref={(el) => { slideRefs.current[3] = el; }} className={`snap-slide relative flex flex-col justify-center border-t border-hairline px-6 py-20 sm:px-10 md:px-14 ${activeSlide === 3 ? "is-active" : ""}`}>
          <div className="relative w-full max-w-4xl overflow-hidden rounded-[2rem] bg-rail px-7 py-10 text-white shadow-editorial sm:px-12 sm:py-14">
            <div className="focus-geometry" aria-hidden="true" />
            <div className="relative z-10">
              <p className="reveal text-[11px] font-semibold uppercase tracking-[0.12em] text-indigoSoft">Next recommended focus</p>
              <h2 className="reveal reveal-delay-1 mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                {hasResume && nextGap ? `Close your highest-impact gap: ${nextGap.skill}` : hasResume ? "Explore your top career matches" : "Upload your resume once, unlock everything"}
              </h2>
              <p className="reveal reveal-delay-2 mt-5 max-w-2xl text-sm leading-7 text-white/65 sm:text-base">
                {hasResume && nextGap
                  ? `${nextGap.skill} appears in ${nextGap.roles} matched roles (impact ${nextGap.impact}). Working through it strengthens your fit across multiple paths.`
                  : hasResume
                    ? "Your skills are saved and ready. Review role fit scores or save target companies inside your Opportunity tracker."
                    : "Drop a PDF, DOCX, or TXT file in Resume Studio. CareerMatch extracts your skills and builds your personalized roadmap."}
              </p>
              <div className="reveal reveal-delay-3 mt-8 flex flex-wrap gap-3">
                <Link to={hasResume && nextGap ? "/learning" : hasResume ? "/career-match" : "/resume"} className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-px hover:bg-accentHover">
                  {hasResume && nextGap ? "Open Learning Plan" : hasResume ? "Open Career Match" : "Go to Resume Studio"}
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
                <button type="button" onClick={() => goToSlide(0)} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.1]">
                  <Icon name="arrowUp" className="h-4 w-4" />
                  Back to top
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

type ResumeDraft = { name: string; email: string; phone: string; graduation_year: string };

function ResumeReview({ onSaved }: { onSaved: () => Promise<void> | void }) {
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<ResumeDraft>({ name: "", email: "", phone: "", graduation_year: "" });
  const [profileDraft, setProfileDraft] = useState<Record<string, any>>({});
  const [preview, setPreview] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [softSkills, setSoftSkills] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const analyze = async (chosen?: File) => {
    if (!chosen) return;
    setError("");
    setMessage("");
    setPreview("");
    setFile(null);
    setSkills([]);
    setSoftSkills([]);
    if (!/\.(pdf|docx|txt)$/i.test(chosen.name)) {
      setError("Choose a PDF, DOCX or TXT file.");
      return;
    }
    if (chosen.size > 5 * 1024 * 1024) {
      setError("The file must be smaller than 5 MB.");
      return;
    }
    setFile(chosen);
    setBusy(true);
    try {
      const result = await api.resumePreview(chosen);
      setSkills(result.technical_skills);
      setSoftSkills(result.soft_skills);
      setPreview(result.preview);
      setProfileDraft(result.profile);
      setDraft({
        name: result.profile.name || "",
        email: result.profile.email || "",
        phone: result.profile.phone || "",
        graduation_year: result.profile.graduation_year || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this resume.");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      await api.upload(file, { ...profileDraft, ...draft });
      setFile(null);
      setPreview("");
      setSkills([]);
      setSoftSkills([]);
      setMessage("Resume saved. Your career match and learning plan are updated.");
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this resume.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[1.75rem] border border-hairline bg-elevated p-5 shadow-sm sm:p-7">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">Resume analysis</h2>
          <p className="mt-1 text-sm leading-6 text-secondary">Extract your skills and review profile details before saving.</p>
        </div>
        <Pill tone="indigo">PDF / DOCX / TXT / 5 MB</Pill>
      </div>

      {!file && (
        <label
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); void analyze(event.dataTransfer.files[0]); }}
          className={`flex cursor-pointer flex-col items-center rounded-2xl border border-dashed px-5 py-10 text-center transition ${dragging ? "border-accent bg-indigoSoft" : "border-hairline bg-recessed/55 hover:border-accent/50"}`}
        >
          <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-elevated text-accent shadow-sm"><Icon name="upload" /></span>
          <span className="text-sm font-semibold text-ink">Drop your resume here, or <span className="text-accent">browse files</span></span>
          <span className="mt-2 text-xs text-muted">Your document is analyzed by your local CareerMatch service.</span>
          <input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(event) => { void analyze(event.target.files?.[0]); event.currentTarget.value = ""; }} />
        </label>
      )}

      {busy && <p className="mt-4 text-sm font-medium text-accent">Reading resume...</p>}
      {error && <div className="mt-4"><ErrorAlert>{error}</ErrorAlert></div>}
      {message && <p role="status" className="mt-4 rounded-xl bg-sageFill px-4 py-3 text-sm text-sageInk">{message}</p>}

      {file && !preview && !busy && (
        <button className={`${secondaryButton} mt-4`} onClick={() => setFile(null)}>Choose a different file</button>
      )}

      {file && preview && (
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">File ready to review</p>
            <p className="mt-2 text-sm font-medium text-ink">{file.name} <span className="font-normal text-muted">/ {(file.size / 1024).toFixed(0)} KB</span></p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-recessed/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Technical skills</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.length ? skills.map((skill) => <Pill tone="sage" key={skill}>{skill}</Pill>) : <span className="text-sm text-muted">No technical skills detected.</span>}
              </div>
            </div>
            <div className="rounded-xl bg-recessed/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Soft skills</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {softSkills.length ? softSkills.map((skill) => <Pill tone="warning" key={skill}>{skill}</Pill>) : <span className="text-sm text-muted">No soft skills detected.</span>}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-secondary">Name<input className={`${inputClass} mt-2`} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label className="text-xs font-semibold text-secondary">Email<input className={`${inputClass} mt-2`} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
            <label className="text-xs font-semibold text-secondary">Phone<input className={`${inputClass} mt-2`} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></label>
            <label className="text-xs font-semibold text-secondary">Graduation year<input className={`${inputClass} mt-2`} value={draft.graduation_year} onChange={(e) => setDraft({ ...draft, graduation_year: e.target.value })} placeholder="Optional" /></label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {(["education", "projects", "experience", "certifications"] as const).map((section) => (
              <label key={section} className="text-xs font-semibold capitalize text-secondary">
                {section}
                <textarea rows={3} className={`${inputClass} mt-2 resize-y`} value={Array.isArray(profileDraft[section]) ? profileDraft[section].join("\n") : String(profileDraft[section] || "")} onChange={(e) => setProfileDraft({ ...profileDraft, [section]: e.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} placeholder={`Optional ${section} details`} />
              </label>
            ))}
          </div>

          <details className="rounded-xl border border-hairline bg-recessed/45">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-secondary">Preview extracted text</summary>
            <pre className="max-h-56 overflow-auto whitespace-pre-wrap border-t border-hairline p-4 text-xs leading-5 text-secondary">{preview}</pre>
          </details>

          <div className="flex flex-wrap gap-3">
            <button className={primaryButton} disabled={busy} onClick={() => void save()}>{busy ? "Saving..." : "Save resume and update matches"}</button>
            <button className={secondaryButton} disabled={busy} onClick={() => { setFile(null); setPreview(""); setSkills([]); setSoftSkills([]); }}>Choose another</button>
          </div>
        </div>
      )}
    </section>
  );
}

function CareerMatchPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recs, setRecs] = useState<Rec[]>([]);
  const [selectedRole, setSelectedRole] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  const load = async () => {
    setBusy(true);
    setError("");
    try {
      const current = await api.profile();
      setProfile(current);
      if (current.skills.length) {
        const matches = await api.recs();
        setRecs(matches);
        setSelectedRole((chosen) => (matches.some((match) => String(match.job_id) === chosen) ? chosen : String(matches[0]?.job_id || "")));
      } else {
        setRecs([]);
        setSelectedRole("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your career matches.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { void load(); }, []);
  const selected = recs.find((match) => String(match.job_id) === selectedRole);
  if (busy && !profile) return <Loading label="Loading career matches..." />;

  return (
    <>
      <PageTitle
        eyebrow="Career fit"
        title={`Find a career that fits you${profile?.name ? `, ${profile.name.split(" ")[0]}` : ""}.`}
        detail="Choose a role to see how your resume lines up, which skills already match, and what to build next."
        action={<Link to="/opportunities" className={secondaryButton}>Track an opportunity</Link>}
      />
      {error && <div className="mb-5"><ErrorAlert>{error}</ErrorAlert></div>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(280px,.38fr)_minmax(0,.62fr)]">
        <aside className="rounded-[1.75rem] border border-hairline bg-elevated p-5 shadow-sm">
          <div className="mb-5 border-b border-hairline pb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Resume status</p>
            <h2 className="mt-2 font-display text-xl font-semibold text-ink">{profile?.skills.length ? "Your resume is ready" : "Add a resume to get started"}</h2>
            <p className="mt-2 text-sm leading-6 text-secondary">
              {profile?.skills.length ? `${profile.skills.length} skills are available to compare.` : "Upload and save your resume in Resume Studio."}
            </p>
            <Link to="/resume" className={`${primaryButton} mt-4`}>{profile?.skills.length ? "Review resume" : "Open Resume Studio"}</Link>
          </div>

          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Role list</p>
            <span className="font-tabular text-xs text-muted">{recs.length} roles</span>
          </div>

          {!profile?.skills.length ? (
            <Empty title="Start with your resume" body="Upload and save a resume to compare your skills with career paths." link="Resume studio" to="/resume" />
          ) : recs.length === 0 ? (
            <Empty title="No career profiles found" body="There are no role profiles available to compare right now." />
          ) : (
            <div className="max-h-[620px] space-y-2 overflow-y-auto pr-1">
              {recs.map((match) => {
                const active = String(match.job_id) === selectedRole;
                return (
                  <button key={match.job_id} type="button" onClick={() => setSelectedRole(String(match.job_id))} aria-pressed={active} className={`w-full rounded-xl border p-4 text-left transition ${active ? "border-accent bg-indigoSoft" : "border-hairline bg-elevated hover:border-accent/30"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-ink">{match.job.title}</p>
                        <p className="mt-1 text-xs text-muted">{match.job.category} / {match.job.experience_level}</p>
                      </div>
                      <span className="font-tabular text-lg font-semibold text-accent">{Math.round(match.score)}%</span>
                    </div>
                    {match.matched.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{match.matched.slice(0, 3).map((skill) => <Pill tone="sage" key={skill}>{skill}</Pill>)}</div>}
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <section className="xl:sticky xl:top-20">
          {!profile?.skills.length ? (
            <div className="rounded-[1.75rem] border border-hairline bg-elevated p-7">
              <Empty title="Start with your resume" body="Your selected role analysis will appear here after your resume is saved." link="Open Resume Studio" to="/resume" />
            </div>
          ) : recs.length === 0 ? (
            <div className="rounded-[1.75rem] border border-hairline bg-elevated p-7">
              <Empty title="No career profiles found" body="There are no role profiles available to compare right now." />
            </div>
          ) : selected ? (
            <div className="rounded-[1.75rem] border border-hairline bg-elevated shadow-sm">
              <div className="rounded-t-[1.75rem] bg-rail p-6 text-white sm:p-8">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                  <div className="max-w-2xl">
                    <Pill tone="indigo">{selected.job.category}</Pill>
                    <h2 className="mt-4 font-display text-3xl font-semibold leading-tight">{selected.job.title}</h2>
                    <p className="mt-3 text-sm leading-6 text-white/65">{selected.job.description}</p>
                  </div>
                  <div className="shrink-0 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                    <ScoreRing value={selected.score} label="Resume fit" />
                    <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45">Resume fit</p>
                  </div>
                </div>
              </div>

              <div className="space-y-7 p-6 sm:p-8">
                <div className="rounded-2xl bg-recessed/65 p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">How this score is built</p>
                  <div className="mt-5 grid gap-5 sm:grid-cols-3">
                    {[["Skill fit", selected.score_components.skills], ["Role relevance", selected.score_components.semantic], ["Experience", selected.score_components.experience]].map(([label, value]) => (
                      <div key={String(label)}>
                        <div className="mb-2 flex justify-between text-xs text-secondary"><span>{label}</span><span className="font-tabular font-semibold">{value}%</span></div>
                        <ProgressBar value={Number(value)} />
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-xs leading-5 text-muted">Role profiles are examples for fit analysis, not live vacancies or hiring predictions.</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-sageInk/10 bg-sageFill/55 p-5">
                    <h3 className="text-sm font-semibold text-sageInk">Skills you already have</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selected.matched.length ? selected.matched.map((skill) => <Pill tone="sage" key={skill}>{skill}</Pill>) : <p className="text-sm text-secondary">No direct skill matches detected yet.</p>}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-warning/15 bg-warningFill p-5">
                    <h3 className="text-sm font-semibold text-warning">Skills to build</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selected.missing.length ? selected.missing.map((skill) => <Pill tone="warning" key={skill}>{skill}</Pill>) : <p className="text-sm text-secondary">All listed core skills matched.</p>}
                    </div>
                  </div>
                </div>

                {(selected.preferred_matched.length > 0 || selected.preferred_missing.length > 0) && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">Extra strengths</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selected.preferred_matched.length ? selected.preferred_matched.map((skill) => <Pill tone="sage" key={skill}>{skill}</Pill>) : <span className="text-sm text-muted">No extra strengths detected.</span>}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">Preferred gaps</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selected.preferred_missing.length ? selected.preferred_missing.map((skill) => <Pill tone="warning" key={skill}>{skill}</Pill>) : <span className="text-sm text-muted">No preferred gaps detected.</span>}
                      </div>
                    </div>
                  </div>
                )}

                {selected.explanation.length > 0 && (
                  <details className="rounded-2xl border border-hairline bg-recessed/45">
                    <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-ink">Why this role matches you</summary>
                    <ul className="border-t border-hairline px-5 py-4 text-sm leading-6 text-secondary">
                      {selected.explanation.map((item, index) => <li key={`${item}-${index}`} className="flex gap-3 py-1"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{item}</li>)}
                    </ul>
                  </details>
                )}

                <div className="flex flex-wrap gap-3">
                  <Link to="/learning" className={primaryButton}>View learning plan <Icon name="arrow" className="h-4 w-4" /></Link>
                  <Link to="/opportunities" className={secondaryButton}>Add a target manually</Link>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </>
  );
}

function LearningPage() {
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [done, setDone] = useState<string[]>(() => readLearningDone());

  useEffect(() => {
    void api.gap().then(setGaps).catch((err) => setError(err.message)).finally(() => setBusy(false));
  }, []);

  const toggle = (skill: string) => {
    const next = done.includes(skill) ? done.filter((item) => item !== skill) : [...done, skill];
    setDone(next);
    localStorage.setItem("learning-done", JSON.stringify(next));
  };

  const progress = gaps.length
    ? Math.round(done.filter((skill) => gaps.some((gap) => gap.skill === skill)).length / gaps.length * 100)
    : 0;

  return (
    <>
      <PageTitle
        eyebrow="Personalized learning roadmap"
        title="Turn skill gaps into a plan."
        detail="Priorities reflect how often each skill appears and its weight across your matched roles."
        action={gaps.length > 0 ? <Pill tone="sage" className="font-tabular">{progress}% complete</Pill> : undefined}
      />
      {busy ? (
        <Loading label="Loading your learning plan..." />
      ) : error ? (
        <Empty title="Upload your resume to build a plan" body={error} link="Open resume studio" to="/resume" />
      ) : gaps.length ? (
        <div>
          <div className="mb-8 rounded-2xl border border-hairline bg-elevated p-5">
            <div className="mb-3 flex items-center justify-between text-xs font-semibold text-secondary">
              <span>Overall progress</span>
              <span className="font-tabular">{done.filter((skill) => gaps.some((gap) => gap.skill === skill)).length} of {gaps.length} complete</span>
            </div>
            <ProgressBar value={progress} />
          </div>

          <div className="relative">
            <div className="absolute bottom-8 left-[17px] top-8 w-px bg-hairline" aria-hidden="true" />
            <div className="space-y-5">
              {gaps.map((gap, index) => {
                const complete = done.includes(gap.skill);
                return (
                  <article key={gap.skill} className={`relative grid gap-4 pl-12 sm:grid-cols-[1fr_auto] ${complete ? "opacity-75" : ""}`}>
                    <button aria-label={`Mark ${gap.skill} ${complete ? "incomplete" : "complete"}`} onClick={() => toggle(gap.skill)} className={`absolute left-0 top-5 z-10 grid h-9 w-9 place-items-center rounded-full border-2 transition ${complete ? "border-sageInk bg-sageInk text-white" : "border-accent bg-elevated text-transparent"}`}>
                      <Icon name="check" className="h-4 w-4" />
                    </button>
                    <div className={`rounded-2xl border p-5 ${complete ? "border-sageInk/15 bg-sageFill/55" : "border-hairline bg-elevated"}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill tone="indigo">Priority {index + 1}</Pill>
                        <Pill tone="slate">{gap.roles} roles / impact {gap.impact}</Pill>
                      </div>
                      <h2 className={`mt-4 font-display text-xl font-semibold text-ink ${complete ? "line-through" : ""}`}>{gap.skill}</h2>
                      <p className="mt-2 text-sm leading-6 text-secondary">This skill appears in {gap.roles} roles you could pursue.</p>
                      {gap.resources.length ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {gap.resources.map((resource) => (
                            <a key={resource.title} href={resource.url} target="_blank" rel="noreferrer" className={`${secondaryButton} text-xs`}>
                              {resource.title}
                              {resource.is_free && <Pill tone="sage">Free</Pill>}
                              <span className="text-muted">{resource.resource_type}</span>
                              <Icon name="external" className="h-4 w-4" />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 text-xs text-muted">Add a course or official documentation for this skill to your learning resources.</p>
                      )}
                    </div>
                    <span className="hidden pt-5 font-display text-3xl font-semibold text-muted/25 sm:block">0{index + 1}</span>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <Empty title="No skill gaps yet" body="Upload a resume to see which skills could unlock more roles." link="Open resume studio" to="/resume" />
      )}
    </>
  );
}

function ResumePage() {
  const [resume, setResume] = useState<Resume | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  const load = async () => {
    setBusy(true);
    setError("");
    try {
      const [current, mine] = await Promise.all([api.currentResume(), api.skills()]);
      setResume(current);
      setSkills(mine.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your resume.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { void load(); }, []);

  return (
    <>
      <PageTitle eyebrow="Resume studio" title="Put your experience into focus." detail="Review the extracted details and skills first. Your original document is used only to generate your analysis." />
      {error && <div className="mb-5"><ErrorAlert>{error}</ErrorAlert></div>}
      {busy ? (
        <Loading label="Loading your saved resume..." />
      ) : (
        <>
          {resume && (
            <div className="mb-6 rounded-[1.75rem] border border-hairline bg-recessed/65 p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Current document</p>
                  <p className="mt-2 font-display text-xl font-semibold text-ink">{resume.filename}</p>
                  <p className="mt-1 text-xs text-muted">Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</p>
                </div>
                <Pill tone="sage">{skills.length} skills detected</Pill>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {skills.map((skill) => <Pill tone="sage" key={skill}>{skill}</Pill>)}
              </div>
            </div>
          )}
          <ResumeReview onSaved={load} />
        </>
      )}
    </>
  );
}

function ProfilePage({ onProfileUpdated }: { onProfileUpdated: (p: Profile) => void }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState({ name: "", headline: "", location: "", graduation_year: "" as number | "" });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void api.profile()
      .then((current) => {
        setProfile(current);
        setForm({
          name: current.name,
          headline: current.headline || "",
          location: current.profile_location || "",
          graduation_year: current.graduation_year || "",
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false));
  }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      const updated = await api.updateProfile(form);
      const next = profile ? { ...profile, ...updated } : null;
      if (next) {
        setProfile(next);
        onProfileUpdated(next);
      }
      setMessage("Profile saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    }
  };

  if (busy) return <Loading label="Loading your profile..." />;

  return (
    <>
      <PageTitle eyebrow="Your profile" title="A profile that grows with you." detail="Your account details and resume suggestions stay together in one place." />
      {error && <div className="mb-5"><ErrorAlert>{error}</ErrorAlert></div>}

      <section className="mb-6 overflow-hidden rounded-[1.75rem] bg-rail text-white shadow-editorial">
        <div className="flex flex-col gap-6 p-7 sm:flex-row sm:items-center sm:p-9">
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-white/15 bg-accent font-display text-2xl font-semibold">{getInitials(profile?.name, profile?.email)}</div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-indigoSoft">Career identity</p>
            <h2 className="mt-2 font-display text-3xl font-semibold">{profile?.name}</h2>
            <p className="mt-2 text-sm text-white/65">{profile?.headline || "Add a career headline to describe your direction."}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/55">
              {profile?.profile_location && <span>{profile.profile_location}</span>}
              {profile?.graduation_year && <span>Graduation {profile.graduation_year}</span>}
              {profile?.email && <span>{profile.email}</span>}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_.8fr]">
        <form onSubmit={save} className="rounded-[1.75rem] border border-hairline bg-elevated p-6 sm:p-7">
          <h2 className="font-display text-xl font-semibold text-ink">Editable career profile</h2>
          <p className="mt-2 text-sm leading-6 text-secondary">Add details that help you stay focused on your next step.</p>
          <div className="mt-6 space-y-5">
            <label className="block text-sm font-medium text-ink">Full name<input required minLength={2} className={`${inputClass} mt-2`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="block text-sm font-medium text-ink">Career headline<input maxLength={160} className={`${inputClass} mt-2`} placeholder="Computer science student / Aspiring data engineer" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-ink">Location<input className={`${inputClass} mt-2`} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
              <label className="block text-sm font-medium text-ink">Graduation year<input type="number" min="1950" max={new Date().getFullYear() + 10} className={`${inputClass} mt-2`} value={form.graduation_year} onChange={(e) => setForm({ ...form, graduation_year: e.target.value ? Number(e.target.value) : "" })} /></label>
            </div>
            <div className="border-t border-hairline pt-5">
              <p className="text-xs font-semibold text-muted">Account email</p>
              <p className="mt-1 text-sm font-medium text-ink">{profile?.email}</p>
            </div>
            {message && <p role="status" className="text-sm font-medium text-sageInk">{message}</p>}
            <button className={primaryButton}>Save profile</button>
          </div>
        </form>

        <section className="rounded-[1.75rem] border border-hairline bg-recessed/70 p-6 sm:p-7">
          <h2 className="font-display text-xl font-semibold text-ink">Detected from your latest resume</h2>
          <p className="mt-2 text-sm leading-6 text-secondary">These details are extracted automatically and are read-only here.</p>
          {profile?.resume_profile && (
            <dl className="mt-6 space-y-4 text-sm">
              {[["Name", profile.resume_profile.name], ["Email", profile.resume_profile.email], ["Phone", profile.resume_profile.phone], ["Graduation year", profile.resume_profile.graduation_year]]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label as string} className="flex justify-between gap-4 border-b border-hairline pb-3">
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-right font-medium text-ink">{value}</dd>
                  </div>
                ))}
            </dl>
          )}
          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Detected skills</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile?.skills.length ? profile.skills.map((skill) => <Pill tone="sage" key={skill}>{skill}</Pill>) : <span className="text-sm text-muted">No resume skills detected yet.</span>}
            </div>
          </div>
          <Link to="/resume" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent">Review resume analysis <Icon name="arrow" className="h-4 w-4" /></Link>
        </section>
      </div>
    </>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(() => hasToken());
  const [profile, setProfile] = useState<Profile | null>(null);
  const navigate = useNavigate();

  const done = useCallback(() => {
    setAuthed(true);
    navigate("/", { replace: true });
  }, [navigate]);

  const logout = useCallback(() => {
    setToken("");
    setProfile(null);
    setAuthed(false);
    navigate("/login", { replace: true });
  }, [navigate]);

  const handleProfileUpdated = useCallback((next: Profile) => {
    setProfile(next);
  }, []);

  useEffect(() => {
    if (!authed) return;
    let cancelled = false;
    api.profile()
      .then((current) => { if (!cancelled) setProfile(current); })
      .catch((err) => {
        if (!cancelled && err instanceof ApiError && err.status === 401) logout();
      });
    return () => { cancelled = true; };
  }, [authed, logout]);

  return (
    <Routes>
      <Route path="/login" element={authed ? <NavigateHome /> : <AuthForm onDone={done} />} />
      <Route path="/register" element={authed ? <NavigateHome /> : <AuthForm initialMode="register" onDone={done} />} />
      <Route path="*" element={authed ? <Layout profile={profile} onLogout={logout} /> : <Navigate to="/login" replace />}>
        <Route index element={<HomePage profile={profile} onProfileLoaded={handleProfileUpdated} />} />
        <Route path="career-match" element={<CareerMatchPage />} />
        <Route path="opportunities" element={<OpportunityTracker />} />
        <Route path="learning" element={<LearningPage />} />
        <Route path="resume" element={<ResumePage />} />
        <Route path="profile" element={<ProfilePage onProfileUpdated={handleProfileUpdated} />} />
        <Route path="*" element={<NavigateHome />} />
      </Route>
    </Routes>
  );
}

function NavigateHome() {
  const navigate = useNavigate();
  useEffect(() => { navigate("/", { replace: true }); }, [navigate]);
  return null;
}
