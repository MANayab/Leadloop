import "server-only";

import { and, asc, eq, gte, isNull, lte, lt, sql } from "drizzle-orm";
import { z } from "zod";

import { AccessDeniedError, InvalidInputError } from "../auth/errors";
import { getActiveOrganizationContext } from "../auth/session";
import { getDb } from "../db";
import { invoices, leads, member, organization } from "../db/schema";
import { getDateInTimeZone } from "../finance/financial-year";
import { getNextLocalDayStart, resolveDashboardPeriod } from "./period";
import type { DashboardPeriodSelection } from "./schema";
import { dashboardPeriodSchema } from "./schema";

const dashboardRoleSchema = z.enum(["owner", "admin", "member"]);

type DashboardRole = z.infer<typeof dashboardRoleSchema>;
type OwnerAdminRole = Exclude<DashboardRole, "member">;

type DashboardTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

export type DashboardLeadStatusMetric = {
  status: string;
  count: string;
};

export type DashboardLeadSourceMetric = {
  source: string | null;
  count: string;
  wonCount: string;
};

export type DashboardFollowupMetrics = {
  openCount: string;
  overdueCount: string;
  dueTodayCount: string;
  completedInPeriodCount: string;
};

export type DashboardQuotationMetrics = {
  sentInPeriodCount: string;
  acceptedInPeriodCount: string;
};

export type DashboardInvoiceSeriesPoint = {
  issueDate: string;
  count: string;
  invoicedPaise: string;
};

export type DashboardInvoiceMetrics = {
  invoicedTotalPaise: string;
  series: DashboardInvoiceSeriesPoint[];
};

export type DashboardOutstandingMetrics = {
  outstandingPaise: string;
  overdueCount: string;
  overduePaise: string;
};

export type DashboardOwnerAdminMetrics = {
  role: OwnerAdminRole;
  period: {
    startDate: string;
    endDate: string;
  };
  leads: {
    total: string;
    won: string;
    newInPeriod: string;
    conversionPercentage: number | null;
    byStatus: DashboardLeadStatusMetric[];
    bySource: DashboardLeadSourceMetric[];
  };
  followups: DashboardFollowupMetrics;
  quotations: DashboardQuotationMetrics;
  invoices: DashboardInvoiceMetrics;
  paymentsReceivedNetPaise: string;
  outstanding: DashboardOutstandingMetrics;
};

export type DashboardMemberMetrics = {
  role: "member";
  period: {
    startDate: string;
    endDate: string;
  };
  leads: {
    total: string;
    won: string;
    newInPeriod: string;
    conversionPercentage: number | null;
    byStatus: DashboardLeadStatusMetric[];
    bySource: DashboardLeadSourceMetric[];
  };
  followups: DashboardFollowupMetrics;
};

type DashboardMembership = {
  organizationId: string;
  userId: string;
  memberId: string;
  role: DashboardRole;
  timeZone: string;
};

function parseInput(input: unknown): DashboardPeriodSelection {
  const parsed = dashboardPeriodSchema.safeParse(input);

  if (!parsed.success) {
    throw new InvalidInputError();
  }

  return parsed.data;
}

function assertValidNow(now: Date): void {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new InvalidInputError();
  }
}

async function verifyDashboardMembership(
  tx: DashboardTx,
  active: { organizationId: string; userId: string },
): Promise<DashboardMembership> {
  const [membership] = await tx
    .select({
      memberId: member.id,
      role: member.role,
      timeZone: organization.timeZone,
    })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(and(eq(member.organizationId, active.organizationId), eq(member.userId, active.userId)))
    .limit(1);

  if (!membership) {
    throw new AccessDeniedError();
  }

  const parsedRole = dashboardRoleSchema.safeParse(membership.role);

  if (!parsedRole.success) {
    throw new AccessDeniedError();
  }

  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone: membership.timeZone,
    });
  } catch {
    throw new InvalidInputError();
  }

  return {
    organizationId: active.organizationId,
    userId: active.userId,
    memberId: membership.memberId,
    role: parsedRole.data,
    timeZone: membership.timeZone,
  };
}

