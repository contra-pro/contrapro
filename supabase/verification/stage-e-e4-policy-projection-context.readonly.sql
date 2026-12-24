-- Read-only context comparison; no secret, key, tenant row or policy body returned.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='10s';SET LOCAL lock_timeout='1s';SET LOCAL row_security=on;
DO $diagnostic$
DECLARE original_path text:=pg_catalog.current_setting('search_path'); path text; label text; iteration integer:=0; snapshot jsonb; contexts jsonb:='[]'; canonical jsonb; original_snapshot jsonb; current_nodes text; journal jsonb; payload jsonb; differences jsonb;
BEGIN
 IF pg_catalog.current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR pg_catalog.current_setting('transaction_read_only')<>'on' THEN RAISE EXCEPTION 'READONLY_BINDING_MISMATCH';END IF;
 FOREACH path IN ARRAY ARRAY[original_path,'pg_catalog','"$user", public','"$user", public, extensions','public','pg_catalog, public, extensions'] LOOP
  label:=CASE iteration WHEN 0 THEN 'editor_initial' WHEN 1 THEN 'canonical_pg_catalog' WHEN 2 THEN 'user_public' WHEN 3 THEN 'user_public_extensions' WHEN 4 THEN 'public' ELSE 'catalog_public_extensions' END;
  PERFORM pg_catalog.set_config('search_path',path,true);
  SELECT pg_catalog.jsonb_build_object(
   'label',label,'search_path',pg_catalog.current_setting('search_path'),'policy_count',pg_catalog.count(*),
   'all_policies_sha256',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(x) ORDER BY schemaname,tablename,policyname),'[]')::text,'UTF8')),'hex'),
   'preexisting_policies_sha256',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(x) ORDER BY schemaname,tablename,policyname) FILTER(WHERE NOT(schemaname='app_private' AND tablename IN('command_journal','command_journal_events'))),'[]')::text,'UTF8')),'hex'),
   'journal_policies_sha256',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(x) ORDER BY schemaname,tablename,policyname) FILTER(WHERE schemaname='app_private' AND tablename IN('command_journal','command_journal_events')),'[]')::text,'UTF8')),'hex'),
   'expression_fingerprints',coalesce(pg_catalog.jsonb_object_agg(schemaname||'.'||tablename||'.'||policyname,pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_object('qual',qual,'with_check',with_check)::text,'UTF8')),'hex')),'{}')
  ) INTO snapshot FROM pg_catalog.pg_policies x;
  contexts:=contexts||pg_catalog.jsonb_build_array(snapshot-'expression_fingerprints');
  IF iteration=0 THEN original_snapshot:=snapshot;END IF;IF iteration=1 THEN canonical:=snapshot;END IF;
  iteration:=iteration+1;
 END LOOP;
 PERFORM pg_catalog.set_config('search_path','pg_catalog',true);
 SELECT coalesce(pg_catalog.jsonb_agg(c.key ORDER BY c.key),'[]') INTO differences FROM pg_catalog.jsonb_each_text(canonical->'expression_fingerprints') c WHERE c.value IS DISTINCT FROM original_snapshot->'expression_fingerprints'->>c.key;
 SELECT pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('schema',n.nspname,'table',c.relname,'policy',p.polname,'permissive',p.polpermissive,'roles',p.polroles,'command',p.polcmd,'using_tree',p.polqual::text,'check_tree',p.polwithcheck::text) ORDER BY n.nspname,c.relname,p.polname),'[]')::text,'UTF8')),'hex') INTO current_nodes FROM pg_catalog.pg_policy p JOIN pg_catalog.pg_class c ON c.oid=p.polrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE NOT(n.nspname='app_private' AND c.relname IN('command_journal','command_journal_events'));
 SELECT pg_catalog.jsonb_build_object('count',pg_catalog.count(*),'exact',pg_catalog.count(*)=2 AND pg_catalog.bool_and(roles=ARRAY['contratpro_rental_writer']::name[] AND cmd='ALL' AND permissive='PERMISSIVE' AND ((tablename='command_journal' AND policyname='j37_scope') OR (tablename='command_journal_events' AND policyname='j37_event_scope')) AND pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(qual,'UTF8')),'hex')='57a8953d9723deaf1103c7b61181f8f5d978990b9e23f388b7dfdca8ba015714' AND qual=with_check),'expression_sha256_expected','57a8953d9723deaf1103c7b61181f8f5d978990b9e23f388b7dfdca8ba015714','entries',pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('table',tablename,'policy',policyname,'roles',roles,'cmd',cmd,'permissive',permissive,'using_sha256',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(qual,'UTF8')),'hex'),'check_sha256',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(with_check,'UTF8')),'hex')) ORDER BY tablename,policyname)) INTO journal FROM pg_catalog.pg_policies WHERE schemaname='app_private' AND tablename IN('command_journal','command_journal_events');
 payload:=pg_catalog.jsonb_build_object('status','E4_POLICY_PROJECTION_CONTEXT_DIAGNOSTIC_REVIEW_REQUIRED','read_only',true,'server_version',pg_catalog.current_setting('server_version'),'history_count',(SELECT pg_catalog.count(*) FROM supabase_migrations.schema_migrations),'latest_version',(SELECT pg_catalog.max(version) FROM supabase_migrations.schema_migrations),'expected_preexisting_sha256','67459af2ff4c333caa53332368722b8d91093b8eba4c2f4cc1765a98321c15b6','observed_reconciliation_sha256','83c06e081d16ea65cc64277d30a99b274c34ac019d151b3179b974901e9eeba9','canonical_matches_expected',canonical->>'preexisting_policies_sha256'='67459af2ff4c333caa53332368722b8d91093b8eba4c2f4cc1765a98321c15b6','contexts',contexts,'initial_vs_canonical_changed_expression_policies',differences,'current_node_tree_sha256_not_historical_proof',current_nodes,'journal',journal,'key_count',(SELECT pg_catalog.count(*) FROM app_private.command_journal_keys),'policy_fingerprints_pg_catalog',canonical->'expression_fingerprints','no_policy_mutation_performed',true,'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON');
 PERFORM pg_catalog.set_config('search_path',original_path,true);
 PERFORM pg_catalog.set_config('e4_policy_diag.result',payload::text,true);
END $diagnostic$;
SELECT pg_catalog.current_setting('e4_policy_diag.result')::jsonb AS e4_policy_projection_context_diagnostic;
ROLLBACK;
