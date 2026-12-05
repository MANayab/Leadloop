import { describe, expect, it } from "vitest";
import { InvalidInputError } from "../../src/lib/auth/errors";
import { getDateInTimeZone } from "../../src/lib/finance/financial-year";
import { getNextLocalDayStart, resolveDashboardPeriod } from "../../src/lib/dashboard/period";
import { dashboardPeriodSchema } from "../../src/lib/dashboard/schema";

const instant = (value: string) => new Date(value);

describe("dashboardPeriodSchema", () => {
  it("accepts each preset period", () => {
    expect(dashboardPeriodSchema.safeParse({ type: "today" }).success).toBe(true);
    expect(dashboardPeriodSchema.safeParse({ type: "7_days" }).success).toBe(true);
    expect(dashboardPeriodSchema.safeParse({ type: "30_days" }).success).toBe(true);
    expect(dashboardPeriodSchema.safeParse({ type: "this_month" }).success).toBe(true);
  });

  it("accepts a valid custom calendar range", () => {
    expect(
      dashboardPeriodSchema.safeParse({
        type: "custom",
        startDate: "2027-02-01",
        endDate: "2027-02-28",
      }).success,
    ).toBe(true);
  });

  it("rejects malformed custom date strings", () => {
    for (const value of ["2027-2-01", "27-02-01", "2027/02/01", "2027-02", ""]) {
      expect(
        dashboardPeriodSchema.safeParse({
          type: "custom",
          startDate: value,
          endDate: "2027-02-28",
        }).success,
      ).toBe(false);
    }
  });

  it("rejects impossible calendar dates", () => {
    expect(
      dashboardPeriodSchema.safeParse({
        type: "custom",
        startDate: "2027-02-30",
        endDate: "2027-03-01",
      }).success,
    ).toBe(false);
  });

  it("rejects a non-leap-year February 29", () => {
    expect(
      dashboardPeriodSchema.safeParse({
        type: "custom",
        startDate: "2027-02-29",
        endDate: "2027-03-01",
      }).success,
    ).toBe(false);
  });

  it("accepts February 29 in a leap year", () => {
    expect(
      dashboardPeriodSchema.safeParse({
        type: "custom",
        startDate: "2028-02-29",
        endDate: "2028-03-01",
      }).success,
    ).toBe(true);
  });

  it("rejects a custom start date after its end date", () => {
    expect(
      dashboardPeriodSchema.safeParse({
        type: "custom",
        startDate: "2027-03-02",
        endDate: "2027-03-01",
      }).success,
    ).toBe(false);
  });
});

