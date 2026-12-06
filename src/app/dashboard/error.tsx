"use client";

import { AppShell } from "../components/app-shell";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell active="today">
      <div className="empty-state mt-6" role="alert">
        <h1 className="font-semibold">Dashboard could not load</h1>
        <p className="muted mt-1">Your business data is safe. Try again.</p>
        <button className="primary mt-4" type="button" onClick={() => reset()}>
          Try again
        </button>
      </div>
    </AppShell>
  );
}
