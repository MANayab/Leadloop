import Link from "next/link";
import { notFound } from "next/navigation";

import { getLead, listLeadAssignees } from "@/lib/leads/dal";

import { AppShell } from "../../components/app-shell";
import { LeadDetail } from "../../components/lead-detail";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let lead;
  let assignees;

  try {
    [lead, assignees] = await Promise.all([getLead({ id }), listLeadAssignees()]);
  } catch {
    notFound();
  }

  return (
    <AppShell>
      <Link href="/leads" className="text-sm text-blue-700 underline">
        ← All leads
      </Link>
      <LeadDetail lead={lead} assignees={assignees} />
    </AppShell>
  );
}
