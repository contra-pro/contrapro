import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ClientForm } from "./client-form";
import { ClientList } from "./client-list";
import { clientMessages } from "../i18n/clients";
import { mutationFeedbackCookie, mutationFeedbackValue } from "../agency/mutation-feedback";
import { clientFields, emptyClient, defaultClientQuery, type ClientRecord } from "../../../../packages/application/src/clients";
import { getClientScope } from "../clients/server";
import ClientsPage from "../app/[locale]/app/clients/page";
import NewClient from "../app/[locale]/app/clients/new/page";
import ClientDetails from "../app/[locale]/app/clients/[clientId]/page";
import ClientNotFound from "../app/[locale]/app/clients/not-found";
vi.mock("server-only", () => ({}));
const routing = vi.hoisted(() => ({ locale: "fr" }));
const { cookie } = vi.hoisted(() => ({ cookie: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }), useParams: () => ({ locale: routing.locale }), notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("../clients/server", () => ({ getClientScope: vi.fn() }));
vi.mock("../auth/session-sync", () => ({ SessionSync: () => null }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookie }) }));
const id = "10000000-0000-4000-8000-000000000001";
const agencyId = "20000000-0000-4000-8000-000000000001";
const workspace = { agencyName: "Synthetic agency", agencyScope: `${agencyId}:${id}` };
const permissions = { read: true, create: true, update: true, archive: true };
const contact: ClientRecord = { ...emptyClient, id, version: 1, firstName: "Amina", lastName: "Atlas", phone: "+212612345678",
  identityType: "passport", identityNumber: "PRIVATE-PASSPORT", licenceNumber: "PRIVATE-LICENCE", licenceIssueDate: "2020-01-01", licenceExpiryDate: "2021-01-01", notes: "<script>private</script>" };
