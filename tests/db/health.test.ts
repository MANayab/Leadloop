import { describe, expect, it } from "vitest";

import { createHealthResponse } from "../../src/lib/db/health-response";

describe("database health response", () => {
  it("returns a minimal healthy response when the database check succeeds", async () => {
    const response = await createHealthResponse(async () => undefined);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("returns a generic unavailable response without leaking database errors", async () => {
    const response = await createHealthResponse(async () => {
      throw new Error("postgres://private-host:5432/secret stack trace");
    });

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ status: "unavailable" });
  });
});
