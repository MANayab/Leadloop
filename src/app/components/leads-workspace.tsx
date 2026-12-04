"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  createLeadAction,
  findPossibleDuplicatesAction,
  listLeadsAction,
} from "@/lib/leads/actions";

type Lead = {
  id: string;
  name: string;
  phone: string | null;
  status: string;
  source: string | null;
  createdAt: Date;
};

type Duplicate = { id: string; name: string; status: string };
type Assignee = { id: string; name: string };

const sourceOptions = ["whatsapp", "call", "walk_in", "referral", "social", "website", "other"];
const statuses = ["new", "contacted", "quoted", "won", "lost"];

export function LeadsWorkspace({
  initial,
  assignees,
}: {
  initial: { items: Lead[]; nextCursor: string | null };
  assignees: Assignee[];
}) {
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [pending, setPending] = useState<Record<string, string>>({});

  async function refresh(next?: string) {
    setLoading(true);
    setError("");

    const result = await listLeadsAction({
      search,
      status: status || undefined,
      cursor: next,
      limit: 20,
    });

    if (result.ok) {
      setItems(next ? [...items, ...result.data.items] : result.data.items);
      setCursor(result.data.nextCursor);
    } else {
      setError("Leads could not be loaded. Refresh and try again.");
    }

    setLoading(false);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void refresh();
    }, 250);

    return () => clearTimeout(timer);
  }, [search, status]);

  async function save(form: FormData, force = false) {
    const data = {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      email: String(form.get("email") ?? ""),
      source: String(form.get("source") ?? "") || undefined,
      serviceInterest: String(form.get("serviceInterest") ?? ""),
      estimatedValue: form.get("estimatedValue")
        ? Number(form.get("estimatedValue"))
        : undefined,
      notes: String(form.get("notes") ?? ""),
      lostReason: String(form.get("lostReason") ?? ""),
      assignedTo: String(form.get("assignedTo") ?? ""),
    };

    if (!force && data.phone.trim()) {
      const duplicateResult = await findPossibleDuplicatesAction({ phone: data.phone });

      if (!duplicateResult.ok) {
        setError("Duplicate check failed. Please try again.");
        return;
      }

      if (duplicateResult.data.length > 0) {
        setDuplicates(duplicateResult.data);
        setPending(
          Object.fromEntries(Array.from(form.entries()).map(([key, value]) => [key, String(value)])),
        );
        return;
      }
    }

    const result = await createLeadAction(data);

    if (result.ok) {
      setOpen(false);
      setDuplicates([]);
      setPending({});
      await refresh();
    } else {
      setError("Lead could not be saved. Check the fields and try again.");
    }
  }

  return (
    <section>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">YOUR PIPELINE</p>
          <h1 className="heading">Leads</h1>
          <p className="muted">Keep every enquiry moving.</p>
        </div>
        <button className="primary hidden sm:inline-flex" onClick={() => setOpen(true)}>
          ＋ Add lead
        </button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_180px]">
        <label className="sr-only" htmlFor="lead-search">
          Search leads by name or phone
        </label>
        <input
          id="lead-search"
          className="field"
          placeholder="Search name or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="sr-only" htmlFor="lead-status">
          Filter by status
        </label>
        <select
          id="lead-status"
          className="field"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {value[0]?.toUpperCase() + value.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <div className="mt-5 space-y-3" aria-live="polite">
        {loading && <p className="muted">Loading leads…</p>}
        {!loading && items.length === 0 && (
          <div className="empty-state">
            <h2 className="font-semibold">No leads yet</h2>
            <p className="muted mt-1">Add your first enquiry to get started.</p>
            <button className="primary mt-4" onClick={() => setOpen(true)}>
              Add your first lead
            </button>
          </div>
        )}
        {items.map((lead) => (
          <Link key={lead.id} href={`/leads/${lead.id}`} className="lead-row">
            <span className="min-w-0">
              <strong className="block truncate">{lead.name}</strong>
              <span className="muted text-sm">
                {lead.phone || "No phone"} · {lead.source || "Source not set"}
              </span>
            </span>
            <span className="status">{lead.status}</span>
          </Link>
        ))}
      </div>

      {cursor && (
        <button className="secondary mt-5 w-full" disabled={loading} onClick={() => refresh(cursor)}>
          Load more
        </button>
      )}

      <button
        aria-label="Add lead"
        className="fab sm:hidden"
        onClick={() => setOpen(true)}
      >
        ＋
      </button>

      {open && (
        <div className="modal-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-add-title"
            className="panel modal"
          >
            <div className="flex items-center justify-between">
              <h2 id="quick-add-title" className="text-xl font-semibold">
                Add a lead
              </h2>
              <button
                className="touch"
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form action={async (form) => save(form)} className="mt-4 space-y-3">
              <label className="block text-sm font-medium">
                Name *
                <input
                  name="name"
                  required
                  minLength={1}
                  maxLength={120}
                  className="field mt-1"
                  autoFocus
                />
              </label>
              <label className="block text-sm font-medium">
                Phone
                <input
                  name="phone"
                  type="tel"
                  className="field mt-1"
                  placeholder="+91…"
                />
              </label>

              <button
                type="button"
                className="secondary w-full"
                aria-expanded={more}
                onClick={() => setMore(!more)}
              >
                {more ? "Hide additional details" : "＋ Add more"}
              </button>

              {more && (
                <div className="space-y-3">
                  <label className="block text-sm">
                    Email
                    <input name="email" type="email" className="field mt-1" />
                  </label>
                  <label className="block text-sm">
                    Source
                    <select name="source" className="field mt-1">
                      <option value="">Choose source</option>
                      {sourceOptions.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    Service interest
                    <input name="serviceInterest" maxLength={160} className="field mt-1" />
                  </label>
                  <label className="block text-sm">
                    Assigned to
                    <select name="assignedTo" className="field mt-1">
                      <option value="">Unassigned</option>
                      {assignees.map((assignee) => (
                        <option key={assignee.id} value={assignee.id}>
                          {assignee.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    Lost reason
                    <input name="lostReason" maxLength={500} className="field mt-1" />
                  </label>
                  <label className="block text-sm">
                    Estimated value (paise)
                    <input
                      name="estimatedValue"
                      type="number"
                      min="0"
                      step="1"
                      className="field mt-1"
                    />
                  </label>
                  <label className="block text-sm">
                    Notes
                    <textarea name="notes" maxLength={5000} className="field mt-1" />
                  </label>
                </div>
              )}

              {duplicates.length > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
                  <p className="text-sm font-semibold">Possible duplicate</p>
                  <p className="mt-1 text-sm">A lead with this phone number already exists:</p>
                  {duplicates.map((duplicate) => (
                    <Link
                      key={duplicate.id}
                      href={`/leads/${duplicate.id}`}
                      className="block py-1 text-sm text-blue-800 underline"
                    >
                      {duplicate.name} · {duplicate.status}
                    </Link>
                  ))}
                  <button
                    type="button"
                    className="secondary mt-2 w-full"
                    onClick={() => {
                      const form = new FormData();
                      Object.entries(pending).forEach(([key, value]) => form.set(key, value));
                      void save(form, true);
                    }}
                  >
                    Save anyway
                  </button>
                </div>
              )}

              <button className="primary w-full" type="submit">
                Save lead
              </button>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
