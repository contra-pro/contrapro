-- Select gllsiklbvqpxzucvkehw in Dashboard. READ ONLY, metadata and aggregate counts only.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';SET LOCAL lock_timeout='2s';SET LOCAL idle_in_transaction_session_timeout='15s';
WITH legacy(source) AS (VALUES($old$
DECLARE actor uuid;BEGIN
 IF auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' THEN RAISE EXCEPTION 'MFA required' USING ERRCODE='42501';END IF;
 SELECT a.id INTO actor FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id WHERE s.subject=auth.uid() AND a.state='active';
 IF actor IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;
END
$old$)), routine AS (SELECT p.*,l.lanname FROM pg_proc p JOIN pg_language l ON l.oid=p.prolang WHERE p.oid='app_private.billing_admin()'::regprocedure),
tokenized AS (
 SELECT v.kind,array_agg(CASE WHEN left(m.part[1],1)='''' THEN m.part[1] ELSE lower(m.part[1]) END ORDER BY m.ord) AS tokens,
 array_agg(m.part[1] ORDER BY m.ord) AS case_sensitive_tokens
 FROM legacy CROSS JOIN routine CROSS JOIN LATERAL (VALUES('expected',legacy.source),('observed',routine.prosrc)) v(kind,source),
 LATERAL regexp_matches(regexp_replace(btrim(v.source,E' \r\n\t'),';[[:space:]]*$',''),$tokens$'(?:[^']|'')*'|[A-Za-z_][A-Za-z_0-9]*|->>|:=|<>|[^[:space:]]$tokens$,'g') WITH ORDINALITY AS m(part,ord)
 GROUP BY v.kind
), source_check AS (
 SELECT observed.tokens=expected.tokens AS reviewed_tokens_match,observed.case_sensitive_tokens=expected.case_sensitive_tokens AS same_token_case,
 routine.prosrc ~ ';[[:space:]]*$' AS terminal_semicolon_present,position(chr(13) IN routine.prosrc)>0 AS cr_present,
 encode(sha256(convert_to(routine.prosrc,'UTF8')),'hex') AS source_sha256,
 routine.lanname='plpgsql' AND routine.pronargs=0 AND NOT routine.prosecdef AND NOT routine.proretset AND NOT routine.proleakproof AND NOT routine.proisstrict
 AND routine.prorettype='uuid'::regtype AND routine.proowner='contratpro_billing_writer'::regrole
 AND routine.provolatile='v' AND routine.proparallel='u' AND routine.prokind='f'
 AND cardinality(routine.proconfig)=2 AND replace(routine.proconfig[1],' ','')='search_path=pg_catalog,pg_temp' AND routine.proconfig[2]='row_security=on' AS contract_matches
 FROM tokenized observed CROSS JOIN tokenized expected CROSS JOIN routine WHERE observed.kind='observed' AND expected.kind='expected'
), checks AS (SELECT jsonb_build_object(
 'project_to_confirm_in_dashboard','gllsiklbvqpxzucvkehw',
 'database_matches',current_database()='postgres','principal_matches',current_user='postgres' AND session_user='postgres',
 'postgres_version_num',current_setting('server_version_num'),'read_only',current_setting('transaction_read_only'),
 'history_rows',(SELECT count(*) FROM supabase_migrations.schema_migrations),
 'history_exact_0000_0028',ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version)=
 ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400','20261122001500','20261124001600','20261124001700','20261124001800','20261124001900','20261124002000','20261125002100','20261125002200','20261125002300','20261126002400','20261126002500','20261126002600','20261127002700','20261127002800']::text[],
 'auth_user_count',(SELECT count(*) FROM auth.users),
 'auth_session_columns_match',(SELECT count(*)=3 FROM pg_attribute WHERE attrelid='auth.sessions'::regclass AND NOT attisdropped AND (attname='id' AND atttypid='uuid'::regtype OR attname='user_id' AND atttypid='uuid'::regtype OR attname='not_after' AND atttypid='timestamptz'::regtype)),
 'auth_user_columns_match',(SELECT count(*)=4 FROM pg_attribute WHERE attrelid='auth.users'::regclass AND NOT attisdropped AND (attname='id' AND atttypid='uuid'::regtype OR attname='email' AND atttypid IN('text'::regtype,'varchar'::regtype) OR attname IN('email_confirmed_at','banned_until') AND atttypid='timestamptz'::regtype)),
 'auth_metadata_readable',has_table_privilege('postgres','auth.users','SELECT') AND has_table_privilege('postgres','auth.sessions','SELECT'),
 'new_policy_objects_absent',to_regclass('app_private.platform_email_admins') IS NULL AND to_regclass('app_private.platform_email_sessions') IS NULL,
 'billing_admin_owner_matches',(SELECT proowner='contratpro_billing_writer'::regrole AND NOT prosecdef AND prorettype='uuid'::regtype FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure),
 'billing_admin_source_matches',(SELECT btrim(replace(prosrc,chr(13),''),E' \n\t')=btrim($old$
DECLARE actor uuid;BEGIN
 IF auth.jwt()->>'aal' IS DISTINCT FROM 'aal2' THEN RAISE EXCEPTION 'MFA required' USING ERRCODE='42501';END IF;
 SELECT a.id INTO actor FROM app_private.billing_admin_subjects s JOIN platform.admin_identities a ON a.id=s.admin_id WHERE s.subject=auth.uid() AND a.state='active';
 IF actor IS NULL THEN RAISE EXCEPTION 'Denied' USING ERRCODE='42501';END IF;RETURN actor;
END
$old$,E' \n\t') FROM pg_proc WHERE oid='app_private.billing_admin()'::regprocedure),
 'restorable_admin_edge',(SELECT count(*)=1 AND bool_and(admin_option) FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole AND grantor='postgres'::regrole),
 'active_admin_mappings',(SELECT count(*) FROM app_private.billing_admin_subjects m JOIN platform.admin_identities a ON a.id=m.admin_id AND a.state='active'),
 'postgres_managed_role_matches',(SELECT NOT rolsuper AND rolbypassrls FROM pg_roles WHERE rolname='postgres'),
 'billing_admin_reviewed_tokens_match',(SELECT reviewed_tokens_match FROM source_check),
 'billing_admin_contract_matches',(SELECT contract_matches FROM source_check),
 'billing_admin_source_diagnostic',(SELECT jsonb_build_object('source_sha256',source_sha256,'same_token_case',same_token_case,'terminal_semicolon_present',terminal_semicolon_present,'cr_present',cr_present,
 'classification',CASE WHEN NOT reviewed_tokens_match THEN 'UNREVIEWED_LOGIC_OR_TOKENS_STOP' ELSE 'REVIEWED_AAL2_LOGIC_FORMAT_COMPATIBLE' END) FROM source_check),
 'existing_reviewed_admin_authority',EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole AND admin_option AND pg_get_userbyid(grantor) IN('postgres','supabase_admin'))
 AND NOT EXISTS(SELECT FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole AND pg_get_userbyid(grantor) NOT IN('postgres','supabase_admin')),
 'billing_writer_memberships',(SELECT COALESCE(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY grantor),'[]') FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole)
) AS value)
SELECT value || jsonb_build_object('ready_for_0029',
 value->>'postgres_version_num'='170011' AND value->>'history_rows'='29' AND value->>'active_admin_mappings'='0'
 AND NOT EXISTS(SELECT FROM unnest(ARRAY['database_matches','principal_matches','history_exact_0000_0028','auth_session_columns_match','auth_user_columns_match','auth_metadata_readable','new_policy_objects_absent','billing_admin_owner_matches','postgres_managed_role_matches','billing_admin_reviewed_tokens_match','billing_admin_contract_matches','existing_reviewed_admin_authority']) k WHERE value->k IS DISTINCT FROM 'true'::jsonb)) AS platform_email_preflight
FROM checks;
ROLLBACK;
