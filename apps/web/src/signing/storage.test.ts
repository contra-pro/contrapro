import { afterEach, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { objectKey } from "../documents/storage";
import { sha256 } from "../documents/uploads";

vi.mock("server-only", () => ({}));
import { SigningStorage } from "./storage";

const agency = "11111111-1111-4111-8111-111111111111";
const documentId = "22222222-2222-4222-8222-222222222222";
const bytes = new TextEncoder().encode("synthetic-private-document");
const key = objectKey(agency, "issued", documentId, sha256(bytes), "pdf");
function configured() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://gllsiklbvqpxzucvkehw.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic");
  vi.stubEnv("CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY", "sb_secret_synthetic_storage_only");
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("keeps the real SDK request on the bound project/private bucket and rejects redirects", async () => {
  configured();
  const transport = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    expect(url.origin).toBe("https://gllsiklbvqpxzucvkehw.supabase.co");
    expect(url.pathname).toBe(`/storage/v1/object/contract-documents/${key}`);
    expect(init?.redirect).toBe("error");
    expect(init?.cache).toBe("no-store");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    return new Response(bytes, { status: 200, headers: { "Content-Type": "application/pdf" } });
  });
  vi.stubGlobal("fetch", transport);
  const result = await new SigningStorage(null).get(key).catch(() => null);
  expect(transport.mock.calls[0]?.[1]?.redirect).toBe("error");
  expect(result).toEqual(bytes);
  expect(transport).toHaveBeenCalledTimes(1);
});

it("rejects traversal, missing authority, deletion and content drift without publishing or retrying", async () => {
  configured(); const transport = vi.fn(async () => new Response("changed", { status: 200 }));
  vi.stubGlobal("fetch", transport);
  const storage = new SigningStorage(null);
  await expect(async () => storage.get(`${agency}/../other.pdf`)).rejects.toThrow();
  await expect(storage.remove()).rejects.toThrow("forbidden");
  expect(transport).not.toHaveBeenCalled();
  vi.stubEnv("CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY", "");
  await expect(async () => storage.get(key)).rejects.toThrow("unavailable");
  expect(transport).not.toHaveBeenCalled();
  vi.stubEnv("CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY", "sb_secret_synthetic_storage_only");
  await expect(storage.get(key)).rejects.toThrow("conflict");
  expect(transport).toHaveBeenCalledTimes(1);
});

it("keeps an authenticated request on its JWT client without constructing a privileged backend client", async () => {
  const transport = vi.fn(); vi.stubGlobal("fetch", transport);
  const download = vi.fn(async () => ({ data: new Blob([bytes]), error: null }));
  const from = vi.fn(() => ({ download }));
  const request = { storage: { from } } as unknown as SupabaseClient;
  expect(await new SigningStorage(request).get(key)).toEqual(bytes);
  expect(from).toHaveBeenCalledWith("contract-documents");
  expect(download).toHaveBeenCalledWith(key);
  expect(transport).not.toHaveBeenCalled();
});
