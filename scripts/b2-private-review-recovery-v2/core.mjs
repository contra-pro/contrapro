import {verifyFailureBinding} from './failure-binding.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,lstat,realpath} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';import {createReadStream} from 'node:fs';import {createHash} from 'node:crypto';
import {verify as verifyUpstream} from '../same-project-upgrade-v2/core.mjs';
import {runtimeConflict,boundedRead} from '../d1-readonly-session.mjs';
export const root=resolve(import.meta.dirname,'../..'),dir=import.meta.dirname,sha=b=>createHash('sha256').update(b).digest('hex');
export const fresh=(path,value)=>writeFile(path,typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
export async function hashFile(path){const h=createHash('sha256');for await(const c of createReadStream(path))h.update(c);return h.digest('hex');}
export async function regular(path,max=4194304){const s=await lstat(path);assert(s.isFile()&&!s.isSymbolicLink()&&s.size<=max,'Private file binding');return readFile(path);}
export async function verify(hash){
 const bytes=await readFile(resolve(dir,'package.json'));assert.equal(sha(bytes),hash,'Package binding');const p=JSON.parse(bytes);
 for(const f of p.files){const path=resolve(root,f.path),r=relative(root,path);assert(!r.startsWith('..')&&!isAbsolute(r));assert.equal(await hashFile(path),f.sha256,'Pinned source/resource binding');}
 const b=JSON.parse(await readFile(resolve(dir,'bindings.json'))),up=await verifyUpstream(b.upstreamPackageSha256);
 const nativeRoot=resolve(b.resourceRoot);for(const f of p.resources){const path=resolve(f.path),r=relative(nativeRoot,path);assert(!r.startsWith('..')&&!isAbsolute(r)&&/^(bin|lib|share)[\\/]/.test(r),'Resource containment');const s=await lstat(path);assert(s.isFile()&&!s.isSymbolicLink());assert.equal(await hashFile(path),f.sha256,'Native resource binding');}
 assert.equal(b.host,'127.0.0.1');assert.equal(b.port,54339);assert.equal(b.database,'contratpro_b2_restore');assert.equal(up.policy.readinessBindings,null);
 for(let x=resolve(b.capture);;x=resolve(x,'..')){assert(!(await lstat(x)).isSymbolicLink());if(x===resolve(x,'..'))break;}assert.equal(await realpath(resolve(b.capture)),resolve(b.capture));
 for(const [file,expected]of [['receipt-A.json',b.receiptASha256],['receipt-B-integrity.json',b.receiptBSha256],['database.dump.enc',b.archiveSha256],['authenticated-quarantine.dump',b.quarantineSha256],['archive-toc.private',b.tocSha256]]){const path=resolve(b.capture,file),s=await lstat(path);assert(s.isFile()&&!s.isSymbolicLink());assert.equal(await hashFile(path),expected);}
 const a=JSON.parse(await regular(resolve(b.capture,'receipt-A.json'))),receipt=JSON.parse(await regular(resolve(b.capture,'receipt-B-integrity.json')));
 assert.equal(a.status,'BACKUP_EXPORTED_RECOVERY_NOT_PROVEN');assert.equal(receipt.status,'ARCHIVE_AUTHENTICATED_LISTED_RESTORE_NOT_PROVEN');assert.equal(receipt.exitCode,0);assert.equal(receipt.terminationConfirmed,true);assert.equal(receipt.backupReceiptSha256,b.receiptASha256);assert.equal(receipt.recoveryProven,false);
 assert.equal((await lstat(resolve(b.capture,'database.dump.enc'))).size,b.archiveBytes);assert.equal((await lstat(resolve(b.capture,'authenticated-quarantine.dump'))).size,b.quarantineBytes);
 await verifyFailureBinding(b);return {b,up:up.policy,packageHash:hash};
}
export function runtimeGuard(env=process.env,argv=process.execArgv,{allow=[]}={}){
 assert(!runtimeConflict(env,argv),'Conflicting enforced runtime; never clear');
 assert(!argv.some(x=>/^--(?:loader|experimental-loader)/.test(x)),'Unapproved runtime loader; never clear');
 for(const k of Object.keys(env))if(!allow.includes(k)&&(/^PG/i.test(k)||/^(DATABASE_URL|SUPABASE_|NEXT_PUBLIC_SUPABASE_|B2_|NODE_PG_FORCE_NATIVE$)/i.test(k)))throw Error('Conflicting process environment');
}
export function parseToc(text){
 const types=['SEQUENCE OWNED BY','DEFAULT ACL','DEFAULT','FK CONSTRAINT','TABLE ATTACH','INDEX ATTACH','SEQUENCE SET','TABLE DATA','ROW SECURITY','MATERIALIZED VIEW DATA','MATERIALIZED VIEW','FOREIGN TABLE','FOREIGN SERVER','FOREIGN DATA WRAPPER','EVENT TRIGGER','PUBLICATION TABLE','PUBLICATION','SUBSCRIPTION','SCHEMA','EXTENSION','FUNCTION','PROCEDURE','TABLE','SEQUENCE','CONSTRAINT','INDEX','TRIGGER','POLICY','ACL','COMMENT','TYPE','DOMAIN','CAST','OPERATOR','AGGREGATE','COLLATION','ENCODING','STDSTRINGS','SEARCHPATH','SHELL TYPE'].sort((a,b)=>b.length-a.length);
 const entries=[];for(const line of text.split(/\r?\n/)){if(!/^\d+;/.test(line))continue;const m=line.match(/^(\d+);\s+(\d+)\s+(\d+)\s+(.+)$/);assert(m,'TOC syntax');const type=types.find(t=>m[4].startsWith(t+' '));assert(type,'Unknown TOC kind');const rest=m[4].slice(type.length+1).trim();const tokens=rest.split(/\s+/);assert(tokens.length>=3);entries.push({id:Number(m[1]),type,schema:tokens[0],name:tokens.slice(1,-1).join(' '),owner:tokens.at(-1),line});}
 assert(entries.length>0&&entries.length<2000);assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);return entries;
}
export const ident=s=>{assert(/^[a-z_][a-z0-9_]*$/.test(s),'Unreviewed identifier');return '"'+s+'"';};
export const literal=s=>"'"+String(s).replaceAll("'","''")+"'";
export function localEnv(b,session,password,base=process.env){
 assert(password&&!/[\r\n\0]/.test(password));return {SystemRoot:base.SystemRoot??'C:/Windows',PGHOST:'127.0.0.1',PGPORT:'54339',PGDATABASE:b.database,PGUSER:b.bootstrap,PGPASSWORD:password,PGSSLMODE:'verify-full',PGSSLROOTCERT:resolve(session,'root-ca.crt'),PGCONNECT_TIMEOUT:'5',PGCLIENTENCODING:'UTF8',PGAPPNAME:'contratpro-b2-private-restore',PGOPTIONS:'-c search_path=pg_catalog,pg_temp -c timezone=UTC -c statement_timeout=30000 -c lock_timeout=2000 -c idle_in_transaction_session_timeout=10000',PGPASSFILE:resolve(session,'absent-passfile'),PGSERVICEFILE:resolve(session,'absent-service'),PGSSLCERT:resolve(session,'absent-client-cert'),PGSSLKEY:resolve(session,'absent-client-key')};
}
export async function command(exe,args,env,privateDir,name,{budgetMs=30000,maxBytes=4194304,transport=boundedRead}={}){
 await fresh(resolve(privateDir,name+'.started.json'),{status:'STARTED_NO_RETRY'});
 const r=await transport(exe,args,env,{budgetMs,maxBytes});await fresh(resolve(privateDir,name+'.stdout'),r.stdout);await fresh(resolve(privateDir,name+'.stderr'),r.stderr);
 await fresh(resolve(privateDir,name+'.json'),{status:r.status,pid:r.pid,exitCode:r.exitCode,terminationConfirmed:r.terminationConfirmed,stdoutSha256:sha(r.stdout),stderrSha256:sha(r.stderr)});
 assert.equal(r.status,'CAPTURED');assert.equal(r.exitCode,0);assert(r.terminationConfirmed);return r;
}
export function assertExecutable(profile,hash){
 assert.equal(sha(Buffer.from(JSON.stringify(profile,null,2)+'\n')),hash,'Exact reviewed profile hash');assert.deepEqual(profile.blockers,[],'Unresolved profile blockers');assert.equal(profile.scope,'limited-native-relational-restore');assert.equal(profile.fullArchiveObjectPreservation,true);assert.equal(profile.newManagedAcceptanceClaimed,false);assert(profile.requiresPrivateSemanticApproval);
}
