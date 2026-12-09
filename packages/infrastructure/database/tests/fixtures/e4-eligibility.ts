import { readFileSync, existsSync } from "node:fs";
import { createHmac } from "node:crypto";

export const eligibilityMigrationPath = "supabase/migration-candidates/sql-editor-0033-driver-eligibility/20261208003300_rental_driver_eligibility.sql";
const root = new URL("../../../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
type Database = {
  exec(sql: string): Promise<unknown>;
  query<T>(sql: string, values?: unknown[]): Promise<{ rows: T[] }>;
};
export async function eligibilityFixture(db: Database, activate = true) {
  const id = (n: number) => `90000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const agency = id(1), other = id(2), subject = id(3), foreign = id(4), secret = "7".repeat(64);
  let sequence = 100;
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE ROLE authenticator;
    CREATE ROLE contratpro_migration_owner NOINHERIT; CREATE ROLE contratpro_runtime NOINHERIT; CREATE ROLE contratpro_platform_runtime NOINHERIT;
    CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT 'authenticated'::text $$;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$; GRANT USAGE ON SCHEMA auth TO PUBLIC;
    CREATE SCHEMA storage; CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    CREATE TABLE storage.objects(bucket_id text,name text,metadata jsonb NOT NULL DEFAULT '{"size":1}');
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY; GRANT USAGE ON SCHEMA storage TO authenticated;
    GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects TO authenticated;`);
  const foundation = JSON.parse(read("scripts/d2-native-0022/baseline-sources.json")) as { path: string }[];
  for (const entry of foundation.filter(e => /^supabase\/migrations\/\d{8}000[0-7]00_/.test(e.path))) await db.exec(`BEGIN; ${read(entry.path)} COMMIT;`);
  await db.exec(`BEGIN; ${read("supabase/migration-drafts/20261118000800_vehicles.sql")} COMMIT;`);
  const receipt = read("supabase/migration-drafts/contratpro_0009_production_candidate_v3.sql");
  await db.exec(receipt.slice(receipt.indexOf("CREATE FUNCTION app_private.receipt_auth_uid()"), receipt.indexOf("-- Dedicated least-privilege owner:")));
  const migrations = ["20261120001300_rental_contracts.sql", "20261122001400_vehicle_module.sql", "20261122001500_rental_mvp.sql",
    "20261124001600_contract_documents.sql", "20261124001700_signing_engine.sql", "20261124001800_delivery_orchestration.sql", "20261124001900_google_sheets.sql"];
  for (const file of migrations) {
    const sql = read(`supabase/migration-drafts/${file}`).replace(/DO \$guard\$[\s\S]*?END \$guard\$;/, "").replace(/ROLLBACK;\s*$/, "COMMIT;");
    await db.exec(file.includes("0014") ? `BEGIN; ${sql} COMMIT;` : sql);
  }
  for (const [sub, aid, offset] of [[subject, agency, 10], [foreign, other, 20]] as const) {
    await db.query("INSERT INTO auth.users VALUES($1)", [sub]);
    await db.query("INSERT INTO identity.users(id,state) VALUES($1,'active')", [id(offset)]);
    await db.query("INSERT INTO identity.supabase_users VALUES($1,$2)", [sub, id(offset)]);
    await db.query("INSERT INTO tenancy.agencies(id,name,state) VALUES($1,'E4 synthetic','active')", [aid]);
    await db.query("INSERT INTO tenancy.agency_settings(agency_id,default_locale,time_zone,currency) VALUES($1,'fr','UTC','MAD')", [aid]);
    await db.query("INSERT INTO tenancy.memberships(id,agency_id,user_id) VALUES($1,$2,$3)", [id(offset + 1), aid, id(offset)]);
    await db.query("INSERT INTO tenancy.roles(id,agency_id,key,name) VALUES($1,$2,'owner','Owner')", [id(offset + 2), aid]);
    await db.query("INSERT INTO tenancy.membership_roles VALUES($1,$2,$3)", [aid, id(offset + 1), id(offset + 2)]);
    await db.query("INSERT INTO tenancy.role_permissions VALUES($1,$2,'agency.manage')", [aid, id(offset + 2)]);
  }
  for (const file of ["20261124002000_billing.sql", "20261125002100_agency_rental_workflows.sql", "20261125002200_contract_previews_clauses.sql"])
    await db.exec(read(`supabase/migration-drafts/${file}`).replace(/DO \$guard\$[\s\S]*?END \$guard\$;/, "").replace(/ROLLBACK;\s*$/, "COMMIT;"));
  await db.query("INSERT INTO app_private.a1_gateway_key(secret) VALUES($1)", [secret]);
  await db.query(`INSERT INTO app_private.billing_plans(id,plan_key,version,name,description_fr,description_ar,interval,amount_minor,currency,features,limits)
    VALUES($1,'e4_local',1,'Synthetic','Synthetic','اختبار','month',0,'MAD','["contracts","vehicles","documents","templates","signatures","sheets"]','{}')`, [id(30)]);
  for (const aid of [agency, other]) await db.query("INSERT INTO app_private.billing_subscriptions(agency_id,plan_id,state,period_start,period_end) VALUES($1,$2,'active',clock_timestamp()-interval '1 day',clock_timestamp()+interval '30 days')", [aid, id(30)]);
  async function asUser<T = Record<string, unknown>>(sql: string, values: unknown[] = [], sub = subject) {
    await db.exec("BEGIN; SET LOCAL ROLE authenticated;");
    try {
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,true)", [sub]);
      const result = await db.query<{ value: T }>(sql, values); await db.exec("COMMIT"); return result.rows[0]!.value;
    } catch (error) { await db.exec("ROLLBACK;"); throw error; }
  }
  async function rpc<T = Record<string, unknown>>(operation: string, values: unknown[], sub = subject) {
    return asUser<T>(`SELECT public.contratpro_rental_${operation}(${values.map((_, i) => `$${i + 1}`).join(",")}) AS value`, values, sub);
  }
  async function a1(action: string, input: object) {
    const payload = JSON.stringify({ agencyId: agency, action, input });
    return asUser("SELECT public.contratpro_a1($1,$2) AS value", [payload, createHmac("sha256", Buffer.from(secret, "hex")).update(payload).digest("hex")]);
  }
  const key = () => id(sequence++);
  const dates = (await db.query<{ today: string; yesterday: string; valid: string }>("SELECT current_date::text AS today,(current_date-1)::text AS yesterday,(current_date+365)::text AS valid")).rows[0]!;
  async function client(variant: "valid" | "expired" | "incomplete" = "valid", aid = agency, sub = subject) {
    return asUser<string>("SELECT public.contratpro_client_create($1,$2,$3::jsonb) AS value", [aid, key(), JSON.stringify({ firstName: "Synthetic", lastName: "E4 Driver", phone: "+12025550199", email: "", nationality: "", identityType: "none", identityNumber: "", licenceNumber: variant === "incomplete" ? "" : "E4/TEST", licenceIssueDate: variant === "incomplete" ? "" : "2020-01-01", licenceExpiryDate: variant === "incomplete" ? "" : variant === "expired" ? dates.yesterday : dates.valid, address: "", city: "", notes: "E4 SYNTHETIC ONLY" })], sub);
  }
  async function changeLicence(clientId: string, expiry: string | null) {
    const row = (await db.query<{ version: number }>("SELECT version FROM tenancy.clients WHERE id=$1", [clientId])).rows[0]!;
    return asUser("SELECT public.contratpro_client_update($1,$2,$3,$4::jsonb) AS value", [agency, clientId, row.version,
      JSON.stringify({ firstName: "Synthetic", lastName: "E4 Driver", phone: "+12025550199", email: "", nationality: "", identityType: "none", identityNumber: "", licenceNumber: expiry ? "E4/RENEWED" : "", licenceIssueDate: expiry ? "2020-01-01" : "", licenceExpiryDate: expiry ?? "", address: "", city: "", notes: "E4 SYNTHETIC ONLY" })]);
  }
  async function rental(primary: string, secondary: string | null = null, period?: { start: string; end: string }) {
    const vehicle = await asUser<string>("SELECT public.contratpro_vehicle_create($1,$2,$3::jsonb) AS value", [agency, key(), JSON.stringify({ registration: `E4-${sequence}`, make: "Synthetic", model: "Test", year: "2026", mileage: "10000", category: "economy", fuelType: "diesel", transmission: "manual", rentalStatus: "available" })]);
    const start = period?.start ?? new Date(Date.now() - 60_000).toISOString(), end = period?.end ?? new Date(Date.now() + 3_600_000).toISOString();
    const created = await a1("rental-create", { requestId: key(), details: { clientId: primary, vehicleId: vehicle, start, end, dailyRateMinor: 35000, depositMinor: 100000 }, locations: { pickup: "Synthetic pickup", returnLocation: "Synthetic return" } });
    let version = 1;
    if (secondary) { await rpc("set_driver", [agency, created.id, version, key(), secondary]); version++; }
    return { id: String(created.id), vehicle, version, start, end };
  }
  async function activateGuard() {
    const source = read(eligibilityMigrationPath);
    const engine = source.split("-- E4.1 IMPLEMENTATION BEGIN\n")[1]?.split("-- E4.1 IMPLEMENTATION END")[0];
    if (!engine) throw Error("E4_IMPLEMENTATION_MARKERS_MISSING");
    await db.exec(`BEGIN; ${engine} COMMIT;`);
  }
  if (activate && existsSync(new URL(eligibilityMigrationPath, root))) await activateGuard();
  const fingerprint = async () => (await db.query<{ value: string }>(`SELECT encode(sha256(convert_to(jsonb_build_object(
    'rentals',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.rental_contracts x),
    'numbers',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,year),'[]') FROM app_private.rental_numbers x),
    'receipts',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY contract_id),'[]') FROM app_private.rental_confirmation_receipts x),
    'snapshots',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY contract_id,version),'[]') FROM app_private.rental_document_versions x),
    'payments',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.rental_payments x),
    'creation',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,creation_key),'[]') FROM app_private.rental_creation_receipts x),
    'operations',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY agency_id,rental_id),'[]') FROM app_private.rental_operations x),
    'artifacts',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.contract_artifacts x),
    'signing',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM app_private.signing_sessions x),
    'audit',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY id),'[]') FROM tenancy.audit_events x),
    'sheets',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY contract_id,sequence),'[]') FROM app_private.sheets_events x))::text,'UTF8')),'hex') AS value`)).rows[0]!.value;
  return { agency, other, subject, foreign, id, dates, key, client, changeLicence, rental, rpc, a1, asUser, fingerprint, activateGuard };
}
