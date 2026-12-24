-- PREPARED ONLY: separate owner approval is required before remote use; native execution not yet performed.
-- Resource readback BEFORE and AFTER authorized preparation. Not the old empty-state installation postcheck.
-- Compare the five baseline A1 row digests by multiset inclusion; a count alone proves no preservation.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SET LOCAL timezone='UTC';
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
WITH names(alias,name) AS(VALUES('A','ContratPro E2 TEST 01'),('B','fhjklm')),
named AS MATERIALIZED(SELECT n.alias,a.id,a.state FROM names n JOIN tenancy.agencies a ON a.name=n.name),
scope AS MATERIALIZED(SELECT n.* FROM named n WHERE (SELECT count(*) FROM named x WHERE x.alias=n.alias)=1),
drivers(marker) AS(VALUES('SRS-E4-DRIVER-VALID-01'),('SRS-E4-DRIVER-VALID-02'),('SRS-E4-DRIVER-EXPIRED-01'),('SRS-E4-DRIVER-INCOMPLETE-01')),
preservation AS(SELECT s.alias,
 (SELECT count(*) FROM tenancy.clients c WHERE c.agency_id=s.id AND NOT EXISTS(SELECT FROM drivers d WHERE d.marker=c.notes)) client_count,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.id),'[]')::text,'UTF8')),'hex') FROM tenancy.clients c WHERE c.agency_id=s.id AND NOT EXISTS(SELECT FROM drivers d WHERE d.marker=c.notes)) client_sha256,
 (SELECT count(*) FROM tenancy.vehicles v WHERE v.agency_id=s.id AND v.registration_key NOT IN('E4-VEH-A01','E4-VEH-A02')) vehicle_count,
 (SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(v) ORDER BY v.id),'[]')::text,'UTF8')),'hex') FROM tenancy.vehicles v WHERE v.agency_id=s.id AND v.registration_key NOT IN('E4-VEH-A01','E4-VEH-A02')) vehicle_sha256,
 (SELECT coalesce(jsonb_agg(h ORDER BY h),'[]') FROM(SELECT encode(sha256(convert_to(to_jsonb(r)::text,'UTF8')),'hex') h FROM app_private.a1_receipts r WHERE r.agency_id=s.id)x) a1_row_digests
 FROM scope s),
versions AS(SELECT s.alias,t.name,t.archived,v.revision,v.payload->>'format' format,v.payload->'config'->>'locale' locale,
 jsonb_array_length(v.payload->'config'->'mappings') mapping_count,jsonb_array_length(v.payload->'config'->'signatures') signature_zone_count,
 v.payload->>'checksum' source_sha256
 FROM scope s JOIN app_private.contract_templates t ON t.agency_id=s.id JOIN app_private.contract_template_versions v ON v.agency_id=t.agency_id AND v.template_id=t.id),
metrics(metric,proposed) AS(VALUES('team',1::bigint),('vehicles',2),('templates',2),('contracts',6),('documents',6),('signatures',6),('storage',100663296),('email',0)),
quota AS(SELECT s.alias,m.metric,m.proposed,sub.state,sub.trial_end,sub.suspended,p.features ? m.metric feature_enabled,(p.limits->>m.metric)::bigint quota_limit,
 u.agency_id IS NOT NULL usage_row_present,u.used,u.reserved,
 CASE WHEN u.agency_id IS NOT NULL AND p.limits->>m.metric IS NOT NULL THEN (p.limits->>m.metric)::bigint-u.used-u.reserved END available_observed,
 CASE WHEN sub.agency_id IS NULL THEN 'NO_SUBSCRIPTION_NOT_UNLIMITED' WHEN u.agency_id IS NULL THEN 'ABSENT_LAZY_COUNTER_NOT_OBSERVED_ZERO' ELSE 'MEASURED' END semantics
 FROM scope s CROSS JOIN metrics m LEFT JOIN app_private.billing_subscriptions sub ON sub.agency_id=s.id LEFT JOIN app_private.billing_plans p ON p.id=sub.plan_id
 LEFT JOIN app_private.billing_usage u ON u.agency_id=s.id AND u.metric=m.metric AND u.bucket=CASE WHEN m.metric IN('team','vehicles','templates','storage') THEN 'current' ELSE (extract(epoch FROM sub.period_start)*1000000)::bigint::text END),