function getConversionPercentage(wonCount: string, total: string): number | null {
  const totalValue = BigInt(total);

  if (totalValue === 0n) {
    return null;
  }

  // Retain integer precision for the count arithmetic; convert only the
  // final percentage scaled to four decimal places.
  const scaledPercentage = (BigInt(wonCount) * 1_000_000n) / totalValue;

  return Number(scaledPercentage) / 10_000;
}

async function getLeadMetrics(
  tx: DashboardTx,
  organizationId: string,
  memberId: string | null,
  startUtc: Date,
  endUtc: Date,
) {
  const filters = [
    eq(leads.organizationId, organizationId),
    isNull(leads.archivedAt),
    gte(leads.createdAt, startUtc),
    lt(leads.createdAt, endUtc),
  ];

  if (memberId !== null) {
    filters.push(eq(leads.assignedTo, memberId));
  }

  const whereClause = and(...filters);

  const statusRows = await tx
    .select({
      status: leads.status,
      count: sql<string>`count(*)::text`,
    })
    .from(leads)
    .where(whereClause)
    .groupBy(leads.status)
    .orderBy(asc(leads.status));

  const sourceRows = await tx
    .select({
      source: leads.source,
      count: sql<string>`count(*)::text`,
      wonCount: sql<string>`count(*) filter (where ${leads.status} = 'won')::text`,
    })
    .from(leads)
    .where(whereClause)
    .groupBy(leads.source)
    .orderBy(sql`${leads.source} asc nulls last`);

  const total = statusRows.reduce((sum, row) => sum + BigInt(row.count), 0n);
  const won = statusRows
    .filter((row) => row.status === "won")
    .reduce((sum, row) => sum + BigInt(row.count), 0n);

  return {
    total: total.toString(),
    won: won.toString(),
    newInPeriod: total.toString(),
    conversionPercentage: getConversionPercentage(won.toString(), total.toString()),
    byStatus: statusRows,
    bySource: sourceRows,
  };
}

async function getFollowupMetrics(
  tx: DashboardTx,
  organizationId: string,
  memberId: string | null,
  startUtc: Date,
  endUtc: Date,
  now: Date,
  tomorrowUtc: Date,
) {
  const startIso = startUtc.toISOString();
  const endIso = endUtc.toISOString();
  const nowIso = now.toISOString();
  const tomorrowIso = tomorrowUtc.toISOString();

  const memberFilter = memberId === null ? sql`` : sql`and f.assigned_to = ${memberId}::uuid`;

  const result = await tx.execute<{
    open_count: string;
    overdue_count: string;
    due_today_count: string;
    completed_in_period_count: string;
  }>(sql`
    select
      count(*) filter (where f.status = 'open')::text as open_count,
      count(*) filter (
        where f.status = 'open'
          and f.due_at < ${nowIso}::timestamptz
      )::text as overdue_count,
      count(*) filter (
        where f.status = 'open'
          and f.due_at >= ${nowIso}::timestamptz
          and f.due_at < ${tomorrowIso}::timestamptz
      )::text as due_today_count,
      count(*) filter (
        where f.status = 'done'
          and f.completed_at >= ${startIso}::timestamptz
          and f.completed_at < ${endIso}::timestamptz
      )::text as completed_in_period_count
    from followups f
    inner join leads l
      on l.organization_id = f.organization_id
      and l.id = f.lead_id
    where f.organization_id = ${organizationId}::uuid
      and l.organization_id = ${organizationId}::uuid
      and l.archived_at is null
      ${memberFilter}
  `);

  const row = result.rows[0];

  return {
    openCount: row?.open_count ?? "0",
    overdueCount: row?.overdue_count ?? "0",
    dueTodayCount: row?.due_today_count ?? "0",
    completedInPeriodCount: row?.completed_in_period_count ?? "0",
  };
}

