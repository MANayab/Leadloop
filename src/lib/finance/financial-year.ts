export function getDateInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

export function getFinancialYearStart(date: string): number {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) {
    throw new RangeError("Invalid financial date");
  }
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  if (month < 1 || month > 12) throw new RangeError("Invalid financial date");
  return month >= 4 ? year : year - 1;
}

export function formatFinancialYear(startYear: number): string {
  return String(startYear) + "-" + String((startYear + 1) % 100).padStart(2, "0");
}

export function formatFinancialDocumentNumber(
  type: "quotation" | "invoice",
  financialYearStart: number,
  sequence: number,
): string {
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > 9999) {
    throw new RangeError("Financial document sequence is outside the supported range");
  }
  const prefix = type === "quotation" ? "QTN" : "INV";
  return `${prefix}-${formatFinancialYear(financialYearStart)}-${String(sequence).padStart(4, "0")}`;
}