restricted AS(SELECT s.alias,count(*) FILTER(WHERE m.state='active' AND u.state='active'
 AND EXISTS(SELECT FROM identity.supabase_users l JOIN auth.users a ON a.id=l.supabase_user_id WHERE l.user_id=u.id AND a.email_confirmed_at IS NOT NULL)
 AND NOT EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=m.agency_id AND mr.membership_id=m.id AND rp.permission_key NOT IN('clients.read','vehicles.read'))
 AND EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=m.agency_id AND mr.membership_id=m.id AND rp.permission_key='clients.read')
 AND EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE mr.agency_id=m.agency_id AND mr.membership_id=m.id AND rp.permission_key='vehicles.read')) eligible_count
 FROM scope s LEFT JOIN tenancy.memberships m ON m.agency_id=s.id LEFT JOIN identity.users u ON u.id=m.user_id GROUP BY s.alias),
objects AS(SELECT count(*) object_count,count(*) FILTER(WHERE metadata->>'size' IS NULL OR metadata->>'size' !~ '^[0-9]{1,18}$') unmeasured_objects,
 sum(CASE WHEN metadata->>'size' ~ '^[0-9]{1,18}$' THEN (metadata->>'size')::bigint END) known_size_bytes FROM storage.objects WHERE bucket_id='contract-documents')
SELECT jsonb_build_object(
 'status','E4_6_RESOURCE_READBACK_REVIEW_REQUIRED','read_only',current_setting('transaction_read_only')='on','canonical_context',current_setting('search_path')='pg_catalog',
 'operator_context',current_database()='postgres' AND current_user='postgres' AND session_user='postgres',
 'unique_active_agencies',(SELECT count(*)=2 AND count(DISTINCT alias)=2 AND bool_and(state='active') FROM named),
 'full_visibility',NOT EXISTS(SELECT FROM(VALUES('tenancy.agencies'),('tenancy.clients'),('tenancy.vehicles'),('tenancy.memberships'),('identity.users'),('identity.supabase_users'),('auth.users'),('tenancy.membership_roles'),('tenancy.role_permissions'),('app_private.a1_receipts'),('app_private.contract_templates'),('app_private.contract_template_versions'),('app_private.billing_subscriptions'),('app_private.billing_plans'),('app_private.billing_usage'),('app_private.command_journal'),('storage.objects'))t(name) WHERE row_security_active(to_regclass(t.name))),
 'history_count',(SELECT count(*) FROM supabase_migrations.schema_migrations),'latest_version',(SELECT max(version) FROM supabase_migrations.schema_migrations),
 'preservation',(SELECT jsonb_agg(to_jsonb(p) ORDER BY alias) FROM preservation p),
 'versions',(SELECT jsonb_agg(to_jsonb(v) ORDER BY alias,name,revision) FROM versions v),
 'restricted_accounts',(SELECT jsonb_agg(to_jsonb(r) ORDER BY alias) FROM restricted r),
 'quotas',(SELECT jsonb_agg(to_jsonb(q) ORDER BY alias,metric) FROM quota q),
 'storage',(SELECT to_jsonb(o) FROM objects o),
 'pending_journal',(SELECT count(*) FROM app_private.command_journal j JOIN scope s ON s.id=j.agency_id WHERE j.state IN('prepared','verification_required')),
 'planned_clients',(SELECT count(*) FROM tenancy.clients c JOIN scope s ON s.id=c.agency_id JOIN drivers d ON d.marker=c.notes WHERE s.alias='A'),
 'planned_vehicles',(SELECT count(*) FROM tenancy.vehicles v JOIN scope s ON s.id=v.agency_id WHERE s.alias='A' AND v.registration_key IN('E4-VEH-A01','E4-VEH-A02')),
 'campaign_authorized',false,'resource_creation_authorized',false,'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON',
 'limitations',jsonb_build_array('No original empty-table or global business-hash checks after legitimate mutations','Compare all five initial A1 row digests by multiset inclusion; no timestamp exists in a1_receipts','Remaining campaign budgets require action-by-action deltas, not proposed units added twice','No key values, tokens, private object names, licence numbers, emails or business rows returned','Metadata sizes are not object-byte checksum verification','Prepared SQL is not native-qualified nor remotely authorized')
) e4_6_resource_readback;
ROLLBACK;
