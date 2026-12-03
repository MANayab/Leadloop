import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { envSchema } from "../src/lib/env";

describe("server environment schema", () => {
  it("uses the application name default", () => {
    expect(envSchema.parse({ NODE_ENV: "test" }).APP_NAME).toBe("Leadloop");
  });

  it("rejects an empty application name", () => {
    expect(
      envSchema.safeParse({ NODE_ENV: "test", APP_NAME: " " }).success,
    ).toBe(false);
  });
});
