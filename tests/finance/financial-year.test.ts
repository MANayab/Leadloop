import { describe, expect, it } from "vitest";

import {
  formatFinancialDocumentNumber,
  formatFinancialYear,
  getDateInTimeZone,
  getFinancialYearStart,
} from "../../src/lib/finance/financial-year";

describe("organization-local financial years", () => {
  it("uses the organization's timezone at the April boundary", () => {
    const instant = new Date("2026-03-31T20:00:00.000Z");
    const indiaDate = getDateInTimeZone(instant, "Asia/Kolkata");
    const californiaDate = getDateInTimeZone(instant, "America/Los_Angeles");

    expect(indiaDate).toBe("2026-04-01");
    expect(californiaDate).toBe("2026-03-31");
    expect(getFinancialYearStart(indiaDate)).toBe(2026);
    expect(getFinancialYearStart(californiaDate)).toBe(2025);
  });

  it("formats April–March financial year labels and document numbers", () => {
    expect(formatFinancialYear(2026)).toBe("2026-27");
    expect(formatFinancialDocumentNumber("quotation", 2026, 1)).toBe("QTN-2026-27-0001");
    expect(formatFinancialDocumentNumber("invoice", 2026, 12)).toBe("INV-2026-27-0012");
    expect(() => formatFinancialDocumentNumber("invoice", 2026, 10_000)).toThrow(RangeError);
  });
});
