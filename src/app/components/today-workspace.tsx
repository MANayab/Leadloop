"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { updateLeadAction } from "@/lib/leads/actions";
import {
  completeFollowUpAction,
  createOrRescheduleFollowUpAction,
  snoozeFollowUpAction,
} from "@/lib/followups/actions";
import { formatOrganizationDateTime, getFollowUpPresets } from "@/lib/followups/time";

type FollowUpRowData = {
  id: string;
  leadId: string;
  leadName: string;
  phone: string | null;
  leadStatus: string;
  dueAt: Date | string;
  title: string;
  channel: string;
};

type NewLeadRowData = { id: string; name: string; phone: string | null };

function FollowUpRow({ item }: { item: FollowUpRowData }) {
  const router = useRouter();
  const presets = getFollowUpPresets();
  const [note, setNote] = useState("");
  const [showNext, setShowNext] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function complete() {
    setBusy(true);
    setError("");
    const result = await completeFollowUpAction({ id: item.id, completedNote: note });
    setBusy(false);
    if (!result.ok) {
      setError("Unable to complete this follow-up.");
      return;
    }
    setShowNext(true);
  }

  async function scheduleNext(dueAt: string) {
    setBusy(true);
    const result = await createOrRescheduleFollowUpAction({
      leadId: item.leadId,
      dueAt,
      title: item.title,
      channel: item.channel,
    });
    setBusy(false);
    if (!result.ok) {
      setError("Unable to schedule the next follow-up.");
      return;
    }
    setShowNext(false);
    router.refresh();
  }

  async function snooze(dueAt: string) {
    setBusy(true);
    const result = await snoozeFollowUpAction({ id: item.id, dueAt });
    setBusy(false);
    if (!result.ok) {
      setError("Unable to snooze this follow-up.");
      return;
    }
    router.refresh();
  }

  async function markContacted() {
    setBusy(true);
    const result = await updateLeadAction({ id: item.leadId, status: "contacted" });
    setBusy(false);
    if (!result.ok) {
      setError("Unable to update the lead status.");
      return;
    }
    router.refresh();
  }

  const tel = item.phone?.replace(/[^+\d]/g, "");

  return (
    <li className="lead-row flex-col items-stretch">
      <div className="flex w-full flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link className="font-semibold text-blue-700 underline" href={"/leads/" + item.leadId}>
            {item.leadName}
          </Link>
          <p className="muted mt-1">{item.title}</p>
          <p className="muted mt-1">
            {item.channel} · {formatOrganizationDateTime(item.dueAt)}
          </p>
        </div>
        {tel && (
          <a
            className="secondary touch inline-flex items-center"
            href={"tel:" + tel}
            aria-label={"Call " + item.leadName}
          >
            Call
          </a>
        )}
      </div>

      {!showNext ? (
        <div className="flex flex-wrap gap-2">
          <details>
            <summary className="secondary touch cursor-pointer list-none">Mark done</summary>
            <div className="mt-2 rounded-xl border border-slate-200 p-3">
              <label className="block text-sm">
                Completion note (optional)
                <textarea
                  className="field mt-1"
                  rows={2}
                  maxLength={2000}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>
              <button
                className="primary mt-2 w-full"
                type="button"
                disabled={busy}
                onClick={complete}
              >
                Confirm done
              </button>
            </div>
          </details>
          <details>
            <summary className="secondary touch cursor-pointer list-none">Snooze</summary>
            <div className="mt-2 flex flex-wrap gap-2">
              {presets.map((preset) => (
                <button
                  className="secondary touch"
                  key={preset.id}
                  type="button"
                  disabled={busy}
                  onClick={() => snooze(preset.dueAt)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </details>
        </div>
      ) : (
        <div className="w-full rounded-xl bg-slate-50 p-3">
          <p className="font-semibold">Schedule the next follow-up?</p>
          <p className="muted mt-1">Choose a preset or skip for now.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                className="secondary touch"
                key={preset.id}
                type="button"
                disabled={busy}
                onClick={() => scheduleNext(preset.dueAt)}
              >
                {preset.label}
              </button>
            ))}
            <button
              className="touch text-sm underline"
              type="button"
              onClick={() => {
                setShowNext(false);
                router.refresh();
              }}
            >
              Skip
            </button>
          </div>
          {item.leadStatus === "new" && (
            <button
              className="secondary mt-3 w-full"
              type="button"
              disabled={busy}
              onClick={markContacted}
            >
              Mark lead as contacted
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  );
}

function NewLeadRow({ lead }: { lead: NewLeadRowData }) {
  const tel = lead.phone?.replace(/[^+\d]/g, "");
  return (
    <li className="lead-row">
      <div className="min-w-0">
        <Link className="font-semibold text-blue-700 underline" href={"/leads/" + lead.id}>
          {lead.name}
        </Link>
        <p className="muted mt-1">No open follow-up</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tel && (
          <a className="secondary touch" href={"tel:" + tel} aria-label={"Call " + lead.name}>
            Call
          </a>
        )}
        <Link className="secondary touch inline-flex items-center" href={"/leads/" + lead.id}>
          Schedule
        </Link>
      </div>
    </li>
  );
}

function Section({ title, items }: { title: string; items: FollowUpRowData[] }) {
  return (
    <section className="mt-6" aria-label={title}>
      <h2 className="text-lg font-semibold">
        {title} <span className="muted">({items.length})</span>
      </h2>
      {items.length ? (
        <ul className="mt-3 space-y-3">
          {items.map((item) => (
            <FollowUpRow item={item} key={item.id} />
          ))}
        </ul>
      ) : (
        <p className="muted mt-2">Nothing here.</p>
      )}
    </section>
  );
}

export function TodayWorkspace({
  overview,
}: {
  overview: {
    scope: "mine" | "everyone";
    canViewEveryone: boolean;
    overdue: FollowUpRowData[];
    dueToday: FollowUpRowData[];
    upcoming: FollowUpRowData[];
    newLeads: NewLeadRowData[];
  };
}) {
  const hasItems =
    overview.overdue.length +
      overview.dueToday.length +
      overview.upcoming.length +
      overview.newLeads.length >
    0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">YOUR NEXT ACTIONS</p>
          <h1 className="heading">Today</h1>
          <p className="muted mt-2">Times shown in Asia/Kolkata.</p>
        </div>
        {overview.canViewEveryone && (
          <nav aria-label="Today assignment scope" className="flex gap-2">
            <Link
              className={
                "touch inline-flex items-center " +
                (overview.scope === "mine" ? "primary" : "secondary")
              }
              href="/today"
              aria-current={overview.scope === "mine" ? "page" : undefined}
            >
              Mine
            </Link>
            <Link
              className={
                "touch inline-flex items-center " +
                (overview.scope === "everyone" ? "primary" : "secondary")
              }
              href="/today?scope=everyone"
              aria-current={overview.scope === "everyone" ? "page" : undefined}
            >
              Everyone
            </Link>
          </nav>
        )}
      </div>

      {!hasItems && (
        <div className="empty-state mt-6">
          <h2 className="font-semibold">nothing due, nice</h2>
          <p className="muted mt-1">You are clear for now.</p>
        </div>
      )}

      <Section title="Overdue" items={overview.overdue} />
      <Section title="Due today" items={overview.dueToday} />
      <Section title="Upcoming (next 7 days)" items={overview.upcoming} />

      <section className="mt-6" aria-label="New leads with no follow-up">
        <h2 className="text-lg font-semibold">
          New leads with no follow-up <span className="muted">({overview.newLeads.length})</span>
        </h2>
        {overview.newLeads.length ? (
          <ul className="mt-3 space-y-3">
            {overview.newLeads.map((lead) => (
              <NewLeadRow key={lead.id} lead={lead} />
            ))}
          </ul>
        ) : (
          <p className="muted mt-2">No new leads waiting for a first follow-up.</p>
        )}
      </section>
    </div>
  );
}
