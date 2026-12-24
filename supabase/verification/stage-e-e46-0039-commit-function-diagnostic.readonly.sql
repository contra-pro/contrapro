-- Preparation only: separate operator authorization required before remote execution.
-- Target: Supabase Dev gllsiklbvqpxzucvkehw. Metadata only; never invokes the trigger function.
-- Original 0039 and postcheck remain unchanged. No key values or document contents selected.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL statement_timeout='15s'; SET LOCAL lock_timeout='2s';
WITH expected AS (
 SELECT 'app_private.billing_storage_commit()'::text signature,
 'contratpro_billing_writer'::text owner_name,
 ARRAY['search_path=pg_catalog, pg_temp','row_security=on']::text[] config,
 '2309c16fec33b5ee437c8763ed1b4b0e620ef15b495075dbc2a86d7d091e49bf'::text raw_sha256,
 $expected_body$
DECLARE aid uuid; logical text; units bigint; size_text text; admitted boolean:=false;
 sid uuid; prior app_private.billing_reservations; invoking_role text;
BEGIN
 IF COALESCE(NEW.bucket_id,OLD.bucket_id)<>'contract-documents' THEN RETURN NULL; END IF;
 IF TG_OP='UPDATE' THEN RETURN NULL; END IF; -- immutable metadata checked BEFORE
 aid:=split_part(COALESCE(NEW.name,OLD.name),'/',1)::uuid;
 logical:=COALESCE(NEW.bucket_id,OLD.bucket_id)||':'||COALESCE(NEW.name,OLD.name);
 PERFORM set_config('contratpro.billing_agency',aid::text,true);
 IF TG_OP='DELETE' THEN
  PERFORM app_private.billing_settle(aid,'storage',logical,false); RETURN NULL;
 END IF;
 -- role is PostgreSQL's protected SET ROLE setting, not a custom/JWT setting.
 -- SECURITY DEFINER changes current_user, but not this setting or session_user.
 invoking_role:=current_setting('role');
 IF invoking_role='none' THEN invoking_role:=session_user; END IF;
 IF invoking_role IS DISTINCT FROM 'supabase_storage_admin' THEN
  RAISE EXCEPTION 'Storage service authority required at accounting boundary' USING ERRCODE='42501';
 END IF;
 size_text:=NEW.metadata->>'size';
 IF jsonb_typeof(NEW.metadata->'size') NOT IN('number','string')
  OR size_text IS NULL OR size_text !~ '^(0|[1-9][0-9]{0,18})$'
  OR length(size_text)>19 THEN
  RAISE EXCEPTION 'Verified storage size required' USING ERRCODE='22023';
 END IF;
 IF size_text::numeric>9223372036854775807::numeric THEN
  RAISE EXCEPTION 'Verified storage size out of range' USING ERRCODE='22023';
 END IF;
 units:=size_text::bigint;
 -- Preserve the historical explicit-zero-byte policy. No missing value becomes 0.
 IF units=0 THEN RETURN NULL; END IF;
 PERFORM 1 FROM app_private.billing_subscriptions WHERE agency_id=aid FOR UPDATE;
 SELECT * INTO prior FROM app_private.billing_reservations r
  WHERE r.agency_id=aid AND r.metric='storage' AND r.logical_key=logical FOR UPDATE;
 IF prior.state='consumed' THEN
  RAISE EXCEPTION 'Storage accounting identity already consumed' USING ERRCODE='40001';
 END IF;
 IF split_part(NEW.name,'/',2)='issued' THEN
  sid:=split_part(NEW.name,'/',3)::uuid;
  SELECT EXISTS(SELECT FROM app_private.billing_reservations
   WHERE agency_id=aid AND metric='signatures' AND logical_key=sid::text AND state='consumed') INTO admitted;
 END IF;
 IF admitted THEN
  -- Historical completion allowance: record actual bytes after admission, even
  -- after a plan change/expiry. A prior live storage reservation is not ignored.
  IF prior.state='reserved' THEN
   IF prior.units<>units THEN RAISE EXCEPTION 'Usage replay conflict' USING ERRCODE='40001'; END IF;
   PERFORM app_private.billing_settle(aid,'storage',logical,true);
  ELSE
   INSERT INTO app_private.billing_usage(agency_id,metric,bucket,used)
    VALUES(aid,'storage','current',units)
    ON CONFLICT(agency_id,metric,bucket) DO UPDATE SET used=billing_usage.used+units;
   INSERT INTO app_private.billing_reservations VALUES(aid,'storage',logical,'current',units,'consumed')
    ON CONFLICT(agency_id,metric,logical_key) DO UPDATE
    SET bucket=EXCLUDED.bucket,units=EXCLUDED.units,state='consumed';
  END IF;
 ELSE
  PERFORM app_private.billing_reserve(aid,'storage',logical,units);
  PERFORM app_private.billing_settle(aid,'storage',logical,true);
 END IF;
 RETURN NULL;
END $expected_body$::text source
), observed AS (
 SELECT e.*,p.oid function_oid,p.proowner,p.prosecdef,p.proconfig,p.prosrc,
 p.prorettype,p.pronargs,p.prokind,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proacl,p.prolang,
 pg_get_userbyid(p.proowner) observed_owner,
 n.nspname observed_schema,l.lanname observed_language
 FROM expected e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature)
 LEFT JOIN pg_namespace n ON n.oid=p.pronamespace LEFT JOIN pg_language l ON l.oid=p.prolang
), metrics AS (
 SELECT o.*,
 encode(sha256(convert_to(prosrc,'UTF8')),'hex') observed_raw_sha256,
 encode(sha256(convert_to(replace(prosrc,E'\r\n',E'\n'),'UTF8')),'hex') observed_crlf_to_lf_sha256,
 encode(sha256(convert_to(replace(source,E'\n',E'\r\n'),'UTF8')),'hex') expected_crlf_sha256,
 (length(prosrc)-length(replace(prosrc,E'\r\n','')))/2 crlf_count,
 length(prosrc)-length(replace(prosrc,E'\n','')) lf_total,
 length(prosrc)-length(replace(prosrc,E'\r','')) cr_total,
 encode(sha256(convert_to(pg_get_functiondef(function_oid),'UTF8')),'hex') definition_sha256,
 CASE WHEN octet_length(prosrc)<=131072 AND cardinality(string_to_array(prosrc,E'\n'))<=512 THEN string_to_array(replace(prosrc,E'\r\n',E'\n'),E'\n') END observed_lines,
 string_to_array(source,E'\n') expected_lines
 FROM observed o
), parts AS (
 SELECT m.*,jsonb_build_object(
 'signature_resolves',function_oid IS NOT NULL,
 'owner_exact',coalesce(observed_owner=owner_name,false),
 'security_definer_exact',coalesce(prosecdef,false),
 'proconfig_array_exact',coalesce(proconfig=config,false),
 'raw_source_sha256_exact',coalesce(observed_raw_sha256=raw_sha256,false)) predicate_parts
 FROM metrics m
), preservation AS (
 SELECT jsonb_build_object('storage.objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM storage.objects r),'app_private.billing_usage',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.billing_usage r),'app_private.contract_objects',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.contract_objects r),'app_private.billing_reservations',(SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text COLLATE "C"),'[]')::text,'UTF8')),'hex') FROM app_private.billing_reservations r)) digests
)
SELECT jsonb_build_object(
 'status','E46_0039_COMMIT_FUNCTION_DIAGNOSTIC_REVIEW_REQUIRED',
 'read_only',current_setting('transaction_read_only')='on',
 'canonical_context',current_setting('search_path')='pg_catalog',
 'operator_context',current_database()='postgres' AND current_user='postgres' AND session_user='postgres' AND current_setting('server_version_num')='170011' AND NOT(SELECT rolsuper FROM pg_roles WHERE rolname=current_user),
 'remote_execution_authorized_by_this_sql',false,
 'key_value_read',false,'business_function_called',false,
 'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON',
 'expected_signature',signature,'predicate_parts',predicate_parts,
 'original_predicate_recomputed',(SELECT bool_and(value='true'::jsonb) FROM jsonb_each(predicate_parts)),
 'failed_predicate_parts',(SELECT coalesce(jsonb_agg(key ORDER BY key),'[]'::jsonb) FROM jsonb_each(predicate_parts) WHERE value IS DISTINCT FROM 'true'::jsonb),
 'attributes',jsonb_build_object(
   'expected_owner',owner_name,'observed_owner',observed_owner,'observed_schema',observed_schema,
   'expected_security_definer',true,'observed_security_definer',prosecdef,
   'language',observed_language,'result_type',format_type(prorettype,NULL),
   'argument_count',pronargs,'routine_kind',prokind,'volatility',provolatile,'parallel',proparallel,'strict',proisstrict,'leakproof',proleakproof,
   'expected_config',config,
   -- Unexpected setting values are hashed, never returned verbatim.
   'observed_config_entries',(SELECT coalesce(jsonb_agg(jsonb_build_object('ordinal',ordinal,'name',split_part(entry,'=',1),'entry_sha256',encode(sha256(convert_to(entry,'UTF8')),'hex'),'exact_expected_ordinal',entry IS NOT DISTINCT FROM config[ordinal::int],'matches_an_expected_entry',entry=ANY(config)) ORDER BY ordinal),'[]'::jsonb) FROM unnest(proconfig) WITH ORDINALITY u(entry,ordinal)),
   'config_same_entries_ignoring_order',(SELECT array_agg(x ORDER BY x COLLATE "C") FROM unnest(proconfig) x) IS NOT DISTINCT FROM (SELECT array_agg(x ORDER BY x COLLATE "C") FROM unnest(config) x)
 ),
 'source',jsonb_build_object(
   'expected_raw_sha256',raw_sha256,'observed_raw_sha256',observed_raw_sha256,
   'expected_crlf_sha256',expected_crlf_sha256,'observed_crlf_to_lf_sha256',observed_crlf_to_lf_sha256,
   'raw_text_exact',coalesce(prosrc=source,false),
   'crlf_to_lf_text_exact',coalesce(replace(prosrc,E'\r\n',E'\n')=source,false),
   'exact_expected_crlf_variant',coalesce(prosrc=replace(source,E'\n',E'\r\n'),false),
   'source_octets',octet_length(prosrc),'expected_octets',octet_length(source),
   'crlf_count',crlf_count,'lf_total',lf_total,'lone_lf_count',lf_total-crlf_count,'cr_total',cr_total,'lone_cr_count',cr_total-crlf_count,
   'expected_crlf_count',0,'expected_lf_count',length(source)-length(replace(source,E'\n','')),
   'definition_sha256',definition_sha256,
   'line_diff_available',observed_lines IS NOT NULL,
   'normalized_line_count',cardinality(observed_lines),'expected_line_count',cardinality(expected_lines),
   'normalized_line_differences',(SELECT coalesce(jsonb_agg(jsonb_build_object('line',i,'expected_characters',length(expected_lines[i]),'observed_characters',length(observed_lines[i]),'expected_line_sha256',encode(sha256(convert_to(expected_lines[i],'UTF8')),'hex'),'observed_line_sha256',encode(sha256(convert_to(observed_lines[i],'UTF8')),'hex')) ORDER BY i),'[]'::jsonb) FROM generate_series(1,CASE WHEN observed_lines IS NOT NULL THEN greatest(cardinality(observed_lines),cardinality(expected_lines)) ELSE 0 END) i WHERE observed_lines[i] IS DISTINCT FROM expected_lines[i])
 ),
 'overloads',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',pg_get_function_identity_arguments(p.oid),'owner',pg_get_userbyid(p.proowner),'returns',format_type(p.prorettype,NULL)) ORDER BY p.oid),'[]'::jsonb) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='billing_storage_commit'),
 'execute_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a),
 'managed_writer_edges',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY grantor),'[]'::jsonb) FROM pg_auth_members WHERE roleid='contratpro_billing_writer'::regrole AND member='postgres'::regrole),
 'trigger',(SELECT jsonb_agg(jsonb_build_object('name',tgname,'function_matches',tgfoid=function_oid,'type',tgtype,'enabled',tgenabled,'deferrable',tgdeferrable,'initially_deferred',tginitdeferred)) FROM pg_trigger WHERE tgrelid='storage.objects'::regclass AND tgname='billing_storage_commit'),
 'history_count',(SELECT count(*) FROM supabase_migrations.schema_migrations),
 'latest_version',(SELECT max(version) FROM supabase_migrations.schema_migrations),
 'preservation',digests,
 'preservation_matches_preinstallation',digests='{"storage.objects":"4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945","app_private.billing_usage":"fc557256ae34df483043076936f89a26065853b5bfdf144bb02736d5b09f3ce3","app_private.contract_objects":"47a04ec0c92ffcbe2530080130452e825d9e371aa1b3d06732a7267bb12c2ca7","app_private.billing_reservations":"3b10e08c82589c7cc336d2d9e4549b10060b3752eb049b83ca6e69e559939c86"}'::jsonb
) AS e46_0039_commit_function_diagnostic
FROM parts CROSS JOIN preservation;
ROLLBACK;
