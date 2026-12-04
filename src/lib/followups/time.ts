export const ORGANIZATION_TIME_ZONE = "Asia/Kolkata";

type LocalParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function getLocalParts(date: Date): LocalParts {
  const values = new Intl.DateTimeFormat("en-GB", {
    timeZone: ORGANIZATION_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: string) => Number(values.find((part) => part.type === type)?.value);

  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
  };
}

function localDateString(parts: Pick<LocalParts, "year" | "month" | "day">) {
  return [
    String(parts.year).padStart(4, "0"),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0"),
  ].join("-");
}

/** Convert an Asia/Kolkata wall-clock value into its UTC instant. */
export function localDateTimeToUtc(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);

  if (!match) {
    throw new Error("Invalid local date and time.");
  }

  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const wallClock = new Date(Date.UTC(year, month - 1, day, hour, minute));

  if (
    wallClock.getUTCFullYear() !== year ||
    wallClock.getUTCMonth() !== month - 1 ||
    wallClock.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) {
    throw new Error("Invalid local date and time.");
  }

  return new Date(wallClock.getTime() - 330 * 60_000);
}

export function formatUtcAsLocalInput(date: Date | string) {
  const parts = getLocalParts(new Date(date));

  return `${localDateString(parts)}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

function localDateAt(now: Date, daysFromToday: number, hour: number, minute = 0) {
  const current = getLocalParts(now);
  const date = new Date(Date.UTC(current.year, current.month - 1, current.day + daysFromToday));

  return localDateTimeToUtc(
    `${localDateString({
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    })}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  );
}

export type FollowUpPreset = {
  id: "later-today" | "tomorrow" | "in-three-days" | "next-week";
  label: string;
  dueAt: string;
  localValue: string;
};

export function getFollowUpPresets(now = new Date()): FollowUpPreset[] {
  const parts = getLocalParts(now);
  const todayAtEight = localDateTimeToUtc(`${localDateString(parts)}T20:00`);
  const presets: FollowUpPreset[] = [];

  if (now.getTime() < todayAtEight.getTime()) {
    const plusThreeHours = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    const laterToday = new Date(Math.min(plusThreeHours.getTime(), todayAtEight.getTime()));
    presets.push({
      id: "later-today",
      label: "Later today",
      dueAt: laterToday.toISOString(),
      localValue: formatUtcAsLocalInput(laterToday),
    });
  }

  const dates = [
    { id: "tomorrow" as const, label: "Tomorrow 10:00", days: 1 },
    { id: "in-three-days" as const, label: "In 3 days", days: 3 },
    { id: "next-week" as const, label: "Next week", days: 7 },
  ];

  for (const item of dates) {
    const dueAt = localDateAt(now, item.days, 10);
    presets.push({
      id: item.id,
      label: item.label,
      dueAt: dueAt.toISOString(),
      localValue: formatUtcAsLocalInput(dueAt),
    });
  }

  return presets;
}

export function getTodayBounds(now = new Date()) {
  const parts = getLocalParts(now);
  const startOfToday = localDateTimeToUtc(`${localDateString(parts)}T00:00`);
  const startOfTomorrow = localDateAt(now, 1, 0);
  const startAfterSevenDays = localDateAt(now, 8, 0);

  return { startOfToday, startOfTomorrow, startAfterSevenDays };
}

export function classifyFollowUpDue(dueAt: Date | string, now = new Date()) {
  const due = new Date(dueAt).getTime();
  const bounds = getTodayBounds(now);

  if (due < bounds.startOfToday.getTime()) {
    return "overdue" as const;
  }

  if (due < bounds.startOfTomorrow.getTime()) {
    return "today" as const;
  }

  if (due < bounds.startAfterSevenDays.getTime()) {
    return "upcoming" as const;
  }

  return "later" as const;
}

export function formatOrganizationDateTime(date: Date | string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: ORGANIZATION_TIME_ZONE,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}
