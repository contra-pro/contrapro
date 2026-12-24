-- PREPARED ONLY. Separate authorization required before manual remote use.
-- Private metadata result: retain outside Git/chat. No key values or token returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $guard$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('transaction_read_only')<>'on' OR current_setting('search_path')<>'pg_catalog'
 OR EXISTS(SELECT FROM(VALUES('tenancy.agencies'),('tenancy.membership_invitations'),('tenancy.roles'),('tenancy.role_permissions'),('tenancy.memberships'),('tenancy.membership_roles'),('identity.users'),('identity.supabase_users'),('auth.users'),('supabase_migrations.schema_migrations'))t(name) WHERE row_security_active(to_regclass(t.name)))
 THEN RAISE EXCEPTION 'E46_RECOVERY_METADATA_CONTEXT_BLOCKED'; END IF;
END $guard$;
WITH binding AS(SELECT '__C_BINDING_JSON__'::jsonb b),
a AS MATERIALIZED(SELECT * FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01'),
c AS MATERIALIZED(SELECT u.id,lower(v.email) email FROM identity.users u JOIN identity.supabase_users l ON l.user_id=u.id JOIN auth.users v ON v.id=l.supabase_user_id CROSS JOIN binding
 WHERE u.state='active' AND v.email_confirmed_at IS NOT NULL AND encode(sha256(convert_to(u.id::text,'UTF8')),'hex')=b->>'canonical_sha256' AND encode(sha256(convert_to(lower(v.email),'UTF8')),'hex')=b->>'recipient_sha256'),
i AS MATERIALIZED(SELECT i.* FROM tenancy.membership_invitations i JOIN a ON a.id=i.agency_id CROSS JOIN c WHERE lower(i.recipient_email)=c.email AND i.state='pending'),
v AS(SELECT i.*,r.key role_key,r.name role_name,(SELECT coalesce(jsonb_agg(permission_key ORDER BY permission_key),'[]') FROM tenancy.role_permissions WHERE agency_id=r.agency_id AND role_id=r.id) permissions FROM i JOIN tenancy.roles r ON r.agency_id=i.agency_id AND r.id=i.role_id)
SELECT jsonb_build_object('status','E46_INVITATION_RECOVERY_METADATA_READY','scope','DEV_SYNTHETIC_ONLY','read_only',current_setting('transaction_read_only')='on','canonical_context',current_setting('search_path')='pg_catalog','full_visibility',true,'observed_at_utc',statement_timestamp(),
 'history_count',(SELECT count(*) FROM supabase_migrations.schema_migrations),'latest_version',(SELECT max(version) FROM supabase_migrations.schema_migrations),
 'agency_count',(SELECT count(*) FROM a),'agency_name',(SELECT min(name) FROM a),'agency_state',(SELECT min(state) FROM a),'agency_id',(SELECT min(id::text) FROM a),
 'target_count',(SELECT count(*) FROM c),'canonical_sha256',(SELECT b->>'canonical_sha256' FROM binding),'recipient_sha256',(SELECT b->>'recipient_sha256' FROM binding),
 'invitation_count',(SELECT count(*) FROM i),'invitation_id',(SELECT min(id::text) FROM v),'invitation_state',(SELECT min(state) FROM v),'expires_at',(SELECT min(expires_at) FROM v),'token_digest',(SELECT min(token_digest) FROM v),
 'role_key',(SELECT min(role_key) FROM v),'role_name',(SELECT min(role_name) FROM v),'permissions',(SELECT permissions FROM v LIMIT 1),
 'membership_count',(SELECT count(*) FROM tenancy.memberships m JOIN a ON a.id=m.agency_id JOIN c ON c.id=m.user_id),
 'inviter_authorized',(SELECT count(*)=1 FROM v JOIN tenancy.memberships m ON m.agency_id=v.agency_id AND m.id=v.invited_by_membership_id JOIN identity.users u ON u.id=m.user_id
 WHERE m.state='active' AND u.state='active' AND EXISTS(SELECT FROM tenancy.membership_roles mr JOIN tenancy.roles r ON r.agency_id=mr.agency_id AND r.id=mr.role_id JOIN tenancy.role_permissions rp ON rp.agency_id=r.agency_id AND rp.role_id=r.id WHERE mr.agency_id=m.agency_id AND mr.membership_id=m.id AND r.key='owner' AND rp.permission_key='agency.manage')),
 'key_value_read',false,'invitation_token_read',false,'recovery_authorized',false,'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON') e46_invitation_recovery_metadata;
ROLLBACK;
