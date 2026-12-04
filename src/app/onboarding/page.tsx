import { redirect } from "next/navigation";

import { getOptionalSession } from "@/lib/auth/session";

import { OrganizationForm } from "../components/organization-form";

export default async function OnboardingPage() {
  const session = await getOptionalSession();

  if (!session) {
    redirect("/sign-in");
  }

  return (
    <main className="auth-wrap">
      <section className="panel w-full max-w-md">
        <p className="eyebrow">ONE QUICK STEP</p>
        <h1 className="heading">Create your workspace</h1>
        <p className="muted mb-6">
          Give your business or team a name. You can invite teammates later.
        </p>
        <OrganizationForm />
      </section>
    </main>
  );
}
