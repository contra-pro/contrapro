-- Metadata-only diagnosis. No preservation-data scan, business RPC or secret value read.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout='20s';SET LOCAL lock_timeout='1s';SET LOCAL search_path=pg_catalog;SET LOCAL row_security=on;
SET LOCAL TIME ZONE 'UTC';SET LOCAL DateStyle='ISO, MDY';SET LOCAL extra_float_digits=3;SET LOCAL bytea_output=hex;SET LOCAL standard_conforming_strings=on;
WITH audit AS(WITH RECURSIVE
roots(signature,caller,expected_access) AS(VALUES
 ('public.contratpro_command_journal(uuid,text,jsonb)','authenticated',true),
 ('public.contratpro_rental_create(uuid,uuid,jsonb)','authenticated',true),
 ('public.contratpro_rental_command(uuid,uuid,integer,uuid,text,jsonb)','authenticated',true),
 ('public.contratpro_rental_inspect(uuid,uuid,integer,uuid,integer,text,jsonb)','authenticated',true),
 ('public.contratpro_a1(text,text)','authenticated',true),
 ('public.contratpro_documents(uuid,text,jsonb)','authenticated',true),
 ('public.contratpro_archive(uuid,text,jsonb)','authenticated',true),
 ('public.contratpro_rental_workflow(uuid,uuid)','authenticated',true),
 ('public.contratpro_rental_amendments(uuid,uuid)','authenticated',true),
 ('public.contratpro_signing_agency(text,text)','authenticated',true),
 ('public.contratpro_command_journal(uuid,text,jsonb)','anon',false),
 ('public.contratpro_command_journal(uuid,text,jsonb)','service_role',false)),
functions AS(SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN('public','app_private','tenancy','identity','auth','extensions') AND p.prokind='f'),
relation_refs AS(SELECT DISTINCT p.oid function_oid,k.oid relation_oid FROM functions p CROSS JOIN LATERAL regexp_matches(p.prosrc,'(app_private|public|tenancy|identity|auth|storage)[.]([a-z_][a-z0-9_]*)','g') m(names) JOIN pg_namespace n ON n.nspname=m.names[1] JOIN pg_class k ON k.relnamespace=n.oid AND k.relname=m.names[2]),
calls AS(SELECT DISTINCT p.oid caller_oid,q.oid callee_oid,'schema_qualified_text_overapproximation'::text basis
 FROM functions p CROSS JOIN LATERAL regexp_matches(p.prosrc,'(app_private|public|tenancy|identity|auth|extensions)[.]([a-z_][a-z0-9_]*)[[:space:]]*[(]','g') m(names)
 JOIN functions q ON q.nspname=m.names[1] AND q.proname=m.names[2]
 UNION SELECT DISTINCT d.objid,d.refobjid,'catalogue_dependency' FROM pg_depend d JOIN functions p ON p.oid=d.objid JOIN functions q ON q.oid=d.refobjid WHERE d.classid='pg_proc'::regclass AND d.refclassid='pg_proc'::regclass UNION SELECT DISTINCT r.function_oid,t.tgfoid,'potential_trigger_path' FROM relation_refs r JOIN pg_trigger t ON t.tgrelid=r.relation_oid JOIN functions f ON f.oid=t.tgfoid WHERE NOT t.tgisinternal AND t.tgenabled<>'D'
 UNION SELECT DISTINCT r.function_oid,d.refobjid,'potential_policy_path' FROM relation_refs r JOIN pg_policy p ON p.polrelid=r.relation_oid JOIN pg_depend d ON d.classid='pg_policy'::regclass AND d.objid=p.oid AND d.refclassid='pg_proc'::regclass JOIN functions f ON f.oid=d.refobjid),
root_functions AS(SELECT r.*,p.oid,p.proowner,p.prosecdef FROM roots r LEFT JOIN functions p ON p.oid=to_regprocedure(r.signature)),
contexts(root_signature,oid,caller,body_role) AS(
 SELECT signature COLLATE "C",oid,caller COLLATE "C",(CASE WHEN prosecdef THEN pg_get_userbyid(proowner)::text ELSE caller END) COLLATE "C" FROM root_functions WHERE oid IS NOT NULL AND expected_access
 UNION
 SELECT c.root_signature,q.oid,c.body_role,(CASE WHEN q.prosecdef THEN pg_get_userbyid(q.proowner)::text ELSE c.body_role END) COLLATE "C"
 FROM contexts c JOIN calls x ON x.caller_oid=c.oid JOIN functions q ON q.oid=x.callee_oid),
edges AS(SELECT DISTINCT p.oid::regprocedure::text caller_signature,c.body_role AS effective_caller_role,q.oid::regprocedure::text callee_signature,pg_get_userbyid(q.proowner)::text callee_owner,x.basis,q.prosecdef AS security_definer,CASE WHEN q.prosecdef THEN pg_get_userbyid(q.proowner)::text ELSE c.body_role END AS callee_body_role,
 has_schema_privilege(c.body_role,q.pronamespace,'USAGE') AS schema_usage,has_function_privilege(c.body_role,q.oid,'EXECUTE') AS execute,
 (SELECT count(*) FROM functions z WHERE z.pronamespace=q.pronamespace AND z.proname=q.proname) AS same_name_count
 FROM contexts c JOIN functions p ON p.oid=c.oid JOIN calls x ON x.caller_oid=c.oid JOIN functions q ON q.oid=x.callee_oid),
relation_contexts AS(SELECT DISTINCT p.oid::regprocedure::text routine,c.body_role AS effective_role,k.oid relation_oid,n.nspname,k.relname,k.relowner,k.relrowsecurity,k.relforcerowsecurity
 FROM contexts c JOIN functions p ON p.oid=c.oid CROSS JOIN LATERAL regexp_matches(p.prosrc,'(app_private|public|tenancy|identity|auth|storage)[.]([a-z_][a-z0-9_]*)','g') m(names)
 JOIN pg_namespace n ON n.nspname=m.names[1] JOIN pg_class k ON k.relnamespace=n.oid AND k.relname=m.names[2] WHERE k.relkind IN('r','p','S','v')),
relations AS(SELECT r.routine,r.effective_role,r.nspname||'.'||r.relname AS relation,pg_get_userbyid(r.relowner) AS owner,r.relrowsecurity AS rls,r.relforcerowsecurity AS forced_rls,pr.rolsuper,pr.rolbypassrls,
 NOT(pr.rolsuper OR pr.rolbypassrls OR (pg_has_role(r.effective_role,r.relowner,'USAGE') AND NOT r.relforcerowsecurity)) AND r.relrowsecurity AS rls_applies,
 has_schema_privilege(r.effective_role,r.nspname,'USAGE') AS schema_usage,
 CASE WHEN k.relkind='S' THEN has_sequence_privilege(r.effective_role,r.relation_oid,'USAGE') ELSE has_table_privilege(r.effective_role,r.relation_oid,'SELECT') END AS select_or_sequence_usage,
 CASE WHEN k.relkind='S' THEN NULL ELSE has_any_column_privilege(r.effective_role,r.relation_oid,'SELECT') END AS any_column_select,
 CASE WHEN k.relkind='S' THEN NULL ELSE has_table_privilege(r.effective_role,r.relation_oid,'INSERT') END AS insert,
 CASE WHEN k.relkind='S' THEN NULL ELSE has_table_privilege(r.effective_role,r.relation_oid,'UPDATE') END AS update,
 CASE WHEN k.relkind='S' THEN NULL ELSE has_any_column_privilege(r.effective_role,r.relation_oid,'UPDATE') END AS any_column_update_for_row_lock,
 CASE WHEN k.relkind='S' THEN NULL ELSE has_table_privilege(r.effective_role,r.relation_oid,'DELETE') END AS delete,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('name',pol.polname,'roles',ARRAY(SELECT pg_get_userbyid(x) FROM unnest(pol.polroles) x),'using_sha256',encode(sha256(convert_to(pg_get_expr(pol.polqual,pol.polrelid),'UTF8')),'hex'),'check_sha256',encode(sha256(convert_to(pg_get_expr(pol.polwithcheck,pol.polrelid),'UTF8')),'hex')) ORDER BY pol.polname),'[]') FROM pg_policy pol WHERE pol.polrelid=r.relation_oid) AS policies,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('trigger',t.tgname,'routine',t.tgfoid::regprocedure::text,'enabled',t.tgenabled) ORDER BY t.tgname),'[]') FROM pg_trigger t WHERE t.tgrelid=r.relation_oid AND NOT t.tgisinternal) AS triggers
 FROM relation_contexts r JOIN pg_class k ON k.oid=r.relation_oid JOIN pg_roles pr ON pr.rolname=r.effective_role),
