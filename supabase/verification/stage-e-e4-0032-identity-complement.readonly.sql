-- E4 0032 single supplemental metadata capture. PREPARED ONLY; authorization required.
-- No passwords, role configs, Auth rows, tenant rows or keys are returned.
-- The three captured counts and A04 are PINNED CONSTANTS in the catalogue
-- projection, NOT current business observations. Only system metadata/history read.
-- Current OID names cannot, by themselves, prove names at the backup point.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $guard$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres'
 OR current_setting('server_version_num')<>'170011' OR current_setting('transaction_read_only')<>'on'
 THEN RAISE EXCEPTION 'E4_METADATA_IDENTITY_REJECTED'; END IF;
 IF (SELECT count(*) FROM pg_roles)>512 OR (SELECT count(*) FROM pg_db_role_setting)>512
 OR (SELECT count(*) FROM pg_database)>64 THEN RAISE EXCEPTION 'E4_METADATA_SCOPE_LIMIT'; END IF;
END $guard$;
WITH catalogue AS (
SELECT jsonb_build_object(
 'history',(SELECT jsonb_agg(version ORDER BY version) FROM supabase_migrations.schema_migrations),
 'storageBuckets',1,
 'storageObjects',0,
 'authUsers',4,
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'inherit',rolinherit,
   'createRole',rolcreaterole,'createDb',rolcreatedb,'login',rolcanlogin,'replication',rolreplication,
   'bypassRls',rolbypassrls,'connectionLimit',rolconnlimit,'validUntil',rolvaliduntil,'config',rolconfig) ORDER BY rolname) FROM pg_roles),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor) FROM pg_auth_members m),
 'settings',(SELECT jsonb_agg(to_jsonb(s) ORDER BY setdatabase,setrole) FROM pg_db_role_setting s),
 'extensions',(SELECT jsonb_agg(to_jsonb(e) ORDER BY extname) FROM pg_extension e),
 'relations',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'name',c.relname,'kind',c.relkind,
   'owner',pg_get_userbyid(c.relowner),'acl',c.relacl::text,'rls',c.relrowsecurity,'force',c.relforcerowsecurity,'partition',c.relispartition)
   ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE n.nspname IN ('public','identity','tenancy','app_private','platform','auth','storage','supabase_migrations','migration_control','extensions')),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',nspacl::text) ORDER BY nspname)
   FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' AND nspname<>'information_schema'),
 'functionDefinitions',(SELECT encode(sha256(convert_to(COALESCE(string_agg(
   jsonb_build_object('definition',pg_get_functiondef(p.oid),'owner',p.proowner,'acl',p.proacl)::text,E'\n' ORDER BY p.oid),''),'UTF8')),'hex')
   FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE p.prokind IN ('f','p','w')
   AND n.nspname IN ('public','identity','tenancy','app_private','platform','auth','storage','supabase_migrations','migration_control','extensions')),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.oid) FROM pg_policy p),
 'defaultAcls',(SELECT jsonb_agg(to_jsonb(d) ORDER BY d.oid) FROM pg_default_acl d),
 'constraints',(SELECT encode(sha256(convert_to(COALESCE(string_agg(to_jsonb(c)::text,E'\n' ORDER BY c.oid),''),'UTF8')),'hex') FROM pg_constraint c),
 'triggers',(SELECT encode(sha256(convert_to(COALESCE(string_agg(to_jsonb(t)::text,E'\n' ORDER BY t.oid),''),'UTF8')),'hex') FROM pg_trigger t),
 'columns',(SELECT encode(sha256(convert_to(COALESCE(string_agg(to_jsonb(a)::text,E'\n' ORDER BY a.attrelid,a.attnum),''),'UTF8')),'hex') FROM pg_attribute a),
 'a04',jsonb_build_object('count',1,'active',1,'versions',jsonb_build_array(2),'mileage',jsonb_build_array(31010))
) AS document
), compared AS (
 SELECT document,jsonb_build_object(
 'roles',encode(sha256(convert_to((document->'roles')::text,'UTF8')),'hex')='399da39d69ea212c71111c51b37c1b4415d5174b9c1c3b38f6eb30a9ef435c0b',
 'memberships',encode(sha256(convert_to((document->'memberships')::text,'UTF8')),'hex')='b2c2d6e3011ba4dc23c1dc3afd5f99e948a216f1562a305711425ef11b2e5932',
 'settings',encode(sha256(convert_to((document->'settings')::text,'UTF8')),'hex')='1099a29b8d4aa9dd49914283d7952c66e175386f62cd1289f2a3b10a32cbf921',
 'extensions',encode(sha256(convert_to((document->'extensions')::text,'UTF8')),'hex')='29deed4d5a67402b49126751d39b771be0ec72297a5a3dad6201e7be0216d5b6',
 'history',encode(sha256(convert_to((document->'history')::text,'UTF8')),'hex')='8d5b8e686d75f7c0a3456bec498c24aeb5d3fe875b832fd31e56372bf3f30b8b',
 'captured_metadata_projection',
 (encode(sha256(convert_to(document::text||chr(10),'UTF8')),'hex')='c929af0f63ed8427c95891af7ba9adfd6b32994e6f312f063f3e1b2251be5fc9'
 OR encode(sha256(convert_to(document::text||chr(13)||chr(10),'UTF8')),'hex')='c929af0f63ed8427c95891af7ba9adfd6b32994e6f312f063f3e1b2251be5fc9')
 ) AS checks FROM catalogue
)
SELECT jsonb_build_object('e4_0032_identity_complement',jsonb_build_object(
 'status',CASE WHEN NOT EXISTS(SELECT 1 FROM jsonb_each(checks) x WHERE x.value<>'true'::jsonb)
 THEN 'E4_0032_METADATA_MATCH_REVIEW_REQUIRED' ELSE 'E4_0032_METADATA_MISMATCH_STOP' END,
 'checks',checks,'observed_at',transaction_timestamp(),
 'backup_at','2026-12-10T23:46:18.520Z',
 'private_profile_sha256','536861248e6a0732b7a6c100448ecb828602833c85d7bde2fc82d351a1778de4',
 'project_identity','OPERATOR_DASHBOARD_CONFIRMATION_REQUIRED:gllsiklbvqpxzucvkehw',
 'current_database',current_database(),'current_database_oid',(SELECT oid FROM pg_database WHERE datname=current_database()),
 'role_oid_names',(SELECT jsonb_agg(jsonb_build_object('oid',oid,'name',rolname) ORDER BY rolname COLLATE "C") FROM pg_roles),
 'database_oid_names',(SELECT jsonb_agg(jsonb_build_object('oid',d.oid,'name',d.datname) ORDER BY d.oid)
 FROM pg_database d WHERE d.oid IN(SELECT setdatabase FROM pg_db_role_setting WHERE setdatabase<>0)),
 'memberships_named',(SELECT jsonb_agg(jsonb_build_object('membership_oid',m.oid,'role_oid',m.roleid,'role',r.rolname,
 'member_oid',m.member,'member',u.rolname,'grantor_oid',m.grantor,'grantor',g.rolname,
 'admin',m.admin_option,'inherit',m.inherit_option,'set',m.set_option) ORDER BY m.roleid,m.member,m.grantor)
 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.roleid JOIN pg_roles u ON u.oid=m.member JOIN pg_roles g ON g.oid=m.grantor),
 'counts',jsonb_build_object('roles',(SELECT count(*) FROM pg_roles),'memberships',(SELECT count(*) FROM pg_auth_members),
 'settings',(SELECT count(*) FROM pg_db_role_setting),'referenced_databases',(SELECT count(DISTINCT setdatabase) FROM pg_db_role_setting WHERE setdatabase<>0)),
 'source_format',jsonb_build_object('timezone',current_setting('TimeZone'),'datestyle',current_setting('DateStyle'),'encoding',current_setting('server_encoding')),
 'read_only',true,'no_business_rows_read',true,'no_role_passwords_selected',true,'no_secret_setting_values_returned',true,
 'pinned_business_fields_not_rechecked',jsonb_build_array('a04','authUsers','storageBuckets','storageObjects'),
 'backup_point_oid_names_independently_proven',false,'continuity_evidence_and_owner_review_required',true,
 'restore_authorized',false,'original_preflight_rollback','NOT_VERIFIED',
 'this_batch_rollback','NOT_OBSERVABLE_IN_THIS_RESULT'
)) FROM compared;
ROLLBACK;
