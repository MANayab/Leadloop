import Link from "next/link";
import type { ReactNode } from "react";

export function AppShell({
  children,
  active = "leads",
}: {
  children: ReactNode;
  active?: "today" | "leads" | "more";
}) {
  return (
    <div className="app-frame">
      <header className="topbar">
        <Link href="/leads" className="font-bold tracking-tight">
          Leadloop
        </Link>
        <span className="text-xs text-slate-500">Your workspace</span>
      </header>
      <main className="app-content">{children}</main>
      <nav aria-label="Main navigation" className="bottom-nav">
        <Link aria-current={active === "today" ? "page" : undefined} href="/today">
          Today
        </Link>
        <Link aria-current={active === "leads" ? "page" : undefined} href="/leads">
          Leads
        </Link>
        <Link aria-current={active === "more" ? "page" : undefined} href="/more">
          More
        </Link>
      </nav>
    </div>
  );
}
