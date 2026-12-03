import { closeDatabaseConnection } from "../src/lib/db";
import { seedPlans } from "../src/lib/db/seed";

try {
  await seedPlans();
  process.stdout.write("Plan catalogue seed completed.\n");
} finally {
  await closeDatabaseConnection();
}
