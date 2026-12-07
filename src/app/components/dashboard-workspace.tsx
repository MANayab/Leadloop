import Link from "next/link";

import { formatInr } from "@/lib/finance/money";
import type {
  DashboardFollowupMetrics,
  DashboardMemberMetrics,
  DashboardOwnerAdminMetrics,
} from "@/lib/dashboard/dal";
import type { DashboardPeriodSelection } from "@/lib/dashboard/schema";

import { DashboardPeriodSelector } from "./dashboard-period-selector";

type DashboardMetrics = DashboardOwnerAdminMetrics | DashboardMemberMetrics;
type DashboardLeadMetrics = DashboardMemberMetrics["leads"];

function MetricCard({
  label,
  value,
  note,
  tone = "green",
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "green" | "blue" | "violet" | "amber";
}) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <p className="metric-label">{label}</p>
      <p className="metric-value tabular-nums">{value}</p>
      {note ? <p className="metric-note">{note}</p> : null}
    </article>
  );
}

function SectionHeading({
  eyebrow,
  title,
  href,
}: {
  eyebrow: string;
  title: string;
  href?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-1">{title}</h2>
      </div>
      {href ? (
        <Link href={href} className="text-sm font-bold text-emerald-700">
          View all →
        </Link>
      ) : null}
    </div>
  );
}

function formatLeadSource(source: string | null): string {
  if (!source) return "Unspecified";

  const labels: Record<string, string> = {
    whatsapp: "WhatsApp",
    call: "Phone call",
    walk_in: "Walk-in",
    referral: "Referral",
    social: "Social media",
    website: "Website",
    other: "Other",
  };

  return labels[source] ?? source;
}

