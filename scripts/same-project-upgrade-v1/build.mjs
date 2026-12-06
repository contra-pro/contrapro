// Offline, deterministic preparation only. Never executes SQL or starts a client.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {digest} from './crypto.mjs';
import {root,dir} from './core.mjs';
const source='supabase/migration-candidates/managed-current-state-v1';
const mb=await readFile(resolve(root,source,'manifest.json')),m=JSON.parse(mb);
if(digest(mb)!=='e2e067642a1635b6c6a26d09b5a90aef118536cfa714278b66b7df6defa8af7d')throw Error('Immutable managed manifest changed');
const policy={version:1,ownerDecision:'same-project; conditional observed-state baseline approved; 0008/0009 source identity UNKNOWN',target:{projectRef:m.projectRef,host:'aws-0-eu-west-1.pooler.supabase.com',port:5432,database:'postgres',user:'postgres.gllsiklbvqpxzucvkehw',mode:'session-pooler-owner-confirmed'},candidateDirectory:source,candidateManifestSha256:digest(mb),baselineSha256:m.baselineSha256,predecessor:m.migrations[0].expectedHistory,schemas:['public','identity','tenancy','app_private','platform','auth','storage','supabase_migrations','migration_control','extensions'],privateRoot:'C:/Users/lenovo/AppData/Local/ContratPro-SameProject-upgrade',limits:{metadataBytes:4194304,metadataMs:60000,dumpBytes:1073741824,dumpMs:600000,diagnosticBytes:4194304,migrationMs:180000,batchMs:1800000},readinessBindings:null,tools:{node:{path:'C:/Program Files/nodejs/node.exe',sha256:'3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5'},psql:{path:'C:/Program Files/PostgreSQL/17/bin/psql.exe',sha256:'c290c7f0a3335f290f8c18011a1e5afa03ee3cdd628697a5f3e767e5f1d3d10d'},dump:{path:'C:/Program Files/PostgreSQL/17/bin/pg_dump.exe',sha256:'eaa2d00935e0dd55a6ad7aa2f106d013dcb4e793b7e7d2c6df64bf5b60fbdcd7'},restore:{path:'C:/Program Files/PostgreSQL/17/bin/pg_restore.exe',sha256:'b91271bd574183dadd17b7dc996dd793805de3eab676e7f9991a067360edf4ce'},ca:{path:'C:/Users/lenovo/Downloads/prod-ca-2021.crt',sha256:'700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7'}}};
const first=await readFile(resolve(root,source,m.migrations[0].file),'utf8');
policy.supportingLibraries=[];
for(const file of (await readdir('C:/Program Files/PostgreSQL/17/bin')).filter(f=>f.endsWith('.dll')).sort()){
 const path='C:/Program Files/PostgreSQL/17/bin/'+file;
 policy.supportingLibraries.push({path,sha256:digest(await readFile(path))});
}
const blocks=['managed_baseline','managed_expressions','managed_role_baseline','managed_column_baseline','managed_default_guard','d2_history'].map(tag=>{const re=new RegExp('DO \\$'+tag+'\\$[\\s\\S]*?END \\$'+tag+'\\$;');const match=first.match(re);if(!match)throw Error('Missing immutable check '+tag);return match[0];}).join('\n');
const quoted=policy.schemas.map(s=>"'"+s+"'").join(',');
const sql=`-- CP-COMPATIBILITY-V1. Bounded private metadata; no user records/PII.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='2s'; SET LOCAL idle_in_transaction_session_timeout='10s';
DO $identity$ BEGIN
 IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>'postgres' OR current_setting('server_version_num')<>'170011' THEN RAISE EXCEPTION 'Exact predecessor identity/version required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper AND rolbypassrls AND rolcreaterole AND rolcreatedb AND rolreplication AND rolinherit AND rolcanlogin) THEN RAISE EXCEPTION 'Administrative principal drift'; END IF;
END $identity$;
${blocks}
WITH triggers AS (
 SELECT DISTINCT p.oid,n.nspname,p.proname,pg_get_userbyid(p.proowner) owner,pg_get_functiondef(p.oid) definition
 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace cn ON cn.oid=c.relnamespace JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE NOT t.tgisinternal AND cn.nspname='storage' AND c.relname IN ('buckets','objects')
), roles AS (SELECT oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls FROM pg_roles WHERE rolname LIKE 'contratpro\\_%' ESCAPE '\\' OR rolname IN ('postgres','anon','authenticated','authenticator','service_role','supabase_admin','supabase_auth_admin','supabase_storage_admin','supabase_privileged_role'))
SELECT jsonb_build_object(
 'id','CP-COMPATIBILITY-V1','database',current_database(),'session',session_user,'effective',current_user,'version',current_setting('server_version_num'),'readOnly',current_setting('transaction_read_only'),'isolation',current_setting('transaction_isolation'),
 'history',(SELECT jsonb_agg(version ORDER BY version) FROM supabase_migrations.schema_migrations),
 'authUsers',(SELECT count(*) FROM auth.users),'storageBuckets',(SELECT count(*) FROM storage.buckets),'storageObjects',(SELECT count(*) FROM storage.objects),
 'platformId',(SELECT format_type(atttypid,atttypmod) FROM pg_attribute WHERE attrelid='platform.admin_identities'::regclass AND attname='id' AND NOT attisdropped),
 'platformState',(SELECT format_type(atttypid,atttypmod) FROM pg_attribute WHERE attrelid='platform.admin_identities'::regclass AND attname='state' AND NOT attisdropped),
 'policyConfigured',COALESCE(current_setting('supautils.policy_grants',true)::jsonb->current_user ? 'storage.objects',false),
 'requiredAuthority',has_table_privilege('auth.users','SELECT') AND has_table_privilege('storage.objects','SELECT') AND has_table_privilege('storage.buckets','SELECT,INSERT,UPDATE') AND has_schema_privilege('public','CREATE') AND has_schema_privilege('app_private','CREATE') AND pg_has_role('postgres','supabase_privileged_role','MEMBER'),
 'providerOwners',(SELECT jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'owner',pg_get_userbyid(c.relowner),'ownerUsage',pg_has_role(c.relowner,'USAGE'),'acl',c.relacl::text) ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('auth','storage') AND c.relname IN ('users','buckets','objects')),
 'incompleteTriggerDefinitions',(SELECT count(*) FROM triggers WHERE octet_length(definition)>65536),
 'storageTriggers',COALESCE((SELECT jsonb_agg(jsonb_build_object('schema',nspname,'name',proname,'owner',owner,'sha256',encode(sha256(convert_to(definition,'UTF8')),'hex'),'definition',CASE WHEN octet_length(definition)<=65536 THEN definition END) ORDER BY nspname,proname) FROM triggers),'[]'::jsonb),
 'relevantRoles',COALESCE((SELECT jsonb_agg(to_jsonb(r) ORDER BY rolname) FROM roles r),'[]'::jsonb),
 'memberships',COALESCE((SELECT jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member,grantor) FROM pg_auth_members WHERE roleid IN(SELECT oid FROM roles) OR member IN(SELECT oid FROM roles)),'[]'::jsonb),
 'extensions',(SELECT jsonb_agg(jsonb_build_object('name',extname,'version',extversion,'schema',extnamespace::regnamespace::text) ORDER BY extname) FROM pg_extension),
 'unexpectedSchemas',COALESCE((SELECT jsonb_agg(nspname ORDER BY nspname) FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' AND nspname NOT IN (${quoted},'information_schema','realtime','supabase_functions','graphql','graphql_public','net','vault','pgsodium','pgsodium_masks','_realtime','_analytics','supabase_realtime_messages')),'[]'::jsonb),
 'externalDependencies',(SELECT count(*) FROM pg_depend d JOIN pg_proc p ON d.classid='pg_proc'::regclass AND d.objid=p.oid JOIN pg_namespace n ON p.pronamespace=n.oid JOIN pg_proc r ON d.refclassid='pg_proc'::regclass AND d.refobjid=r.oid JOIN pg_namespace rn ON r.pronamespace=rn.oid WHERE n.nspname IN ('identity','tenancy','app_private','platform','public') AND rn.nspname NOT IN (${quoted},'pg_catalog') AND NOT EXISTS(SELECT 1 FROM pg_depend e WHERE e.classid='pg_proc'::regclass AND e.objid=p.oid AND e.deptype='e'))
);
ROLLBACK;
`;
await writeFile(resolve(dir,'policy.json'),JSON.stringify(policy,null,2)+'\n');
await writeFile(resolve(dir,'compatibility.sql'),sql);
const paths=(await readdir(dir)).filter(f=>f!=='package.json').map(f=>'scripts/same-project-upgrade-v1/'+f);
paths.push('scripts/d1-readonly-session.mjs',source+'/manifest.json',source+'/baseline.json',...m.migrations.map(a=>source+'/'+a.file));
const files=[];for(const path of paths.sort())files.push({path,sha256:digest(await readFile(resolve(root,path)))});
const pack={version:1,scope:'offline-prepared same-project A/B; D intentionally unbound until demonstrated recovery and reviewed readiness',projectRef:m.projectRef,managedMigrationAuthorized:false,faithfulUpgradeAccepted:false,files};
const pb=Buffer.from(JSON.stringify(pack,null,2)+'\n');await writeFile(resolve(dir,'package.json'),pb);console.log('SAME_PROJECT_PACKAGE_SHA256='+digest(pb));
