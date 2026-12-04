import { AppShell } from "../components/app-shell";

export default function TodayLoading() {
  return (
    <AppShell active="today">
      <p className="eyebrow">YOUR NEXT ACTIONS</p>
      <h1 className="heading">Today</h1>
      <div className="empty-state mt-6" role="status" aria-live="polite">
        Loading your follow-ups…
      </div>
    </AppShell>
  );
}
