import { and, eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { AccessDeniedError, InvalidInputError } from "../../src/lib/auth/errors";
import { getActiveOrganizationContext } from "../../src/lib/auth/session";
import { getDashboardMetrics } from "../../src/lib/dashboard/dal";
import type {
  DashboardMemberMetrics,
  DashboardOwnerAdminMetrics,
} from "../../src/lib/dashboard/dal";
import type { DashboardPeriodSelection } from "../../src/lib/dashboard/schema";
import { closeDatabaseConnection, getDb } from "../../src/lib/db";
import {
  followups,
  invoices,
  leads,
  member,
  organization,
  paymentReversals,
  payments,
  quotations,
  user,
} from "../../src/lib/db/schema";

vi.mock("server-only", () => ({}));
vi.mock("../../src/lib/auth/session", () => ({
  getActiveOrganizationContext: vi.fn(),
}));

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const mockContext = vi.mocked(getActiveOrganizationContext);
const db = () => getDb();

const RUN = crypto.randomUUID().slice(0, 8);
const uuid = () => crypto.randomUUID();
const at = (iso: string) => new Date(iso);

const NOW = at("2026-12-06T06:00:00.000Z");
const SUPPORT_CREATED_AT = at("2026-11-01T00:00:00.000Z");
const PERIOD: DashboardPeriodSelection = {
  type: "custom",
  startDate: "2026-12-01",
  endDate: "2026-12-06",
};

function customPeriod(startDate: string, endDate: string): DashboardPeriodSelection {
  return { type: "custom", startDate, endDate };
}

function authenticate(userId: string, organizationId: string, role: string) {
  mockContext.mockResolvedValue({
    userId,
    organizationId,
    role,
  } as Awaited<ReturnType<typeof getActiveOrganizationContext>>);
}

function ownerAdmin(
  result: DashboardOwnerAdminMetrics | DashboardMemberMetrics,
): DashboardOwnerAdminMetrics {
  if (result.role === "member") {
    throw new Error("Expected an owner or admin result.");
  }

  return result;
}

function memberOnly(
  result: DashboardOwnerAdminMetrics | DashboardMemberMetrics,
): DashboardMemberMetrics {
  if (result.role !== "member") {
    throw new Error("Expected a member result.");
  }

  return result;
}

const users = {
  owner: uuid(),
  admin: uuid(),
  member: uuid(),
  ownerB: uuid(),
  stranger: uuid(),
  removed: uuid(),
};

const orgs = {
  leads: uuid(),
  member: uuid(),
  follow: uuid(),
  quote: uuid(),
  fin: uuid(),
  neg: uuid(),
  b: uuid(),
  ny: uuid(),
};

const memberIds = {
  leadsOwner: uuid(),
  leadsRemoved: uuid(),
  memberOwner: uuid(),
  memberAdmin: uuid(),
  memberMember: uuid(),
  followOwner: uuid(),
  quoteOwner: uuid(),
  finOwner: uuid(),
  negOwner: uuid(),
  nyOwner: uuid(),
  bOwner: uuid(),
};

type LeadInsert = typeof leads.$inferInsert;
type FollowupInsert = typeof followups.$inferInsert;
type QuotationInsert = typeof quotations.$inferInsert;
type InvoiceInsert = typeof invoices.$inferInsert;
type PaymentInsert = typeof payments.$inferInsert;
type ReversalInsert = typeof paymentReversals.$inferInsert;

function makeLead(
  organizationId: string,
  createdBy: string,
  overrides: Partial<LeadInsert> = {},
): LeadInsert & { id: string } {
  return {
    name: "Dashboard fixture lead",
    status: "new",
    source: null,
    assignedTo: null,
    archivedAt: null,
    createdAt: SUPPORT_CREATED_AT,
    ...overrides,
    organizationId,
    createdBy,
    id: uuid(),
  };
}

function makeFollowup(
  organizationId: string,
  leadId: string,
  createdBy: string,
  dueAt: Date,
  overrides: Partial<FollowupInsert> = {},
): FollowupInsert & { id: string } {
  return {
    title: "Dashboard fixture follow-up",
    channel: "call",
    status: "open",
    ...overrides,
    organizationId,
    leadId,
    createdBy,
    dueAt,
    id: uuid(),
  };
}

function makeQuotation(
  organizationId: string,
  leadId: string,
  createdBy: string,
  label: string,
  overrides: Partial<QuotationInsert> = {},
): QuotationInsert & { id: string } {
  return {
    status: "draft",
    issueDate: "2026-12-02",
    subtotalPaise: 1000n,
    totalPaise: 1000n,
    ...overrides,
    organizationId,
    leadId,
    createdBy,
    quoteNumber: `Q-${label}-${RUN}`,
    id: uuid(),
  };
}

function makeInvoice(
  organizationId: string,
  leadId: string,
  createdBy: string,
  label: string,
  totalPaise: bigint,
  issueDate: string,
  dueDate: string,
  overrides: Partial<InvoiceInsert> = {},
): InvoiceInsert & { id: string } {
  return {
    status: "open",
    ...overrides,
    organizationId,
    leadId,
    createdBy,
    invoiceNumber: `INV-${label}-${RUN}`,
    issueDate,
    dueDate,
    subtotalPaise: totalPaise,
    totalPaise,
    id: uuid(),
  };
}

function makePayment(
  organizationId: string,
  invoiceId: string,
  createdBy: string,
  amountPaise: bigint,
  paidAt: Date,
): PaymentInsert & { id: string } {
  return {
    organizationId,
    invoiceId,
    createdBy,
    amountPaise,
    paidAt,
    method: "upi",
    idempotencyKey: uuid(),
    id: uuid(),
  };
}

function makeReversal(
  organizationId: string,
  paymentId: string,
  createdBy: string,
  amountPaise: bigint,
  createdAt: Date,
): ReversalInsert & { id: string } {
  return {
    organizationId,
    paymentId,
    createdBy,
    amountPaise,
    createdAt,
    reason: "Dashboard fixture reversal",
    id: uuid(),
  };
}

const leadRows: LeadInsert[] = [];
const followupRows: FollowupInsert[] = [];
const quotationRows: QuotationInsert[] = [];
const invoiceRows: InvoiceInsert[] = [];
const paymentRows: PaymentInsert[] = [];
const reversalRows: ReversalInsert[] = [];

function addLead(row: LeadInsert & { id: string }) {
  leadRows.push(row);
  return row;
}

function addFollowup(row: FollowupInsert & { id: string }) {
  followupRows.push(row);
  return row;
}

function addQuotation(row: QuotationInsert & { id: string }) {
  quotationRows.push(row);
  return row;
}

function addInvoice(row: InvoiceInsert & { id: string }) {
  invoiceRows.push(row);
  return row;
}

function addPayment(row: PaymentInsert & { id: string }) {
  paymentRows.push(row);
  return row;
}

function addReversal(row: ReversalInsert & { id: string }) {
  reversalRows.push(row);
  return row;
}

// ORG_LEADS
const leadsOwnerUser = users.owner;
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "L1",
    status: "new",
    source: "whatsapp",
    createdAt: at("2026-11-30T18:30:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "L2",
    status: "contacted",
    source: "call",
    createdAt: at("2026-12-03T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "L3",
    status: "quoted",
    source: "referral",
    createdAt: at("2026-12-04T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "L4",
    status: "won",
    source: "website",
    createdAt: at("2026-12-05T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "L5",
    status: "lost",
    source: "other",
    createdAt: at("2026-12-05T07:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "L6",
    status: "won",
    source: "website",
    createdAt: at("2026-12-02T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "L7",
    status: "new",
    source: null,
    createdAt: at("2026-12-03T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "LA archived",
    status: "won",
    source: "website",
    archivedAt: at("2026-12-05T00:00:00.000Z"),
    createdAt: at("2026-12-04T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "LB before start",
    status: "new",
    source: "whatsapp",
    createdAt: at("2026-11-30T18:29:59.999Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "LC at end",
    status: "new",
    source: "whatsapp",
    createdAt: at("2026-12-06T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "K1",
    createdAt: at("2026-12-31T18:29:59.999Z"),
  }),
);
addLead(
  makeLead(orgs.leads, leadsOwnerUser, {
    name: "K2",
    createdAt: at("2026-12-31T18:30:00.000Z"),
  }),
);

// ORG_MEMBER
const m1 = addLead(
  makeLead(orgs.member, users.owner, {
    name: "M1",
    status: "new",
    source: "call",
    assignedTo: memberIds.memberMember,
    estimatedValue: 987654,
    createdAt: at("2026-12-03T06:00:00.000Z"),
  }),
);
const m2 = addLead(
  makeLead(orgs.member, users.owner, {
    name: "M2",
    status: "won",
    source: "website",
    assignedTo: memberIds.memberMember,
    createdAt: at("2026-12-03T06:00:00.000Z"),
  }),
);
const m3 = addLead(
  makeLead(orgs.member, users.owner, {
    name: "M3",
    status: "new",
    source: null,
    assignedTo: memberIds.memberOwner,
    createdAt: at("2026-12-03T06:00:00.000Z"),
  }),
);
addLead(
  makeLead(orgs.member, users.owner, {
    name: "M4",
    status: "new",
    source: null,
    createdAt: at("2026-12-03T06:00:00.000Z"),
  }),
);
addFollowup(
  makeFollowup(orgs.member, m3.id, users.owner, at("2026-12-06T05:00:00.000Z"), {
    assignedTo: memberIds.memberMember,
  }),
);
addFollowup(
  makeFollowup(orgs.member, m1.id, users.owner, at("2026-12-06T07:00:00.000Z"), {
    assignedTo: memberIds.memberOwner,
  }),
);
addFollowup(
  makeFollowup(orgs.member, m2.id, users.owner, at("2026-12-06T08:00:00.000Z"), {
    assignedTo: memberIds.memberMember,
  }),
);

// ORG_FOLLOW
function followLead(overrides: Partial<LeadInsert> = {}) {
  return addLead(makeLead(orgs.follow, users.owner, overrides));
}

function followFollowup(
  dueAt: string,
  overrides: Partial<FollowupInsert> = {},
  leadOverrides: Partial<LeadInsert> = {},
) {
  const lead = followLead(leadOverrides);
  return addFollowup(makeFollowup(orgs.follow, lead.id, users.owner, at(dueAt), overrides));
}

followFollowup("2026-12-06T05:59:59.999Z");
followFollowup("2026-12-06T06:00:00.000Z");
followFollowup("2026-12-06T18:29:59.999Z");
followFollowup("2026-12-06T18:30:00.000Z");
followFollowup("2026-12-01T06:00:00.000Z");
followFollowup("2026-12-02T06:00:00.000Z", {
  status: "done",
  completedAt: at("2026-12-04T06:00:00.000Z"),
  completedBy: users.owner,
});
followFollowup("2026-11-30T06:00:00.000Z", {
  status: "done",
  completedAt: at("2026-11-30T18:29:59.999Z"),
  completedBy: users.owner,
});
followFollowup("2026-12-05T06:00:00.000Z", {
  status: "done",
  completedAt: at("2026-12-06T06:00:00.000Z"),
  completedBy: users.owner,
});
followFollowup("2026-12-07T06:00:00.000Z", { status: "cancelled" });
followFollowup("2026-12-05T06:00:00.000Z", {}, { archivedAt: at("2026-12-05T00:00:00.000Z") });

// ORG_QUOTE
function quoteLead() {
  return addLead(makeLead(orgs.quote, users.owner));
}

addQuotation(
  makeQuotation(orgs.quote, quoteLead().id, users.owner, "Q1", {
    status: "sent",
    sentAt: at("2026-12-04T06:00:00.000Z"),
  }),
);
addQuotation(
  makeQuotation(orgs.quote, quoteLead().id, users.owner, "Q2", {
    status: "accepted",
    sentAt: at("2026-11-30T18:29:59.999Z"),
    acceptedAt: at("2026-12-05T06:00:00.000Z"),
  }),
);
addQuotation(
  makeQuotation(orgs.quote, quoteLead().id, users.owner, "Q3", {
    status: "accepted",
    sentAt: at("2026-12-02T06:00:00.000Z"),
    acceptedAt: at("2026-12-06T06:00:00.000Z"),
  }),
);
addQuotation(
  makeQuotation(orgs.quote, quoteLead().id, users.owner, "Q4", {
    status: "draft",
  }),
);
addQuotation(
  makeQuotation(orgs.quote, quoteLead().id, users.owner, "Q5", {
    status: "rejected",
    sentAt: at("2026-12-03T06:00:00.000Z"),
    rejectedAt: at("2026-12-03T07:00:00.000Z"),
  }),
);

// ORG_FIN
function finLead(overrides: Partial<LeadInsert> = {}) {
  return addLead(makeLead(orgs.fin, users.owner, overrides));
}

const i1 = addInvoice(
  makeInvoice(orgs.fin, finLead().id, users.owner, "I1", 10000n, "2026-12-02", "2026-12-05"),
);
const p1 = addPayment(
  makePayment(orgs.fin, i1.id, users.owner, 3000n, at("2026-12-03T06:00:00.000Z")),
);
addReversal(makeReversal(orgs.fin, p1.id, users.owner, 500n, at("2026-12-04T06:00:00.000Z")));
addReversal(makeReversal(orgs.fin, p1.id, users.owner, 500n, at("2026-12-04T07:00:00.000Z")));
addInvoice(
  makeInvoice(orgs.fin, finLead().id, users.owner, "I2", 5000n, "2026-12-03", "2026-12-06"),
);
const i3 = addInvoice(
  makeInvoice(orgs.fin, finLead().id, users.owner, "I3", 4000n, "2026-12-01", "2026-12-01"),
);
addPayment(makePayment(orgs.fin, i3.id, users.owner, 4000n, at("2026-12-05T06:00:00.000Z")));
const i4 = addInvoice(
  makeInvoice(orgs.fin, finLead().id, users.owner, "I4", 2000n, "2026-12-02", "2026-12-02"),
);
addPayment(makePayment(orgs.fin, i4.id, users.owner, 2500n, at("2026-12-05T07:00:00.000Z")));
const i5 = addInvoice(
  makeInvoice(orgs.fin, finLead().id, users.owner, "I5", 7000n, "2026-12-03", "2026-12-10", {
    status: "void",
    voidedAt: at("2026-12-04T06:00:00.000Z"),
    voidedBy: users.owner,
  }),
);
addPayment(makePayment(orgs.fin, i5.id, users.owner, 700n, at("2026-12-04T08:00:00.000Z")));
addInvoice(
  makeInvoice(
    orgs.fin,
    finLead().id,
    users.owner,
    "I6",
    9007199254740993n,
    "2026-12-05",
    "2026-12-20",
  ),
);
addInvoice(
  makeInvoice(orgs.fin, finLead().id, users.owner, "I7", 1000n, "2026-11-30", "2026-12-01"),
);
addInvoice(
  makeInvoice(
    orgs.fin,
    finLead({ archivedAt: at("2026-11-15T00:00:00.000Z") }).id,
    users.owner,
    "I9",
    600n,
    "2026-12-03",
    "2026-12-03",
  ),
);

// ORG_NEG
const negInvoice = addInvoice(
  makeInvoice(
    orgs.neg,
    addLead(makeLead(orgs.neg, users.owner)).id,
    users.owner,
    "N1",
    3000n,
    "2026-12-02",
    "2026-12-20",
  ),
);
const p7 = addPayment(
  makePayment(orgs.neg, negInvoice.id, users.owner, 3000n, at("2026-12-02T06:00:00.000Z")),
);
addReversal(makeReversal(orgs.neg, p7.id, users.owner, 1000n, at("2026-12-04T06:00:00.000Z")));

// ORG_B
const bLead = addLead(
  makeLead(orgs.b, users.ownerB, {
    name: "B lead",
    status: "new",
    source: "whatsapp",
    createdAt: at("2026-12-03T06:00:00.000Z"),
  }),
);
addFollowup(
  makeFollowup(orgs.b, bLead.id, users.ownerB, at("2026-12-06T05:00:00.000Z"), {
    assignedTo: memberIds.bOwner,
  }),
);
addQuotation(
  makeQuotation(orgs.b, addLead(makeLead(orgs.b, users.ownerB)).id, users.ownerB, "BQ", {
    status: "accepted",
    issueDate: "2026-12-03",
    sentAt: at("2026-12-04T06:00:00.000Z"),
    acceptedAt: at("2026-12-05T06:00:00.000Z"),
  }),
);
const bInvoice = addInvoice(
  makeInvoice(
    orgs.b,
    addLead(makeLead(orgs.b, users.ownerB)).id,
    users.ownerB,
    "BI",
    900000n,
    "2026-12-03",
    "2026-12-20",
  ),
);
const bPayment = addPayment(
  makePayment(orgs.b, bInvoice.id, users.ownerB, 500000n, at("2026-12-04T06:00:00.000Z")),
);
addReversal(makeReversal(orgs.b, bPayment.id, users.ownerB, 1000n, at("2026-12-05T06:00:00.000Z")));

// ORG_NY
for (const createdAt of [
  "2026-03-08T04:59:59.999Z",
  "2026-03-08T05:00:00.000Z",
  "2026-03-09T03:59:59.999Z",
  "2026-03-09T04:00:00.000Z",
  "2026-11-01T03:59:59.999Z",
  "2026-11-01T04:00:00.000Z",
  "2026-11-01T05:30:00.000Z",
  "2026-11-01T06:30:00.000Z",
  "2026-11-02T04:59:59.999Z",
  "2026-11-02T05:00:00.000Z",
]) {
  addLead(
    makeLead(orgs.ny, users.owner, {
      name: `NY ${createdAt}`,
      createdAt: at(createdAt),
    }),
  );
}

async function countOwnRows() {
  const organizationIds = Object.values(orgs);
  const [leadCount] = await db()
    .select({ count: sql<string>`count(*)::text` })
    .from(leads)
    .where(inArray(leads.organizationId, organizationIds));
  const [followupCount] = await db()
    .select({ count: sql<string>`count(*)::text` })
    .from(followups)
    .where(inArray(followups.organizationId, organizationIds));
  const [quotationCount] = await db()
    .select({ count: sql<string>`count(*)::text` })
    .from(quotations)
    .where(inArray(quotations.organizationId, organizationIds));
  const [invoiceCount] = await db()
    .select({ count: sql<string>`count(*)::text` })
    .from(invoices)
    .where(inArray(invoices.organizationId, organizationIds));
  const [paymentCount] = await db()
    .select({ count: sql<string>`count(*)::text` })
    .from(payments)
    .where(inArray(payments.organizationId, organizationIds));
  const [reversalCount] = await db()
    .select({ count: sql<string>`count(*)::text` })
    .from(paymentReversals)
    .where(inArray(paymentReversals.organizationId, organizationIds));

  return [
    leadCount?.count,
    followupCount?.count,
    quotationCount?.count,
    invoiceCount?.count,
    paymentCount?.count,
    reversalCount?.count,
  ];
}

describe.skipIf(!databaseAvailable)("dashboard DAL", () => {
  beforeAll(async () => {
    await db()
      .insert(user)
      .values([
        { id: users.owner, name: "Owner", email: `owner-${RUN}@example.test` },
        { id: users.admin, name: "Admin", email: `admin-${RUN}@example.test` },
        {
          id: users.member,
          name: "Member",
          email: `member-${RUN}@example.test`,
        },
        {
          id: users.ownerB,
          name: "Owner B",
          email: `owner-b-${RUN}@example.test`,
        },
        {
          id: users.stranger,
          name: "Stranger",
          email: `stranger-${RUN}@example.test`,
        },
        {
          id: users.removed,
          name: "Removed",
          email: `removed-${RUN}@example.test`,
        },
      ]);

    await db()
      .insert(organization)
      .values([
        {
          id: orgs.leads,
          name: "Dashboard leads",
          slug: `dash-leads-${RUN}`,
          timeZone: "Asia/Kolkata",
          createdAt: NOW,
        },
        {
          id: orgs.member,
          name: "Dashboard member",
          slug: `dash-member-${RUN}`,
          timeZone: "Asia/Kolkata",
          createdAt: NOW,
        },
        {
          id: orgs.follow,
          name: "Dashboard follow-ups",
          slug: `dash-follow-${RUN}`,
          timeZone: "Asia/Kolkata",
          createdAt: NOW,
        },
        {
          id: orgs.quote,
          name: "Dashboard quotations",
          slug: `dash-quote-${RUN}`,
          timeZone: "Asia/Kolkata",
          createdAt: NOW,
        },
        {
          id: orgs.fin,
          name: "Dashboard finance",
          slug: `dash-fin-${RUN}`,
          timeZone: "Asia/Kolkata",
          createdAt: NOW,
        },
        {
          id: orgs.neg,
          name: "Dashboard negative cash",
          slug: `dash-neg-${RUN}`,
          timeZone: "Asia/Kolkata",
          createdAt: NOW,
        },
        {
          id: orgs.b,
          name: "Dashboard other tenant",
          slug: `dash-b-${RUN}`,
          timeZone: "Asia/Kolkata",
          createdAt: NOW,
        },
        {
          id: orgs.ny,
          name: "Dashboard New York",
          slug: `dash-ny-${RUN}`,
          timeZone: "America/New_York",
          createdAt: NOW,
        },
      ]);

    await db()
      .insert(member)
      .values([
        {
          id: memberIds.leadsOwner,
          organizationId: orgs.leads,
          userId: users.owner,
          role: "owner",
          createdAt: NOW,
        },
        {
          id: memberIds.leadsRemoved,
          organizationId: orgs.leads,
          userId: users.removed,
          role: "member",
          createdAt: NOW,
        },
        {
          id: memberIds.memberOwner,
          organizationId: orgs.member,
          userId: users.owner,
          role: "owner",
          createdAt: NOW,
        },
        {
          id: memberIds.memberAdmin,
          organizationId: orgs.member,
          userId: users.admin,
          role: "admin",
          createdAt: NOW,
        },
        {
          id: memberIds.memberMember,
          organizationId: orgs.member,
          userId: users.member,
          role: "member",
          createdAt: NOW,
        },
        {
          id: memberIds.followOwner,
          organizationId: orgs.follow,
          userId: users.owner,
          role: "owner",
          createdAt: NOW,
        },
        {
          id: memberIds.quoteOwner,
          organizationId: orgs.quote,
          userId: users.owner,
          role: "owner",
          createdAt: NOW,
        },
        {
          id: memberIds.finOwner,
          organizationId: orgs.fin,
          userId: users.owner,
          role: "owner",
          createdAt: NOW,
        },
        {
          id: memberIds.negOwner,
          organizationId: orgs.neg,
          userId: users.owner,
          role: "owner",
          createdAt: NOW,
        },
        {
          id: memberIds.nyOwner,
          organizationId: orgs.ny,
          userId: users.owner,
          role: "owner",
          createdAt: NOW,
        },
        {
          id: memberIds.bOwner,
          organizationId: orgs.b,
          userId: users.ownerB,
          role: "owner",
          createdAt: NOW,
        },
      ]);

    await db().insert(leads).values(leadRows);
    await db().insert(followups).values(followupRows);
    await db().insert(quotations).values(quotationRows);
    await db().insert(invoices).values(invoiceRows);
    await db().insert(payments).values(paymentRows);
    await db().insert(paymentReversals).values(reversalRows);
  });

  afterAll(async () => {
    // Financial audit and reversal rows are database-enforced append-only.
    // The integration database is ephemeral; retain these synthetic fixtures.
    await closeDatabaseConnection();
  });

  it("builds the lead cohort with status and source breakdowns", async () => {
    authenticate(users.owner, orgs.leads, "owner");
    const result = ownerAdmin(await getDashboardMetrics(PERIOD, NOW));

    expect(result.leads.total).toBe("7");
    expect(result.leads.won).toBe("2");
    expect(result.leads.newInPeriod).toBe("7");
    expect(result.leads.conversionPercentage).toBeCloseTo(28.5714, 4);
    expect(result.leads.byStatus).toEqual([
      { status: "contacted", count: "1" },
      { status: "lost", count: "1" },
      { status: "new", count: "2" },
      { status: "quoted", count: "1" },
      { status: "won", count: "2" },
    ]);
    expect(result.leads.bySource).toEqual([
      { source: "call", count: "1", wonCount: "0" },
      { source: "other", count: "1", wonCount: "0" },
      { source: "referral", count: "1", wonCount: "0" },
      { source: "website", count: "2", wonCount: "2" },
      { source: "whatsapp", count: "1", wonCount: "0" },
      { source: null, count: "1", wonCount: "0" },
    ]);
  });

  it("returns a null conversion for an empty cohort", async () => {
    authenticate(users.owner, orgs.leads, "owner");
    const result = ownerAdmin(
      await getDashboardMetrics(customPeriod("2026-10-01", "2026-10-02"), NOW),
    );

    expect(result.leads.total).toBe("0");
    expect(result.leads.won).toBe("0");
    expect(result.leads.conversionPercentage).toBeNull();
  });

  it("splits Kolkata months at local midnight", async () => {
    authenticate(users.owner, orgs.leads, "owner");
    const later = at("2027-01-02T06:00:00.000Z");

    const january = ownerAdmin(
      await getDashboardMetrics(customPeriod("2027-01-01", "2027-01-01"), later),
    );
    const december = ownerAdmin(
      await getDashboardMetrics(customPeriod("2026-12-31", "2026-12-31"), later),
    );

    expect(january.leads.total).toBe("1");
    expect(december.leads.total).toBe("1");
  });

  it("filters members to their own leads and follow-ups", async () => {
    authenticate(users.member, orgs.member, "member");
    const result = memberOnly(await getDashboardMetrics(PERIOD, NOW));

    expect(result.leads.total).toBe("2");
    expect(result.leads.won).toBe("1");
    expect(result.leads.conversionPercentage).toBeCloseTo(50, 4);
    expect(result.leads.byStatus).toEqual([
      { status: "new", count: "1" },
      { status: "won", count: "1" },
    ]);
    expect(result.leads.bySource).toEqual([
      { source: "call", count: "1", wonCount: "0" },
      { source: "website", count: "1", wonCount: "1" },
    ]);
    expect(result.followups).toEqual({
      openCount: "2",
      overdueCount: "1",
      dueTodayCount: "1",
      completedInPeriodCount: "0",
    });

    const serialized = JSON.stringify(result);
    for (const key of [
      "invoices",
      "quotations",
      "paymentsReceivedNetPaise",
      "outstanding",
      "invoicedTotalPaise",
      "estimatedValue",
    ]) {
      expect(serialized).not.toContain(`"${key}"`);
    }
    expect(serialized).not.toContain("987654");
  });

  it("gives owners and admins the organization-wide view", async () => {
    for (const [userId, role] of [
      [users.owner, "owner"],
      [users.admin, "admin"],
    ] as const) {
      authenticate(userId, orgs.member, role);
      const result = ownerAdmin(await getDashboardMetrics(PERIOD, NOW));

      expect(result.role).toBe(role);
      expect(result.leads.total).toBe("4");
      expect(result.leads.won).toBe("1");
      expect(result.leads.conversionPercentage).toBeCloseTo(25, 4);
      expect(result.followups).toEqual({
        openCount: "3",
        overdueCount: "1",
        dueTodayCount: "2",
        completedInPeriodCount: "0",
      });
      expect(result.invoices.invoicedTotalPaise).toBe("0");
      expect(result.invoices.series).toEqual([]);
      expect(result.paymentsReceivedNetPaise).toBe("0");
      expect(result.outstanding).toEqual({
        outstandingPaise: "0",
        overdueCount: "0",
        overduePaise: "0",
      });
    }
  });

  it("counts follow-ups in disjoint buckets", async () => {
    authenticate(users.owner, orgs.follow, "owner");
    const result = ownerAdmin(await getDashboardMetrics(PERIOD, NOW));

    expect(result.followups).toEqual({
      openCount: "5",
      overdueCount: "2",
      dueTodayCount: "2",
      completedInPeriodCount: "1",
    });
  });

  it("counts quotations by their own timestamps", async () => {
    authenticate(users.owner, orgs.quote, "owner");
    const result = ownerAdmin(await getDashboardMetrics(PERIOD, NOW));

    expect(result.quotations).toEqual({
      sentInPeriodCount: "3",
      acceptedInPeriodCount: "1",
    });
  });

  it("reports invoiced totals, net cash and outstanding balances", async () => {
    authenticate(users.owner, orgs.fin, "owner");
    const result = ownerAdmin(await getDashboardMetrics(PERIOD, NOW));

    expect(result.leads.total).toBe("0");
    expect(result.invoices.series).toEqual([
      { issueDate: "2026-12-01", count: "1", invoicedPaise: "4000" },
      { issueDate: "2026-12-02", count: "2", invoicedPaise: "12000" },
      { issueDate: "2026-12-03", count: "2", invoicedPaise: "5600" },
      {
        issueDate: "2026-12-05",
        count: "1",
        invoicedPaise: "9007199254740993",
      },
    ]);
    expect(result.invoices.invoicedTotalPaise).toBe("9007199254762593");
    expect(result.paymentsReceivedNetPaise).toBe("9200");
    expect(result.outstanding).toEqual({
      outstandingPaise: "9007199254755593",
      overdueCount: "3",
      overduePaise: "9600",
    });

    for (const value of [
      result.invoices.invoicedTotalPaise,
      result.paymentsReceivedNetPaise,
      result.outstanding.outstandingPaise,
      result.outstanding.overduePaise,
    ]) {
      expect(typeof value).toBe("string");
    }
  });

  it("allows negative net cash in a period containing only a reversal", async () => {
    authenticate(users.owner, orgs.neg, "owner");

    const reversalDay = ownerAdmin(
      await getDashboardMetrics(customPeriod("2026-12-04", "2026-12-04"), NOW),
    );
    const paymentDay = ownerAdmin(
      await getDashboardMetrics(customPeriod("2026-12-02", "2026-12-02"), NOW),
    );
    const whole = ownerAdmin(await getDashboardMetrics(PERIOD, NOW));

    expect(reversalDay.paymentsReceivedNetPaise).toBe("-1000");
    expect(paymentDay.paymentsReceivedNetPaise).toBe("3000");
    expect(whole.paymentsReceivedNetPaise).toBe("2000");
    expect(whole.outstanding).toEqual({
      outstandingPaise: "1000",
      overdueCount: "0",
      overduePaise: "0",
    });
  });

  it("isolates another organization's data", async () => {
    authenticate(users.ownerB, orgs.b, "owner");
    const result = ownerAdmin(await getDashboardMetrics(PERIOD, NOW));

    expect(result.leads.total).toBe("1");
    expect(result.followups.overdueCount).toBe("1");
    expect(result.quotations).toEqual({
      sentInPeriodCount: "1",
      acceptedInPeriodCount: "1",
    });
    expect(result.invoices.invoicedTotalPaise).toBe("900000");
    expect(result.paymentsReceivedNetPaise).toBe("499000");
    expect(result.outstanding.outstandingPaise).toBe("401000");
    expect(result.outstanding.overdueCount).toBe("0");
  });

  it("resolves New York daylight-saving days", async () => {
    authenticate(users.owner, orgs.ny, "owner");

    const spring = ownerAdmin(
      await getDashboardMetrics(
        customPeriod("2026-03-08", "2026-03-08"),
        at("2026-03-10T12:00:00.000Z"),
      ),
    );
    const fall = ownerAdmin(
      await getDashboardMetrics(
        customPeriod("2026-11-01", "2026-11-01"),
        at("2026-11-03T12:00:00.000Z"),
      ),
    );

    expect(spring.leads.total).toBe("2");
    expect(fall.leads.total).toBe("4");
  });

  it("denies users without a membership or with a removed one", async () => {
    authenticate(users.stranger, orgs.leads, "member");
    await expect(getDashboardMetrics(PERIOD, NOW)).rejects.toBeInstanceOf(AccessDeniedError);

    authenticate(users.removed, orgs.leads, "member");
    await db().delete(member).where(eq(member.id, memberIds.leadsRemoved));
    await expect(getDashboardMetrics(PERIOD, NOW)).rejects.toBeInstanceOf(AccessDeniedError);

    const remaining = await db()
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.organizationId, orgs.leads), eq(member.userId, users.removed)));
    expect(remaining).toEqual([]);
  });

  it("rejects malformed input and an invalid clock before the session", async () => {
    authenticate(users.owner, orgs.leads, "owner");
    mockContext.mockClear();

    await expect(
      getDashboardMetrics(customPeriod("2026-02-30", "2026-03-01"), NOW),
    ).rejects.toBeInstanceOf(InvalidInputError);
    await expect(getDashboardMetrics(PERIOD, new Date(Number.NaN))).rejects.toBeInstanceOf(
      InvalidInputError,
    );

    expect(mockContext).not.toHaveBeenCalled();
  });

  it("rejects an over-long or future range after the membership lookup", async () => {
    // The membership read happens first because the organization's time zone
    // is needed to validate the range.
    authenticate(users.owner, orgs.leads, "owner");
    mockContext.mockClear();
    await expect(
      getDashboardMetrics(customPeriod("2025-12-01", "2026-12-02"), NOW),
    ).rejects.toBeInstanceOf(InvalidInputError);
    expect(mockContext).toHaveBeenCalledTimes(1);

    authenticate(users.owner, orgs.leads, "owner");
    mockContext.mockClear();
    await expect(
      getDashboardMetrics(customPeriod("2026-12-06", "2026-12-07"), NOW),
    ).rejects.toBeInstanceOf(InvalidInputError);
    expect(mockContext).toHaveBeenCalledTimes(1);
  });

  it("does not change any rows", async () => {
    authenticate(users.owner, orgs.fin, "owner");
    const before = await countOwnRows();

    await getDashboardMetrics(PERIOD, NOW);
    authenticate(users.member, orgs.member, "member");
    await getDashboardMetrics(PERIOD, NOW);

    expect(await countOwnRows()).toEqual(before);
  });
});
