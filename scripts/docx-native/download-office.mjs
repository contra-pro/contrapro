// Official public installer only; no installation, credentials, environment files or retry.
import {mkdir,open,readFile,writeFile,lstat} from 'node:fs/promises';import {resolve,dirname} from 'node:path';import {randomUUID,createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {createReadStream} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=resolve(import.meta.dirname,'../..'),directory=resolve(root,'.verification/docx-native-office-436df862');
const expected='0e6918c273eabbdbbd800ee0dacbbf130a14c13c2e4cec861b06dd59e015bf94',size=376311808;
const url='https://download.documentfoundation.org/libreoffice/stable/26.8.3/win/x86_64/LibreOffice_26.8.3_Win_x86-64.msi';
export async function officialResponse(transport=fetch){
 let current=url;const signal=AbortSignal.timeout(600000);
 for(let n=0;n<6;n++){
  const response=await transport(current,{signal,redirect:'manual'});
  if([301,302,303,307,308].includes(response.status)){
   const target=new URL(response.headers.get('location'),current);
   assert.ok(target.protocol==='https:'&&!target.username&&!target.password&&(!target.port||target.port==='443'),'HTTPS_REDIRECT_REQUIRED');
   await response.body?.cancel();current=target.href;continue;
  }
  assert.ok(response.ok,'OFFICIAL_DOWNLOAD_FAILED');return response;
 }
 throw Error('OFFICIAL_REDIRECT_LIMIT_NO_RETRY');
}
async function noLinks(path){for(let p=resolve(path);;p=dirname(p)){assert.ok(!(await lstat(p)).isSymbolicLink(),'LINKED_DOWNLOAD_PATH');if(p===dirname(p))break;}}
async function main(){
await noLinks(resolve(root,'.verification'));
await mkdir(directory,{recursive:true});
await noLinks(directory);
try { await readFile(resolve(directory,'installer-binding.json')); throw Error('INSTALLER_BINDING_EXISTS_PRESERVE_NO_REDOWNLOAD'); } catch(e){if(e.code!=='ENOENT')throw e;}
const destination=resolve(root,'.verification',`lo-download-${randomUUID()}`);await mkdir(destination);
const file=resolve(destination,'LibreOffice_26.8.3_Win_x86-64.msi'),out=await open(file,'wx');let bytes=0;const hash=createHash('sha256');
try{
 const response=await officialResponse();
 for await(const chunk of response.body){bytes+=chunk.length;assert.ok(bytes<=size,'INSTALLER_SIZE_BOUND');hash.update(chunk);let offset=0;while(offset<chunk.length){const {bytesWritten}=await out.write(chunk,offset,chunk.length-offset);assert.ok(bytesWritten>0);offset+=bytesWritten;}}
 await out.sync();assert.equal(bytes,size);assert.equal(hash.digest('hex'),expected,'INSTALLER_HASH_MISMATCH_NO_EXECUTION');
}finally{await out.close();}
const stored=createHash('sha256');for await(const chunk of createReadStream(file))stored.update(chunk);assert.equal(stored.digest('hex'),expected,'STORED_INSTALLER_HASH_MISMATCH');
const binding={version:1,source:url,versionExpected:'26.8.3',file,bytes,sha256:expected,downloadOnly:true,installed:false};
await writeFile(resolve(directory,'installer-binding.json'),JSON.stringify(binding,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:'OFFICIAL_INSTALLER_HASH_VERIFIED_NOT_INSTALLED',binding:resolve(directory,'installer-binding.json'),sha256:expected,bytes}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
