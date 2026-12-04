import { redirect } from "next/navigation";

import { getActiveOrganizationContext, getOptionalSession } from "@/lib/auth/session";

export default async function HomePage() {
  const session = await getOptionalSession();

  if (!session) {
    redirect("/sign-in");
  }

  let hasOrganization = false;

  try {
    await getActiveOrganizationContext();
    hasOrganization = true;
  } catch {
    hasOrganization = false;
  }

  if (hasOrganization) {
    redirect("/leads");
  }

  redirect("/onboarding");
}
