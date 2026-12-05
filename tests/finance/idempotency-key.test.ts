import { describe, expect, it, vi } from "vitest";

import { createPaymentIdempotencyKey } from "../../src/lib/finance/idempotency-key";

describe("payment idempotency key generation", () => {
  it("uses getRandomValues and returns a valid UUID without requiring secure-context randomUUID", () => {
    const getRandomValues = vi.fn((bytes: Uint8Array) => {
      bytes.set(Array.from({ length: bytes.length }, (_, index) => index));
      return bytes;
    });
    const key = createPaymentIdempotencyKey({ getRandomValues });

    expect(getRandomValues).toHaveBeenCalledOnce();
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("generates distinct keys for separate payment attempts", () => {
    const keyA = createPaymentIdempotencyKey();
    const keyB = createPaymentIdempotencyKey();

    expect(keyA).not.toBe(keyB);
  });
});
