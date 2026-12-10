// Local preparation contract. No database client, provider API or key generation.
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve,relative,isAbsolute} from 'node:path';
export const e4Dist='.next-srs-e4-dev';
export const e3Build='6vNajJ4W7ezYwAwrbY99V';
export const e4Flags=['AUTH_ACCESS','RENTALS','RENTAL_INSPECTIONS','RENTAL_COMMANDS','RENTAL_WORKFLOW','PRIVATE_COMMAND_JOURNAL','RENTAL_AMENDMENTS','A1','A2','A3','DOCUMENTS','SIGNING'].map(x=>`CONTRATPRO_${x}_VERIFIED`);
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const stop=code=>{throw Error(`E4_${code}`);};
export function plain(root,path){
 const base=resolve(root),target=resolve(base,path),rel=relative(base,target);
 if(isAbsolute(rel)||rel==='..'||rel.startsWith('..\\')||rel.startsWith('../'))stop('PATH_ESCAPE');
 let cursor=base;
 if(lstatSync(cursor).isSymbolicLink())stop('LINK');
 for(const part of rel.split(/[\\/]/).filter(Boolean)){cursor=join(cursor,part);if(lstatSync(cursor).isSymbolicLink())stop('LINK');}
 if(!lstatSync(target).isFile())stop('FILE_REQUIRED');return readFileSync(target);
}
export function tree(root){
 const result={};
 function walk(dir,prefix=''){
  if(lstatSync(dir).isSymbolicLink())stop('LINK');
  for(const name of readdirSync(dir).sort()){
   const path=join(dir,name),key=prefix+name,item=lstatSync(path);
   if(item.isSymbolicLink())stop('LINK');
   if(item.isDirectory())walk(path,key+'/');else if(item.isFile())result[key]=sha(readFileSync(path));else stop('SPECIAL_FILE');
  }
 }walk(root);return result;
}
export function verifySeal(root,seal){
 for(const row of seal.sources)if(sha(plain(root,row.path))!==row.sha256.toLowerCase())stop('SOURCE_CHANGED');
 for(const [path,hash] of Object.entries(seal.preservedReferences))if(sha(plain(root,path))!==hash.toLowerCase())stop('PRESERVATION_CHANGED');
 return true;
}
export function validateE4Environment(env){
 for(const flag of e4Flags)if(env[flag]!=='true')stop('CAPABILITY_MISSING');
 if(env.NODE_ENV!=='production'||env.CONTRATPRO_APP_ORIGIN!=='https://dev.smartrentsign.com'||env.NEXT_PUBLIC_SUPABASE_URL!=='https://gllsiklbvqpxzucvkehw.supabase.co')stop('TARGET_BINDING');
 if(env.CONTRATPRO_STORAGE_CLEANUP_VERIFIED==='true'||env.CONTRATPRO_GOOGLE_AUTH_ENABLED==='true'||env.CONTRATPRO_RECOVERY_DIAGNOSTICS==='1')stop('UNAPPROVED_MODE');
 const id=/^[A-Za-z0-9_-]{1,40}$/,hex=/^[a-f0-9]{64}$/;
 const encId=env.CONTRATPRO_JOURNAL_ENCRYPTION_KEY_ID,attId=env.CONTRATPRO_JOURNAL_ATTESTATION_KEY_ID;
 // Names match the server transport; never print any environment value.
 let keys;try{keys=JSON.parse(env.CONTRATPRO_JOURNAL_ENCRYPTION_KEYS??'');}catch{stop('KEY_CONFIGURATION');}
 if(!id.test(encId??'')||!id.test(attId??'')||!keys||Array.isArray(keys)||typeof keys!=='object'||!Object.hasOwn(keys,encId)||!Object.keys(keys).every(k=>id.test(k))||!Object.values(keys).every(v=>typeof v==='string'&&hex.test(v)&&v!==env.CONTRATPRO_JOURNAL_ATTESTATION_KEY)||!hex.test(env.CONTRATPRO_JOURNAL_ATTESTATION_KEY??''))stop('KEY_CONFIGURATION');
 for(const name of ['CONTRATPRO_AGENCY_OPERATIONS_SECRET','CONTRATPRO_DOCUMENT_RENDERER_SECRET','CONTRATPRO_SIGNING_SECRET'])if(!hex.test(env[name]??''))stop('AUTHORITY_MISSING');
 if(!env.CONTRATPRO_DOCUMENT_FONT_PATH||!env.CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY)stop('DOCUMENT_RESOURCE_MISSING');
 return true;
}
export function assertGate(gate,{buildId,artifactSha256,migrationSha256,now=Date.now()}){
 if(gate?.schemaVersion!==1||gate.projectRef!=='gllsiklbvqpxzucvkehw'||gate.buildId!==buildId||gate.artifactSha256!==artifactSha256||JSON.stringify(gate.migrationSha256)!==JSON.stringify(migrationSha256)||!Number.isFinite(Date.parse(gate.checkedAt))||now-Date.parse(gate.checkedAt)<0||now-Date.parse(gate.checkedAt)>3600000)stop('ACTIVATION_BINDING');
 for(const name of ['ownerAuthorized','writesSuspended','oldApplicationStopped','historyAndSourcesVerified','pgcryptoAndAuthoritiesVerified','keysRecoverable','backupCurrent','isolatedRestoreVerified','storageBackupVerified','catalogAndSubscriptionVerified','postchecksPassed'])if(gate[name]!==true)stop('ACTIVATION_PREREQUISITE');
 // This is an operator attestation, not a remotely verified fact or authorization.
 return true;
}
export function artifact(root,privateValues=[]){
 const files=tree(root),id=plain(root,'BUILD_ID').toString('utf8').trim();
 if(!/^[A-Za-z0-9_-]{21}$/.test(id)||id===e3Build||plain(root,`standalone/apps/web/${e4Dist}/BUILD_ID`).toString('utf8').trim()!==id)stop('BUILD_ID');
 const base=`standalone/apps/web/${e4Dist}/server/app/[locale]/`;
 for(const route of ['app/rentals/page.js','app/rentals/new/page.js','app/rentals/[rentalId]/page.js','app/rental-action/route.js','app/document-action/route.js','app/operations-action/route.js','app/journal-action/route.js','app/signing-action/route.js','sign/page.js','sign/action/route.js','contract/page.js','contract/action/route.js'])plain(root,base+route);
 plain(root,'standalone/apps/web/server.js');
 const assets=Object.keys(files).filter(p=>p.startsWith('static/'));
 if(!assets.length)stop('ASSETS_MISSING');
 let references=0;
 for(const route of ['app/rentals','app/rentals/new','app/rentals/[rentalId]','sign','contract']){
  const content=plain(root,base+route+'/page_client-reference-manifest.js').toString('utf8');
  for(const match of content.matchAll(/static\/([A-Za-z0-9_%./\[\]-]+\.js)/g)){
   const path='static/'+decodeURIComponent(match[1]);if(!Object.hasOwn(files,path))stop('MANIFEST_REFERENCE');references++;
  }
 }
 if(!references)stop('MANIFEST_REFERENCE');
 for(const path of assets)if(files[`standalone/apps/web/${e4Dist}/${path}`]!==files[path])stop('STATIC_COPY');
 for(const path of Object.keys(files)){
  if(/(?:^|\/)\.env(?:\.|$)/i.test(path))stop('ENV_FILE');
  if(path.startsWith('static/')&&/\.(?:js|css|map)$/.test(path)){
   const bytes=plain(root,path);
   if(privateValues.some(v=>typeof v==='string'&&v.length>=16&&bytes.includes(v)))stop('PUBLIC_SECRET');
  }
 }
 return {schemaVersion:1,buildId:id,files,artifactSha256:sha(JSON.stringify(files)),assets,manifestReferences:references};
}
export async function verifyHttps(evidence,get,origin='https://dev.smartrentsign.com'){
 if(origin!=='https://dev.smartrentsign.com')stop('HTTPS_ORIGIN');
 let assets=0,protectedRoutes=0,guestPages=0;
 for(const path of evidence.assets){
  const response=await get('/_next/'+path.split('/').map(encodeURIComponent).join('/'));
  if(response.status!==200||sha(Buffer.from(await response.arrayBuffer()))!==evidence.files[path])stop('HTTPS_ASSET');assets++;
 }
 for(const locale of ['fr','ar']){
  for(const path of ['/app','/app/clients','/app/clients/new','/app/vehicles','/app/vehicles/new','/app/rentals','/app/rentals/new','/app/rentals/00000000-0000-4000-8000-000000000001','/app/team','/platform','/reset-password']){
   const response=await get(`/${locale}${path}`),location=response.headers.get('location');
   const target=location?new URL(location,origin):null;await response.body?.cancel();
   if(![302,303,307,308].includes(response.status)||!target||target.protocol!=='https:'||!(target.hostname==='dev.smartrentsign.com'||target.hostname.endsWith('.cloudflareaccess.com'))||!/^\/cdn-cgi\/access\/login(?:\/|$)/.test(target.pathname))stop('HTTPS_ACCESS');protectedRoutes++;
  }
  for(const area of ['sign','contract']){
   const response=await get(`/${locale}/${area}`),html=await response.text(),tag=html.match(/<html\b[^>]*>/i)?.[0];
   if(response.status!==200||!tag?.includes(`lang="${locale}"`)||!tag.includes(`dir="${locale==='ar'?'rtl':'ltr'}"`)||!html.includes(evidence.buildId))stop('HTTPS_GUEST');guestPages++;
  }
 }
 return {status:'E4_HTTPS_VERIFIED',buildId:evidence.buildId,staticAssetsVerified:assets,accessRedirectsVerified:protectedRoutes,guestPagesVerified:guestPages};
}
