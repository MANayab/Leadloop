import Link from "next/link";
import { notFound } from "next/navigation";

import { getInvoice, getQuotation, listLeadFinancialRecords } from "@/lib/finance/dal";
import { listLeadFollowUps } from "@/lib/followups/dal";
import { getLead, listLeadAssignees } from "@/lib/leads/dal";

import { AppShell } from "../../components/app-shell";
import { FinancePanel } from "../../components/finance-panel";
import { FollowUpPanel } from "../../components/follow-up-panel";
import { LeadDetail } from "../../components/lead-detail";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let lead;
  let assignees;
  let followUpData;
  let financeRows;

  try {
    [lead, assignees, followUpData, financeRows] = await Promise.all([
      getLead({ id }),
      listLeadAssignees(),
      listLeadFollowUps({ leadId: id }),
      listLeadFinancialRecords({ leadId: id }),
    ]);
  } catch {
    notFound();
  }

  const [quotations, invoices] = await Promise.all([
    Promise.all(financeRows.quotations.map((quote) => getQuotation({ id: quote.id }))),
    Promise.all(financeRows.invoices.map((invoice) => getInvoice({ id: invoice.id }))),
  ]);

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
      <FinancePanel
        leadId={lead.id}
        leadName={lead.name}
        quotations={quotations}
        invoices={invoices}
        role={financeRows.role}
      />
    </AppShell>
  );
}
