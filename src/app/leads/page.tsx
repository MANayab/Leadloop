import { redirect } from "next/navigation";

import { listLeadAssignees, listLeads } from "@/lib/leads/dal";

import { AppShell } from "../components/app-shell";
import { LeadsWorkspace } from "../components/leads-workspace";

export default async function LeadsPage() {
  let initial;
  let assignees;

  try {
    [initial, assignees] = await Promise.all([
      listLeads({ limit: 20 }),
      listLeadAssignees(),
    ]);
  } catch {
    redirect("/onboarding");
  }

  return (
    <AppShell active="leads">
      <LeadsWorkspace initial={initial} assignees={assignees} />
    </AppShell>
  );
}
