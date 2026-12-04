import Link from "next/link";
import { notFound } from "next/navigation";

import { getLead, listLeadAssignees } from "@/lib/leads/dal";
import { listLeadFollowUps } from "@/lib/followups/dal";

import { AppShell } from "../../components/app-shell";
import { FollowUpPanel } from "../../components/follow-up-panel";
import { LeadDetail } from "../../components/lead-detail";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let lead;
  let assignees;
  let followUpData;

  try {
    [lead, assignees, followUpData] = await Promise.all([
      getLead({ id }),
      listLeadAssignees(),
      listLeadFollowUps({ leadId: id }),
    ]);
  } catch {
    notFound();
  }

  return (
    <AppShell>
      <Link href="/leads" className="text-sm text-blue-700 underline">
        ← All leads
      </Link>
      <LeadDetail lead={lead} assignees={assignees} />
      <FollowUpPanel
        leadId={lead.id}
        leadStatus={lead.status}
        openFollowUp={followUpData.open}
        history={followUpData.history}
      />
    </AppShell>
  );
}
