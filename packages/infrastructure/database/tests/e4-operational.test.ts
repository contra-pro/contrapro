import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { operationalFixture } from "./fixtures/e4-operational";
import {readFileSync} from "node:fs";
describe("E4.2 authoritative operational availability and immutable inspections", () => {
  let db: PGlite, f: Awaited<ReturnType<typeof operationalFixture>>;
  beforeAll(async () => { db = new PGlite(); f = await operationalFixture(db); }, 120000);
  afterAll(async () => { await db?.close(); });
  async function denied(call: () => Promise<unknown>, code: string) {
    const before = await f.fingerprint(); await expect(call()).rejects.toMatchObject({ code }); expect(await f.fingerprint()).toBe(before);
  }
  const fresh = async () => f.rental(await f.client());
  async function confirmed() { const r = await fresh(), c = await f.confirm(r); return { ...r, version: Number(c.version) }; }
  async function ongoing() { const r = await confirmed(), s = await f.inspect(r, "departure"); return { ...r, version: Number(s.version) }; }
  it.each(["maintenance", "unavailable", "unknown"])("allows draft but refuses %s confirmation and extension", async status => {
    const r = await fresh(); await f.edit(r.vehicle, { rentalStatus: status }); await denied(() => f.confirm(r), "P4V01");
    const prepared=await f.sameVehicle(r.vehicle,r.start,r.end);expect((await f.rpc("detail_v2",[f.agency,prepared.id])).state).toBe("brouillon");
    await f.edit(r.vehicle, { rentalStatus: "available" }); const c = await f.confirm(r);
    await f.edit(r.vehicle, { rentalStatus: status });
    await denied(()=>f.inspect({...r,version:Number(c.version)},"departure"),"P4V01");
    await denied(() => f.rpc("extend", [f.agency, r.id, c.version, f.key(), { end: new Date(Date.parse(r.end) + 3600000).toISOString() }]), "P4V01");
  });
  it("refuses archived admission without altering a prepared draft", async () => {
    const r = await fresh(); await f.asUser("SELECT public.contratpro_vehicle_archive($1,$2,1) AS value", [f.agency, r.vehicle]);
    await denied(() => f.confirm(r), "P4V01");
  });
  it("allows rented future reservations, refuses overlaps and accepts adjacent half-open slots", async () => {
    const r = await ongoing();
    const future = await f.sameVehicle(r.vehicle, r.end, new Date(Date.parse(r.end) + 3600000).toISOString());
    expect((await f.confirm(future)).state).toBe("confirme");
    const overlap = await f.sameVehicle(r.vehicle, new Date(Date.parse(r.end) - 1000).toISOString(), new Date(Date.parse(r.end) + 1800000).toISOString());
    await denied(() => f.confirm(overlap), "23P01");
    await denied(() => f.rpc("extend", [f.agency, r.id, r.version, f.key(), { end: new Date(Date.parse(r.end) + 1000).toISOString() }]), "23P01");
  });
  it("blocks a departure when an overdue prior rental is still physically out", async () => {
    // Use the genuinely pre-migration ongoing fixture, made overdue without inventing an inspection.
    await db.exec("BEGIN"); await db.query("SELECT set_config('request.jwt.claim.sub',$1,true)", [f.subject]);
    await db.query("UPDATE tenancy.rental_contracts SET ends_at=clock_timestamp()-interval '1 second',starts_at=clock_timestamp()-interval '2 hours',version=version+1 WHERE id=$1", [f.legacy.id]); await db.exec("COMMIT");
    const next = await f.sameVehicle(f.legacy.vehicle, new Date(Date.now() - 500).toISOString(), new Date(Date.now() + 3600000).toISOString());
    const c = await f.confirm(next);
    await denied(() => f.inspect({ ...next, version: Number(c.version) }, "departure"), "23P01");
  });
  it.each([{}, { mileage: -1 }, { mileage: 10000.5 }, { fuelLevel: 5 }, { damagePresent: true, damage: "" }, { occurredAt: "tomorrow" }])("rejects incomplete/invalid inspection %# atomically", async patch => {
    const r = await confirmed();
    const data = Object.keys(patch).length ? f.inspection(patch) : {};
    await denied(() => f.rpc("inspect", [f.agency, r.id, r.version, f.key(), 1, "departure", data]), "P4I01");
  });
  it("requires inspections on legacy public RPC paths and rejects low mileage, future time and unfit departure", async () => {
    const r = await confirmed();
    await denied(() => f.rpc("start", [f.agency, r.id, r.version, f.key()]), "P4I01");
    await denied(() => f.inspect(r, "departure", { mileage: 9999 }), "P4V02");
    await denied(() => f.inspect(r, "departure", { occurredAt: new Date(Date.now() + 86400000).toISOString() }), "P4I04");
    await denied(() => f.inspect(r, "departure", { roadworthy: false }), "P4V01");
  });
  it("records a departure exactly once with original body/key and immutable authoritative actor/version", async () => {
    const r = await confirmed(), key = f.key(), input = f.inspection();
    const args = [f.agency, r.id, r.version, key, 1, "departure", input];
    const started = await f.rpc("inspect", args); expect(started.state).toBe("en_cours");
    const before = await f.fingerprint(); expect(await f.rpc("inspect", args)).toEqual(started); expect(await f.fingerprint()).toBe(before);
    await denied(() => f.rpc("inspect", [...args.slice(0, 6), { ...input, mileage: 10011 }]), "40001");
    await denied(() => f.inspect(r, "departure"), "40001");
    expect(await f.vehicle(r.vehicle)).toMatchObject({ mileage: 10010, version: 2, rental_status: "rented" });
    const history = await f.rpc("inspections", [f.agency, r.id]);
    expect(history.items).toMatchObject([{ stage: "departure", actorMembershipId: f.id(11), rentalVersion: r.version + 1, payload: input }]);
    await expect(db.query("UPDATE app_private.rental_inspections SET mileage_floor=0 WHERE rental_id=$1", [r.id])).rejects.toMatchObject({ code: "42501" });
  });
  it.each(["available", "maintenance", "unavailable", "unknown"])("returns atomically and preserves operational restriction %s", async status => {
    const r = await ongoing(); if (status !== "available") await f.edit(r.vehicle, { rentalStatus: status });
    await denied(() => f.rpc("complete", [f.agency, r.id, r.version, f.key(), true]), "P4I01");
    await denied(() => f.inspect(r, "return", { mileage: 10009 }), "P4V02");
    const input=f.inspection({mileage:10100}),key=f.key(),args=[f.agency,r.id,r.version,key,(await f.vehicle(r.vehicle)).version,"return",input];
    const returned=await f.rpc("inspect",args);expect(returned.state).toBe("termine");
    const after=await f.fingerprint();expect(await f.rpc("inspect",args)).toEqual(returned);expect(await f.fingerprint()).toBe(after);
    expect(await f.vehicle(r.vehicle)).toMatchObject({ mileage: 10100, rental_status: status });
  });
  it("keeps new damage in maintenance even when the operator declares roadworthy", async () => {
    const r = await ongoing(); await f.inspect(r, "return", { mileage: 10100, damagePresent: true, damage: "Synthetic new scratch" });
    expect((await f.vehicle(r.vehicle)).rental_status).toBe("maintenance");
  });
  it("returns with unpaid balance and held deposit without a ledger mutation", async () => {
    const r=await ongoing();
    const payment={kind:"advance",amountMinor:"3000",method:"cash",date:f.dates.today,reference:"E4-SYNTHETIC",reason:"",reverses:null};
    const revision=Number((await db.query<{revision:number}>("SELECT revision FROM app_private.rental_operations WHERE rental_id=$1",[r.id])).rows[0]!.revision);
    await f.a1("payment",{rentalId:r.id,revision,requestId:f.key(),payment});
    await f.a1("payment",{rentalId:r.id,revision:revision+1,requestId:f.key(),payment:{...payment,kind:"deposit-in",amountMinor:"5000"}});
    const ledger=async()=>(await db.query("SELECT to_jsonb(p) AS row FROM app_private.rental_payments p WHERE rental_id=$1 ORDER BY sequence",[r.id])).rows;
    const before=await ledger();expect(before).toHaveLength(2);
    await f.inspect(r,"return",{mileage:10100});expect(await ledger()).toEqual(before);
    const totals=(await db.query<{paid:string;held:string}>("SELECT sum(paid_delta)::text AS paid,sum(deposit_delta)::text AS held FROM app_private.rental_payments WHERE rental_id=$1",[r.id])).rows[0]!;
    expect(totals).toEqual({paid:"3000",held:"5000"});
  });
  it("does not lower the vehicle master through ordinary vehicle RPCs",async()=>{
    const r=await fresh();await denied(()=>f.edit(r.vehicle,{mileage:"9999"}),"P4V02");
  });
  it("qualifies independent SQL readback for a real local departure and return",async()=>{
    const r=await ongoing();const returned=await f.inspect(r,"return",{mileage:10100});
    const sql=readFileSync(new URL("../../../../supabase/verification/stage-e-e4-inspection-postcheck.readonly.sql",import.meta.url),"utf8")
      .replaceAll("__E4_AGENCY_UUID__",f.agency).replaceAll("__E4_RENTAL_UUID__",r.id).replaceAll("__EXPECTED_VERSION__",String(returned.version)).replaceAll("__EXPECTED_STATE__","termine");
    const result=(await db.exec(sql)).flatMap(x=>x.rows).find(row=>row.e4_inspection_readback)?.e4_inspection_readback as {checks:Record<string,boolean>;departure_count:number;return_count:number;master_mileage:number};
    expect(Object.values(result.checks).every(Boolean)).toBe(true);expect(result.departure_count).toBe(1);expect(result.return_count).toBe(1);expect(result.master_mileage).toBe(10100);
  });
  it("preserves every prior document snapshot and the original parties through inspections",async()=>{
    const r=await confirmed();
    const snapshots=async()=>(await db.query<{version:number;payload:{parties:unknown}}>("SELECT version,payload FROM app_private.rental_document_versions WHERE contract_id=$1 ORDER BY version",[r.id])).rows;
    const before=await snapshots();expect(before.length).toBeGreaterThan(0);
    const started=await f.inspect(r,"departure",{mileage:10020});
    await f.inspect({...r,version:Number(started.version)},"return",{mileage:10120});
    const after=await snapshots();expect(after.slice(0,before.length)).toEqual(before);
    for(const row of after)expect(row.payload.parties).toEqual(before[0]!.payload.parties);
  });
  it("returns an archived historical vehicle without reactivation and updates only its mileage/version", async () => {
    const r = await ongoing(); await f.edit(r.vehicle, { rentalStatus: "available" });
    await f.asUser("SELECT public.contratpro_vehicle_archive($1,$2,$3) AS value", [f.agency, r.vehicle, (await f.vehicle(r.vehicle)).version]);
    await f.inspect(r, "return", { mileage: 10200 });
    expect(await f.vehicle(r.vehicle)).toMatchObject({ mileage: 10200, state: "archived", rental_status: "available" });
  });
  it("does not invent a departure for legacy ongoing rentals; requires explicit acknowledgement", async () => {
    const current = await f.rpc("detail_v2", [f.agency, f.legacy.id]);
    const r = { ...f.legacy, version: Number(current.version) };
    await denied(() => f.inspect(r, "return", { mileage: 10200 }), "P4I03");
    await f.inspect(r, "return", { mileage: 10200, legacyAcknowledged: true, notes: "Observed return; departure inspection unavailable" });
    const history = await f.rpc("inspections", [f.agency, r.id]);
    expect(history.items).toMatchObject([{ stage: "return", legacyDepartureMissing: true }]); expect((history.items as unknown[])).toHaveLength(1);
  });
  it("keeps E4.1 eligibility authoritative and refuses foreign RPCs and private bridge access", async () => {
    const client = await f.client(), r = await f.rental(client), c = await f.confirm(r);
    await f.changeLicence(client, f.dates.yesterday);
    await denied(() => f.inspect({ ...r, version: Number(c.version) }, "departure"), "P4L01");
    await denied(() => f.rpc("inspect", [f.agency, r.id, c.version, f.key(), 1, "departure", f.inspection()], f.foreign), "42501");
    await expect(f.asUser("SELECT app_private.e4_inspection_vehicle($1,$2,1,$3,$4,false) AS value", [f.agency, r.vehicle, r.id, f.key()])).rejects.toMatchObject({ code: "42501" });
    await expect(f.asUser("INSERT INTO app_private.rental_inspection_pending(agency_id,rental_id) VALUES($1,$2)", [f.agency, r.id])).rejects.toMatchObject({ code: "42501" });
  });
});
