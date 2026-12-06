// Offline candidate preparation. No pg client, SQL execution, provider access or raw private export.
import assert from 'node:assert/strict';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import {parse} from 'pgsql-parser';import {jsonDocuments} from './faithful-evidence-recovery-v2/json-documents.mjs';import {recover} from './faithful-evidence-recovery-v2/review-local.mjs';
export const root=resolve(import.meta.dirname,'..'),out=resolve(root,'supabase/migration-candidates/managed-current-state-v1'),sha=b=>createHash('sha256').update(b).digest('hex'),quote=s=>"'"+s.replaceAll("'","''")+"'";
const recoveryHash='8c69f2f3f740fe5dcd5997988dc302af4dc80383ee77f10717a6a37a1bce2877';await recover(recoveryHash);
const privatePath='C:/Users/lenovo/AppData/Local/ContratPro-Faithful-evidence/capture-20261127T224506Z-4d2d7cb967c14cb786b9bfa44d44a368',raw=await readFile(privatePath+'/capture.jsonl'),qs=jsonDocuments(raw.toString()),data=Object.fromEntries(qs.map(q=>[q.id,q.rows]));
const baseline={version:1,projectRef:'gllsiklbvqpxzucvkehw',snapshotOutputSha256:sha(raw),historical0008:'UNKNOWN',historical0009:'UNKNOWN',historicalSourceIdentityClaimed:false,observedStateAcceptance:'OWNER_APPROVAL_PENDING',history:data['F0-binding'][0].versions,routines:data['F1-definitions'].map(r=>({name:r.nspname+'.'+r.proname,args:r.args,owner:r.owner,sha256:r.definition_sha256,definer:r.prosecdef,settings:r.settings,authenticatedExecute:r.authenticated_execute,anonExecute:r.anon_execute,serviceExecute:r.service_execute})),expressions:data['F2-expressions'].map(e=>({kind:e.kind,schema:e.nspname,relation:e.relname,name:e.name,owner:e.owner,sha256:sha(e.definition),detail:e.detail})),roles:data['F4-effective-authority'].map(r=>({...r,detail:JSON.parse(r.detail)})),provider:data['F5-provider-capabilities'].filter(r=>r.kind!=='column').map(r=>({...r,properties:r.kind==='event-trigger'?Object.fromEntries(Object.entries(JSON.parse(r.properties)).filter(([k])=>k!=='definition')):r.properties}))};
await mkdir(out,{recursive:true});const baselineText=JSON.stringify(baseline,null,2)+'\n';try{await writeFile(resolve(out,'baseline.json'),baselineText,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;assert.equal(await readFile(resolve(out,'baseline.json'),'utf8'),baselineText);}const baselineHash=sha(baselineText);
const nativeEvents=JSON.parse(await readFile(resolve(root,'docs/d2-synthetic-closure-evidence.json'))).acceptedMigrationEvents,sets=[];for(const dir of ['d2-native-synthetic-v2','d2-0022-suffix-v3','d2-0023-suffix-v4'])sets.push({dir,...JSON.parse(await readFile(resolve(root,'supabase/migration-candidates',dir,'manifest.json')))});
const preserveStart=`CREATE TEMP TABLE managed_preservation(relation_name text, columns_before text[], row_hash text) ON COMMIT DROP;
DO $managed_preserve$ DECLARE r record; expression text; BEGIN
 FOR r IN SELECT n.nspname,c.relname,c.oid FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND (n.nspname IN ('identity','tenancy','app_private','platform') OR n.nspname='auth' AND c.relname='users' OR n.nspname='storage' AND c.relname IN ('buckets','objects')) ORDER BY n.nspname,c.relname LOOP
  expression:='to_jsonb(t)';
  IF current_setting('contratpro.managed_version')='0021' AND r.nspname='storage' AND r.relname='buckets' THEN expression:='CASE WHEN t.id=''contract-documents'' THEN jsonb_set(to_jsonb(t),''{allowed_mime_types}'',to_jsonb(array_append(t.allowed_mime_types,''image/png''))) ELSE to_jsonb(t) END';END IF;
  EXECUTE format('INSERT INTO pg_temp.managed_preservation SELECT %L,ARRAY(SELECT attname::text FROM pg_attribute WHERE attrelid=%s AND attnum>0 AND NOT attisdropped ORDER BY attnum),encode(sha256(convert_to((%s)::text,''UTF8'')),''hex'') FROM %I.%I t',r.nspname||'.'||r.relname,r.oid,expression,r.nspname,r.relname);
 END LOOP;
END $managed_preserve$;`;
const preserveEnd=`DO $managed_preserve_post$ DECLARE r record; missing boolean; BEGIN
 FOR r IN SELECT DISTINCT relation_name,columns_before FROM pg_temp.managed_preservation LOOP
  EXECUTE format('SELECT EXISTS((SELECT row_hash FROM pg_temp.managed_preservation WHERE relation_name=%L) EXCEPT ALL (SELECT encode(sha256(convert_to((SELECT jsonb_object_agg(e.key,e.value) FROM jsonb_each(to_jsonb(t)) e WHERE e.key=ANY($1))::text,''UTF8'')),''hex'') FROM %s t))',r.relation_name,r.relation_name::regclass) INTO missing USING r.columns_before;
  IF missing THEN RAISE EXCEPTION 'Managed preservation mismatch';END IF;
 END LOOP;
END $managed_preserve_post$;`;
const defaultsStart=`CREATE TEMP TABLE managed_default_acl AS SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text acl FROM pg_default_acl;
DO $managed_default_guard$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_default_acl d WHERE d.defaclrole='postgres'::regrole AND d.defaclnamespace='public'::regnamespace AND d.defaclobjtype='f' AND d.defaclacl::text='{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'Managed public default ACL differs from observed baseline';END IF;
END $managed_default_guard$;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon,authenticated,service_role;`;
const defaultsEnd=`ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;
DO $managed_default_restore$ BEGIN
 IF EXISTS((SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text FROM pg_default_acl EXCEPT SELECT * FROM pg_temp.managed_default_acl) UNION ALL (SELECT * FROM pg_temp.managed_default_acl EXCEPT SELECT defaclrole,defaclnamespace,defaclobjtype,defaclacl::text FROM pg_default_acl)) THEN RAISE EXCEPTION 'Managed exact default ACL restoration failed';END IF;
END $managed_default_restore$;`;
const roleSnapshot=`CREATE TEMP TABLE managed_memberships AS SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members;`;
const roleEnd=(newRoles)=>`DO $managed_roles_restore$ BEGIN
 IF EXISTS(SELECT * FROM pg_temp.managed_memberships EXCEPT SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members) THEN RAISE EXCEPTION 'Managed previous grantor edge changed';END IF;
 IF EXISTS(SELECT roleid,member,grantor,admin_option,inherit_option,set_option FROM pg_auth_members WHERE roleid NOT IN (SELECT oid FROM pg_roles WHERE rolname=ANY(ARRAY[${newRoles.map(quote).join(',')||"''"}]::text[])) EXCEPT SELECT * FROM pg_temp.managed_memberships) THEN RAISE EXCEPTION 'Managed unexpected membership edge';END IF;
END $managed_roles_restore$;`;
const policyGuard=`DO $managed_storage_authority$ DECLARE config jsonb; BEGIN
 IF NOT pg_has_role(current_user,(SELECT relowner FROM pg_class WHERE oid='storage.objects'::regclass),'USAGE') THEN
  BEGIN config:=NULLIF(current_setting('supautils.policy_grants',true),'')::jsonb;EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'Managed Storage policy capability unverified';END;
  IF NOT COALESCE(config->current_user ? 'storage.objects',false) THEN RAISE EXCEPTION 'Managed Storage policy capability unverified; no owner-membership workaround';END IF;
 END IF;
END $managed_storage_authority$;`;
const firstBaseline=`DO $managed_baseline$ DECLARE r record; observed text; BEGIN
 FOR r IN SELECT * FROM jsonb_to_recordset(${quote(JSON.stringify(baseline.routines))}::jsonb) AS x(name text,args text,owner text,sha256 text) LOOP
  SELECT encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') INTO STRICT observed FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=r.name AND pg_get_function_identity_arguments(p.oid)=r.args AND pg_get_userbyid(p.proowner)=r.owner;
  IF observed IS DISTINCT FROM r.sha256 THEN RAISE EXCEPTION 'Managed observed routine baseline drift';END IF;
 END LOOP;
END $managed_baseline$;`;
const artifacts=[];let cumulativeTables=[],cumulativeFunctions=[];
for(let index=0;index<16;index++){
 const logical=String(index+13).padStart(4,'0'),event=nativeEvents[index],m=sets.flatMap(s=>s.migrations.map(m=>({...m,dir:s.dir}))).find(m=>m.logical===logical&&m.candidateSha256===event.candidateSha256);assert(m);const old=await readFile(resolve(root,'supabase/migration-candidates',m.dir,m.file),'utf8');assert.equal(sha(old),m.candidateSha256);let text=old;
 const guard=`DO $managed_target$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' OR current_setting('server_version_num')<>'170011'
 OR current_setting('contratpro.managed_project_ref',true) IS DISTINCT FROM 'gllsiklbvqpxzucvkehw'
 OR current_setting('contratpro.managed_baseline_sha256',true) IS DISTINCT FROM '${baselineHash}'
 OR current_setting('contratpro.managed_mode',true) NOT IN ('faithful-acceptance','managed-development')
 OR COALESCE(current_setting('contratpro.managed_mode',true),'')=''
 OR current_setting('contratpro.managed_client_tls',true) IS DISTINCT FROM 'verify-full'
 OR COALESCE(current_setting('contratpro.managed_recovery_receipt',true),'') !~ '^[a-f0-9]{64}$'
 THEN RAISE EXCEPTION 'Managed exact target/baseline/recoverability authorization binding required';END IF;
 IF NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'Managed migration contender';END IF;
END $managed_target$;
SET LOCAL contratpro.managed_version=${quote(logical)};
${index===0?firstBaseline:''}
${cumulativeTables.length?`DO $managed_predecessor$ DECLARE name text;BEGIN FOREACH name IN ARRAY ARRAY[${cumulativeTables.map(quote).join(',')}] LOOP IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(name) AND relowner='postgres'::regrole AND relkind='r') THEN RAISE EXCEPTION 'Managed cumulative predecessor relation missing/owner drift';END IF;END LOOP;END $managed_predecessor$;`:''}
${roleSnapshot}
${defaultsStart}`;
 text=text.replace(/DO \$d2_target\$[\s\S]*?END \$d2_target\$;/,()=>guard);
 const ps=text.indexOf('CREATE TEMP TABLE d2_preservation'),pe=text.indexOf('END $d2_preserve$;',ps);assert(ps>0&&pe>ps);text=text.slice(0,ps)+preserveStart+text.slice(pe+'END $d2_preserve$;'.length);
 text=text.replace(/DO \$d2_preservation_post\$[\s\S]*?END \$d2_preservation_post\$;/,()=>preserveEnd);
 text=text.replace(/DO \$d2_storage_owner\$[\s\S]*?END \$d2_storage_owner\$;/,()=>policyGuard);if(logical==='0025')text=text.replace('-- Retained source statements;',()=>policyGuard+'\n-- Retained source statements;');
 text=text.replace('INSERT INTO supabase_migrations.schema_migrations(version)',()=>defaultsEnd+'\n'+roleEnd(m.newRoles)+'\nINSERT INTO supabase_migrations.schema_migrations(version)');
 text=text.replace('-- D2 NATIVE SYNTHETIC TEST CANDIDATE ONLY. NOT A MANAGED DEPLOYMENT ARTIFACT.','-- MANAGED CURRENT-STATE CANDIDATE V1. PREPARED OFFLINE; EXECUTION NOT AUTHORIZED.');
 assert(!text.includes("current_database()<>'contratpro_d2_native'"));assert(text.includes('Managed exact target'));assert(!text.includes('CREATE TEMP TABLE d2_preservation'));assert(!text.includes('WITH ADMIN TRUE'));await parse(text);
 const file=m.file.replace(/(?:_v[34])?\.sql$/,'_managed_v1.sql');await writeFile(resolve(out,file),text,{flag:'wx'});artifacts.push({logical,file,sha256:sha(text),nativeCandidateSha256:m.candidateSha256,source:m.source,sourceSha256:m.sourceSha256,expectedHistory:m.expectedHistory,authorityRoles:m.authorityRoles,newRoles:m.newRoles,expectedObjects:m.expectedObjects,executionAuthorized:false,status:[16,22,25].includes(index+13)?'PREPARED_CONDITIONAL_PROVIDER_CAPABILITY':'PREPARED_PENDING_FAITHFUL_ACCEPTANCE'});cumulativeTables=[...new Set([...cumulativeTables,...m.expectedObjects.tables])];cumulativeFunctions=[...new Set([...cumulativeFunctions,...m.expectedObjects.functions])];
}
const manifest={version:1,projectRef:baseline.projectRef,baselineFile:'baseline.json',baselineSha256:baselineHash,baselineAcceptance:'OWNER_APPROVAL_PENDING',historicalProvenance:{'0008':'UNKNOWN','0009':'UNKNOWN'},executionAuthorized:false,faithfulUpgradeAccepted:false,managedMigrationAuthorized:false,preservation:'server-side hash multiset over pre-existing columns; only 0021 private bucket PNG addition explicitly allowed',nativeAcceptanceReused:true,migrations:artifacts};const text=JSON.stringify(manifest,null,2)+'\n';await writeFile(resolve(out,'manifest.json'),text,{flag:'wx'});console.log(JSON.stringify({manifestSha256:sha(text),baselineSha256:baselineHash,candidates:16,sqlExecuted:false}));
