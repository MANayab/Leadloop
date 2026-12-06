import { AppShell } from "../components/app-shell";

export default function DashboardLoading() {
  return (
    <AppShell active="today">
      <p className="eyebrow">YOUR BUSINESS AT A GLANCE</p>
      <h1 className="heading">Dashboard</h1>

      <div className="empty-state mt-6" role="status" aria-live="polite">
        Loading your dashboard…
      </div>

      <div
        className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        aria-hidden="true"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div className="panel min-h-28 motion-safe:animate-pulse" key={index}>
            <div className="h-3 w-2/3 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-1/2 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </AppShell>
  );
}