async function getQuotationMetrics(
  tx: DashboardTx,
  organizationId: string,
  startUtc: Date,
  endUtc: Date,
) {
  const startIso = startUtc.toISOString();
  const endIso = endUtc.toISOString();

  const result = await tx.execute<{
    sent_in_period_count: string;
    accepted_in_period_count: string;
  }>(sql`
    select
      count(*) filter (
        where sent_at >= ${startIso}::timestamptz
          and sent_at < ${endIso}::timestamptz
      )::text as sent_in_period_count,
      count(*) filter (
        where accepted_at >= ${startIso}::timestamptz
          and accepted_at < ${endIso}::timestamptz
      )::text as accepted_in_period_count
    from quotations
    where organization_id = ${organizationId}::uuid
  `);

  const row = result.rows[0];

  return {
    sentInPeriodCount: row?.sent_in_period_count ?? "0",
    acceptedInPeriodCount: row?.accepted_in_period_count ?? "0",
  };
}

async function getInvoicedMetrics(
  tx: DashboardTx,
  organizationId: string,
  startDate: string,
  endDate: string,
): Promise<DashboardInvoiceMetrics> {
  const rows = await tx
    .select({
      issueDate: invoices.issueDate,
      count: sql<string>`count(*)::text`,
      invoicedPaise: sql<string>`sum(${invoices.totalPaise})::text`,
    })
    .from(invoices)
    .where(
      and(
        eq(invoices.organizationId, organizationId),
        eq(invoices.status, "open"),
        gte(invoices.issueDate, startDate),
        lte(invoices.issueDate, endDate),
      ),
    )
    .groupBy(invoices.issueDate)
    .orderBy(asc(invoices.issueDate));

  const invoicedTotal = rows.reduce((sum, row) => sum + BigInt(row.invoicedPaise), 0n);

  // Void invoices are excluded from invoiced totals. Payments and reversals
  // recorded against void invoices remain cash events in the cash metrics.
  return {
    invoicedTotalPaise: invoicedTotal.toString(),
    series: rows.map((row) => ({
      issueDate: row.issueDate,
      count: row.count,
      invoicedPaise: row.invoicedPaise,
    })),
  };
}

async function getPaymentsReceivedNet(
  tx: DashboardTx,
  organizationId: string,
  startUtc: Date,
  endUtc: Date,
): Promise<string> {
  const startIso = startUtc.toISOString();
  const endIso = endUtc.toISOString();

  const paymentResult = await tx.execute<{ amount_paise: string }>(sql`
    select coalesce(sum(p.amount_paise), 0)::text as amount_paise
    from payments p
    inner join invoices i
      on i.organization_id = p.organization_id
      and i.id = p.invoice_id
    where p.organization_id = ${organizationId}::uuid
      and i.organization_id = ${organizationId}::uuid
      and p.paid_at >= ${startIso}::timestamptz
      and p.paid_at < ${endIso}::timestamptz
  `);

  const paymentRow = paymentResult.rows[0];

  const reversalResult = await tx.execute<{ amount_paise: string }>(sql`
    select coalesce(sum(r.amount_paise), 0)::text as amount_paise
    from payment_reversals r
    inner join payments p
      on p.organization_id = r.organization_id
      and p.id = r.payment_id
    inner join invoices i
      on i.organization_id = p.organization_id
      and i.id = p.invoice_id
    where r.organization_id = ${organizationId}::uuid
      and p.organization_id = ${organizationId}::uuid
      and i.organization_id = ${organizationId}::uuid
      and r.created_at >= ${startIso}::timestamptz
      and r.created_at < ${endIso}::timestamptz
  `);

  const reversalRow = reversalResult.rows[0];

  return (
    BigInt(paymentRow?.amount_paise ?? "0") - BigInt(reversalRow?.amount_paise ?? "0")
  ).toString();
}

