// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { VehicleList } from "./vehicle-list";
import { VehicleArchive } from "./vehicle-archive";
import { vehicleMessages } from "../i18n/vehicles";
let host: HTMLDivElement, root: Root;
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
it.each(["fr", "ar"] as const)("%s search uses bounded POST, loading feedback and safe failure", async locale => {
  let finish!: (response: Response) => void;
  const send = vi.fn().mockImplementation(() => new Promise<Response>(resolve => { finish = resolve; })); vi.stubGlobal("fetch", send);
  await act(async () => root.render(<VehicleList locale={locale} data={{ items: [], total: 0, page: 1 }} canCreate={false} />));
  const input = host.querySelector<HTMLInputElement>("input")!; input.value = "%_أ";
  await act(async () => host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(JSON.parse(send.mock.calls[0]![1].body)).toEqual({ action: "list", page: 1, search: "%_أ" });
  expect(host.textContent).toContain(vehicleMessages(locale).loading);
  expect(host.querySelector("section")?.getAttribute("aria-busy")).toBe("true");
  await act(async () => finish(Response.json({ ok: true, page: { items: [], total: 0, page: 1, search: "%_أ" } })));
  expect(host.textContent).toContain(vehicleMessages(locale).noResults);
  send.mockResolvedValueOnce(Response.json({ private: "SECRET" }, { status: 503 }));
  await act(async () => host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(vehicleMessages(locale).unavailable);
  expect(host.textContent).not.toContain("SECRET");
});
it("archive requires confirmation, sends no ownership, and never reports failed requests as success", async () => {
  const send = vi.fn().mockResolvedValue(Response.json({ ok: false, code: "conflict" }, { status: 409 })); vi.stubGlobal("fetch", send);
  const id = "10000000-0000-4000-8000-000000000001";
  await act(async () => root.render(<VehicleArchive locale="fr" id={id} version={2} disabled={false} />));
  await act(async () => host.querySelector("button")!.click()); expect(send).not.toHaveBeenCalled();
  expect(host.querySelector('[role="group"]')?.getAttribute("aria-labelledby")).toBe("vehicle-archive-question");
  await act(async () => host.querySelector("button")!.click());
  expect(JSON.parse(send.mock.calls[0]![1].body)).toEqual({ action: "archive", id, version: 2 });
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(vehicleMessages("fr").archiveConflict);
});

const fleetBase = { id: "10000000-0000-4000-8000-000000000011", version: 1, registration: "12345-A-6", make: "Dacia", model: "Logan", year: "2024", mileage: "15025", category: "economy", fuelType: "diesel", transmission: "manual", rentalStatus: "available" } as const;
const maintenance = { ...fleetBase, id: "10000000-0000-4000-8000-000000000012", registration: "12346-A-6", model: "Duster", mileage: "31000", category: "suv", rentalStatus: "maintenance" } as const;
const available = { ...fleetBase, id: "10000000-0000-4000-8000-000000000013", registration: "12347-A-6", mileage: "1000", fuelType: "petrol" } as const;
const reserved = { ...fleetBase, id: "10000000-0000-4000-8000-000000000014", registration: "12348-A-6" } as const;
async function selectFleet(id: string, value: string) {
  const select = host.querySelector<HTMLSelectElement>(`#${id}`)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(select, value);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
const fleetRowsInDom = () => [...host.querySelectorAll("tbody tr")].map(row => row.querySelector("th a")?.getAttribute("href"));
it.each(["fr", "ar"] as const)("%s combines local fleet state and technical filters, sorts and resets without any write", async locale => {
  const send = vi.fn(); vi.stubGlobal("fetch", send);
  const items = [fleetBase, maintenance, available, reserved];
  await act(async () => root.render(<VehicleList locale={locale} data={{ items, total: 28, page: 1 }} canCreate={false} reservedIds={[reserved.id]} />));
  expect(host.querySelector("section")?.dir).toBe(locale === "ar" ? "rtl" : "ltr");
  expect(fleetRowsInDom()).toHaveLength(4);
  expect(host.querySelector('[data-fleet-state="reserved"]')).not.toBeNull();
  expect(host.querySelector(`a[href="/${locale}/app/rentals/new#vehicle=${reserved.id}"]`)).toBeNull();
  expect(host.querySelector(`a[href="/${locale}/app/rentals/new#vehicle=${maintenance.id}"]`)).toBeNull();
  expect(host.querySelector(`a[href="/${locale}/app/rentals/new#vehicle=${fleetBase.id}"]`)).not.toBeNull();
  expect(host.querySelector(`a[href="/${locale}/app/vehicles/new"]`)).toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>('[data-fleet-filter="available"]')!.click());
  expect(fleetRowsInDom()).toEqual([fleetBase, available].map(v => `/${locale}/app/vehicles/${v.id}`));
  await selectFleet("fleet-sort", "mileage-asc");
  expect(fleetRowsInDom()).toEqual([available, fleetBase].map(v => `/${locale}/app/vehicles/${v.id}`));
  await selectFleet("fleet-fuelType", "diesel");
  expect(fleetRowsInDom()).toEqual([`/${locale}/app/vehicles/${fleetBase.id}`]);
  await selectFleet("fleet-category", "suv");
  expect(fleetRowsInDom()).toHaveLength(0);
  expect(host.textContent).toContain(vehicleMessages(locale).noResults);
  await act(async () => [...host.querySelectorAll("button")].find(b => b.textContent === vehicleMessages(locale).reset)!.click());
  expect(fleetRowsInDom()).toEqual(items.map(v => `/${locale}/app/vehicles/${v.id}`));
  expect(send).not.toHaveBeenCalled();
});
it("retries only the failed applied search, not a later unsubmitted input", async () => {
  const send = vi.fn().mockResolvedValueOnce(Response.json({ ok: false }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ok: true, page: { items: [fleetBase], total: 1, page: 1, search: "Logan" } }));
  vi.stubGlobal("fetch", send);
  await act(async () => root.render(<VehicleList locale="fr" data={{ items: [maintenance], total: 1, page: 1 }} canCreate={false} />));
  const input = host.querySelector<HTMLInputElement>("input")!;
  input.value = "Logan";
  await act(async () => host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  expect(fleetRowsInDom()).toHaveLength(0);
  input.value = "Duster";
  await act(async () => [...host.querySelectorAll("button")].find(b => b.textContent === "Réessayer le chargement")!.click());
  expect(send.mock.calls.map(call => JSON.parse(call[1].body))).toEqual([
    { action: "list", page: 1, search: "Logan" }, { action: "list", page: 1, search: "Logan" }
  ]);
  expect(fleetRowsInDom()).toEqual([`/fr/app/vehicles/${fleetBase.id}`]);
  expect(host.textContent).toContain("Recherche appliquée : Logan");
});
