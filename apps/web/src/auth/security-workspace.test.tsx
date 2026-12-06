// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { SecurityWorkspace } from "./security-workspace";
import { AuthShell } from "../components/auth-shell";
import { mfaCopy } from "./mfa-copy";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it.each(["fr", "ar"] as const)("%s: reuses Auth presentation, language links and RTL; no automatic requests or QR requirement", locale => {
  const network = vi.spyOn(globalThis, "fetch");
  const c = mfaCopy(locale), html = renderToStaticMarkup(<AuthShell locale={locale} title={c.title} subtitle={c.subtitle} path="auth/security"><SecurityWorkspace locale={locale} initial={{ status: "ready" }} /></AuthShell>);
  const doc = new DOMParser().parseFromString(html, "text/html");
  expect(doc.querySelector(".auth-shell")?.getAttribute("dir")).toBe(locale === "ar" ? "rtl" : "ltr");
  expect(doc.querySelector("h1")?.textContent).toBe(c.title);
  expect(doc.querySelector('[lang="ar"]')?.getAttribute("href")).toBe("/ar/auth/security");
  expect(doc.querySelector('[type="file"]')?.getAttribute("name")).toBeNull();
  expect(doc.querySelector("details")?.open).toBe(false); expect(doc.querySelector("img")).toBeNull();
  expect(html).not.toMatch(/type="password"|type="email"|enroll|service_role|sb_secret/);
  expect(network).not.toHaveBeenCalled();
});
it("completes the two explicit user actions, clears the OTP and shows server-confirmed success", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const network = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, status: "challenge-ready", expiresAt: Date.now() + 120000 })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, status: "verified", aal2: true, factorStatus: "verified" })));
  const storage = vi.spyOn(Storage.prototype, "setItem"), c = mfaCopy("fr"), host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<SecurityWorkspace locale="fr" initial={{ status: "ready" }} />));
    expect(network).not.toHaveBeenCalled();
    await act(async () => [...host.querySelectorAll("button")].find(b => b.textContent === c.prepare)!.click());
    expect(network).toHaveBeenCalledTimes(1);
    expect(host.querySelector("input")?.getAttribute("autocomplete")).toBe("one-time-code");
    expect(host.querySelector("input")?.dir).toBe("ltr");
    const input = host.querySelector<HTMLInputElement>("#auth-otp")!;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "012345"); input.dispatchEvent(new Event("input", { bubbles: true })); });
    await act(async () => { host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    expect(network).toHaveBeenCalledTimes(2);
    expect(JSON.parse(network.mock.calls[1]![1]!.body as string)).toEqual({ action: "verify", code: "012345" });
    expect(host.textContent).toContain(c.verified); expect(host.querySelector("#auth-otp")).toBeNull(); expect(storage).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); host.remove(); }
});
it("blocks further mutation on network ambiguity and offers only an explicit state read", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const network = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("private transport details"));
  const host = document.createElement("div"), root = createRoot(host);
  try {
    await act(async () => root.render(<SecurityWorkspace locale="ar" initial={{ status: "ready" }} />));
    await act(async () => host.querySelector<HTMLButtonElement>("button")!.click());
    expect(network).toHaveBeenCalledTimes(1); expect(host.textContent).not.toContain("private transport");
    expect(host.querySelector("[type=submit]")).toBeNull(); expect(host.querySelector("details")).toBeNull();
    expect(host.querySelectorAll("button")).toHaveLength(1); expect(host.textContent).toContain(mfaCopy("ar").errors["outcome-unknown"]);
  } finally { await act(async () => root.unmount()); }
});
it("does not trust an acknowledgement lacking server-verified AAL2", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ ok: true, status: "verified", aal2: false, factorStatus: "verified" })));
  const host = document.createElement("div"), root = createRoot(host);
  try { await act(async () => root.render(<SecurityWorkspace locale="fr" initial={{ status: "ready" }} />));
    await act(async () => host.querySelector<HTMLButtonElement>("button")!.click());
    expect(host.textContent).toContain(mfaCopy("fr").errors["outcome-unknown"]); expect(host.textContent).not.toContain(mfaCopy("fr").verified);
  } finally { await act(async () => root.unmount()); }
});
it.each(["signed-out", "factor-missing", "factor-ambiguous", "unavailable", "outcome-unknown"] as const)("%s: explains the blocker and never offers enrollment or mutation", code => {
  const html = renderToStaticMarkup(<SecurityWorkspace locale="fr" initial={{ status: "error", code }} />);
  expect(html).toContain(mfaCopy("fr").errors[code]); expect(html).not.toContain(mfaCopy("fr").prepare);
});
