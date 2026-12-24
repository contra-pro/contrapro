-- PREPARED 5C/5D replacement-aware v2. NOT NATIVE-QUALIFIED; no remote use before separate approval.
-- Bind eight receipt pairs only from current reference with verified raw SHA256
-- 56f2d880b0b64c495bdf5f891a79832848b32b3e6b7271cc70b0e2d3f916a3d1.
-- Five earlier historical receipts remain NOT VERIFIED; this query does not reconstruct them.
-- __BOUND_JSON__ contains only C hashes, old/new invitation identity hashes, eight current receipt pairs and optional Email baseline.
-- Never bind an invitation token, email, UUID, secret or business row.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL row_security=on;
SET LOCAL timezone='UTC';
SET LOCAL datestyle='ISO, YMD';
SET LOCAL extra_float_digits=3;
SET LOCAL bytea_output='hex';
SET LOCAL standard_conforming_strings=on;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $guard$
BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('transaction_read_only')<>'on' OR current_setting('search_path')<>'pg_catalog'
 OR EXISTS(SELECT FROM (VALUES('tenancy.agencies'),('tenancy.roles'),('tenancy.role_permissions'),('tenancy.memberships'),('tenancy.membership_invitations'),('identity.users'),('identity.supabase_users'),('auth.users'),('app_private.billing_subscriptions'),('app_private.billing_plans'),('app_private.billing_usage'),('app_private.billing_reservations'),('app_private.delivery_jobs'),('app_private.a1_receipts'),('tenancy.audit_events'),('tenancy.membership_roles'),('app_private.agency_signers'),('app_private.a1_invitation_acceptances')) r(name) WHERE row_security_active(to_regclass(r.name)))
 THEN RAISE EXCEPTION 'E46_5C_READONLY_CONTEXT_OR_VISIBILITY_BLOCKED'; END IF;
END
$guard$;
WITH binding AS MATERIALIZED(SELECT '__BOUND_JSON__'::jsonb b),
agency AS MATERIALIZED(SELECT id,state FROM tenancy.agencies WHERE name='ContratPro E2 TEST 01'),
target AS MATERIALIZED(
 SELECT u.id,a.email FROM identity.users u JOIN identity.supabase_users l ON l.user_id=u.id JOIN auth.users a ON a.id=l.supabase_user_id CROSS JOIN binding
 WHERE encode(sha256(convert_to(u.id::text,'UTF8')),'hex')=b->>'canonical_sha256'
 AND encode(sha256(convert_to(lower(a.email),'UTF8')),'hex')=b->>'recipient_sha256'
 AND u.state='active' AND a.email_confirmed_at IS NOT NULL),
all_invitations AS MATERIALIZED(
 SELECT i.* FROM tenancy.membership_invitations i JOIN agency a ON a.id=i.agency_id CROSS JOIN target t WHERE lower(i.recipient_email)=lower(t.email)),
invitation AS MATERIALIZED(SELECT i.* FROM all_invitations i CROSS JOIN binding
 WHERE encode(sha256(convert_to(i.id::text,'UTF8')),'hex')=b->>'accepted_invitation_sha256'),
old_invitation AS MATERIALIZED(SELECT i.* FROM all_invitations i CROSS JOIN binding
 WHERE encode(sha256(convert_to(i.id::text,'UTF8')),'hex')=b->>'revoked_invitation_sha256'),
member_c AS MATERIALIZED(SELECT m.* FROM tenancy.memberships m JOIN agency a ON a.id=m.agency_id JOIN target t ON t.id=m.user_id),
historical AS MATERIALIZED(SELECT h.* FROM binding CROSS JOIN LATERAL jsonb_to_recordset(b->'historical_receipts') h(identity_sha256 text,row_sha256 text)),
observed_receipts AS MATERIALIZED(
 SELECT encode(sha256(convert_to(jsonb_build_array(r.agency_id,r.actor,r.request_id)::text,'UTF8')),'hex') identity_sha256,
 encode(sha256(convert_to(to_jsonb(r)::text,'UTF8')),'hex') row_sha256
 FROM app_private.a1_receipts r JOIN agency a ON a.id=r.agency_id),
