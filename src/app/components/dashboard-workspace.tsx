import { formatInr } from "@/lib/finance/money";
import type {
  DashboardFollowupMetrics,
  DashboardMemberMetrics,
  DashboardOwnerAdminMetrics,
} from "@/lib/dashboard/dal";
import type { DashboardPeriodSelection } from "@/lib/dashboard/schema";

import { DashboardPeriodSelector } from "./dashboard-period-selector";

type DashboardMetrics =
  | DashboardOwnerAdminMetrics
  | DashboardMemberMetrics;

type DashboardLeadMetrics = DashboardMemberMetrics["leads"];

function formatLeadSource(source: string | null): string {
  if (source === null) {
    return "Unspecified";
  }

  switch (source) {
    case "whatsapp":
      return "WhatsApp";
    case "call":
      return "Call";
    case "walk_in":
      return "Walk-in";
    case "referral":
      return "Referral";
    case "social":
      return "Social";
    case "website":
      return "Website";
    case "other":
      return "Other";
    default:
      return source;
  }
}

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <article className="panel">
      <p className="muted">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
      {description ? <p className="muted mt-1">{description}</p> : null}
    </article>
  );
}

function LeadsSection({
  metrics,
}: {
  metrics: DashboardLeadMetrics;
}) {
  return (
    <section className="mt-6" aria-labelledby="dashboard-leads-heading">
      <div className="mb-3">
        <p className="eyebrow">YOUR PIPELINE</p>
        <h2 id="dashboard-leads-heading" className="mt-1 text-xl font-bold">
          Leads
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total leads" value={metrics.total} />
        <MetricCard label="Won leads" value={metrics.won} />
        <MetricCard label="New in period" value={metrics.newInPeriod} />
        <MetricCard
          label="Conversion"
          value={
            metrics.conversionPercentage === null
              ? "—"
              : `${metrics.conversionPercentage.toFixed(2)}%`
          }
          description={
            metrics.conversionPercentage === null
              ? "No leads in this period"
              : undefined
          }
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="panel">
          <h3 className="font-semibold">Leads by status</h3>
          {metrics.byStatus.length ? (
            <ul className="mt-3 space-y-3">
              {metrics.byStatus.map((item) => (
                <li
                  key={item.status}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="capitalize">
                    {item.status.replace(/_/g, " ")}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {item.count}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-2">No leads in this period.</p>
          )}
        </div>

        <div className="panel">
          <h3 className="font-semibold">Leads by source</h3>
          {metrics.bySource.length ? (
            <ul className="mt-3 space-y-3">
              {metrics.bySource.map((item, index) => (
                <li
                  key={`${item.source ?? "unknown"}-${index}`}
                  className="flex items-center justify-between gap-3"
                >
                  <span>{formatLeadSource(item.source)}</span>
                  <span className="font-semibold tabular-nums">
                    {item.count}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-2">No lead sources in this period.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function FollowupsSection({
  metrics,
}: {
  metrics: DashboardFollowupMetrics;
}) {
  return (
    <section className="mt-6" aria-labelledby="dashboard-followups-heading">
      <p className="eyebrow">STAY ON TRACK</p>
      <h2
        id="dashboard-followups-heading"
        className="mb-3 mt-1 text-xl font-bold"
      >
        Follow-ups
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Open" value={metrics.openCount} />
        <MetricCard label="Overdue" value={metrics.overdueCount} />
        <MetricCard label="Due today" value={metrics.dueTodayCount} />
        <MetricCard
          label="Completed in period"
          value={metrics.completedInPeriodCount}
        />
      </div>
    </section>
  );
}

function MemberDashboard({
  metrics,
}: {
  metrics: DashboardMemberMetrics;
}) {
  return (
    <>
      <LeadsSection metrics={metrics.leads} />
      <FollowupsSection metrics={metrics.followups} />
    </>
  );
}

function OwnerAdminDashboard({
  metrics,
}: {
  metrics: DashboardOwnerAdminMetrics;
}) {
  return (
    <>
      <LeadsSection metrics={metrics.leads} />
      <FollowupsSection metrics={metrics.followups} />

      <section className="mt-6" aria-labelledby="dashboard-quotations-heading">
        <p className="eyebrow">SALES PROGRESS</p>
        <h2
          id="dashboard-quotations-heading"
          className="mb-3 mt-1 text-xl font-bold"
        >
          Quotations
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MetricCard
            label="Sent in period"
            value={metrics.quotations.sentInPeriodCount}
          />
          <MetricCard
            label="Accepted in period"
            value={metrics.quotations.acceptedInPeriodCount}
          />
        </div>
      </section>

      <section className="mt-6" aria-labelledby="dashboard-finance-heading">
        <p className="eyebrow">CASH AND COLLECTIONS</p>
        <h2
          id="dashboard-finance-heading"
          className="mb-3 mt-1 text-xl font-bold"
        >
          Finance
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Invoiced in period"
            value={formatInr(metrics.invoices.invoicedTotalPaise)}
          />
          <MetricCard
            label="Net payments received"
            value={formatInr(metrics.paymentsReceivedNetPaise)}
          />
          <MetricCard
            label="Outstanding"
            value={formatInr(metrics.outstanding.outstandingPaise)}
          />
          <MetricCard
            label="Overdue invoices"
            value={metrics.outstanding.overdueCount}
          />
          <MetricCard
            label="Overdue amount"
            value={formatInr(metrics.outstanding.overduePaise)}
          />
        </div>

        <div className="panel mt-5">
          <h3 className="font-semibold">Invoice activity</h3>
          {metrics.invoices.series.length ? (
            <ul className="mt-3 space-y-3">
              {metrics.invoices.series.map((item) => (
                <li
                  key={item.issueDate}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium">{item.issueDate}</p>
                    <p className="muted">
                      {item.count} {item.count === "1" ? "invoice" : "invoices"}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">
                    {formatInr(item.invoicedPaise)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-2">No invoices in this period.</p>
          )}
        </div>
      </section>
    </>
  );
}

export function DashboardWorkspace({
  metrics,
  selection,
}: {
  metrics: DashboardMetrics;
  selection: DashboardPeriodSelection;
}) {
  return (
    <>
      <p className="eyebrow">YOUR BUSINESS AT A GLANCE</p>
      <h1 className="heading">Dashboard</h1>
      <p className="muted mt-2">
        {metrics.period.startDate} – {metrics.period.endDate}
      </p>

      <DashboardPeriodSelector selection={selection} />

      {metrics.role === "member" ? (
        <MemberDashboard metrics={metrics} />
      ) : (
        <OwnerAdminDashboard metrics={metrics} />
      )}
    </>
  );
}