function LeadsSection({ metrics }: { metrics: DashboardLeadMetrics }) {
  const stages = [
    { label: "Enquiry", glyph: "✳" },
    { label: "Lead", glyph: "◎" },
    { label: "Follow-up", glyph: "◷" },
    { label: "Quotation", glyph: "▤" },
    { label: "Payment", glyph: "✓" },
  ];

  return (
    <section className="mt-7" aria-labelledby="dashboard-leads-heading">
      <SectionHeading eyebrow="YOUR PIPELINE" title="Sales at a glance" href="/leads" />
      <div className="panel">
        <div className="pipeline-track" aria-label="Enquiry to payment workflow">
          {stages.map((stage, index) => (
            <div
              className={`pipeline-step ${index < 2 ? "is-done" : index === 2 ? "is-active" : ""}`}
              key={stage.label}
            >
              <span className="pipeline-dot" aria-hidden="true">
                {stage.glyph}
              </span>
              <span>{stage.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricCard label="Total leads" value={metrics.total} tone="green" />
          <MetricCard label="New enquiries" value={metrics.newInPeriod} tone="blue" />
          <MetricCard label="Won leads" value={metrics.won} tone="violet" />
          <MetricCard
            label="Conversion"
            value={
              metrics.conversionPercentage === null
                ? "—"
                : `${metrics.conversionPercentage.toFixed(1)}%`
            }
            note={
              metrics.conversionPercentage === null
                ? "No leads in this period"
                : "Lead conversion"
            }
            tone="amber"
          />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="panel">
          <h3 className="font-bold tracking-tight">Leads by status</h3>
          {metrics.byStatus.length ? (
            <ul className="mt-4 space-y-3">
              {metrics.byStatus.map((item) => (
                <li
                  key={item.status}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="capitalize text-slate-600">
                    {item.status.replace(/_/g, " ")}
                  </span>
                  <span className="font-bold tabular-nums">{item.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-3">No leads in this period yet.</p>
          )}
        </div>
        <div className="panel">
          <h3 className="font-bold tracking-tight">Where enquiries come from</h3>
          {metrics.bySource.length ? (
            <ul className="mt-4 space-y-3">
              {metrics.bySource.map((item, index) => (
                <li
                  key={`${item.source ?? "unknown"}-${index}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-slate-600">{formatLeadSource(item.source)}</span>
                  <span className="font-bold tabular-nums">{item.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-3">Source insights appear as enquiries arrive.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function FollowupsSection({ metrics }: { metrics: DashboardFollowupMetrics }) {
  return (
    <section className="mt-7" aria-labelledby="dashboard-followups-heading">
      <SectionHeading eyebrow="KEEP MOMENTUM" title="Follow-ups" />
      <div className="metric-grid">
        <MetricCard label="Open tasks" value={metrics.openCount} tone="green" />
        <MetricCard label="Overdue" value={metrics.overdueCount} tone="amber" />
        <MetricCard label="Due today" value={metrics.dueTodayCount} tone="blue" />
        <MetricCard label="Completed" value={metrics.completedInPeriodCount} tone="violet" />
      </div>
      <Link
        href="/today"
        className="secondary mt-4 inline-flex items-center justify-center"
      >
        Open today's follow-ups →
      </Link>
    </section>
  );
}

function MemberDashboard({ metrics }: { metrics: DashboardMemberMetrics }) {
  return (
    <>
      <LeadsSection metrics={metrics.leads} />
      <FollowupsSection metrics={metrics.followups} />
    </>
  );
}

function OwnerAdminDashboard({ metrics }: { metrics: DashboardOwnerAdminMetrics }) {
  return (
    <>
      <LeadsSection metrics={metrics.leads} />
      <FollowupsSection metrics={metrics.followups} />
      <section className="mt-7" aria-labelledby="dashboard-quotations-heading">
        <SectionHeading eyebrow="SALES PROGRESS" title="Quotations" />
        <div className="metric-grid">
          <MetricCard
            label="Sent this period"
            value={metrics.quotations.sentInPeriodCount}
            tone="violet"
          />
          <MetricCard
            label="Accepted"
            value={metrics.quotations.acceptedInPeriodCount}
            tone="green"
          />
        </div>
      </section>
      <section className="mt-7" aria-labelledby="dashboard-finance-heading">
        <SectionHeading eyebrow="CASH AND COLLECTIONS" title="Finance overview" />
        <div className="metric-grid">
          <MetricCard
            label="Invoiced"
            value={formatInr(metrics.invoices.invoicedTotalPaise)}
            tone="blue"
          />
          <MetricCard
            label="Payments received"
            value={formatInr(metrics.paymentsReceivedNetPaise)}
            tone="green"
          />
          <MetricCard
            label="Outstanding"
            value={formatInr(metrics.outstanding.outstandingPaise)}
            tone="amber"
          />
          <MetricCard
            label="Overdue invoices"
            value={metrics.outstanding.overdueCount}
            tone="violet"
          />
        </div>
        <div className="panel mt-4">
          <h3 className="font-bold tracking-tight">Invoice activity</h3>
          {metrics.invoices.series.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {metrics.invoices.series.map((item) => (
                <li
                  key={item.issueDate}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="font-semibold">{item.issueDate}</p>
                    <p className="muted">
                      {item.count} {item.count === "1" ? "invoice" : "invoices"}
                    </p>
                  </div>
                  <p className="font-bold tabular-nums">{formatInr(item.invoicedPaise)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-3">No invoices in this period.</p>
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
    <div className="stagger-in">
      <section className="dashboard-hero">
        <p className="eyebrow">YOUR BUSINESS, IN ONE PLACE</p>
        <h1 className="heading mt-2">Good morning.</h1>
        <p className="muted mt-2 max-w-xl">
          A clear view of every enquiry, follow-up and sale. Keep the next step moving.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            href="/leads"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-bold text-emerald-800 shadow-sm"
          >
            View leads →
          </Link>
          <span className="text-xs font-semibold text-white/75">
            {metrics.period.startDate} – {metrics.period.endDate}
          </span>
        </div>
      </section>

      <div className="mt-5">
        <DashboardPeriodSelector selection={selection} />
      </div>

      {metrics.role === "member" ? (
        <MemberDashboard metrics={metrics} />
      ) : (
        <OwnerAdminDashboard metrics={metrics} />
      )}
    </div>
  );
}
