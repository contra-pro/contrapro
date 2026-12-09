-- Local/approved future target metadata only. Never returns key material,
-- command contents, private identifiers, ciphertext or attestation tags.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='5s';SET LOCAL lock_timeout='1s';SET LOCAL search_path=pg_catalog;SET LOCAL row_security=on;
WITH checks AS (
 SELECT jsonb_build_object(
 'read_only_editor',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('transaction_read_only')='on',
 'history_0037',EXISTS(SELECT FROM supabase_migrations.schema_migrations WHERE version='20261209003700'),
 'journal_forced_rls',(SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='app_private.command_journal'::regclass),
 'events_forced_rls',(SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='app_private.command_journal_events'::regclass),
 'private_relations',NOT EXISTS(SELECT FROM (VALUES('app_private.command_journal'),('app_private.command_journal_events'),('app_private.command_journal_keys')) t(name),LATERAL aclexplode(coalesce((SELECT relacl FROM pg_class WHERE oid=t.name::regclass),acldefault('r',(SELECT relowner FROM pg_class WHERE oid=t.name::regclass)))) x WHERE x.grantee IN(0,'anon'::regrole,'authenticated'::regrole,'service_role'::regrole)),
 'private_helpers',NOT EXISTS(SELECT FROM pg_proc p,LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x WHERE p.pronamespace='app_private'::regnamespace AND p.proname LIKE 'j37\_%' ESCAPE '\' AND x.grantee IN(0,'anon'::regrole,'authenticated'::regrole,'service_role'::regrole)),
 'rpc_owner', (SELECT proowner='contratpro_rental_writer'::regrole AND prosecdef FROM pg_proc WHERE oid='public.contratpro_command_journal(uuid,text,jsonb)'::regprocedure),
 'rpc_restricted',has_function_privilege('authenticated','public.contratpro_command_journal(uuid,text,jsonb)','EXECUTE') AND NOT has_function_privilege('anon','public.contratpro_command_journal(uuid,text,jsonb)','EXECUTE') AND NOT has_function_privilege('service_role','public.contratpro_command_journal(uuid,text,jsonb)','EXECUTE'),
 'pgcrypto_verifier',EXISTS(SELECT FROM pg_extension e JOIN pg_depend d ON d.refobjid=e.oid AND d.deptype='e' WHERE e.extname='pgcrypto' AND d.objid='extensions.hmac(bytea,bytea,text)'::regprocedure),
 'no_dangling_claim',NOT EXISTS(SELECT FROM app_private.command_journal WHERE execution_xid IS NOT NULL),
 'unresolved_payload_retained',NOT EXISTS(SELECT FROM app_private.command_journal WHERE state IN('prepared','verification_required') AND (envelope IS NULL OR terminal_at IS NOT NULL OR payload_purged_at IS NOT NULL)),
 'terminal_purge_bound',NOT EXISTS(SELECT FROM app_private.command_journal WHERE envelope IS NULL AND (state NOT IN('confirmed','refused','abandoned') OR payload_purged_at IS NULL OR terminal_at>payload_purged_at-interval '30 days'))
 ) AS value
)
SELECT jsonb_build_object('status',CASE WHEN (SELECT bool_and(v::boolean) FROM jsonb_each_text(checks.value) e(k,v)) THEN 'PRIVATE_COMMAND_JOURNAL_METADATA_PASSED' ELSE 'PRIVATE_COMMAND_JOURNAL_METADATA_FAILED' END,'passed',(SELECT bool_and(v::boolean) FROM jsonb_each_text(checks.value) e(k,v)),'checks',checks.value) AS private_command_journal_metadata FROM checks;
ROLLBACK;
