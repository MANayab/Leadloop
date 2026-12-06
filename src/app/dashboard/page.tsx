import Link from "next/link";
import { redirect } from "next/navigation";

import {
  AccessDeniedError,
  AuthenticationRequiredError,
  InvalidInputError,
} from "@/lib/auth/errors";
import { getDashboardMetrics } from "@/lib/dashboard/dal";
import { parseDashboardPeriodQuery, type DashboardPeriodQuery } from "@/lib/dashboard/query";

import { AppShell } from "../components/app-shell";
import { DashboardPeriodSelector } from "../components/dashboard-period-selector";
import { DashboardWorkspace } from "../components/dashboard-workspace";

const defaultSelection = { type: "30_days" } as const;

function InvalidDashboardPeriod() {
  return (
    <>
      <p className="eyebrow">YOUR BUSINESS AT A GLANCE</p>
      <h1 className="heading">Dashboard</h1>

      <div role="alert" className="panel mt-6">
        <p>That reporting period is not valid.</p>
        <Link
          href="/dashboard?period=30_days"
          className="secondary touch mt-3 inline-flex items-center justify-center"
        >
          Use the default period
        </Link>
      </div>

      <DashboardPeriodSelector selection={defaultSelection} />
    </>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardPeriodQuery>;
}) {
  const now = new Date();
  const params = await searchParams;
  const parsed = parseDashboardPeriodQuery(params);

  if (!parsed.valid) {
    return (
      <AppShell active="today">
        <InvalidDashboardPeriod />
      </AppShell>
    );
  }

  try {
    const metrics = await getDashboardMetrics(parsed.selection, now);

    return (
      <AppShell active="today">
        <DashboardWorkspace metrics={metrics} selection={parsed.selection} />
      </AppShell>
    );
  } catch (error) {
    if (error instanceof InvalidInputError) {
      return (
        <AppShell active="today">
          <InvalidDashboardPeriod />
        </AppShell>
      );
    }

    if (error instanceof AuthenticationRequiredError) {
      redirect("/sign-in");
    }

    if (error instanceof AccessDeniedError) {
      redirect("/onboarding");
    }

    throw error;
  }
}
