"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { updateLeadAction } from "@/lib/leads/actions";
import { completeFollowUpAction, createOrRescheduleFollowUpAction } from "@/lib/followups/actions";
import {
  formatOrganizationDateTime,
  formatUtcAsLocalInput,
  getFollowUpPresets,
  localDateTimeToUtc,
} from "@/lib/followups/time";

type FollowUpItem = {
  id: string;
  leadId: string;
  dueAt: Date | string;
  title: string;
  channel: string;
  status: string;
  completedAt: Date | string | null;
  completedNote: string | null;
  createdAt: Date | string;
};

export function FollowUpPanel({
  leadId,
  leadStatus,
  openFollowUp,
  history,
}: {
  leadId: string;
  leadStatus: string;
  openFollowUp: FollowUpItem | null;
  history: FollowUpItem[];
}) {
  const router = useRouter();
  const presets = getFollowUpPresets();
  const initialPreset = presets.find((preset) => preset.id === "tomorrow") ?? presets[0];
  const [title, setTitle] = useState(openFollowUp?.title ?? "Follow up");
  const [channel, setChannel] = useState(openFollowUp?.channel ?? "other");
  const [dueLocal, setDueLocal] = useState(
    openFollowUp ? formatUtcAsLocalInput(openFollowUp.dueAt) : (initialPreset?.localValue ?? ""),
  );
  const [completionNote, setCompletionNote] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [nextPrompt, setNextPrompt] = useState<{ title: string; channel: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function schedule(dueAt: string, nextTitle = title, nextChannel = channel) {
    setBusy(true);
    setError("");
    const result = await createOrRescheduleFollowUpAction({
      leadId,
      dueAt,
      title: nextTitle,
      channel: nextChannel,
    });
    setBusy(false);

    if (!result.ok) {
      setError("Unable to schedule this follow-up.");
      return;
    }

    setNextPrompt(null);
    setIsCompleted(false);
    router.refresh();
  }

  async function complete() {
    if (!openFollowUp) return;
    setBusy(true);
    setError("");
    const result = await completeFollowUpAction({
      id: openFollowUp.id,
      completedNote: completionNote,
    });
    setBusy(false);

    if (!result.ok) {
      setError("Unable to complete this follow-up.");
      return;
    }

    setIsCompleted(true);
    setNextPrompt({ title: openFollowUp.title, channel: openFollowUp.channel });
    setCompletionNote("");
    router.refresh();
  }

  async function markContacted() {
    setBusy(true);
    const result = await updateLeadAction({ id: leadId, status: "contacted" });
    setBusy(false);

    if (!result.ok) {
      setError("Unable to update the lead status.");
      return;
    }

    router.refresh();
  }

  return (
    <section className="panel mt-5" aria-labelledby="follow-up-heading">
      <p className="eyebrow">NEXT ACTION</p>
      <h2 id="follow-up-heading" className="mt-1 text-xl font-semibold">
        Follow-up
      </h2>

      {openFollowUp && !isCompleted && (
        <div className="mt-4 rounded-xl border border-slate-200 p-4">
          <p className="text-sm font-semibold">{openFollowUp.title}</p>
          <p className="muted mt-1">
            {openFollowUp.channel} · Due {formatOrganizationDateTime(openFollowUp.dueAt)}
          </p>
          <label className="mt-3 block text-sm">
            Completion note (optional)
            <textarea
              className="field mt-1"
              rows={2}
              maxLength={2000}
              value={completionNote}
              onChange={(event) => setCompletionNote(event.target.value)}
            />
          </label>
          <button className="primary mt-3 w-full" type="button" disabled={busy} onClick={complete}>
            Mark done
          </button>
        </div>
      )}

      {!nextPrompt && leadStatus !== "won" && leadStatus !== "lost" && (
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            try {
              await schedule(localDateTimeToUtc(dueLocal).toISOString());
            } catch {
              setError("Choose a valid date and time.");
            }
          }}
        >
          <label className="block text-sm">
            Action or note
            <input
              className="field mt-1"
              required
              minLength={1}
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="block text-sm">
            Channel hint
            <select
              className="field mt-1"
              value={channel}
              onChange={(event) => setChannel(event.target.value)}
            >
              <option value="call">Call</option>
              <option value="whatsapp">WhatsApp (manual)</option>
              <option value="visit">Visit</option>
              <option value="other">Other</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                className="secondary touch"
                key={preset.id}
                type="button"
                onClick={() => setDueLocal(preset.localValue)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <label className="block text-sm">
            Custom date and time (Asia/Kolkata)
            <input
              className="field mt-1"
              type="datetime-local"
              required
              value={dueLocal}
              onChange={(event) => setDueLocal(event.target.value)}
            />
          </label>
          <button className="primary w-full" type="submit" disabled={busy || !dueLocal}>
            {openFollowUp ? "Reschedule follow-up" : "Schedule follow-up"}
          </button>
        </form>
      )}

      {(leadStatus === "won" || leadStatus === "lost") && !openFollowUp && (
        <p className="muted mt-3">Follow-ups are closed for {leadStatus} leads.</p>
      )}

      {nextPrompt && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <h3 className="font-semibold">Schedule the next follow-up?</h3>
          <p className="muted mt-1">Choose a time or skip for now.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                className="secondary touch"
                key={preset.id}
                type="button"
                disabled={busy}
                onClick={() => schedule(preset.dueAt, nextPrompt.title, nextPrompt.channel)}
              >
                {preset.label}
              </button>
            ))}
            <button
              className="touch text-sm underline"
              type="button"
              onClick={() => setNextPrompt(null)}
            >
              Skip
            </button>
          </div>
          {leadStatus === "new" && (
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
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {history.length > 0 && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="font-semibold">Recent history</h3>
          <ul className="mt-2 space-y-3">
            {history.map((item) => (
              <li className="text-sm" key={item.id}>
                <span className="font-medium">{item.title}</span>
                <span className="muted">
                  {" "}
                  · {item.status} · {formatOrganizationDateTime(item.dueAt)}
                </span>
                {item.completedNote && <p className="muted mt-1">{item.completedNote}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
