import type { SupabaseClient } from "@supabase/supabase-js";
import { AUTH_PROJECT_URL } from "./config";

export type MfaCode = "signed-out" | "factor-missing" | "factor-ambiguous" | "invalid-code" |
  "challenge-expired" | "challenge-active" | "rate-limited" | "outcome-unknown" | "unavailable" | "invalid-request";
export class MfaFault extends Error {
  constructor(public code: MfaCode, public status: number, public providerStatus?: number, public authCode?: string) { super(code); }
}
export const mfaUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

/** Self-service only: no canonical provisioning, agency, platform mapping, RPC or admin key. */
export async function inspectMfa(client: SupabaseClient, now = Date.now()) {
  const u = await client.auth.getUser();
  if (u.error || !u.data.user) throw new MfaFault("signed-out", 401);
  const c = await client.auth.getClaims(), claims: unknown = c.data?.claims;
  if (c.error || !object(claims) || !Number.isSafeInteger(now) || !mfaUuid(claims.sub) || claims.sub !== u.data.user.id ||
    claims.iss !== `${AUTH_PROJECT_URL}/auth/v1` || claims.aud !== "authenticated" || claims.role !== "authenticated" ||
    !mfaUuid(claims.session_id) || !["aal1", "aal2"].includes(String(claims.aal)) ||
    typeof claims.exp !== "number" || !Number.isSafeInteger(claims.exp * 1000) || !Number.isSafeInteger(claims.exp) || claims.exp * 1000 <= now) {
    throw new MfaFault("signed-out", 401);
  }
  const factors: unknown = u.data.user.factors ?? [];
  if (!Array.isArray(factors) || factors.length !== 1) throw new MfaFault(Array.isArray(factors) && !factors.length ? "factor-missing" : "factor-ambiguous", 409);
  const factor: unknown = factors[0];
  if (!object(factor) || !mfaUuid(factor.id) || factor.factor_type !== "totp" || !["unverified", "verified"].includes(String(factor.status))) throw new MfaFault("factor-ambiguous", 409);
  return { subject: claims.sub, sessionId: claims.session_id, expiresAt: claims.exp * 1000,
    factor: { id: factor.id, status: factor.status as "unverified" | "verified" }, aal2: claims.aal === "aal2" };
}
export type MfaIdentity = Awaited<ReturnType<typeof inspectMfa>>;
export function mfaPublicState(identity: MfaIdentity) {
  return { ok: true, status: identity.aal2 && identity.factor.status === "verified" ? "verified" as const : "ready" as const,
    factorStatus: identity.factor.status, aal2: identity.aal2 };
}

/** Never return SDK messages, request bodies, factor IDs, session IDs or JWTs. */
export function mfaProviderFault(error: unknown): MfaFault {
  const e = object(error) ? error : {};
  const status = typeof e.status === "number" && Number.isInteger(e.status) && e.status >= 400 && e.status <= 599 ? e.status : undefined;
  const codes = ["mfa_verification_failed", "mfa_verification_rejected", "mfa_challenge_expired", "mfa_factor_not_found",
    "mfa_ip_address_mismatch", "over_request_rate_limit", "session_expired", "bad_jwt"];
  const code = typeof e.code === "string" && codes.includes(e.code) ? e.code : undefined;
  if (!status || status >= 500) return new MfaFault("outcome-unknown", 409, status, code);
  if (status === 429 || code === "over_request_rate_limit") return new MfaFault("rate-limited", 429, status, code);
  if (code === "mfa_challenge_expired") return new MfaFault("challenge-expired", 409, status, code);
  if (code === "mfa_verification_failed" || code === "mfa_verification_rejected") return new MfaFault("invalid-code", 422, status, code);
  if (status === 401 || code === "session_expired" || code === "bad_jwt") return new MfaFault("signed-out", 401, status, code);
  return new MfaFault("unavailable", 503, status, code);
}
