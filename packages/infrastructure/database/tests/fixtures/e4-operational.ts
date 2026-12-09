import { readFileSync } from "node:fs";
import { eligibilityFixture } from "./e4-eligibility";
type Database = Parameters<typeof eligibilityFixture>[0];
export const operationalMigration = "supabase/migration-candidates/sql-editor-0034-rental-inspections/20261208003400_rental_inspections.sql";
export async function operationalFixture(db: Database) {
  const f = await eligibilityFixture(db);
  const legacy = await f.rental(await f.client());
  const c = await f.rpc("confirm", [f.agency, legacy.id, legacy.version, f.key()]);
  await f.rpc("start", [f.agency, legacy.id, c.version, f.key()]);
  const source = readFileSync(new URL(`../../../../../${operationalMigration}`, import.meta.url), "utf8");
  await db.exec(`BEGIN; ${source.split("-- E4.2 IMPLEMENTATION BEGIN\n")[1]!.split("-- E4.2 IMPLEMENTATION END")[0]} COMMIT;`);
  await db.exec(source.split("-- E4.2 IMPLEMENTATION END")[1]!.split("INSERT INTO supabase_migrations.schema_migrations")[0]!);
  const inspection = (patch: object = {}) => ({ mileage: 10010, fuelLevel: 4, exterior: "good", interior: "good", damagePresent: false, damage: "", notes: "Synthetic E4.2", occurredAt: new Date().toISOString(), roadworthy: true, legacyAcknowledged: false, ...patch });
  async function vehicle(vid: string) {
    return (await db.query<{ version: number; mileage: number; state: string; rental_status: string }>("SELECT version,mileage,state,rental_status FROM tenancy.vehicles WHERE agency_id=$1 AND id=$2", [f.agency, vid])).rows[0]!;
  }
  async function edit(vid: string, patch: object) {
    const current = await f.asUser("SELECT public.contratpro_vehicle_detail($1,$2) AS value", [f.agency, vid]);
    const { id: _id, agencyId: _agency, state: _state, version, ...data } = current;
    void _id; void _agency; void _state;
    return f.asUser("SELECT public.contratpro_vehicle_update($1,$2,$3,$4::jsonb) AS value", [f.agency, vid, version, { ...data, ...patch }]);
  }
  async function sameVehicle(vid: string, start: string, end: string) {
    const created = await f.a1("rental-create", { requestId: f.key(), details: { clientId: await f.client(), vehicleId: vid, start, end, dailyRateMinor: 35000, depositMinor: 100000 }, locations: { pickup: "Synthetic", returnLocation: "Synthetic" } });
    return { id: String(created.id), vehicle: vid, version: 1, start, end };
  }
  const fingerprint = async () => JSON.stringify([await f.fingerprint(), (await db.query(`SELECT jsonb_build_object(
    'vehicles',(SELECT jsonb_agg(to_jsonb(v) ORDER BY id) FROM tenancy.vehicles v),
    'inspections',(SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY rental_id,stage),'[]') FROM app_private.rental_inspections i),
    'pending',(SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY rental_id),'[]') FROM app_private.rental_inspection_pending p)) AS value`)).rows]);
  async function inspect(r: { id: string; vehicle: string; version: number }, stage: "departure" | "return", patch: object = {}, key = f.key()) {
    return f.rpc("inspect", [f.agency, r.id, r.version, key, (await vehicle(r.vehicle)).version, stage, inspection(patch)]);
  }
  const confirm = (r: {id:string;version:number}) => f.rpc("confirm", [f.agency, r.id, r.version, f.key()]);
  return { ...f, inspection, vehicle, edit, sameVehicle, fingerprint, inspect, confirm, legacy };
}
