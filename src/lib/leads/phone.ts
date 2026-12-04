export function normalizePhone(value: string | undefined, defaultCountryCode = "91") {
  if (!value?.trim()) {
    return null;
  }

  const raw = value.trim();
  const international = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");

  if (!international) {
    if (digits.startsWith("0")) {
      digits = digits.slice(1);
    }

    if (digits.length === 10 && defaultCountryCode === "91") {
      digits = `91${digits}`;
    } else if (
      digits.length >= 8 &&
      digits.length <= 12 &&
      !digits.startsWith(defaultCountryCode)
    ) {
      digits = `${defaultCountryCode}${digits}`;
    }
  }

  if (digits.length < 8 || digits.length > 15 || digits.startsWith("0")) {
    throw new Error("Invalid phone number");
  }

  return `+${digits}`;
}
