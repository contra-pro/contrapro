// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { emptyClient, type ClientRecord } from "../../../../packages/application/src/clients";
import { clientMessages } from "../i18n/clients";
import { direction, type Locale } from "../i18n/locales";
import { ClientForm } from "./client-form";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("../agency/mutation-feedback", async original => ({
  ...await original<typeof import("../agency/mutation-feedback")>(), navigateAfterMutation: navigate,
}));

const id = "10000000-0000-4000-8000-000000000001";
const requestId = "10000000-0000-4000-8000-000000000002";
const details = { ...emptyClient, firstName: "أمين", lastName: "Synthetic client", phone: "+12025550123" };
const record: ClientRecord = { ...details, id, version: 2 };
const permissions = { read: true, create: true, update: true, archive: true };
const send = vi.fn<typeof fetch>();
let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", send);
  send.mockReset(); navigate.mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove(); vi.unstubAllGlobals();
});

async function mount(locale: Locale, initial?: ClientRecord) {
  host.dir = direction(locale);
  await act(async () => root.render(<ClientForm locale={locale} permissions={permissions} requestId={requestId} {...(initial ? { initial } : {})} />));
  if (!initial) for (const field of ["firstName", "lastName", "phone"] as const) {
    host.querySelector<HTMLInputElement>(`input[name="${field}"]`)!.value = details[field];
  }
}
function submit() { host.querySelector("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }
function click(text: string) { [...host.querySelectorAll("button")].find(button => button.textContent === text)!.click(); }

it.each(["fr", "ar"] as const)("%s waits for the create acknowledgement, locks double submission and announces success if navigation stalls", async locale => {
  let resolve!: (response: Response) => void;
  send.mockReturnValue(new Promise<Response>(done => { resolve = done; }));
  await mount(locale);
  await act(async () => { submit(); submit(); });
  const copy = clientMessages(locale);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0]?.[0]).toBe(`/${locale}/app/client-action`);
  expect(JSON.parse(send.mock.calls[0]?.[1]?.body as string)).toEqual({ action: "create", requestId, data: details });
  expect(host.textContent).not.toContain(copy.created);
  expect(navigate).not.toHaveBeenCalled();
  await act(async () => resolve(Response.json({ ok: true, id, version: 1 })));
  const notice = host.querySelector('[role="status"][aria-live="polite"]');
  expect(notice?.textContent).toBe(copy.created);
  expect(document.activeElement).toBe(notice);
  expect(host.dir).toBe(locale === "ar" ? "rtl" : "ltr");
  expect(host.querySelector(`a[href="/${locale}/app/clients"]`)?.textContent).toBe(copy.back);
  expect(navigate).toHaveBeenCalledExactlyOnceWith(`/${locale}/app/clients`);
  expect(host.querySelector("form")).toBeNull();
});

it("keeps the same key and lets the user correct a definitive failure", async () => {
  const copy = clientMessages("fr");
  send.mockImplementation(() => Promise.resolve(Response.json({ ok: false, code: "invalid", errors: { phone: "invalid" } }, { status: 400 })));
  await mount("fr");
  await act(async () => submit());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.invalid);
  expect(host.querySelector('[name="phone"]')?.getAttribute("aria-invalid")).toBe("true");
  expect(navigate).not.toHaveBeenCalled();
  expect(send).toHaveBeenCalledTimes(1);
  await act(async () => submit());
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1]?.[1]?.body).toBe(send.mock.calls[0]?.[1]?.body);
});

it.each([{ ok: true, version: 1 }, { ok: false, code: "unexpected" }])("requires an explicit retry with the same key after an ambiguous create response %#", async response => {
  const copy = clientMessages("ar");
  send.mockResolvedValue(Response.json(response));
  await mount("ar");
  await act(async () => submit());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.uncertain);
  expect(host.querySelector('button[type="submit"]')?.textContent).toBe(copy.retryCreate);
  expect(send).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
  send.mockResolvedValue(Response.json({ ok: true, id, version: 1 }));
  await act(async () => click(copy.retryCreate));
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1]?.[1]?.body).toBe(send.mock.calls[0]?.[1]?.body);
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/ar/app/clients");
});

it("checks the next version and navigates to the updated detail", async () => {
  send.mockResolvedValue(Response.json({ ok: true, id, version: 3 }));
  await mount("fr", record);
  await act(async () => submit());
  expect(JSON.parse(send.mock.calls[0]?.[1]?.body as string)).toMatchObject({ action: "update", id, version: 2 });
  expect(host.querySelector('[role="status"]')?.textContent).toBe(clientMessages("fr").saved);
  expect(navigate).toHaveBeenCalledExactlyOnceWith(`/fr/app/clients/${id}`);
});

it("confirms archive once and removes the form before navigating to the list", async () => {
  const copy = clientMessages("ar");
  send.mockResolvedValue(Response.json({ ok: true, destination: "/ar/app/clients" }));
  await mount("ar", record);
  await act(async () => click(copy.archive));
  await act(async () => { click(copy.confirmArchive); click(copy.confirmArchive); });
  expect(send).toHaveBeenCalledTimes(1);
  expect(host.querySelector("form")).toBeNull();
  expect(host.querySelector('[role="status"]')?.textContent).toBe(copy.archived);
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/ar/app/clients");
});

it.each(["update", "archive"] as const)("locks an ambiguous %s without another write", async operation => {
  const copy = clientMessages("fr");
  send.mockResolvedValue(Response.json({ ok: true, id, version: 2, destination: "/ar/app/clients" }));
  await mount("fr", record);
  if (operation === "archive") await act(async () => click(copy.archive));
  const actOnce = operation === "archive" ? () => click(copy.confirmArchive) : submit;
  await act(async () => actOnce());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(operation === "archive" ? copy.archiveUncertain : copy.uncertain);
  expect(host.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
  await act(async () => actOnce());
  expect(send).toHaveBeenCalledTimes(1);
  expect(navigate).not.toHaveBeenCalled();
});

it.each(["fr","ar"] as const)("%s focuses the licence on a dashboard deep link without sending data",async locale=>{
  const original=window.location.href;
  try{
    window.history.replaceState(null,"","#client-permis");
    await mount(locale,record);
    const area=host.querySelector("#client-permis");
    expect(area?.querySelector('input[name="licenceNumber"]')).toBeTruthy();
    expect(area?.querySelectorAll('input[type="date"]')).toHaveLength(2);
    expect(document.activeElement).toBe(area);
    expect(send).not.toHaveBeenCalled();
  }finally{window.history.replaceState(null,"",original);}
});

it.each(["fr","ar"] as const)("%s cancels unsaved edits locally and preserves stored licence status",async locale=>{
  await mount(locale,record);
  const first=host.querySelector<HTMLInputElement>('input[name="firstName"]')!;
  first.value="Unsaved";
  await act(async()=>{host.querySelector<HTMLButtonElement>('button[type="reset"]')!.click();});
  expect(first.value).toBe(record.firstName);
  expect(host.querySelector('[data-level="missing"]')).not.toBeNull();
  expect(send).not.toHaveBeenCalled();
});
