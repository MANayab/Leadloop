import { checkDatabaseConnection } from "../../../lib/db";
import { createHealthResponse } from "../../../lib/db/health-response";

export async function GET() {
  return createHealthResponse(checkDatabaseConnection);
}
