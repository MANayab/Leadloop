import { dashboardPeriodSchema } from "./schema";
import type { DashboardPeriodSelection } from "./schema";

type QueryValue = string | string[] | undefined;

export type DashboardPeriodQuery = {
  period?: QueryValue;
  startDate?: QueryValue;
  endDate?: QueryValue;
};

export type DashboardPeriodQueryResult =
  | {
      valid: true;
      selection: DashboardPeriodSelection;
    }
  | {
      valid: false;
    };

function getSingleValue(value: QueryValue): string | undefined | null {
  if (Array.isArray(value)) {
    return null;
  }

  return value;
}

export function parseDashboardPeriodQuery(
  params: DashboardPeriodQuery,
): DashboardPeriodQueryResult {
  const period = getSingleValue(params.period);

  if (period === null) {
    return { valid: false };
  }

  const periodType = period ?? "30_days";

  if (periodType === "custom") {
    const startDate = getSingleValue(params.startDate);
    const endDate = getSingleValue(params.endDate);

    if (startDate === null || endDate === null) {
      return { valid: false };
    }

    const parsed = dashboardPeriodSchema.safeParse({
      type: periodType,
      startDate,
      endDate,
    });

    return parsed.success
      ? { valid: true, selection: parsed.data }
      : { valid: false };
  }

  const parsed = dashboardPeriodSchema.safeParse({
    type: periodType,
  });

  return parsed.success
    ? { valid: true, selection: parsed.data }
    : { valid: false };
}
