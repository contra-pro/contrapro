import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eligibilityFixture } from "./fixtures/e4-eligibility";
import { readFileSync } from "node:fs";

describe("E4.1 authoritative real rental RPCs (local synthetic PostgreSQL)", () => {
  let db: PGlite, f: Awaited<ReturnType<typeof eligibilityFixture>>;
  beforeAll(async () => { db = new PGlite(); f = await eligibilityFixture(db); }, 120000);
  afterAll(async () => { await db?.close(); });
  const confirm = (r: { id: string; version: number }) => f.rpc("confirm", [f.agency, r.id, r.version, f.key()]);
  async function denied(call: () => Promise<unknown>, code: string) {
    const before = await f.fingerprint();
    await expect(call()).rejects.toMatchObject({ code });
    expect(await f.fingerprint()).toBe(before);
  }
  it.each(["expired", "incomplete"] as const)("allows %s drafts but refuses primary at confirmation atomically", async variant => {
    const r = await f.rental(await f.client(variant));
    expect((await f.rpc("detail_v2", [f.agency, r.id])).state).toBe("brouillon");
    await denied(() => confirm(r), variant === "expired" ? "P4L01" : "P4L03");
    const edited = await f.rpc("update_draft", [f.agency, r.id, r.version, f.key(), {
      clientId: (await f.rpc("detail_v2", [f.agency, r.id])).client_id, vehicleId: r.vehicle,
      start: r.start, end: r.end, dailyRateMinor: 36000, depositMinor: 100000,
    }]);
    expect(edited.state).toBe("brouillon"); expect(edited.version).toBe(r.version + 1);
  });
  it.each(["expired", "incomplete"] as const)("allows draft secondary %s but refuses confirmation atomically", async variant => {
    const r = await f.rental(await f.client(), await f.client(variant));
    await denied(() => confirm(r), variant === "expired" ? "P4L02" : "P4L04");
  });
  it.each([false, true])("admits valid primary, secondary=%s, confirmation replay and preserves stale fencing", async secondary => {
    const r = await f.rental(await f.client(), secondary ? await f.client() : null), key = f.key();
    const result = await f.rpc("confirm", [f.agency, r.id, r.version, key]);
    expect(result.state).toBe("confirme"); expect(result.version).toBe(r.version + 1);
    expect(await f.rpc("confirm", [f.agency, r.id, r.version, key])).toEqual(result);
    await denied(() => confirm(r), "40001");
  });
  it.each([false, true])("uses business timezone exclusive next midnight for secondary=%s", async secondary => {
    await db.query("UPDATE tenancy.agency_settings SET time_zone='Africa/Casablanca' WHERE agency_id=$1", [f.agency]);
    try {
      const boundary = (await db.query<{ end: string; after: string; expiry: string }>(`SELECT
        to_char(((current_date+3)::timestamp AT TIME ZONE 'Africa/Casablanca') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS end,
        to_char((((current_date+3)::timestamp AT TIME ZONE 'Africa/Casablanca')+interval '1 microsecond') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS after,
        (current_date+2)::text AS expiry`)).rows[0]!;
      const target = await f.client(); await f.changeLicence(target, boundary.expiry);
      const principal = secondary ? await f.client() : target;
      const r = await f.rental(principal, secondary ? target : null, { start: new Date().toISOString(), end: boundary.end });
      expect((await confirm(r)).state).toBe("confirme");
      const after = await f.rental(principal, secondary ? target : null, { start: new Date().toISOString(), end: boundary.after });
      await denied(() => confirm(after), secondary ? "P4L06" : "P4L05");
    } finally { await db.query("UPDATE tenancy.agency_settings SET time_zone='UTC' WHERE agency_id=$1", [f.agency]); }
  });
  it.each([false, true])("reevaluates changed driver at departure and accepts renewal; secondary=%s", async secondary => {
    const target = await f.client(), r = await f.rental(secondary ? await f.client() : target, secondary ? target : null);
    const confirmed = await confirm(r), snapshot = await f.rpc("document", [f.agency, r.id]);
    await f.changeLicence(target, null);
    await denied(() => f.rpc("start", [f.agency, r.id, confirmed.version, f.key()]), secondary ? "P4L04" : "P4L03");
    await f.changeLicence(target, f.dates.yesterday);
    await denied(() => f.rpc("start", [f.agency, r.id, confirmed.version, f.key()]), secondary ? "P4L02" : "P4L01");
    await f.changeLicence(target, f.dates.valid);
    expect(await f.rpc("document", [f.agency, r.id])).toEqual(snapshot);
    const started = await f.rpc("start", [f.agency, r.id, confirmed.version, f.key()]);
    expect(started.state).toBe("en_cours");
    const next = await f.rpc("document", [f.agency, r.id]); expect(next.parties).toEqual(snapshot.parties);
    await f.changeLicence(target, null);
    expect((await f.rpc("complete", [f.agency, r.id, started.version, f.key(), true])).state).toBe("termine");
  });
  it.each([false, true])("checks current full extension period; secondary=%s", async secondary => {
    const target = await f.client(), r = await f.rental(secondary ? await f.client() : target, secondary ? target : null);
    const c = await confirm(r);
    const expiry = (await db.query<{ expiry: string }>("SELECT (current_date+2)::text AS expiry")).rows[0]!.expiry;
    await f.changeLicence(target, expiry);
    const boundary = (await db.query<{ end: string; after: string }>(`SELECT
      to_char((current_date+3)::timestamp,'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS end,
      to_char((current_date+3)::timestamp+interval '1 microsecond','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS after`)).rows[0]!;
    const extended = await f.rpc("extend", [f.agency, r.id, c.version, f.key(), { end: boundary.end }]);
    expect(extended.version).toBe(Number(c.version) + 1);
    await denied(() => f.rpc("extend", [f.agency, r.id, extended.version, f.key(), { end: boundary.after }]), secondary ? "P4L08" : "P4L07");
    const started = await f.rpc("start", [f.agency, r.id, extended.version, f.key()]);
    await f.changeLicence(target, f.dates.valid);
    const ongoing = await f.rpc("extend", [f.agency, r.id, started.version, f.key(), { end: boundary.after }]);
    expect(ongoing.state).toBe("en_cours");
    await f.changeLicence(target, f.dates.yesterday);
    await denied(() => f.rpc("extend", [f.agency, r.id, ongoing.version, f.key(), {
      end: new Date(Date.parse(boundary.after) + 3_600_000).toISOString(),
    }]), secondary ? "P4L08" : "P4L07");
  });
  it("rejects foreign direct RPC and foreign secondary without leaking eligibility", async () => {
    const r = await f.rental(await f.client("expired"));
    await denied(() => f.rpc("confirm", [f.agency, r.id, r.version, f.key()], f.foreign), "42501");
    await denied(() => f.rpc("confirm", [f.other, r.id, r.version, f.key()], f.foreign), "P0002");
    const foreign = await f.client("valid", f.other, f.foreign);
    await denied(() => f.rpc("set_driver", [f.agency, r.id, r.version, f.key(), foreign]), "22023");
  });
  it("retains forced RLS and grants no client write to the rental role", async () => {
    const rows = (await db.query<{ safe: boolean }>(`SELECT
      NOT has_any_column_privilege('contratpro_rental_writer','tenancy.clients','UPDATE')
      AND NOT has_table_privilege('authenticated','tenancy.rental_contracts','UPDATE')
      AND (SELECT bool_and(relrowsecurity AND relforcerowsecurity) FROM pg_class WHERE oid IN
        ('tenancy.clients'::regclass,'tenancy.rental_contracts'::regclass,'tenancy.agency_settings'::regclass)) AS safe`)).rows;
    expect(rows[0]!.safe).toBe(true);
  });
  it("qualifies the independent private-bound read-only transition template", async () => {
    const r = await f.rental(await f.client("expired"));
    const sql = readFileSync(new URL("../../../../supabase/verification/stage-e-e4-driver-transition.readonly.sql", import.meta.url), "utf8")
      .replaceAll("__E4_AGENCY_UUID__", f.agency).replaceAll("__E4_RENTAL_UUID__", r.id)
      .replaceAll("__EXPECTED_VERSION__", "1").replaceAll("__EXPECTED_STATE__", "brouillon");
    const read = async () => (await db.exec(sql)).flatMap(result => result.rows).find(row => row.e4_driver_transition)?.e4_driver_transition as Record<string, unknown>;
    const before = await read();
    expect(before.binding_ready).toBe(true); expect(before.exact_one_rental).toBe(true); expect(before.expected_state_version).toBe(true);
    expect(before.driver_checks).toMatchObject({ primary: { complete: true, not_expired: false } });
    await denied(() => confirm(r), "P4L01");
    expect(await read()).toEqual(before);
  });
});
