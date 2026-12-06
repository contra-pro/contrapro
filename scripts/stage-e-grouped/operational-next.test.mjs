import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {unzipSync,strFromU8} from 'fflate';
import {reviewProvision,sourceHash,keyNames,reviewSourceAssets} from './operational-next.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(){
 const runtime=Buffer.from(keyNames.map((k,i)=>k+'='+String(i+1).padStart(64,'0')).join('\n')+'\n'),vault=Buffer.from('SYNTHETIC ENCRYPTED ENVELOPE ONLY');
 return {receipt:{manifestHash:sourceHash,action:'Provision',status:'CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL',trialStarted:false,signerDesignated:false,flagsChanged:false,serverRestarted:false,
 keysMatched:7,historyRows:31,preservationVerified:true,catalogueOutcome:'ACKNOWLEDGED',gatewaysOutcome:'ACKNOWLEDGED',emailSendOutcome:'ACKNOWLEDGED',emailVerifyOutcome:'ACKNOWLEDGED',
 artifacts:[{name:'runtime.env',sha256:sha(runtime),bytes:runtime.length},{name:'gateway-vault.enc',sha256:sha(vault),bytes:vault.length}]},
 exit:{exited:true,exitCode:0,stderrCharacters:0,automaticRetry:false},binding:{packageHash:sourceHash,projectRef:'gllsiklbvqpxzucvkehw',ownerAclVerified:true},
 events:['encrypted-vault-durable','gateway-transaction-acknowledged','setup-postchecks-passed'].map(stage=>({stage})).concat([{stage:'sql-connection-disposed',ok:true},{stage:'private-session-disposed',ok:true,revoked:true,loggedOut:true},{stage:'private-session-disposed',ok:true,revoked:true,loggedOut:true}]),
 artifacts:{'runtime.env':runtime,'gateway-vault.enc':vault}};
}
test('reuses successful receipt and existing ten runtime variables without exposing values',()=>{
 const f=fixture(),r=reviewProvision(f);assert.equal(r.runtimeVariableCount,10);assert.equal(r.keysMatched,7);assert.equal(r.historyRows,31);
 assert.ok(!JSON.stringify(r).includes(String(1).padStart(64,'0')));
});
for(const [name,mutate]of [
 ['wrong binding',f=>{f.binding.packageHash='f'.repeat(64);}],['failed catalogue',f=>{f.receipt.catalogueOutcome='UNKNOWN';}],
 ['partial keys',f=>{f.receipt.gatewaysOutcome='NOT_ATTEMPTED';}],['trial started',f=>{f.receipt.trialStarted=true;}],
 ['unconfirmed process exit',f=>{f.exit.exited=false;}],['unconfirmed logout',f=>{f.events.pop();}],
 ['runtime tampering',f=>{f.artifacts['runtime.env']=Buffer.from('changed');}],
])test('fails closed: '+name,()=>{const f=fixture();mutate(f);assert.throws(()=>reviewProvision(f));});
test('rejects duplicate secrets even when the runtime file matches its receipt',()=>{
 const f=fixture(),b=Buffer.from(keyNames.map(k=>k+'='+'a'.repeat(64)).join('\n')+'\n');f.artifacts['runtime.env']=b;Object.assign(f.receipt.artifacts[0],{sha256:sha(b),bytes:b.length});assert.throws(()=>reviewProvision(f));
});
test('rejects a browser variable in the staged runtime even if hash-bound',()=>{
 const f=fixture(),b=Buffer.concat([f.artifacts['runtime.env'],Buffer.from('NEXT_PUBLIC_SECRET='+'a'.repeat(64)+'\n')]);f.artifacts['runtime.env']=b;Object.assign(f.receipt.artifacts[0],{sha256:sha(b),bytes:b.length});assert.throws(()=>reviewProvision(f));
});
test('normal signer-grant does not require a trial; old private wrapper did, and is not reused',async()=>{
 const sql=await readFile(new URL('../../supabase/migration-candidates/sql-editor-development-v3/20261125002100_agency_rental_workflows_sql_editor_dev_v3.sql',import.meta.url),'utf8');
 const grant=sql.slice(sql.indexOf(" ELSIF action IN('member-state','member-role','signer-grant')"),sql.indexOf(" ELSIF action='role-save'"));
 assert.ok(grant.includes("'authorized_signer'"));assert.ok(grant.includes("'contracts.sign'"));assert.ok(grant.includes("q.key='owner'"));assert.ok(!/billing_access|billing_admit|trial|subscription/.test(grant));
 const helper=await readFile(new URL('./operational-next.mjs',import.meta.url),'utf8');
 assert.ok(helper.indexOf("'founder-signature-grant'")<helper.indexOf("'authorize-one-technical-trial'"));
 assert.ok(!helper.includes('verifyTotp'));assert.ok(!helper.includes('openPrivateBundle'));
});
test('existing six FR/AR assets retain original hashes, PDF pages, DOCX placeholders and RTL markers',async()=>{
 const r=await reviewSourceAssets();assert.equal(r.files,6);assert.equal(r.reused,true);assert.equal(r.uploaded,false);assert.equal(r.docxConverted,false);
 for(const locale of ['fr','ar']){
  const pdf=await readFile(r.directory+'/template-'+locale+'.pdf');assert.equal((await PDFDocument.load(pdf)).getPageCount(),1);
  const word=unzipSync(await readFile(r.directory+'/template-'+locale+'.docx'));const xml=strFromU8(word['word/document.xml']);
  assert.ok(xml.includes('{{agency.name}}'));if(locale==='ar')assert.ok(xml.includes('<w:bidi/>'));
 }
});
