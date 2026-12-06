import { describe, expect, it } from "vitest";

import { parseDashboardPeriodQuery } from "../../src/lib/dashboard/query";

describe("parseDashboardPeriodQuery", () => {
  it("defaults a missing period to 30_days", () => {
    expect(parseDashboardPeriodQuery({})).toEqual({
      valid: true,
      selection: { type: "30_days" },
    });
  });

  it.each(["today", "7_days", "30_days", "this_month"] as const)(
    "accepts the %s preset",
    (period) => {
      expect(parseDashboardPeriodQuery({ period })).toEqual({
        valid: true,
        selection: { type: period },
      });
    },
  );

  it("accepts a valid custom date range", () => {
    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate: "2026-12-01",
        endDate: "2026-12-06",
      }),
    ).toEqual({
      valid: true,
      selection: {
        type: "custom",
        startDate: "2026-12-01",
        endDate: "2026-12-06",
      },
    });
  });

  it("rejects an unknown period", () => {
    expect(parseDashboardPeriodQuery({ period: "last_week" })).toEqual({
      valid: false,
    });
  });

  it("rejects a repeated period parameter", () => {
    expect(
      parseDashboardPeriodQuery({
        period: ["today", "30_days"],
      }),
    ).toEqual({ valid: false });
  });

  it("rejects repeated custom date parameters", () => {
    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate: ["2026-12-01", "2026-12-02"],
        endDate: "2026-12-06",
      }),
    ).toEqual({ valid: false });

    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate: "2026-12-01",
        endDate: ["2026-12-05", "2026-12-06"],
      }),
    ).toEqual({ valid: false });
  });

  it("rejects missing custom dates", () => {
    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate: "2026-12-01",
      }),
    ).toEqual({ valid: false });

    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        endDate: "2026-12-06",
      }),
    ).toEqual({ valid: false });
  });

  it.each([
    ["2026-2-01", "2026-12-06"],
    ["2026-02-30", "2026-03-01"],
    ["2026/12/01", "2026-12-06"],
    ["", "2026-12-06"],
  ])("rejects malformed or impossible dates: %s to %s", (startDate, endDate) => {
    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate,
        endDate,
      }),
    ).toEqual({ valid: false });
  });

  it("rejects a custom range whose start is after its end", () => {
    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate: "2026-12-07",
        endDate: "2026-12-06",
      }),
    ).toEqual({ valid: false });
  });

  it("accepts a valid future custom date because the DAL owns that rule", () => {
    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate: "2099-01-01",
        endDate: "2099-01-02",
      }),
    ).toEqual({
      valid: true,
      selection: {
        type: "custom",
        startDate: "2099-01-01",
        endDate: "2099-01-02",
      },
    });
  });

  it("accepts valid dates without imposing a maximum range length", () => {
    expect(
      parseDashboardPeriodQuery({
        period: "custom",
        startDate: "2020-01-01",
        endDate: "2026-12-06",
      }),
    ).toEqual({
      valid: true,
      selection: {
        type: "custom",
        startDate: "2020-01-01",
        endDate: "2026-12-06",
      },
    });
  });

  it("ignores custom date parameters when a preset is selected", () => {
    expect(
      parseDashboardPeriodQuery({
        period: "30_days",
        startDate: "not-a-date",
        endDate: "also-not-a-date",
      }),
    ).toEqual({
      valid: true,
      selection: { type: "30_days" },
    });
  });
});
