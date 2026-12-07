import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "./theme-toggle";

const navigation = [
  { href: "/today", label: "Today", glyph: "◷", key: "today" },
  { href: "/leads", label: "Leads", glyph: "◎", key: "leads" },
  { href: "/more", label: "More", glyph: "•••", key: "more" },
] as const;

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
        <Link href="/today" className="brand-lockup" aria-label="Leadloop home">
          <span className="brand-mark" aria-hidden="true">∞</span>
          <span className="brand-name">Leadloop</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="workspace-chip hidden sm:inline-flex">Your workspace</span>
          <ThemeToggle />
        </div>
      </header>
      <main className="app-content page-enter">{children}</main>
      <nav aria-label="Main navigation" className="bottom-nav">
        {navigation.map((item) => (
          <Link
            key={item.key}
            aria-current={active === item.key ? "page" : undefined}
            href={item.href}
          >
            <span className="nav-glyph" aria-hidden="true">{item.glyph}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
