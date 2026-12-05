import { InvalidInputError } from "../auth/errors";
import { getDateInTimeZone } from "../finance/financial-year";
import { dashboardPeriodSchema } from "./schema";
import type { DashboardPeriodSelection } from "./schema";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export type ResolvedDashboardPeriod = {
  startDate: string;
  endDate: string;
  startUtc: Date;
  endUtc: Date;
};

function assertValidDate(date: Date): void {
  if (!Number.isFinite(date.getTime())) {
    throw new InvalidInputError();
  }
}

function assertValidTimeZone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    throw new InvalidInputError();
  }
}

function addCalendarDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);

  if (year === undefined || month === undefined || day === undefined || !Number.isInteger(days)) {
    throw new InvalidInputError();
  }

  const value = new Date(Date.UTC(year, month - 1, day + days));

  if (!Number.isFinite(value.getTime())) {
    throw new InvalidInputError();
  }

  return [
    String(value.getUTCFullYear()).padStart(4, "0"),
    String(value.getUTCMonth() + 1).padStart(2, "0"),
    String(value.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

// The search below assumes the local calendar date does not move backwards
// across its 96-hour window. The final check rejects any result whose local
// date differs from the requested date, so an unsupported zone fails loudly
// instead of returning a wrong boundary.
function firstInstantOfLocalDate(localDate: string, timeZone: string): Date {
  const [year, month, day] = localDate.split("-").map(Number);

  if (year === undefined || month === undefined || day === undefined) {
    throw new InvalidInputError();
  }

  const approximateUtc = Date.UTC(year, month - 1, day);
  let low = approximateUtc - 48 * 60 * 60 * 1000;
  let high = approximateUtc + 48 * 60 * 60 * 1000;

  const lowDate = getDateInTimeZone(new Date(low), timeZone);
  const highDate = getDateInTimeZone(new Date(high), timeZone);

  if (lowDate >= localDate || highDate < localDate) {
    throw new InvalidInputError();
  }

  // Find the earliest millisecond whose local date is at least localDate.
  // This chooses the first occurrence of an ambiguous midnight and the
  // first valid instant after a nonexistent midnight.
  while (low + 1 < high) {
    const middle = low + Math.floor((high - low) / 2);
    const middleDate = getDateInTimeZone(new Date(middle), timeZone);

    if (middleDate >= localDate) {
      high = middle;
    } else {
      low = middle;
    }
  }

  const result = new Date(high);

  // A timezone can skip an entire calendar date. Such a date has no
  // valid local-day boundary and cannot represent a dashboard period.
  if (getDateInTimeZone(result, timeZone) !== localDate) {
    throw new InvalidInputError();
  }

  return result;
}

function getPeriodDates(
  selection: DashboardPeriodSelection,
  today: string,
): { startDate: string; endDate: string } {
  switch (selection.type) {
    case "today":
      return {
        startDate: today,
        endDate: today,
      };

    case "7_days":
      return {
        startDate: addCalendarDays(today, -6),
        endDate: today,
      };

    case "30_days":
      return {
        startDate: addCalendarDays(today, -29),
        endDate: today,
      };

    case "this_month": {
      const [year, month] = today.split("-");

      if (year === undefined || month === undefined) {
        throw new InvalidInputError();
      }

      return {
        startDate: `${year}-${month}-01`,
        endDate: today,
      };
    }

    case "custom": {
      const parsedStart = Date.parse(`${selection.startDate}T00:00:00.000Z`);
      const parsedEnd = Date.parse(`${selection.endDate}T00:00:00.000Z`);

      if (
        !Number.isFinite(parsedStart) ||
        !Number.isFinite(parsedEnd) ||
        selection.startDate > selection.endDate ||
        selection.endDate > today
      ) {
        throw new InvalidInputError();
      }

      const inclusiveDays = Math.floor((parsedEnd - parsedStart) / MILLISECONDS_PER_DAY) + 1;

      if (inclusiveDays > 366) {
        throw new InvalidInputError();
      }

      return {
        startDate: selection.startDate,
        endDate: selection.endDate,
      };
    }
  }
}

/**
 * Returns the uncapped first instant of tomorrow in the supplied timezone.
 *
 * Unlike resolveDashboardPeriod, this boundary is not capped at now.
 */
export function getNextLocalDayStart(now: Date, timeZone: string): Date {
  assertValidDate(now);
  assertValidTimeZone(timeZone);

  const today = getDateInTimeZone(now, timeZone);
  const tomorrow = addCalendarDays(today, 1);

  return firstInstantOfLocalDate(tomorrow, timeZone);
}

/**
 * Resolves a dashboard period using the organization's IANA timezone.
 *
 * The returned instants form a half-open interval [startUtc, endUtc).
 * startDate and endDate are inclusive local calendar dates.
 *
 * The end instant is capped at the injected now, so the current day
 * never includes future events. Historical end dates end at the first
 * instant of the following local calendar date.
 *
 * Local midnight resolution:
 * - Ambiguous midnight: choose its earliest occurrence.
 * - Nonexistent midnight: choose the first instant of that local date.
 * - Entirely skipped local date: reject the period.
 */
export function resolveDashboardPeriod(
  input: DashboardPeriodSelection,
  timeZone: string,
  now: Date,
): ResolvedDashboardPeriod {
  assertValidDate(now);
  assertValidTimeZone(timeZone);

  const parsed = dashboardPeriodSchema.safeParse(input);

  if (!parsed.success) {
    throw new InvalidInputError();
  }

  const today = getDateInTimeZone(now, timeZone);
  const { startDate, endDate } = getPeriodDates(parsed.data, today);

  const startUtc = firstInstantOfLocalDate(startDate, timeZone);

  const exclusiveEndDate = addCalendarDays(endDate, 1);
  const nextLocalMidnight = firstInstantOfLocalDate(exclusiveEndDate, timeZone);

  const endUtc =
    nextLocalMidnight.getTime() > now.getTime() ? new Date(now.getTime()) : nextLocalMidnight;

  if (startUtc.getTime() > endUtc.getTime()) {
    throw new InvalidInputError();
  }

  return {
    startDate,
    endDate,
    startUtc,
    endUtc,
  };
}
