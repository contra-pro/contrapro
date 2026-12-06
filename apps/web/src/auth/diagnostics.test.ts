import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { authDiagnostic, developmentAuthDiagnostic } from "./diagnostics";
afterEach(() => vi.unstubAllEnvs());
describe("credential-free development diagnostics", () => {
  it("drops unknown codes, messages, request content and invalid status values", () => {
    const event = authDiagnostic("sign-up", "signup-response", { code: "owner@example.com", message: "password=PRIVATE", status: "secret", token: "PRIVATE" });
    expect(event).toEqual({ operation: "sign-up", stage: "signup-response", category: "exception", code: "unclassified" });
    expect(JSON.stringify(event)).not.toMatch(/owner@|password|PRIVATE/);
  });
  it("identifies network timeouts without printing the exception", () => {
    expect(authDiagnostic("sign-up", "signup-request", { name: "AuthRetryableFetchError", status: 0, message: "PRIVATE" }))
      .toEqual({ operation: "sign-up", stage: "signup-request", category: "transport", code: "unclassified" });
  });
  it("keeps diagnostics off in production unless explicitly scoped to development recovery", () => {
    vi.stubEnv("NODE_ENV", "production"); const log = vi.spyOn(console, "info").mockImplementation(() => {});
    const event = authDiagnostic("password-callback", "pkce-exchange", {
      code: "pkce_code_verifier_not_found", status: 400, message: "PRIVATE VERIFIER",
    });
    try {
      vi.stubEnv("CONTRATPRO_APP_ORIGIN", "https://dev.smartrentsign.com");
      vi.stubEnv("CONTRATPRO_RECOVERY_DIAGNOSTICS", "0");
      developmentAuthDiagnostic(event);
      vi.stubEnv("CONTRATPRO_RECOVERY_DIAGNOSTICS", "1");
      vi.stubEnv("CONTRATPRO_APP_ORIGIN", "https://production.example");
      developmentAuthDiagnostic(event);
      vi.stubEnv("CONTRATPRO_APP_ORIGIN", "https://dev.smartrentsign.com");
      developmentAuthDiagnostic(authDiagnostic("sign-up", "signup-response", { code: "signup_disabled" }));
      expect(log).not.toHaveBeenCalled();
      developmentAuthDiagnostic(event);
      expect(log).toHaveBeenCalledExactlyOnceWith("[contratpro-auth]", JSON.stringify({
        operation: "password-callback", stage: "pkce-exchange", category: "flow", code: "pkce_code_verifier_not_found", httpStatus: 400,
      }));
    } finally { log.mockRestore(); }
  });
});
