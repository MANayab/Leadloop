import { redirect } from "next/navigation";

import { getActiveOrganizationContext, getOptionalSession } from "@/lib/auth/session";

export default async function HomePage() {
  const session = await getOptionalSession();

  if (!session) {
    redirect("/sign-in");
  }

  try {
    await getActiveOrganizationContext();
  } catch {
    redirect("/onboarding");
  }

  redirect("/leads");
}
