import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,symlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {exclusive,attempt,bounded,gatewaySource} from './evidence.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),hash='a'.repeat(64);
async function fixture(){
 const base=resolve(import.meta.dirname,'../../.tmp');await mkdir(base,{recursive:true});
 const root=await mkdtemp(resolve(base,'stage-e-hybrid-synthetic-'));
 const create=async n=>{const p=resolve(root,'attempt-'+n.toString(16).padStart(32,'0'));await mkdir(p);await exclusive(resolve(p,'operator-binding.json'),JSON.stringify({packageHash:hash,projectRef:'gllsiklbvqpxzucvkehw',ownerAclVerified:true}));return p;};
 return {root,create};
}
test('fresh independent attempts, exclusive create and failed evidence never overwrite earlier files',async()=>{
 const f=await fixture(),one=await f.create(1),two=await f.create(2);assert.notEqual(one,two);
 assert.equal(await attempt(f.root,one,hash),one);assert.equal(await attempt(f.root,two,hash),two);
 await exclusive(resolve(one,'used.json'),'SYNTHETIC-ORIGINAL');await assert.rejects(exclusive(resolve(one,'used.json'),'replacement'),e=>e.code==='EEXIST');assert.equal((await readFile(resolve(one,'used.json'))).toString(),'SYNTHETIC-ORIGINAL');
 await assert.rejects(attempt(f.root,one,'b'.repeat(64)));await assert.rejects(attempt(f.root,resolve(one,'../..'),hash));await assert.rejects(attempt(f.root,resolve(f.root,'attempt-'+ '3'.repeat(32)),hash));
});
test('junctions, nested directories and oversized artifacts are rejected',async()=>{
 const f=await fixture(),one=await f.create(1),two=await f.create(2);
 const link=resolve(f.root,'attempt-'+ '3'.repeat(32));await symlink(two,link,'junction');await assert.rejects(attempt(f.root,link,hash));
 await mkdir(resolve(one,'nested'));await assert.rejects(attempt(f.root,one,hash));
 await exclusive(resolve(two,'oversized'),'x'.repeat(65537));await assert.rejects(bounded(resolve(two,'oversized')));
});
async function sourceFixture(){
 const f=await fixture(),p=await f.create(1),current=await f.create(2);
 const artifacts=[];for(const name of ['gateway-vault.enc','runtime.env']){const bytes=Buffer.from('SYNTHETIC-'+name);await exclusive(resolve(p,name),bytes);artifacts.push({name,sha256:sha(bytes),bytes:bytes.length});}
 const data={
  'authorization.json':{packageHash:hash,action:'Gateways',token:'E-HYBRID-INITIAL-SEVEN-GATEWAYS',start:1,end:1000},
  'used.json':{packageHash:hash,action:'Gateways',start:2},
  'operator-exit.json':{pid:123,exited:true,exitCode:0,stderrCharacters:0,automaticRetry:false},
  'receipt.json':{packageHash:hash,action:'Gateways',status:'GATEWAYS_MATCHED_RUNTIME_STAGED_NOT_LOADED',targetBinding:'b'.repeat(64),adminBinding:'c'.repeat(64),artifacts}
 };
 for(const [n,v]of Object.entries(data))await exclusive(resolve(p,n),JSON.stringify(v));
 await exclusive(resolve(p,'events.jsonl'),['encrypted-vault-durable','gateway-transaction-acknowledged','stage-postcheck-passed','sql-connection-disposed','private-session-disposed'].map(stage=>JSON.stringify({stage,ok:true})).join('\n')+'\n');
 return {...f,p,current,data};
}
test('gateway source requires successful distinct attempt, exact hashes, clean exit and durable completion',async()=>{
 const f=await sourceFixture();assert.equal((await gatewaySource(f.root,f.p,f.current,hash)).targetBinding,'b'.repeat(64));await assert.rejects(gatewaySource(f.root,f.p,f.p,hash));
 await writeFile(resolve(f.p,'runtime.env'),'SYNTHETIC-TAMPER');await assert.rejects(gatewaySource(f.root,f.p,f.current,hash));
});
test('failed, unfinished or mismatched source cannot authorize later trial or signing',async()=>{
 for(const patch of [{exitCode:1},{exited:false},{automaticRetry:true},{stderrCharacters:1}]){const f=await sourceFixture();await writeFile(resolve(f.p,'operator-exit.json'),JSON.stringify({...f.data['operator-exit.json'],...patch}));await assert.rejects(gatewaySource(f.root,f.p,f.current,hash));}
 const f=await sourceFixture();await exclusive(resolve(f.p,'failure.json'),'{}');await assert.rejects(gatewaySource(f.root,f.p,f.current,hash));
 const g=await sourceFixture();await writeFile(resolve(g.p,'events.jsonl'),JSON.stringify({stage:'encrypted-vault-durable'})+'\n');await assert.rejects(gatewaySource(g.root,g.p,g.current,hash));
});
test('PowerShell and Node share runtime, single-use, custody and explicit authorization boundaries',async()=>{
 const ps=await readFile(new URL('./operator.ps1',import.meta.url),'utf8'),runner=await readFile(new URL('./runner.mjs',import.meta.url),'utf8');
 for(const text of ['Core','StandardInputEncoding','ArgumentList','Assert-NoLinks','Assert-PrivateAcl','ReparsePoint','Get-Acl','FileMode]::CreateNew','NewGuid','AsSecureString','ZeroFreeBSTR','operator-exit.json','AuthorizeCatalog','AuthorizeInitialGateways','AuthorizeTrial','ResourcesReady','AuthorizeSigner','--dns-result-order=ipv4first'])assert.ok(ps.includes(text),text);
 assert.ok(!/SetEnvironmentVariable|Remove-Item|Start-Process|ExecutionPolicy\s+Bypass|\$env:\w+\s*=/.test(ps));
 assert.ok(ps.indexOf('PowerShell 7 Core required')<ps.indexOf('New-Item'));
 for(const text of ['used.json','authorization.json','readinessHash','resources-evidence.json','assertReadiness','source','HYBRID_STOP_NO_RETRY'])assert.ok((runner+await readFile(new URL('./evidence.mjs',import.meta.url),'utf8')).includes(text),text);
});