describe("client FR/AR UI and page wiring — no browser or live transport", () => {
  beforeEach(() => { vi.clearAllMocks(); cookie.mockReset(); });
  for (const locale of ["fr", "ar"] as const) {
    it(`${locale}: renders labelled client fields, optional documents and LTR document inputs`, () => {
      const html = renderToStaticMarkup(createElement(ClientForm, { locale, permissions, requestId: id }));
      for (const field of clientFields) { expect(html).toContain(`name="${field}"`); expect(html).toContain(`for="client-${field}"`); }
      expect(html).toContain(clientMessages(locale).documentHint);
      expect(html).toContain('dir="ltr"'); expect(html).toContain('dir="auto"');
      expect(html).not.toContain('type="file"'); expect(html).not.toContain('name="agencyId"');
      expect(html).not.toContain(clientMessages(locale).saved);
    });
    it(`${locale}: read-only viewers cannot edit or archive, and notes are escaped`, () => {
      const html = renderToStaticMarkup(createElement(ClientForm, { locale, permissions: { read: true, create: false, update: false, archive: false }, initial: contact, requestId: id }));
      expect(html).toContain(clientMessages(locale).readOnly); expect(html).toContain(clientMessages(locale).expired);
      expect(html).not.toContain('type="submit"'); expect(html).not.toContain(clientMessages(locale).archiveQuestion);
      expect(html).toContain("&lt;script&gt;"); expect(html).not.toContain("<script>private");
    });
    it(`${locale}: list never renders document/licence numbers or notes`, () => {
      const html = renderToStaticMarkup(createElement(ClientList, { locale, canCreate: true, initial: { items: [contact], total: 21, query: defaultClientQuery } }));
      expect(html).toContain(`/${locale}/app/clients/${id}`); expect(html).toContain(clientMessages(locale).previous); expect(html).toContain(clientMessages(locale).next);
      expect(html).not.toContain("PRIVATE-PASSPORT"); expect(html).not.toContain("PRIVATE-LICENCE"); expect(html).not.toContain("<script>");
      expect(html).toContain(`/${locale}/app/clients/new`); expect(html).not.toContain('value="archived"');
    });
    it(`${locale}: empty and filtered-empty states are distinct`, () => {
      const first = renderToStaticMarkup(createElement(ClientList, { locale, canCreate: false, initial: { items: [], total: 0, query: defaultClientQuery } }));
      expect(first).toContain(clientMessages(locale).empty); expect(first).not.toContain(`/${locale}/app/clients/new`);
      const filtered = renderToStaticMarkup(createElement(ClientList, { locale, canCreate: false, initial: { items: [], total: 0, query: { ...defaultClientQuery, search: "Atlas" } } }));
      expect(filtered).toContain(clientMessages(locale).noResults);
    });
    it(`${locale}: missing/archived/cross-tenant details use the same localized screen`, () => {
      routing.locale = locale;
      const html = renderToStaticMarkup(createElement(ClientNotFound));
      expect(html).toContain(clientMessages(locale)["not-found"]); expect(html).not.toContain("PRIVATE-");
    });
    it(`${locale}: inactive runtime capability never renders a fake empty list or success`, async () => {
      vi.mocked(getClientScope).mockResolvedValue({ status: "unavailable" });
      const html = renderToStaticMarkup(await ClientsPage({ params: Promise.resolve({ locale }) }));
      expect(html).toContain(clientMessages(locale).unavailable); expect(html).not.toContain(clientMessages(locale).empty);
    });
    it(`${locale}: creation permission is checked before rendering the form`, async () => {
      vi.mocked(getClientScope).mockResolvedValue({ status: "ready", ...workspace, agencyId, client: {} as SupabaseClient, permissions: { ...permissions, create: false } });
      const html = renderToStaticMarkup(await NewClient({ params: Promise.resolve({ locale }) }));
      expect(html).toContain(clientMessages(locale).forbidden); expect(html).not.toContain('name="firstName"');
    });
    it(`${locale}: the detail confirms only a matching receipt, actor, locale and saved revision`, async () => {
      const rpc = vi.fn(async () => ({ data: { ...contact, agencyId, state: "active" }, error: null }));
      vi.mocked(getClientScope).mockResolvedValue({ status: "ready", ...workspace, agencyId, permissions, client: { rpc } as unknown as SupabaseClient });
      const args = { params: Promise.resolve({ locale, clientId: id }) };
      const copy = clientMessages(locale);
      cookie.mockReturnValue({ value: mutationFeedbackValue("saved", locale, workspace.agencyScope, contact) });
      expect(renderToStaticMarkup(await ClientDetails(args))).toContain(`aria-atomic="true" tabindex="-1">${copy.saved}`);
      expect(cookie).toHaveBeenCalledWith(mutationFeedbackCookie("clients", id));
      for (const value of [undefined, mutationFeedbackValue("created", locale, workspace.agencyScope, contact),
        mutationFeedbackValue("saved", locale, "foreign-agency:other-actor", contact),
        mutationFeedbackValue("saved", locale === "fr" ? "ar" : "fr", workspace.agencyScope, contact),
        mutationFeedbackValue("saved", locale, workspace.agencyScope, { ...contact, version: 2 })]) {
        cookie.mockReturnValue(value ? { value } : undefined);
        expect(renderToStaticMarkup(await ClientDetails(args))).not.toContain(copy.saved);
      }
    });
    it(`${locale}: list confirms creation after a fresh authorized read and shows it once outside the regular page`, async () => {
      const priorId = "10000000-0000-4000-8000-000000000021";
      const { firstName, lastName, phone, email, city, identityType } = contact;
      const row = { id, firstName, lastName, phone, email, city, identityType, agencyId, state: "active" };
      let included = false, visible = true;
      const rpc = vi.fn(async (name: string) => ({ data: name === "contratpro_clients_list"
        ? { total: 21, items: [{ ...row, id: priorId }, ...(included ? [row] : [])] }
        : visible ? { ...contact, agencyId, state: "active" } : null, error: null }));
      vi.mocked(getClientScope).mockResolvedValue({ status: "ready", ...workspace, agencyId, permissions, client: { rpc } as unknown as SupabaseClient });
      const args = { params: Promise.resolve({ locale }) };
      const link = `href="/${locale}/app/clients/${id}"`;
      cookie.mockReturnValue({ value: mutationFeedbackValue("created", locale, workspace.agencyScope, contact) });
      for (included of [false, true]) {
        const page = await ClientsPage(args);
        const html = renderToStaticMarkup(page);
        expect(html).toContain(clientMessages(locale).created);
        expect(html.split(link)).toHaveLength(2);
        expect(html.indexOf(link)).toBeLessThan(html.indexOf(`href="/${locale}/app/clients/${priorId}"`));
        expect(html).not.toContain("PRIVATE-LICENCE");
        expect(page.props.children[1].key).toBe(workspace.agencyScope);
        expect(page.props.children[1].props.recent).toEqual({ id, firstName, lastName, phone, email, city, identityType });
      }
      included = false; visible = false;
      expect(renderToStaticMarkup(await ClientsPage(args))).not.toContain(clientMessages(locale).created);
      rpc.mockClear();
      cookie.mockReturnValue({ value: mutationFeedbackValue("created", locale, "other:actor", contact) });
      expect(renderToStaticMarkup(await ClientsPage(args))).not.toContain(link);
      expect(rpc).toHaveBeenCalledTimes(1);
    });
    it(`${locale}: the list announces only confirmed archive feedback in the same scope`, async () => {
      const rpc = vi.fn(async () => ({ data: { total: 0, items: [] }, error: null }));
      vi.mocked(getClientScope).mockResolvedValue({ status: "ready", ...workspace, agencyId, permissions, client: { rpc } as unknown as SupabaseClient });
      cookie.mockReturnValue({ value: mutationFeedbackValue("archived", locale, workspace.agencyScope) });
      expect(renderToStaticMarkup(await ClientsPage({ params: Promise.resolve({ locale }) }))).toContain(clientMessages(locale).archived);
      cookie.mockReturnValue({ value: mutationFeedbackValue("archived", locale, "other:actor") });
      expect(renderToStaticMarkup(await ClientsPage({ params: Promise.resolve({ locale }) }))).not.toContain(clientMessages(locale).archived);
    });
  }
  it("details route checks the trusted agency and reports hidden records as not-found", async () => {
    const rpc = vi.fn(async () => ({ data: null, error: null }));
    vi.mocked(getClientScope).mockResolvedValue({ status: "ready", ...workspace, agencyId, permissions, client: { rpc } as unknown as SupabaseClient });
    await expect(ClientDetails({ params: Promise.resolve({ locale: "fr", clientId: id }) })).rejects.toThrow("NOT_FOUND");
    expect(rpc).toHaveBeenCalledExactlyOnceWith("contratpro_client_detail", { p_agency_id: agencyId, p_id: id });
  });
  it("invalid locale rejects before any access/data calls", async () => {
    await expect(ClientsPage({ params: Promise.resolve({ locale: "en" }) })).rejects.toThrow("NOT_FOUND");
    expect(getClientScope).not.toHaveBeenCalled();
  });
  it("keys the new-client draft by its trusted agency so agency switches reset draft state", async () => {
    vi.mocked(getClientScope).mockResolvedValue({ status: "ready", ...workspace, agencyId, permissions, client: {} as SupabaseClient });
    const page = await NewClient({ params: Promise.resolve({ locale: "fr" }) });
    expect(page.props.children.key).toBe(agencyId);
  });
});
