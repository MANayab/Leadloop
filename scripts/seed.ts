import { closeDatabaseConnection } from "../src/lib/db";
import { seedPlans } from "../src/lib/db/seed";

async function main() {
  try {
    await seedPlans();
    process.stdout.write("Plan catalogue seed completed.\\n");
  } finally {
    await closeDatabaseConnection();
  }
}

void main();