reachable AS(SELECT DISTINCT c.oid FROM contexts c)
SELECT jsonb_build_object('status','E4_JOURNAL_EXECUTION_CONTEXT_AUDIT_REVIEW_REQUIRED',
 'read_only',current_setting('transaction_read_only')='on','canonical_context',current_setting('search_path')='pg_catalog' AND current_schemas(false)=ARRAY['pg_catalog']::name[],
 'history_count',(SELECT count(*) FROM supabase_migrations.schema_migrations),'latest_version',(SELECT max(version) FROM supabase_migrations.schema_migrations),
 'roots',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'caller',caller,'exists',oid IS NOT NULL,'owner',pg_get_userbyid(proowner),'security_definer',prosecdef,'expected_access',expected_access,'effective_execute',has_function_privilege(caller,oid,'EXECUTE')) ORDER BY signature,caller) FROM root_functions),
 'context_count',(SELECT count(*) FROM contexts),'reachable_function_count',(SELECT count(*) FROM reachable),
 'call_edges',(SELECT jsonb_agg(to_jsonb(e) ORDER BY caller_signature,effective_caller_role,callee_signature) FROM edges e),
 'blocked_edges',(SELECT jsonb_agg(to_jsonb(e) ORDER BY caller_signature,effective_caller_role,callee_signature) FROM edges e WHERE (NOT schema_usage OR NOT execute) AND basis IN('schema_qualified_text_overapproximation','catalogue_dependency')),
 'relations',(SELECT jsonb_agg(to_jsonb(t) ORDER BY routine,effective_role,relation) FROM relations t),
 'routine_metadata',(SELECT jsonb_agg(jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),'security_definer',p.prosecdef,'source_sha256',encode(sha256(convert_to(replace(p.prosrc,E'\r\n',E'\n'),'UTF8')),'hex'),
 'dynamic_sql_present',p.prosrc~*'\mEXECUTE\M','config_search_path',(SELECT x FROM unnest(p.proconfig) x WHERE x LIKE 'search_path=%'),'config_row_security',(SELECT x FROM unnest(p.proconfig) x WHERE x LIKE 'row_security=%'),
 'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.privilege_type) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) ORDER BY p.oid::regprocedure::text) FROM functions p JOIN reachable r ON r.oid=p.oid),
 'memberships',(SELECT jsonb_agg(jsonb_build_object('role',pg_get_userbyid(m.roleid),'member',pg_get_userbyid(m.member),'grantor',pg_get_userbyid(m.grantor),'admin',m.admin_option,'inherit',m.inherit_option,'set',m.set_option) ORDER BY m.roleid,m.member,m.grantor) FROM pg_auth_members m WHERE m.member IN('postgres'::regrole,'contratpro_rental_writer'::regrole,'contratpro_a1_writer'::regrole,'authenticated'::regrole,'authenticator'::regrole)),
 'runtime_or_business_rpc_executed',false,'secrets_or_business_rows_returned',false,
 'static_analysis_limit','SCHEMA_QUALIFIED_OVERAPPROXIMATION_ALL_OVERLOADS; RELATION_PRIVILEGES_NOT_ALL_REQUIRED_ON_EVERY_BRANCH; TRIGGERS_AND_POLICIES_LISTED_FOR_REVIEW; DYNAMIC_UNQUALIFIED_CALLS_NOT_PROVEN_COMPLETE',
 'rollback_execution_proven',false) AS e4_journal_execution_context_audit) SELECT a.e4_journal_execution_context_audit||jsonb_build_object('status','E4_JOURNAL_RUNTIME_TRANSITIVE_METADATA_REVIEW_REQUIRED','current_user',current_user,'session_user',session_user,'key_count',(SELECT count(*) FROM app_private.command_journal_keys),'expected_key_identity_only',(SELECT count(*)=1 AND bool_and(key_id='e4-dev-20261211-att-v1') FROM app_private.command_journal_keys),'pending0038_root_not_expected_installed','public.contratpro_rental_amendments(uuid,uuid)','business_fingerprints_recomputed',false,'business_rows_scanned',false,'key_value_read',false,'postgres_should_receive_a1_execute','NOT_ASSUMED','authority_correction_authorized',false,'installation_authorized',false,'rollback_observation','NOT_ESTABLISHED_BY_THIS_JSON') AS e4_journal_runtime_transitive_metadata FROM audit a;
ROLLBACK;