effective_permissions AS MATERIALIZED(
 SELECT DISTINCT rp.permission_key FROM member_c m JOIN tenancy.membership_roles mr ON mr.agency_id=m.agency_id AND mr.membership_id=m.id
 JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id),
metrics(metric) AS(VALUES('team'),('email')),
quota AS MATERIALIZED(
 SELECT m.metric,s.period_start,p.limits->>m.metric limit_text,
 CASE WHEN m.metric='team' THEN 'current' ELSE (extract(epoch FROM s.period_start)*1000000)::bigint::text END bucket,
 u.agency_id IS NOT NULL usage_row_present,u.used,u.reserved
 FROM agency a CROSS JOIN metrics m LEFT JOIN app_private.billing_subscriptions s ON s.agency_id=a.id
 LEFT JOIN app_private.billing_plans p ON p.id=s.plan_id
 LEFT JOIN app_private.billing_usage u ON u.agency_id=a.id AND u.metric=m.metric AND u.bucket=CASE WHEN m.metric='team' THEN 'current' ELSE (extract(epoch FROM s.period_start)*1000000)::bigint::text END),
email_observation AS MATERIALIZED(
 SELECT jsonb_build_object('bucket',q.bucket,'usage_row_present',q.usage_row_present,'used',q.used,'reserved',q.reserved,
 'reservation_count',(SELECT count(*) FROM app_private.billing_reservations r JOIN agency a ON a.id=r.agency_id WHERE r.metric='email' AND r.bucket=q.bucket),
 'reservations_sha256',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.logical_key COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.billing_reservations r JOIN agency a ON a.id=r.agency_id WHERE r.metric='email' AND r.bucket=q.bucket)) value
 FROM quota q WHERE metric='email'),
