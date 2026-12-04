import Link from "next/link";
import { notFound } from "next/navigation";

import { getLead, listLeadAssignees } from "@/lib/leads/dal";
import { listLeadFollowUps } from "@/lib/followups/dal";
import { getInvoice, getQuotation, listLeadFinancialRecords } from "@/lib/finance/dal";

import { AppShell } from "../../components/app-shell";
import { FollowUpPanel } from "../../components/follow-up-panel";
import { LeadDetail } from "../../components/lead-detail";
import { FinancePanel } from "../../components/finance-panel";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let lead;
  let assignees;
  let followUpData;
  let financialData;

  try {
    [lead, assignees, followUpData] = await Promise.all([
      getLead({ id }),
      listLeadAssignees(),
      listLeadFollowUps({ leadId: id }),
      listLeadFinancialRecords({ leadId: id }),
    ]);
    financialData = await Promise.all([
      Promise.all(financialData.quotations.map((quote) => getQuotation({ id: quote.id }))),
      Promise.all(financialData.invoices.map((invoice) => getInvoice({ id: invoice.id }))),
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
