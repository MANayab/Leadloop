import Link from "next/link";

import type { DashboardPeriodSelection } from "@/lib/dashboard/schema";

const presetPeriods = [
  { value: "today", label: "Today" },
  { value: "7_days", label: "Last 7 days" },
  { value: "30_days", label: "Last 30 days" },
  { value: "this_month", label: "This month" },
] as const;

export function DashboardPeriodSelector({
  selection,
}: {
  selection: DashboardPeriodSelection;
}) {
  return (
    <section className="panel mt-6" aria-labelledby="dashboard-period-heading">
      <div>
        <p className="eyebrow">REPORTING PERIOD</p>
        <h2 id="dashboard-period-heading" className="mt-1 font-semibold">
          Choose a period
        </h2>
      </div>

      <nav
        aria-label="Dashboard reporting period"
        className="mt-4 flex flex-wrap gap-2"
      >
        {presetPeriods.map((period) => (
          <Link
            key={period.value}
            href={`/dashboard?period=${period.value}`}
            aria-current={
              selection.type === period.value ? "page" : undefined
            }
            className={
              selection.type === period.value
                ? "primary touch inline-flex items-center justify-center"
                : "secondary touch inline-flex items-center justify-center"
            }
          >
            {period.label}
          </Link>
        ))}
      </nav>

      <form action="/dashboard" method="get" className="mt-5">
        <input type="hidden" name="period" value="custom" />

        <p className="text-sm font-semibold">Custom date range</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Start date
            <input
              className="field mt-1"
              type="date"
              name="startDate"
              required
              defaultValue={
                selection.type === "custom" ? selection.startDate : ""
              }
            />
          </label>

          <label className="block text-sm">
            End date
            <input
              className="field mt-1"
              type="date"
              name="endDate"
              required
              defaultValue={
                selection.type === "custom" ? selection.endDate : ""
              }
            />
          </label>
        </div>

        <button className="primary touch mt-3 w-full sm:w-auto" type="submit">
          Apply
        </button>
      </form>
    </section>
  );
}
