import { getDb } from "./index";
import { plans } from "./schema";

const initialPlans = [
  {
    key: "free",
    name: "Free",
    description:
      "Free plan placeholder. Limits and entitlements are pending Product Owner decision.",
    limits: {},
    limitsStatus: "pending",
  },
  {
    key: "pro",
    name: "Pro",
    description:
      "Pro plan placeholder. Limits and entitlements are pending Product Owner decision.",
    limits: {},
    limitsStatus: "pending",
  },
];

export async function seedPlans() {
  await getDb().insert(plans).values(initialPlans).onConflictDoNothing({
    target: plans.key,
  });
}
