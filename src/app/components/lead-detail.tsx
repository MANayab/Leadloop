"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { archiveLeadAction, updateLeadAction } from "@/lib/leads/actions";

type Detail = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  source: string | null;
  serviceInterest: string | null;
  estimatedValue: number | null;
  notes: string | null;
  status: string;
  lostReason: string | null;
  assignedTo: string | null;
};

type Assignee = { id: string; name: string };

const sources = ["whatsapp", "call", "walk_in", "referral", "social", "website", "other"];
const statuses = ["new", "contacted", "quoted", "won", "lost"];

export function LeadDetail({
  lead,
  assignees,
}: {
  lead: Detail;
  assignees: Assignee[];
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  return (
    <section className="panel mt-5">
      <p className="eyebrow">LEAD DETAILS</p>
      <h1 className="heading">{lead.name}</h1>
      <form
        className="mt-5 space-y-3"
        action={async (form) => {
          setBusy(true);
          const result = await updateLeadAction({
            id: lead.id,
            name: String(form.get("name") ?? ""),
            phone: String(form.get("phone") ?? ""),
            email: String(form.get("email") ?? ""),
            status: String(form.get("status") ?? "new"),
            source: String(form.get("source") ?? ""),
            serviceInterest: String(form.get("serviceInterest") ?? ""),
            estimatedValue: form.get("estimatedValue")
              ? Number(form.get("estimatedValue"))
              : undefined,
            notes: String(form.get("notes") ?? ""),
            lostReason: String(form.get("lostReason") ?? ""),
            assignedTo: String(form.get("assignedTo") ?? ""),
          });

          if (result.ok) {
            router.refresh();
          } else {
            setError("Unable to update this lead.");
          }
          setBusy(false);
        }}
      >
        <label className="block text-sm">
          Name
          <input
            name="name"
            required
            minLength={1}
            maxLength={120}
            defaultValue={lead.name}
            className="field mt-1"
          />
        </label>
        <label className="block text-sm">
          Phone
          <input name="phone" defaultValue={lead.phone ?? ""} className="field mt-1" />
        </label>
        <label className="block text-sm">
          Email
          <input
            name="email"
            type="email"
            defaultValue={lead.email ?? ""}
            className="field mt-1"
          />
        </label>
        <label className="block text-sm">
          Status
          <select name="status" defaultValue={lead.status} className="field mt-1">
            {statuses.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Source
          <select name="source" defaultValue={lead.source ?? ""} className="field mt-1">
            <option value="">Not set</option>
            {sources.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Service interest
          <input
            name="serviceInterest"
            defaultValue={lead.serviceInterest ?? ""}
            className="field mt-1"
          />
        </label>
        <label className="block text-sm">
          Estimated value (paise)
          <input
            name="estimatedValue"
            type="number"
            min="0"
            step="1"
            defaultValue={lead.estimatedValue ?? ""}
            className="field mt-1"
          />
        </label>
        <label className="block text-sm">
          Notes
          <textarea name="notes" defaultValue={lead.notes ?? ""} className="field mt-1" />
        </label>
        <label className="block text-sm">
          Assigned to
          <select name="assignedTo" defaultValue={lead.assignedTo ?? ""} className="field mt-1">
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
          <input
            name="lostReason"
            defaultValue={lead.lostReason ?? ""}
            className="field mt-1"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button className="primary w-full" disabled={busy}>
          Save changes
        </button>
      </form>
      <button
        className="secondary mt-3 w-full"
        onClick={async () => {
          if (!confirm("Archive this lead? It will be hidden from the default list.")) {
            return;
          }
          const result = await archiveLeadAction({ id: lead.id });
          if (result.ok) {
            router.push("/leads");
          } else {
            setError("Unable to archive this lead.");
          }
        }}
      >
        Archive lead
      </button>
    </section>
  );
}
