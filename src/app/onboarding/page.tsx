import { redirect } from "next/navigation";

import { getOptionalSession } from "@/lib/auth/session";

import { OrganizationForm } from "../components/organization-form";
import { ThemeToggle } from "../components/theme-toggle";

export default async function OnboardingPage() {
  const session = await getOptionalSession();

  if (!session) {
    redirect("/sign-in");
  }

  return (
    <main className="auth-wrap">
      <section className="panel auth-card">
        <div className="flex items-center justify-between gap-3">
          <span className="brand-lockup">
            <span className="brand-mark" aria-hidden="true">∞</span>
            <span className="brand-name">Leadloop</span>
          </span>
          <ThemeToggle />
        </div>
        <div className="mt-8">
        <p className="eyebrow">ONE QUICK STEP</p>
        <h1 className="heading">Create your workspace</h1>
        <p className="muted mb-6">
          Give your business or team a name. You can invite teammates later.
        </p>
        <OrganizationForm />
        </div>
      </section>
    </main>
  );
}
