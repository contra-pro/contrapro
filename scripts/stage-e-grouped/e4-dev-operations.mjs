// Future explicitly authorized build/start/check only. Importing performs no operation.
import {spawn} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,cpSync,mkdirSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:net';
import {parseEnv} from 'node:util';
import {e4Dist,e3Build,sha,plain,tree,verifySeal,validateE4Environment,assertGate,artifact,verifyHttps} from './e4-dev-contract.mjs';
import {validatePublicConfig} from '../../apps/web/src/auth/config.ts';
import {operationalSeal,operationalPath} from './e4-operational-seal.mjs';
import {verifyInstallationBinding} from './e4-artifact-installation-binding.mjs';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const sealPath='docs/stage-e-e4-amendments-qualified-sources.json';
const seal=(root=repo)=>JSON.parse(plain(root,sealPath));
function candidateSeal(root){
 return operationalSeal(root);
}
export function migrationHashes(root=repo){return JSON.parse(plain(root,operationalPath)).migrations.map(x=>x.sha256);}
export function prepareStart(env,root=repo){
 validateE4Environment(env);validatePublicConfig(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
 verifySeal(root,seal(root));
 const candidateHash=candidateSeal(root);
 const out=join(root,'apps/web',e4Dist),e=artifact(out,secretValues(env));
 const manifest=JSON.parse(plain(out,'e4-artifact.json'));
 // e4-artifact.json is external to its own digest to avoid recursive hashing.
 const files={...e.files};delete files['e4-artifact.json'];
 if(sha(JSON.stringify(files))!==manifest.artifactSha256||manifest.buildId!==e.buildId||manifest.sourceSealSha256!==sha(plain(root,sealPath)))throw Error('E4_ARTIFACT_CHANGED');
 if(manifest.candidateManifestSha256!==candidateHash||JSON.stringify(manifest.migrationSha256)!==JSON.stringify(migrationHashes(root))){
  const b=JSON.parse(plain(root,JSON.parse(plain(root,operationalPath)).artifactBindingPath??'docs/stage-e-e4-0034-artifact-binding.json'));
  const original=plain(root,'docs/stage-e-e4-operational-manifest.json');
  if(sha(original)!==b.originalOperationalManifestSha256)throw Error('E4_ARTIFACT_SOURCE_BINDING');
  verifyInstallationBinding(b,JSON.parse(original),JSON.parse(plain(root,operationalPath)),manifest,sha(plain(out,'e4-artifact.json')));
 }
 const gatePath=env.CONTRATPRO_E4_ACTIVATION_ATTESTATION;
 if(!gatePath||!resolve(gatePath).startsWith(resolve(root,'.tmp')+ '\\'))throw Error('E4_PRIVATE_GATE_REQUIRED');
 assertGate(JSON.parse(plain(root,gatePath)),{buildId:e.buildId,artifactSha256:manifest.artifactSha256,migrationSha256:migrationHashes(root)});
 return {root:out,evidence:e,manifest};
}
export function secretValues(env){return Object.entries(env).filter(([k,v])=>!k.startsWith('NEXT_PUBLIC_')&&/(SECRET|KEY|TOKEN|PASSWORD)/.test(k)&&typeof v==='string').flatMap(([k,v])=>{
 if(k==='CONTRATPRO_JOURNAL_ENCRYPTION_KEYS'){try{return [v,...Object.values(JSON.parse(v))];}catch{return [v];}}return [v];
 });}
export async function freePorts(ports=[3000,3001,3010]){
 for(const port of ports)await new Promise((yes,no)=>{const server=createServer();server.once('error',()=>no(Error('E4_PORT_OCCUPIED_NO_STOP')));server.listen(port,'127.0.0.1',()=>server.close(yes));});
}
export async function buildCandidate(env,run=spawn,root=repo){
 validateE4Environment(env);validatePublicConfig(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);verifySeal(root,seal(root));
 const candidateHash=candidateSeal(root);
 const app=join(root,'apps/web'),out=join(app,e4Dist),old=join(app,'.next-srs-e3-concurrency-dev');
 if(existsSync(out)||plain(old,'BUILD_ID').toString().trim()!==e3Build)throw Error('E4_BUILD_BOUNDARY');
 // Next loads local env files independently. Inspect them only in this process,
 // never print their contents or change them. Scan every non-public value too.
 const localValues={};
 for(const dir of [root,app])for(const name of readdirSync(dir).filter(n=>['.env','.env.local','.env.production','.env.production.local'].includes(n))){
  const values=parseEnv(plain(dir,name).toString('utf8'));
  if(Object.keys(values).some(k=>k.startsWith('NEXT_PUBLIC_')&&!['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'].includes(k)))throw Error('E4_UNREVIEWED_PUBLIC_ENV');
  Object.assign(localValues,values);
 }
 const localSecrets=[...Object.entries(localValues).filter(([k,v])=>!k.startsWith('NEXT_PUBLIC_')&&v.length>=16).map(([,v])=>v),...secretValues(localValues)];
 const oldTree=tree(old),pointers=['next-env.d.ts','tsconfig.json'].map(p=>({path:join(app,p),bytes:plain(app,p)}));
 // Build gets only public Auth configuration and machine execution essentials;
 // runtime flags and private authorities are supplied only to the standalone server.
 const buildEnv=Object.fromEntries(Object.entries(env).filter(([k])=>/^(PATH|Path|SystemRoot|SYSTEMROOT|TEMP|TMP|USERPROFILE|APPDATA|LOCALAPPDATA|ProgramFiles|ComSpec|PATHEXT)$/.test(k)));
 Object.assign(buildEnv,{NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',CONTRATPRO_SRS_DEV_BUILD:'e4',NEXT_PUBLIC_SUPABASE_URL:env.NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY});
 try{
  await new Promise((yes,no)=>{const child=run(process.execPath,[join(root,'node_modules/next/dist/bin/next'),'build','--webpack'],{cwd:app,env:buildEnv,stdio:'inherit',windowsHide:true});child.once('error',no);child.once('exit',code=>code===0?yes():no(Error('E4_BUILD_FAILED_NO_RETRY')));});
 }finally{
  for(const p of pointers)if(!readFileSync(p.path).equals(p.bytes))writeFileSync(p.path,p.bytes);
  if(JSON.stringify(tree(old))!==JSON.stringify(oldTree))throw Error('E4_ACTIVE_ARTIFACT_CHANGED');
  if(candidateSeal(root)!==candidateHash)throw Error('E4_SOURCE_CHANGED_DURING_BUILD');
 }
 const dest=join(out,'standalone/apps/web');mkdirSync(join(dest,e4Dist),{recursive:true});
 // Validate all source trees before copying; reject symlinks/special files.
 tree(join(app,'public'));tree(join(out,'static'));
 cpSync(join(app,'public'),join(dest,'public'),{recursive:true,errorOnExist:true,force:false});
 cpSync(join(out,'static'),join(dest,e4Dist,'static'),{recursive:true,errorOnExist:true,force:false});
 const e=artifact(out,[...secretValues(env),...localSecrets]);
 const record={...e,sourceSealSha256:sha(plain(root,sealPath)),candidateManifestSha256:candidateHash,migrationSha256:migrationHashes(root),oldArtifactSha256:sha(JSON.stringify(oldTree))};
 writeFileSync(join(out,'e4-artifact.json'),JSON.stringify(record,null,2),{flag:'wx'});
 return {status:'E4_BUILD_VERIFIED_NO_START',buildId:e.buildId,artifactSha256:e.artifactSha256};
}
async function main(){
 const action=process.argv[2];if(process.argv.length!==3)throw Error('E4_ARGUMENTS');
 if(action==='check-operational'){verifySeal(repo,seal(repo));console.log(JSON.stringify({status:'E4_OPERATIONAL_SEAL_VERIFIED_NO_BUILD',manifestSha256:candidateSeal(repo)}));return;}
 if(action==='build'){console.log(JSON.stringify(await buildCandidate(process.env)));return;}
 if(action==='check-local'){const r=prepareStart(process.env);console.log(JSON.stringify({status:'E4_START_PREREQUISITES_PRESENT_NO_START',buildId:r.evidence.buildId}));return;}
 if(action==='https'){
  const root=join(repo,'apps/web',e4Dist),e=artifact(root,secretValues(process.env));
  console.log(JSON.stringify(await verifyHttps(e,path=>fetch('https://dev.smartrentsign.com'+path,{redirect:'manual',signal:AbortSignal.timeout(8000)}))));return;
 }
 throw Error('E4_UNKNOWN_ACTION');
}
if(import.meta.main)main().catch(e=>{console.error(/^E4_[A-Z_]+$/.test(e?.message)?e.message:'E4_STOP_REDACTED_NO_RETRY');process.exitCode=1;});
