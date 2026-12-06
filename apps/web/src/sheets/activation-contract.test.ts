import { expect, it, vi } from "vitest";
import { appOrigin } from "../auth/config";
import { GoogleOAuth, type OAuthConfig, scopes } from "./oauth";
import type { Repository } from "./model";

const origin = "https://controlled-dev.example.invalid";
const configuration: OAuthConfig = {
  enabled: true, origin, clientId: "synthetic-client", clientSecret: "synthetic-secret",
  key: "a".repeat(64), keyId: "synthetic",
};

it.each(["fr", "ar"])("prepares the exact %s HTTPS callback, PKCE and minimum created-file scope without contacting Google", async locale => {
  const call = vi.fn(async () => undefined) as Repository["call"];
  const transport = vi.fn();
  const flow = await new GoogleOAuth({ call }, configuration, transport).start("synthetic-agency", locale, "created");
  const url = new URL(flow.url);
  expect(url.origin).toBe("https://accounts.google.com");
  expect(url.searchParams.get("redirect_uri")).toBe(`${origin}/${locale}/app/sheets/callback`);
  expect(url.searchParams.get("scope")).toBe(scopes.created);
  expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  expect(url.searchParams.get("state")).toBe(flow.state);
  expect(flow.state).toMatch(/^[a-f0-9]{64}$/);
  expect(flow.url).not.toContain(configuration.clientSecret);
  expect(transport).not.toHaveBeenCalled();
  expect(call).toHaveBeenCalledOnce();
});

it.each(["http://localhost:3000", "https://controlled-dev.example.invalid/", "https://controlled-dev.example.invalid/path", "https://user:secret@controlled-dev.example.invalid"])("blocks an unacceptable Sheets origin before repository or provider effects: %s", async invalid => {
  const call = vi.fn() as Repository["call"], transport = vi.fn();
  await expect(new GoogleOAuth({ call }, { ...configuration, origin: invalid }, transport).start("synthetic-agency", "fr", "created")).rejects.toThrow("unavailable");
  expect(call).not.toHaveBeenCalled(); expect(transport).not.toHaveBeenCalled();
});

it("preserves strict application-origin parsing and does not infer trust from forwarded-host strings", () => {
  expect(appOrigin(origin)).toBe(origin);
  for (const invalid of [`${origin}/`, `${origin}/fr`, `${origin}?next=x`, `${origin}#token=x`, "https://user:secret@controlled-dev.example.invalid", "http://uncontrolled.example.invalid"]) {
    expect(() => appOrigin(invalid)).toThrow();
  }
});
