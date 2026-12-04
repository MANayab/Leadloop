import { AppShell } from "../components/app-shell";

export default function TodayPage() {
  return (
    <AppShell active="today">
      <p className="eyebrow">COMING IN M5</p>
      <h1 className="heading">Today</h1>
      <div className="empty-state mt-5">
        <h2 className="font-semibold">Follow-ups are next</h2>
        <p className="muted mt-1">Reminders and your daily action list will arrive in M5.</p>
      </div>
    </AppShell>
  );
}
