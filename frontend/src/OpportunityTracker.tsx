import { FormEvent, useEffect, useMemo, useState } from "react";
import { api, Opportunity } from "./api";
import {
  ErrorAlert,
  Icon,
  Loading,
  PageTitle,
  Pill,
  StatusBadge,
  dangerButton,
  inputClass,
  primaryButton,
  secondaryButton,
} from "./ui";

const statuses = ["considering", "planning", "applied", "interviewing", "offer", "closed"];
const emptyForm = { role_title: "", company: "", source_url: "", status: "considering", notes: "", follow_up_at: "" };

function OpportunityCard({
  item,
  onUpdate,
  onDelete,
}: {
  item: Opportunity;
  onUpdate: (id: number, value: { status: string; notes: string; follow_up_at: string }) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [status, setStatus] = useState(item.status);
  const [notes, setNotes] = useState(item.notes || "");
  const [date, setDate] = useState(item.follow_up_at?.slice(0, 10) || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStatus(item.status);
    setNotes(item.notes || "");
    setDate(item.follow_up_at?.slice(0, 10) || "");
  }, [item]);

  const save = async () => {
    setBusy(true);
    try {
      await onUpdate(item.id, { status, notes, follow_up_at: date });
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-[1.5rem] border border-hairline bg-elevated p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-semibold text-ink">{item.role_title}</h3>
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-2 text-sm text-secondary">{item.company || "Career target"} / Added {new Date(item.created_at).toLocaleDateString()}</p>
          {item.source_url && (
            <a className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline" href={item.source_url} target="_blank" rel="noreferrer">
              Open saved source
              <Icon name="external" className="h-4 w-4" />
            </a>
          )}
        </div>

        <label className="text-xs font-semibold text-muted">
          Status
          <select className={`${inputClass} mt-2 min-w-44 capitalize`} value={status} onChange={(e) => setStatus(e.target.value)}>
            {statuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_200px_auto]">
        <label className="text-xs font-semibold text-muted">
          Notes
          <textarea maxLength={4000} className={`${inputClass} mt-2 min-h-24 resize-y`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Your next step, reminder, or thoughts" />
        </label>
        <label className="text-xs font-semibold text-muted">
          Follow-up date
          <input type="date" className={`${inputClass} mt-2`} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="flex items-end gap-2">
          <button disabled={busy} className={secondaryButton} onClick={() => void save()}>{busy ? "Saving..." : "Save"}</button>
          <button className={dangerButton} onClick={() => {
            if (window.confirm(`Remove ${item.role_title} from your tracker?`)) void onDelete(item.id);
          }}>Remove</button>
        </div>
      </div>
    </article>
  );
}

export default function OpportunityTracker() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [openForm, setOpenForm] = useState(false);
  const [filter, setFilter] = useState("all");

  const load = async () => {
    setError("");
    try {
      setItems(await api.opportunities());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your tracker.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.createOpportunity({
        ...form,
        company: form.company || null,
        source_url: form.source_url || null,
        follow_up_at: form.follow_up_at || null,
      });
      setForm(emptyForm);
      setOpenForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add this opportunity.");
    } finally {
      setSaving(false);
    }
  };

  const update = async (id: number, value: { status: string; notes: string; follow_up_at: string }) => {
    setError("");
    try {
      await api.updateOpportunity(id, { ...value, follow_up_at: value.follow_up_at || null });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this opportunity.");
    }
  };

  const remove = async (id: number) => {
    setError("");
    try {
      await api.deleteOpportunity(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this opportunity.");
    }
  };

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: items.length };
    statuses.forEach((status) => { result[status] = items.filter((item) => item.status === status).length; });
    return result;
  }, [items]);

  const visibleItems = filter === "all" ? items : items.filter((item) => item.status === filter);

  return (
    <>
      <PageTitle
        eyebrow="Your own list"
        title="Opportunity tracker"
        detail="Add career goals, companies, or opportunities you find yourself. Nothing is imported automatically."
        action={<button type="button" onClick={() => setOpenForm((value) => !value)} className={primaryButton}><Icon name="briefcase" className="h-4 w-4" />{openForm ? "Close form" : "Add opportunity"}</button>}
      />

      {error && <div className="mb-5"><ErrorAlert>{error}</ErrorAlert></div>}

      <div className="mb-6 flex flex-wrap gap-2">
        <button type="button" onClick={() => setFilter("all")} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${filter === "all" ? "border-accent bg-accent text-white" : "border-hairline bg-elevated text-secondary"}`}>
          All <span className="font-tabular">{counts.all}</span>
        </button>
        {statuses.map((status) => (
          <button key={status} type="button" onClick={() => setFilter(status)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${filter === status ? "border-accent bg-indigoSoft text-accent" : "border-hairline bg-elevated text-secondary"}`}>
            {status} <span className="font-tabular">{counts[status]}</span>
          </button>
        ))}
      </div>

      {openForm && (
        <form onSubmit={(event) => void add(event)} className="mb-6 rounded-[1.75rem] border border-hairline bg-elevated p-5 shadow-sm sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">Add an opportunity manually</h2>
              <p className="mt-1 text-sm text-secondary">Keep the fields you need without importing anything automatically.</p>
            </div>
            <button type="button" onClick={() => setOpenForm(false)} aria-label="Close add opportunity form" className="grid h-9 w-9 place-items-center rounded-xl border border-hairline text-muted hover:text-ink">
              <Icon name="chevron" className="h-4 w-4 rotate-180" />
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-secondary">
              Role or goal
              <input required maxLength={160} className={`${inputClass} mt-2`} placeholder="Data analyst" value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-secondary">
              Company or organization (optional)
              <input maxLength={160} className={`${inputClass} mt-2`} placeholder="Company name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-secondary">
              Source link (optional)
              <input type="url" className={`${inputClass} mt-2`} placeholder="https://..." value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-secondary">
              Status
              <select className={`${inputClass} mt-2 capitalize`} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-secondary">
              Follow-up date (optional)
              <input type="date" className={`${inputClass} mt-2`} value={form.follow_up_at} onChange={(e) => setForm({ ...form, follow_up_at: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-secondary sm:col-span-2">
              Notes (optional)
              <textarea maxLength={4000} className={`${inputClass} mt-2 min-h-24 resize-y`} placeholder="What do you want to remember or do next?" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button disabled={saving} className={primaryButton}>{saving ? "Adding..." : "Add to my tracker"}</button>
            <button type="button" onClick={() => setOpenForm(false)} className={secondaryButton}>Cancel</button>
          </div>
        </form>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-ink">Your tracked items</h2>
        <Pill tone="slate" className="font-tabular">{visibleItems.length} shown</Pill>
      </div>

      {busy ? (
        <Loading label="Loading your tracker..." />
      ) : visibleItems.length ? (
        <div className="space-y-4">
          {visibleItems.map((item) => <OpportunityCard key={item.id} item={item} onUpdate={update} onDelete={remove} />)}
        </div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-hairline bg-recessed/55 px-6 py-12 text-center">
          <div className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-full bg-indigoSoft text-accent"><Icon name="briefcase" /></div>
          <h3 className="font-display text-xl font-semibold text-ink">No opportunities in this view</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">Add a role or goal above, or choose another status filter.</p>
        </div>
      )}
    </>
  );
}
