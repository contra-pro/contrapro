import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { matchesAppOrigin } from "./request-origin";

vi.mock("server-only", () => ({}));

const origin = "https://dev.smartrentsign.com";
const upstream = "https://127.0.0.1:3010";
const key = "a".repeat(64);
const relay = { host: "dev.smartrentsign.com", "x-forwarded-proto": "https", "x-contratpro-dev-ingress": key };

afterEach(() => vi.unstubAllEnvs());

it("retains the direct strict origin check", () => {
  expect(matchesAppOrigin(new NextRequest("http://localhost:3000/fr/app"), "http://localhost:3000")).toBe(true);
  expect(matchesAppOrigin(new NextRequest("http://127.0.0.1:3001/fr/app"), "http://localhost:3000")).toBe(false);
});

it("accepts only the configured relay key, loopback binding and fixed public host", () => {
  const fromRelay = (url = upstream, headers = relay) => new NextRequest(url + "/fr/app", { headers });
  vi.stubEnv("CONTRATPRO_DEV_INGRESS_KEY", "");
  expect(matchesAppOrigin(fromRelay(), origin)).toBe(false);
  expect(matchesAppOrigin(new NextRequest(origin + "/fr/app"), origin)).toBe(false);
  vi.stubEnv("CONTRATPRO_DEV_INGRESS_KEY", key);
  expect(matchesAppOrigin(fromRelay(), origin)).toBe(true);
  expect(matchesAppOrigin(fromRelay("https://127.0.0.1:3000"), origin)).toBe(false);
  expect(matchesAppOrigin(fromRelay(undefined, { ...relay, host: "wrong.example" }), origin)).toBe(false);
  expect(matchesAppOrigin(fromRelay(undefined, { ...relay, "x-contratpro-dev-ingress": "b".repeat(64) }), origin)).toBe(false);
  expect(matchesAppOrigin(fromRelay(), "https://other.example")).toBe(false);
});
