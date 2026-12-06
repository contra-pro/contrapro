import "server-only";
import type { PasswordOperation } from "./password";
export type AuthStage = "configuration" | "request-validation" | "form" | "client" | "cookie-write" | "callback" | "pkce-exchange" |
  "signup-request" | "signup-response" | "session-verification" | "password-request" | "password-update" | "recovery-request";
export type AuthDiagnostic = { operation: PasswordOperation; stage: AuthStage; category: "configuration" | "flow" | "provider" | "transport" | "exception";
  code: string; httpStatus?: number };
const flowCodes = new Set(["callback_parameters_rejected", "callback_provider_error", "callback_link_expired",
  "callback_flow_cookie_missing", "callback_flow_mismatch", "callback_flow_signature_rejected", "callback_session_rejected",
  "pkce_code_verifier_not_found"]);
const allowedCodes = new Set(["signup_disabled", "email_provider_disabled", "email_address_not_authorized", "email_address_invalid",
  "user_already_exists", "email_exists", "weak_password", "over_request_rate_limit", "over_email_send_rate_limit", "captcha_failed",
  "unexpected_failure", "validation_failed", "bad_json", "hook_timeout", "hook_timeout_after_retry", "hook_payload_invalid_content_type",
  "request_timeout", "flow_state_not_found", "flow_state_expired", "bad_code_verifier", "otp_expired", "email_not_confirmed", "invalid_credentials",
  ...flowCodes]);
/** Allowlisted fields only. Never serialize the error, message, request, body, URL, user or cookies. */
export function authDiagnostic(operation: PasswordOperation, stage: AuthStage, error: unknown): AuthDiagnostic {
  const record = error && typeof error === "object" ? error : {};
  const rawCode = "code" in record && typeof record.code === "string" ? record.code : "";
  const code = allowedCodes.has(rawCode) ? rawCode : "unclassified";
  const configuration = "message" in record && record.message === "AUTH_CONFIGURATION_UNAVAILABLE";
  const name = "name" in record ? record.name : "";
  const category = configuration ? "configuration" : ["AuthRetryableFetchError", "AbortError", "TimeoutError"].includes(String(name)) ? "transport"
    : flowCodes.has(code) ? "flow" : code !== "unclassified" ? "provider" : "exception";
  const status = "status" in record ? record.status : null;
  return { operation, stage, category, code, ...(typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599 ? { httpStatus: status } : {}) };
}
export function developmentAuthDiagnostic(event: AuthDiagnostic) {
  const scopedRecovery = process.env.CONTRATPRO_RECOVERY_DIAGNOSTICS === "1" &&
    process.env.CONTRATPRO_APP_ORIGIN === "https://dev.smartrentsign.com" &&
    (event.operation === "forgot-password" || event.operation === "password-callback");
  if (process.env.NODE_ENV === "development" || scopedRecovery) console.info("[contratpro-auth]", JSON.stringify(event));
}
