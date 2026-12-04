"use client";

import { AppShell } from "../components/app-shell";

export default function TodayError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AppShell active="today">
      <div className="empty-state mt-6" role="alert">
        <h1 className="font-semibold">Today could not load</h1>
        <p className="muted mt-1">Your follow-ups are safe. Try again.</p>
        <button className="primary mt-4" type="button" onClick={() => reset()}>
          Try again
        </button>
      </div>
    </AppShell>
  );
}
