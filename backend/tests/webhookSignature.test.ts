import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import { verifyWebhookSignature } from "../src/utils/webhookSignature.js";

describe("Webhook signature verification", () => {
  const secret = "test_whsec_7f3a9c";
  const payload = Buffer.from(
    '{"event_id":"evt-test-001","type":"order.status_changed"}'
  );

  it("accepts a valid HMAC-SHA256 signature", () => {
    const signature = createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    expect(
      verifyWebhookSignature(payload, signature, secret)
    ).toBe(true);
  });

  it("rejects an invalid signature", () => {
    expect(
      verifyWebhookSignature(payload, "invalid-signature", secret)
    ).toBe(false);
  });

  it("rejects a signature generated from a different body", () => {
    const signature = createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    const modifiedPayload = Buffer.from(
      '{"event_id":"evt-test-002","type":"order.status_changed"}'
    );

    expect(
      verifyWebhookSignature(modifiedPayload, signature, secret)
    ).toBe(false);
  });
});
