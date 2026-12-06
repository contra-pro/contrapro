import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const developmentOrigin = "https://dev.smartrentsign.com";
// Next normalizes 127.0.0.1 to localhost in NextURL.
const relayOrigins = new Set([
  developmentOrigin,
  "https://127.0.0.1:3010", "http://127.0.0.1:3010",
  "https://localhost:3010", "http://localhost:3010",
]);

/** Accept Next's loopback URL only when the opt-in relay attests this request. */
export function matchesAppOrigin(request: NextRequest, origin: string): boolean {
  if (origin !== developmentOrigin) return request.nextUrl.origin === origin;

  const key = process.env.CONTRATPRO_DEV_INGRESS_KEY;
  const attestation = request.headers.get("x-contratpro-dev-ingress");
  if (!relayOrigins.has(request.nextUrl.origin) ||
      request.headers.get("host") !== "dev.smartrentsign.com" ||
      request.headers.get("x-forwarded-proto") !== "https" ||
      !key || !/^[a-f0-9]{64}$/.test(key) ||
      !attestation || !/^[a-f0-9]{64}$/.test(attestation)) return false;

  return timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(attestation, "hex"));
}
