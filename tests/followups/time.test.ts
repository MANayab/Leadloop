import { describe, expect, it } from "vitest";

import {
  classifyFollowUpDue,
  getFollowUpPresets,
  getTodayBounds,
  localDateTimeToUtc,
} from "../../src/lib/followups/time";

describe("Asia/Kolkata follow-up time boundaries", () => {
  it("uses the organization-local day before midnight", () => {
    const now = new Date("2026-12-04T18:29:59.999Z");
    const bounds = getTodayBounds(now);

    expect(bounds.startOfToday.toISOString()).toBe("2026-12-03T18:30:00.000Z");
    expect(bounds.startOfTomorrow.toISOString()).toBe("2026-12-04T18:30:00.000Z");
    expect(classifyFollowUpDue("2026-12-03T18:29:59.999Z", now)).toBe("overdue");
    expect(classifyFollowUpDue("2026-12-03T18:30:00.000Z", now)).toBe("overdue");
    expect(classifyFollowUpDue("2026-12-04T18:29:59.998Z", now)).toBe("overdue");
    expect(classifyFollowUpDue("2026-12-04T18:29:59.999Z", now)).toBe("overdue");
    expect(classifyFollowUpDue("2026-12-04T18:30:00.000Z", now)).toBe("upcoming");
  });

  it("moves the Today boundary at Asia/Kolkata midnight", () => {
    const now = new Date("2026-12-04T18:30:00.000Z");
    const bounds = getTodayBounds(now);

    expect(bounds.startOfToday.toISOString()).toBe("2026-12-04T18:30:00.000Z");
    expect(bounds.startOfTomorrow.toISOString()).toBe("2026-12-05T18:30:00.000Z");
    expect(classifyFollowUpDue("2026-12-04T18:29:59.999Z", now)).toBe("overdue");
    expect(classifyFollowUpDue("2026-12-04T18:30:00.000Z", now)).toBe("today");
    expect(classifyFollowUpDue("2026-12-04T19:00:00.000Z", now)).toBe("today");
    expect(classifyFollowUpDue("2026-12-04T18:29:00.000Z", now)).toBe("overdue");
  });

  it("converts a local wall-clock time to UTC", () => {
    expect(localDateTimeToUtc("2026-12-05T10:00").toISOString()).toBe(
      "2026-12-05T04:30:00.000Z",
    );
  });

  it("caps Later today at 20:00 and hides it after 20:00", () => {
    const beforeEight = new Date("2026-12-04T13:30:00.000Z");
    const later = getFollowUpPresets(beforeEight).find((preset) => preset.id === "later-today");
    expect(later?.localValue).toBe("2026-12-04T20:00");

    const afterEight = new Date("2026-12-04T15:30:00.000Z");
    expect(getFollowUpPresets(afterEight).some((preset) => preset.id === "later-today")).toBe(false);
  });
});