checks AS(SELECT jsonb_build_object(
 'unique_active_agency',(SELECT count(*)=1 AND bool_and(state='active') FROM agency),
 'confirmed_c_binding',(SELECT count(*)=1 FROM target),
 'replacement_identity_bindings_valid',(SELECT b->>'accepted_invitation_sha256' ~ '^[a-f0-9]{64}$' AND b->>'revoked_invitation_sha256' ~ '^[a-f0-9]{64}$'
 AND b->>'accepted_invitation_sha256'<>b->>'revoked_invitation_sha256' FROM binding),
 'exact_replacement_states',(SELECT count(*)=2 FROM all_invitations) AND (SELECT count(*)=1 AND bool_and(state='revoked') FROM old_invitation)
 AND NOT EXISTS(SELECT FROM all_invitations WHERE state='pending'),
 'old_invitation_not_accepted',NOT EXISTS(SELECT FROM app_private.a1_invitation_acceptances z JOIN old_invitation i ON i.id=z.invitation_id),
 'same_replacement_role',(SELECT count(*)=1 FROM old_invitation o JOIN invitation i ON o.agency_id=i.agency_id AND o.role_id=i.role_id AND lower(o.recipient_email)=lower(i.recipient_email)),
 'revocation_receipt_exact',(SELECT count(*)=1 FROM app_private.a1_receipts r JOIN old_invitation i ON i.agency_id=r.agency_id
 WHERE r.input->>'action'='invite-revoke' AND r.input->'input'->>'invitationId'=i.id::text AND r.result='true'::jsonb),
 'revocation_audit_exact',(SELECT count(*)=1 FROM tenancy.audit_events e JOIN app_private.a1_receipts r ON r.agency_id=e.agency_id AND r.actor=e.actor_membership_id AND r.request_id=e.request_id
 JOIN old_invitation i ON i.agency_id=r.agency_id AND r.input->'input'->>'invitationId'=i.id::text
 WHERE r.input->>'action'='invite-revoke' AND e.action='a1.invite-revoke'),
 'effective_permissions_exact',(SELECT coalesce(array_agg(permission_key ORDER BY permission_key),'{}'::text[])=ARRAY['clients.read','vehicles.read']::text[] FROM effective_permissions),
 'unique_accepted_invitation',(SELECT count(*)=1 AND bool_and(state='accepted') FROM invitation),
 'exact_reader_role',(SELECT count(*)=1 FROM invitation i JOIN tenancy.roles r ON r.agency_id=i.agency_id AND r.id=i.role_id WHERE r.key='e46_reader_v1' AND r.name='e46_reader_v1'
 AND (SELECT coalesce(array_agg(permission_key ORDER BY permission_key),'{}'::text[]) FROM tenancy.role_permissions rp WHERE rp.agency_id=r.agency_id AND rp.role_id=r.id)=ARRAY['clients.read','vehicles.read']::text[]),
 'unique_active_c_membership',(SELECT count(*)=1 AND bool_and(state='active') FROM member_c),
 'exclusive_reader_membership_role',(SELECT count(*)=1 FROM tenancy.membership_roles mr JOIN member_c m ON m.agency_id=mr.agency_id AND m.id=mr.membership_id JOIN invitation i ON i.role_id=mr.role_id AND i.agency_id=mr.agency_id)
 AND (SELECT count(*)=1 FROM tenancy.membership_roles mr JOIN member_c m ON m.agency_id=mr.agency_id AND m.id=mr.membership_id),
 'no_signer_authority',NOT EXISTS(SELECT FROM app_private.agency_signers s JOIN member_c m ON s.agency_id=m.agency_id AND s.membership_id=m.id WHERE s.enabled)
 AND NOT EXISTS(SELECT FROM tenancy.membership_roles mr JOIN member_c m ON mr.agency_id=m.agency_id AND mr.membership_id=m.id JOIN tenancy.role_permissions rp ON rp.agency_id=mr.agency_id AND rp.role_id=mr.role_id WHERE rp.permission_key='contracts.sign'),
 'acceptance_bound_exact',(SELECT count(*)=1 FROM app_private.a1_invitation_acceptances z JOIN invitation i ON i.id=z.invitation_id AND i.agency_id=z.agency_id JOIN member_c m ON m.agency_id=z.agency_id AND m.id=z.membership_id AND m.user_id=z.user_id),
 'acceptance_audit_exact',(SELECT count(*)=1 FROM tenancy.audit_events e JOIN invitation i ON i.agency_id=e.agency_id AND i.id=e.request_id JOIN member_c m ON m.agency_id=e.agency_id AND m.id=e.actor_membership_id WHERE e.action='team.accepted' AND e.metadata->>'invitationId'=i.id::text),
 'global_counts_exact',(SELECT count(*)=5 FROM auth.users) AND (SELECT count(*)=4 FROM identity.users) AND (SELECT count(*)=4 FROM identity.supabase_users) AND (SELECT count(*)=2 FROM tenancy.agencies) AND (SELECT count(*)=3 FROM tenancy.memberships) AND (SELECT count(*)=1 FROM app_private.billing_subscriptions),
 'team_measured_exact',(SELECT count(*)=1 AND bool_and(usage_row_present AND used=2 AND reserved=0 AND limit_text='6') FROM quota WHERE metric='team'),
 'no_invitation_delivery',NOT EXISTS(SELECT FROM app_private.delivery_jobs j JOIN all_invitations i ON i.id=j.team_invitation_id),
 'invite_receipt_exact',(SELECT count(*)=1 FROM app_private.a1_receipts r JOIN invitation i ON i.agency_id=r.agency_id AND i.invited_by_membership_id=r.actor AND i.id=r.request_id
 WHERE r.input->>'action'='invite' AND lower(r.input->'input'->>'email')=lower(i.recipient_email) AND r.input->'input'->>'roleId'=i.role_id::text AND r.result->>'id'=i.id::text AND r.result->>'state'='pending'),
 'invite_audit_correlated',(SELECT count(*)=1 FROM tenancy.audit_events e JOIN invitation i ON e.agency_id=i.agency_id AND e.actor_membership_id=i.invited_by_membership_id AND e.request_id=i.id WHERE e.action='a1.invite'),
 'eight_current_reference_pairs_valid',(SELECT count(*)=8 AND count(DISTINCT identity_sha256)=8 AND bool_and(identity_sha256~'^[a-f0-9]{64}$' AND row_sha256~'^[a-f0-9]{64}$') FROM historical),
 'eight_current_reference_pairs_preserved',NOT EXISTS(SELECT FROM historical h WHERE (SELECT count(*) FROM observed_receipts r WHERE r.identity_sha256=h.identity_sha256 AND r.row_sha256=h.row_sha256)<>1)
 ) value),
