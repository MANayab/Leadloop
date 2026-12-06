import { describe, expect, it } from "vitest";

import {
  calculateQuoteTotals,
  formatInr,
  formatTaxRate,
  paiseToInput,
  parseInrToPaise,
  parseTaxRateBps,
} from "../../src/lib/finance/money";

describe("exact INR money", () => {
  it("parses and formats rupees without floating-point conversion", () => {
    expect(parseInrToPaise("1234567.89")).toBe(123456789n);
    expect(paiseToInput(123456789n)).toBe("1234567.89");
    expect(formatInr(123456789n)).toBe("₹12,34,567.89");
  });

  it("formats paise using Indian lakh and crore grouping", () => {
    expect(formatInr("100000")).toBe("₹1,000.00");
    expect(formatInr("10000000")).toBe("₹1,00,000.00");
    expect(formatInr("9007199254740993")).toBe("₹9,00,71,99,25,47,409.93");
  });

  it("formats negative paise with the sign before the rupee symbol", () => {
    expect(formatInr("-123456")).toBe("-₹1,234.56");
    expect(formatInr(-1n)).toBe("-₹0.01");
  });

  it("formats zero and one paise with exactly two decimal places", () => {
    expect(formatInr("0")).toBe("₹0.00");
    expect(formatInr("1")).toBe("₹0.01");
    expect(formatInr(0n)).toBe("₹0.00");
  });

  it("rejects non-canonical paise strings", () => {
    for (const value of ["", "-0", "00", "0123", "+123", " 123", "123 ", "1.0", "1.00", "1e3"]) {
      expect(() => formatInr(value)).toThrow(RangeError);
    }
  });

  it("rejects malformed, negative, over-precision and oversized values", () => {
    for (const value of ["-1", "1.001", "1.", "01.00", "1,000", "1000000000000.00"]) {
      expect(() => parseInrToPaise(value)).toThrow(RangeError);
    }
  });

  it("parses percentage tax rates as integer basis points", () => {
    expect(parseTaxRateBps("18")).toBe(1800);
    expect(parseTaxRateBps("18.5")).toBe(1850);
    expect(parseTaxRateBps("0.05")).toBe(5);
    expect(parseTaxRateBps("100.00")).toBe(10000);
    expect(formatTaxRate(1850)).toBe("18.50");
    expect(() => parseTaxRateBps("100.01")).toThrow(RangeError);
  });

  it("calculates discount and half-up tax exactly in paise", () => {
    const totals = calculateQuoteTotals(
      [
        { quantity: 2, unitPrice: "100.01" },
        { quantity: 1, unitPrice: "50.00" },
      ],
      500n,
      1800,
    );

    expect(totals).toEqual({
      subtotalPaise: 25002n,
      discountPaise: 500n,
      taxPaise: 4410n,
      totalPaise: 28912n,
    });
  });

  it("rejects discount above subtotal and invalid quantities", () => {
    expect(() => calculateQuoteTotals([{ quantity: 1, unitPrice: "10.00" }], 1001n, 0)).toThrow(
      RangeError,
    );
    expect(() => calculateQuoteTotals([{ quantity: 0, unitPrice: "10.00" }], 0n, 0)).toThrow(
      RangeError,
    );
  });
});