async function getOutstandingMetrics(
  tx: DashboardTx,
  organizationId: string,
  today: string,
): Promise<DashboardOutstandingMetrics> {
  const result = await tx.execute<{
    outstanding_paise: string;
    overdue_count: string;
    overdue_paise: string;
  }>(sql`
    with payment_totals as (
      select
        p.organization_id,
        p.invoice_id,
        sum(p.amount_paise) as paid_paise
      from payments p
      inner join invoices open_invoice
        on open_invoice.organization_id = p.organization_id
        and open_invoice.id = p.invoice_id
        and open_invoice.status = 'open'
      where p.organization_id = ${organizationId}::uuid
        and open_invoice.organization_id = ${organizationId}::uuid
      group by p.organization_id, p.invoice_id
    ),
    reversal_totals as (
      select
        p.organization_id,
        p.invoice_id,
        sum(r.amount_paise) as reversed_paise
      from payment_reversals r
      inner join payments p
        on p.organization_id = r.organization_id
        and p.id = r.payment_id
      inner join invoices open_invoice
        on open_invoice.organization_id = p.organization_id
        and open_invoice.id = p.invoice_id
        and open_invoice.status = 'open'
      where r.organization_id = ${organizationId}::uuid
        and p.organization_id = ${organizationId}::uuid
        and open_invoice.organization_id = ${organizationId}::uuid
      group by p.organization_id, p.invoice_id
    ),
    invoice_balances as (
      select
        i.organization_id,
        i.id as invoice_id,
        i.due_date,
        (
          i.total_paise
          - coalesce(pt.paid_paise, 0)
          + coalesce(rt.reversed_paise, 0)
        ) as balance_paise
      from invoices i
      left join payment_totals pt
        on pt.organization_id = i.organization_id
        and pt.invoice_id = i.id
      left join reversal_totals rt
        on rt.organization_id = i.organization_id
        and rt.invoice_id = i.id
      where i.organization_id = ${organizationId}::uuid
        and i.status = 'open'
    )
    select
      coalesce(sum(balance_paise), 0)::text as outstanding_paise,
      count(*) filter (where due_date < ${today}::date)::text as overdue_count,
      coalesce(
        sum(balance_paise) filter (where due_date < ${today}::date),
        0
      )::text as overdue_paise
    from invoice_balances
    where balance_paise > 0
  `);

  const row = result.rows[0];

  return {
    outstandingPaise: row?.outstanding_paise ?? "0",
    overdueCount: row?.overdue_count ?? "0",
    overduePaise: row?.overdue_paise ?? "0",
  };
}

export async function getDashboardMetrics(
  input: DashboardPeriodSelection,
  now: Date,
): Promise<DashboardOwnerAdminMetrics | DashboardMemberMetrics> {
  // Validate the injected clock before parsing context or touching the DB.
  assertValidNow(now);
  const parsedInput = parseInput(input);

  const active = await getActiveOrganizationContext();

  return getDb().transaction(
    async (tx): Promise<DashboardOwnerAdminMetrics | DashboardMemberMetrics> => {
      const context = await verifyDashboardMembership(tx, active);
      const period = resolveDashboardPeriod(parsedInput, context.timeZone, now);
      const today = getDateInTimeZone(now, context.timeZone);
      const tomorrowUtc = getNextLocalDayStart(now, context.timeZone);

      const leadsMetrics = await getLeadMetrics(
        tx,
        context.organizationId,
        context.role === "member" ? context.memberId : null,
        period.startUtc,
        period.endUtc,
      );

      const followupMetrics = await getFollowupMetrics(
        tx,
        context.organizationId,
        context.role === "member" ? context.memberId : null,
        period.startUtc,
        period.endUtc,
        now,
        tomorrowUtc,
      );

      const periodResponse = {
        startDate: period.startDate,
        endDate: period.endDate,
      };

      if (context.role === "member") {
        return {
          role: "member",
          period: periodResponse,
          leads: leadsMetrics,
          followups: followupMetrics,
        };
      }

      const quotationMetrics = await getQuotationMetrics(
        tx,
        context.organizationId,
        period.startUtc,
        period.endUtc,
      );

      const invoiceMetrics = await getInvoicedMetrics(
        tx,
        context.organizationId,
        period.startDate,
        period.endDate,
      );

      const paymentsReceivedNetPaise = await getPaymentsReceivedNet(
        tx,
        context.organizationId,
        period.startUtc,
        period.endUtc,
      );

      const outstanding = await getOutstandingMetrics(tx, context.organizationId, today);

      return {
        role: context.role,
        period: periodResponse,
        leads: leadsMetrics,
        followups: followupMetrics,
        quotations: quotationMetrics,
        invoices: invoiceMetrics,
        paymentsReceivedNetPaise,
        outstanding,
      };
    },
    {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    },
  );
}