email_result AS(SELECT CASE WHEN b->'email_baseline' IS NULL OR b->'email_baseline'='null'::jsonb THEN NULL
 ELSE (SELECT count(*)=1 AND bool_and(e.value=b->'email_baseline') FROM email_observation e) END unchanged FROM binding)
SELECT jsonb_build_object(
 'status',CASE WHEN EXISTS(SELECT FROM jsonb_each(c.value) x WHERE x.value IS DISTINCT FROM 'true'::jsonb) OR e.unchanged IS FALSE THEN 'E46_5C_POSTCHECK_BLOCKED'
 WHEN e.unchanged IS NULL THEN 'E46_5C_POSTCHECK_EMAIL_BASELINE_NOT_VERIFIED' ELSE 'E46_5C_POSTCHECK_PASSED' END,
 'passed',NOT EXISTS(SELECT FROM jsonb_each(c.value) x WHERE x.value IS DISTINCT FROM 'true'::jsonb) AND e.unchanged IS TRUE,
 'checks',c.value,'check_count',(SELECT count(*) FROM jsonb_object_keys(c.value)),'email_unchanged',e.unchanged,
 'effective_permission_keys',(SELECT coalesce(jsonb_agg(permission_key ORDER BY permission_key),'[]') FROM effective_permissions),
 'replacement_counts',jsonb_build_object('all',(SELECT count(*) FROM all_invitations),'revoked',(SELECT count(*) FROM old_invitation),'accepted',(SELECT count(*) FROM invitation)),
 'email_observation',(SELECT jsonb_agg(value) FROM email_observation),
 'quota_observations',(SELECT jsonb_agg(jsonb_build_object('metric',metric,'usage_row_present',usage_row_present,'used',used,'reserved',reserved,'limit',limit_text) ORDER BY metric) FROM quota),
 'current_reference_receipts_checked',(SELECT count(*) FROM historical),
 'binding_metadata',(SELECT jsonb_build_object('canonical_sha256',b->>'canonical_sha256','recipient_sha256',b->>'recipient_sha256','sql_sha256',b->>'sql_sha256','accepted_invitation_sha256',b->>'accepted_invitation_sha256','revoked_invitation_sha256',b->>'revoked_invitation_sha256') FROM binding),
 'observed_at_utc',statement_timestamp(),
 'current_receipt_reference',(SELECT coalesce(jsonb_agg(jsonb_build_object('identity_sha256',identity_sha256,'row_sha256',row_sha256) ORDER BY identity_sha256),'[]') FROM observed_receipts),
 'email_active_reservations',(SELECT jsonb_build_object('bucket',q.bucket,'operations',count(r.logical_key),'units',coalesce(sum(r.units),0)) FROM quota q LEFT JOIN agency a ON true LEFT JOIN app_private.billing_reservations r ON r.agency_id=a.id AND r.metric='email' AND r.bucket=q.bucket AND r.state='reserved' WHERE q.metric='email' GROUP BY q.bucket),
 'read_only',current_setting('transaction_read_only')='on','canonical_context',current_setting('search_path')='pg_catalog',
 'key_value_read',false,'invitation_token_read',false,'acceptance_authorized',false,
 'historical_five_individual_preservation','NOT_VERIFIED',
 'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON') e46_step5cd_postcheck
FROM checks c CROSS JOIN email_result e;
ROLLBACK;
