import Link from "next/link";
import { redirect } from "next/navigation";

import { AccessDeniedError, AuthenticationRequiredError } from "@/lib/auth/errors";
import { getTodayOverview } from "@/lib/followups/dal";

import { AppShell } from "../components/app-shell";
import { TodayWorkspace } from "../components/today-workspace";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  const params = await searchParams;
  const scope = params.scope === "everyone" ? "everyone" : "mine";
  let overview;

  try {
    overview = await getTodayOverview({ scope });
  } catch (error) {
    if (error instanceof AuthenticationRequiredError) {
      redirect("/sign-in");
    }
    if (error instanceof AccessDeniedError) {
      redirect("/onboarding");
    }
    throw error;
  }

  return (
    <AppShell active="today">
      <div className="flex justify-end">
        <Link href="/dashboard" className="secondary touch inline-flex items-center justify-center">
          Dashboard
        </Link>
      </div>
      <TodayWorkspace overview={overview} />
    </AppShell>
  );
}