describe("resolveDashboardPeriod", () => {
  it("resolves today in Asia/Kolkata and caps the end at now", () => {
    const now = instant("2026-12-05T12:00:00.000Z");

    const result = resolveDashboardPeriod({ type: "today" }, "Asia/Kolkata", now);

    expect(result.startDate).toBe("2026-12-05");
    expect(result.endDate).toBe("2026-12-05");
    expect(result.startUtc.toISOString()).toBe("2026-12-04T18:30:00.000Z");
    expect(result.endUtc.toISOString()).toBe(now.toISOString());
  });

  it("resolves the seven-day period as seven inclusive local dates", () => {
    const result = resolveDashboardPeriod(
      { type: "7_days" },
      "Asia/Kolkata",
      instant("2026-12-05T12:00:00.000Z"),
    );

    expect(result.startDate).toBe("2026-11-29");
    expect(result.endDate).toBe("2026-12-05");
    expect(result.startUtc.toISOString()).toBe("2026-11-28T18:30:00.000Z");
  });

  it("resolves the thirty-day period as thirty inclusive local dates", () => {
    const result = resolveDashboardPeriod(
      { type: "30_days" },
      "Asia/Kolkata",
      instant("2026-12-05T12:00:00.000Z"),
    );

    expect(result.startDate).toBe("2026-11-06");
    expect(result.endDate).toBe("2026-12-05");
    expect(result.startUtc.toISOString()).toBe("2026-11-05T18:30:00.000Z");
  });

  it("resolves this month from the first local date through now", () => {
    const now = instant("2026-12-05T12:00:00.000Z");

    const result = resolveDashboardPeriod({ type: "this_month" }, "Asia/Kolkata", now);

    expect(result.startDate).toBe("2026-12-01");
    expect(result.endDate).toBe("2026-12-05");
    expect(result.startUtc.toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(result.endUtc.toISOString()).toBe(now.toISOString());
  });

  it("resolves a completed custom range through the next local midnight", () => {
    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2026-12-01",
        endDate: "2026-12-03",
      },
      "Asia/Kolkata",
      instant("2026-12-05T12:00:00.000Z"),
    );

    expect(result.startDate).toBe("2026-12-01");
    expect(result.endDate).toBe("2026-12-03");
    expect(result.startUtc.toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(result.endUtc.toISOString()).toBe("2026-12-03T18:30:00.000Z");
  });

  it("caps a custom range ending today at the injected now", () => {
    const now = instant("2026-12-05T12:00:00.000Z");

    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2026-12-04",
        endDate: "2026-12-05",
      },
      "Asia/Kolkata",
      now,
    );

    expect(result.endUtc.toISOString()).toBe(now.toISOString());
  });

  it("accepts a 366-inclusive-day custom range", () => {
    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2025-01-01",
        endDate: "2026-01-01",
      },
      "Asia/Kolkata",
      instant("2026-01-02T12:00:00.000Z"),
    );

    expect(result.startDate).toBe("2025-01-01");
    expect(result.endDate).toBe("2026-01-01");
  });

  it("rejects a 367-inclusive-day custom range", () => {
    expect(() =>
      resolveDashboardPeriod(
        {
          type: "custom",
          startDate: "2025-01-01",
          endDate: "2026-01-02",
        },
        "Asia/Kolkata",
        instant("2026-01-03T12:00:00.000Z"),
      ),
    ).toThrow(InvalidInputError);
  });

  it("rejects a custom end date in the future", () => {
    expect(() =>
      resolveDashboardPeriod(
        {
          type: "custom",
          startDate: "2026-12-04",
          endDate: "2026-12-06",
        },
        "Asia/Kolkata",
        instant("2026-12-05T12:00:00.000Z"),
      ),
    ).toThrow(InvalidInputError);
  });

  it("rejects an invalid timezone", () => {
    expect(() =>
      resolveDashboardPeriod(
        { type: "today" },
        "Not/A_Time_Zone",
        instant("2026-12-05T12:00:00.000Z"),
      ),
    ).toThrow(InvalidInputError);
  });

  it("rejects an invalid injected Date", () => {
    expect(() =>
      resolveDashboardPeriod({ type: "today" }, "Asia/Kolkata", new Date(Number.NaN)),
    ).toThrow(InvalidInputError);
  });

  it("rejects invalid runtime input even if it bypasses TypeScript", () => {
    expect(() =>
      resolveDashboardPeriod(
        {
          type: "custom",
          startDate: "2027-02-30",
          endDate: "2027-03-01",
        } as never,
        "Asia/Kolkata",
        instant("2027-03-02T12:00:00.000Z"),
      ),
    ).toThrow(InvalidInputError);
  });

  it("handles the Asia/Kolkata midnight boundary", () => {
    const beforeMidnight = instant("2026-12-04T18:29:59.999Z");
    const atMidnight = instant("2026-12-04T18:30:00.000Z");

    expect(getDateInTimeZone(beforeMidnight, "Asia/Kolkata")).toBe("2026-12-04");
    expect(getDateInTimeZone(atMidnight, "Asia/Kolkata")).toBe("2026-12-05");

    const result = resolveDashboardPeriod({ type: "today" }, "Asia/Kolkata", atMidnight);

    expect(result.startUtc.toISOString()).toBe("2026-12-04T18:30:00.000Z");
    expect(result.endUtc.toISOString()).toBe("2026-12-04T18:30:00.000Z");
  });

  it("handles Asia/Kolkata month rollover", () => {
    const result = resolveDashboardPeriod(
      { type: "this_month" },
      "Asia/Kolkata",
      instant("2027-01-01T00:00:00.000Z"),
    );

    expect(result.startDate).toBe("2027-01-01");
    expect(result.startUtc.toISOString()).toBe("2026-12-31T18:30:00.000Z");
  });

  it("handles Asia/Kolkata year rollover in a seven-day period", () => {
    const result = resolveDashboardPeriod(
      { type: "7_days" },
      "Asia/Kolkata",
      instant("2027-01-01T00:00:00.000Z"),
    );

    expect(result.startDate).toBe("2026-12-26");
    expect(result.endDate).toBe("2027-01-01");
  });

  it("resolves a New York spring-forward day as 23 hours", () => {
    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2026-03-08",
        endDate: "2026-03-08",
      },
      "America/New_York",
      instant("2026-03-10T12:00:00.000Z"),
    );

    expect(result.startUtc.toISOString()).toBe("2026-03-08T05:00:00.000Z");
    expect(result.endUtc.toISOString()).toBe("2026-03-09T04:00:00.000Z");
    expect(result.endUtc.getTime() - result.startUtc.getTime()).toBe(23 * 60 * 60 * 1000);
  });

  it("resolves a New York fall-back day as 25 hours", () => {
    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2026-11-01",
        endDate: "2026-11-01",
      },
      "America/New_York",
      instant("2026-11-03T12:00:00.000Z"),
    );

    expect(result.startUtc.toISOString()).toBe("2026-11-01T04:00:00.000Z");
    expect(result.endUtc.toISOString()).toBe("2026-11-02T05:00:00.000Z");
    expect(result.endUtc.getTime() - result.startUtc.getTime()).toBe(25 * 60 * 60 * 1000);
  });

  it("uses the first valid instant when local midnight does not exist", () => {
    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2018-11-04",
        endDate: "2018-11-04",
      },
      "America/Sao_Paulo",
      instant("2018-11-06T12:00:00.000Z"),
    );

    expect(result.startUtc.toISOString()).toBe("2018-11-04T03:00:00.000Z");
    expect(getDateInTimeZone(result.startUtc, "America/Sao_Paulo")).toBe("2018-11-04");
    expect(getDateInTimeZone(new Date(result.startUtc.getTime() - 1), "America/Sao_Paulo")).toBe(
      "2018-11-03",
    );
  });

  it("chooses the earliest occurrence of an ambiguous local midnight", () => {
    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2020-11-01",
        endDate: "2020-11-01",
      },
      "America/Havana",
      instant("2020-11-03T12:00:00.000Z"),
    );

    expect(getDateInTimeZone(result.startUtc, "America/Havana")).toBe("2020-11-01");
    expect(getDateInTimeZone(new Date(result.startUtc.getTime() - 1), "America/Havana")).toBe(
      "2020-10-31",
    );
  });

  it("returns half-open boundaries for an exclusive next midnight", () => {
    const result = resolveDashboardPeriod(
      {
        type: "custom",
        startDate: "2026-12-04",
        endDate: "2026-12-04",
      },
      "Asia/Kolkata",
      instant("2026-12-06T12:00:00.000Z"),
    );

    expect(result.startUtc.toISOString()).toBe("2026-12-03T18:30:00.000Z");
    expect(result.endUtc.toISOString()).toBe("2026-12-04T18:30:00.000Z");
  });
});

