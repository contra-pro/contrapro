import assert from 'node:assert/strict';
import {lstat,readFile,open,readdir} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
export async function exclusive(file,bytes){const f=await open(file,'wx',0o600);try{await f.writeFile(bytes);await f.sync();}finally{await f.close();}}
export async function ancestors(dir){let p=resolve(dir);for(;;){const s=await lstat(p);assert.ok(s.isDirectory()&&!s.isSymbolicLink(),'E_LINK_OR_NON_DIRECTORY');const next=dirname(p);if(next===p)break;p=next;}}
export async function bounded(file,max=65536){const s=await lstat(file);assert.ok(s.isFile()&&!s.isSymbolicLink()&&s.size<=max,'E_PRIVATE_FILE_SHAPE');return readFile(file);}
export async function attempt(privateRoot,dir,packageHash){
 const p=resolve(dir??'');assert.equal(dirname(p),resolve(privateRoot));assert.match(basename(p),/^attempt-[a-f0-9]{32}$/);await ancestors(p);
 for(const n of await readdir(p)){const s=await lstat(resolve(p,n));assert.ok(s.isFile()&&!s.isSymbolicLink(),'E_LINKED_OR_NESTED_ARTIFACT');}
 const m=JSON.parse(await bounded(resolve(p,'operator-binding.json')));assert.equal(m.packageHash,packageHash);assert.equal(m.projectRef,'gllsiklbvqpxzucvkehw');assert.equal(m.ownerAclVerified,true);return p;
}
export async function gatewaySource(privateRoot,dir,current,packageHash){
 const source=await attempt(privateRoot,dir,packageHash);assert.notEqual(source,resolve(current));
 const receipt=JSON.parse(await bounded(resolve(source,'receipt.json'))),exit=JSON.parse(await bounded(resolve(source,'operator-exit.json')));
 assert.equal(receipt.packageHash,packageHash);assert.equal(receipt.action,'Gateways');assert.equal(receipt.status,'GATEWAYS_MATCHED_RUNTIME_STAGED_NOT_LOADED');
 assert.equal(exit.exited,true);assert.equal(exit.exitCode,0);assert.equal(exit.stderrCharacters,0);assert.equal(exit.automaticRetry,false);assert.ok(Number.isSafeInteger(exit.pid)&&exit.pid>0);
 const used=JSON.parse(await bounded(resolve(source,'used.json'))),a=JSON.parse(await bounded(resolve(source,'authorization.json')));
 assert.equal(used.packageHash,packageHash);assert.equal(used.action,'Gateways');assert.equal(a.packageHash,packageHash);assert.equal(a.action,'Gateways');assert.equal(a.token,'E-HYBRID-INITIAL-SEVEN-GATEWAYS');
 assert.ok(a.start<=used.start&&used.start<a.end&&a.end-a.start<=15*60000);
 assert.ok(!(await readdir(source)).includes('failure.json'));assert.deepEqual(receipt.artifacts.map(f=>f.name).sort(),['gateway-vault.enc','runtime.env']);
 const events=(await bounded(resolve(source,'events.jsonl'),1024*1024)).toString('utf8').trim().split('\n').map(x=>JSON.parse(x));
 for(const stage of ['encrypted-vault-durable','gateway-transaction-acknowledged','stage-postcheck-passed'])assert.ok(events.some(e=>e.stage===stage));
 assert.ok(events.some(e=>e.stage==='sql-connection-disposed'&&e.ok===true));assert.ok(events.some(e=>e.stage==='private-session-disposed'&&e.ok===true));
 assert.ok(!events.some(e=>e.ok===false));
 let vault;for(const f of receipt.artifacts){const bytes=await bounded(resolve(source,f.name));assert.equal(sha(bytes),f.sha256);assert.equal(bytes.length,f.bytes);if(f.name==='gateway-vault.enc')vault=bytes;}
 return {vault,targetBinding:receipt.targetBinding,adminBinding:receipt.adminBinding};
}
