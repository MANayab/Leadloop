export const MAX_MONEY_PAISE = 99_999_999_999_999n;

export type QuoteLineInput = {
  quantity: number;
  unitPrice: string;
};

export function parseInrToPaise(value: string): bigint {
  const match = /^(0|[1-9]\d{0,11})(?:\.(\d{1,2}))?$/.exec(value.trim());

  if (!match) {
    throw new RangeError("Invalid INR amount");
  }

  const rupees = BigInt(match[1] ?? "0");
  const paise = BigInt((match[2] ?? "").padEnd(2, "0") || "0");
  const result = rupees * 100n + paise;

  if (result > MAX_MONEY_PAISE) {
    throw new RangeError("INR amount exceeds the supported limit");
  }

  return result;
}

export function paiseToInput(value: bigint | string): string {
  const paise = BigInt(value);
  const rupees = paise / 100n;
  const fraction = (paise % 100n).toString().padStart(2, "0");
  return rupees.toString() + "." + fraction;
}

function groupIndianDigits(digits: string): string {
  if (digits.length <= 3) {
    return digits;
  }

  let remaining = digits.slice(0, -3);
  let grouped = digits.slice(-3);

  while (remaining.length > 0) {
    grouped = remaining.slice(-2) + "," + grouped;
    remaining = remaining.slice(0, -2);
  }

  return grouped;
}

export function formatInr(value: bigint | string): string {
  if (typeof value === "string" && !/^(?:0|[1-9]\d*|-[1-9]\d*)$/.test(value)) {
    throw new RangeError("Invalid paise value");
  }

  const paise = typeof value === "bigint" ? value : BigInt(value);
  const isNegative = paise < 0n;
  const absolutePaise = isNegative ? -paise : paise;
  const rupees = (absolutePaise / 100n).toString();
  const fraction = (absolutePaise % 100n).toString().padStart(2, "0");
  const sign = isNegative ? "-" : "";

  return sign + "₹" + groupIndianDigits(rupees) + "." + fraction;
}

export function parseTaxRateBps(value: string): number {
  const normalized = value.trim();

  if (!/^(?:100(?:\.0{1,2})?|(?:0|[1-9]\d?)(?:\.\d{1,2})?)$/.test(normalized)) {
    throw new RangeError("Invalid tax rate");
  }

  const [wholeText, fractionText] = normalized.split(".");
  const whole = BigInt(wholeText ?? "0");
  const fraction = BigInt((fractionText ?? "").padEnd(2, "0") || "0");
  const basisPoints = whole * 100n + fraction;

  if (basisPoints > 10_000n) {
    throw new RangeError("Tax rate must not exceed 100 percent");
  }

  return Number(basisPoints);
}

export function formatTaxRate(basisPoints: number): string {
  const whole = Math.floor(basisPoints / 100);
  const fraction = String(basisPoints % 100).padStart(2, "0");
  return whole + "." + fraction;
}

export function calculateQuoteTotals(
  items: QuoteLineInput[],
  discountPaise: bigint,
  taxRateBps: number,
) {
  if (!items.length || items.length > 50) {
    throw new RangeError("A quotation must contain between 1 and 50 items");
  }

  if (!Number.isInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > 10_000) {
    throw new RangeError("Invalid tax rate");
  }

  const subtotalPaise = items.reduce((sum, item) => {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10_000) {
      throw new RangeError("Invalid quantity");
    }

    const unitPricePaise = parseInrToPaise(item.unitPrice);
    const lineTotalPaise = BigInt(item.quantity) * unitPricePaise;

    if (lineTotalPaise > MAX_MONEY_PAISE) {
      throw new RangeError("Line total exceeds the supported limit");
    }

    return sum + lineTotalPaise;
  }, 0n);

  if (discountPaise < 0n || discountPaise > subtotalPaise) {
    throw new RangeError("Discount cannot exceed the subtotal");
  }

  const taxablePaise = subtotalPaise - discountPaise;
  const taxPaise = (taxablePaise * BigInt(taxRateBps) + 5_000n) / 10_000n;
  const totalPaise = taxablePaise + taxPaise;

  if (subtotalPaise > MAX_MONEY_PAISE || totalPaise > MAX_MONEY_PAISE) {
    throw new RangeError("Quotation total exceeds the supported limit");
  }

  return {
    subtotalPaise,
    discountPaise,
    taxPaise,
    totalPaise,
  };
}
