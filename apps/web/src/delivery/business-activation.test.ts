import { expect, it, vi } from "vitest";
import { ResendAdapter } from "./resend";
import type { Material } from "./model";

const material: Material = {
  version: 1, locale: "fr", agencyName: "Agence synthétique", recipient: "recipient@example.invalid",
  replyTo: "agency@example.invalid", purpose: "invitation",
  link: "https://controlled-dev.example.invalid/fr/sign#token=synthetic", code: null,
  expiresAt: "2030-01-01T00:00:00Z", reference: "SYNTHETIC-CTR-1",
};

it.each(["fr", "ar"] as const)("prepares %s business email with exact provider, no redirects and stable idempotency using a synthetic transport", async locale => {
  const transport = vi.fn(async () => new Response('{"id":"synthetic-provider-id"}', { status: 200 }));
  const adapter = new ResendAdapter({ enabled: true, apiKey: "re_synthetic", from: "contracts@example.invalid" }, transport);
  const outcome = await adapter.send("synthetic-job", { ...material, locale });
  expect(outcome).toEqual({ state: "accepted", providerId: "synthetic-provider-id" });
  const [url, options] = transport.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://api.resend.com/emails");
  expect(options.redirect).toBe("error");
  expect(new Headers(options.headers).get("Idempotency-Key")).toBe("contratpro/synthetic-job");
  const payload = JSON.parse(String(options.body));
  expect(payload.from).toBe("contracts@example.invalid");
  expect(payload.to).toEqual(["recipient@example.invalid"]);
  expect(payload.text).toBeTruthy(); expect(payload.html).toBeTruthy();
  expect(options.body).not.toContain("re_synthetic");
});

it("blocks plaintext links, testing sender and disabled configuration without a simulated send", async () => {
  const transport = vi.fn();
  const valid = { enabled: true, apiKey: "re_synthetic", from: "contracts@example.invalid" };
  for (const [config, payload] of [
    [{ ...valid, enabled: false }, material],
    [{ ...valid, from: "onboarding@resend.dev" }, material],
    [valid, { ...material, link: "http://localhost:3000/fr/sign" }],
  ] as const) {
    await expect(new ResendAdapter(config, transport).send("synthetic-job", payload)).rejects.toThrow("unavailable");
  }
  expect(transport).not.toHaveBeenCalled();
});
