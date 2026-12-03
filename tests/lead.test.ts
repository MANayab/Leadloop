import { describe, expect, it } from "vitest";
import { leadSchema } from "../src/lib/lead";

describe("leadSchema", () => {
  it("accepts a valid lead and defaults its status", () => {
    const result = leadSchema.parse({
      name: "Aarav Kumar",
      phone: "+91 98765 43210",
      source: "WhatsApp",
    });

    expect(result.status).toBe("New");
    expect(result.name).toBe("Aarav Kumar");
  });

  it("rejects an invalid phone number", () => {
    const result = leadSchema.safeParse({
      name: "Aarav Kumar",
      phone: "123",
      source: "WhatsApp",
    });

    expect(result.success).toBe(false);
  });

  it("rejects unsupported lead sources", () => {
    const result = leadSchema.safeParse({
      name: "Aarav Kumar",
      phone: "+91 98765 43210",
      source: "Unknown",
    });

    expect(result.success).toBe(false);
  });
});