describe("getNextLocalDayStart", () => {
  it("returns the next local midnight in Asia/Kolkata", () => {
    const result = getNextLocalDayStart(instant("2026-12-05T12:00:00.000Z"), "Asia/Kolkata");

    expect(result.toISOString()).toBe("2026-12-05T18:30:00.000Z");
  });

  it("returns a 23-hour next local day across New York spring-forward", () => {
    const now = instant("2026-03-08T12:00:00.000Z");
    const result = getNextLocalDayStart(now, "America/New_York");

    expect(getDateInTimeZone(now, "America/New_York")).toBe("2026-03-08");
    expect(result.toISOString()).toBe("2026-03-09T04:00:00.000Z");
    expect(result.getTime() - instant("2026-03-08T05:00:00.000Z").getTime()).toBe(
      23 * 60 * 60 * 1000,
    );
  });

  it("returns a 25-hour next local day across New York fall-back", () => {
    const now = instant("2026-11-01T12:00:00.000Z");
    const result = getNextLocalDayStart(now, "America/New_York");

    expect(getDateInTimeZone(now, "America/New_York")).toBe("2026-11-01");
    expect(result.toISOString()).toBe("2026-11-02T05:00:00.000Z");
    expect(result.getTime() - instant("2026-11-01T04:00:00.000Z").getTime()).toBe(
      25 * 60 * 60 * 1000,
    );
  });

  it("returns tomorrow's boundary when now is exactly local midnight", () => {
    const now = instant("2026-12-04T18:30:00.000Z");
    const result = getNextLocalDayStart(now, "Asia/Kolkata");

    expect(getDateInTimeZone(now, "Asia/Kolkata")).toBe("2026-12-05");
    expect(result.toISOString()).toBe("2026-12-05T18:30:00.000Z");
  });

  it("rejects an invalid timezone", () => {
    expect(() =>
      getNextLocalDayStart(instant("2026-12-05T12:00:00.000Z"), "Not/A_Time_Zone"),
    ).toThrow(InvalidInputError);
  });

  it("rejects an invalid injected Date", () => {
    expect(() => getNextLocalDayStart(new Date(Number.NaN), "Asia/Kolkata")).toThrow(
      InvalidInputError,
    );
  });
});
