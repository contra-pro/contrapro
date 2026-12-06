import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {fixture,guard,subprocess,writeWorkerFixture,syntheticEnvironment} from './stage-e2-managed-env-test-support.mjs';
test('real Next worker inherits managed preload; actual tsc showConfig stdout remains JSON only',{timeout:60000},async()=>{
 const dir=await fixture(),parent=await writeWorkerFixture(dir);
 const r=await subprocess(['--require',guard,'--require',resolve(dir,'scripts/stage-e2-managed-env.cjs'),parent],{timeoutMs:50000});
 assert.equal(r.code,0);assert.equal(r.exceeded,false);
 const line=r.stdout.split(/\r?\n/).find(v=>v.startsWith('{"result":'));
 assert.ok(line,'Worker result captured');const {result}=JSON.parse(line);
 await writeFile(resolve(dir,'subprocess-result.json'),JSON.stringify({result,childExitCode:r.code,parentStdoutDiagnostic:r.stdout.includes('E2_MANAGED_ENV_VERIFIED'),limitExceeded:r.exceeded},null,2)+'\n',{flag:'wx'});
 assert.equal(result.offlineGuard,true);assert.equal(result.exitCode,0);
 assert.equal(result.jsonOnly,true);assert.equal(result.stdoutDiagnostic,false);
 assert.equal(result.stderrDiagnostic,true);assert.equal(result.frameworkAccepted,true);
 assert.equal(r.stdout.trim(),line,'Parent/worker diagnostics must not contaminate stdout either');
});
test('real direct child keeps stdout payload pure and leaves existing runtime options untouched',async()=>{
 const dir=await fixture(),probe=resolve(dir,'probe.cjs'),env=syntheticEnvironment();
 await writeFile(probe,`process.stdout.write(JSON.stringify({payload:true,nodeOptionsUnchanged:process.env.NODE_OPTIONS===${JSON.stringify(env.NODE_OPTIONS)}})+'\\n');\n`,{flag:'wx'});
 const r=await subprocess(['--require',guard,'--require',resolve(dir,'scripts/stage-e2-managed-env.cjs'),probe],{env});
 assert.equal(r.code,0);assert.deepEqual(JSON.parse(r.stdout),{payload:true,nodeOptionsUnchanged:true});
 assert.equal(r.stderr.split(/\r?\n/).filter(line=>line.includes('E2_MANAGED_ENV_VERIFIED')).length,1);
});
test('real child refuses invalid existing configuration before its entrypoint and without stdout',async()=>{
 const dir=await fixture(),probe=resolve(dir,'probe.cjs');
 await writeFile(probe,"process.stdout.write('ENTRYPOINT_MUST_NOT_RUN');\n",{flag:'wx'});
 // The offline guard validates the fixture first; the entrypoint then changes no environment.
 const gate=resolve(dir,'invalid.cjs');
 await writeFile(gate,`process.env.CONTRATPRO_CLIENTS_VERIFIED='false';require(${JSON.stringify(resolve(dir,'scripts/stage-e2-managed-env.cjs'))});require(${JSON.stringify(probe)});\n`,{flag:'wx'});
 const r=await subprocess(['--require',guard,gate]);
 assert.notEqual(r.code,0);assert.equal(r.stdout,'');assert.match(r.stderr,/E2_EXISTING_CLIENTS_FLAG_NOT_ENABLED_NO_AUTOMATIC_CHANGE/);assert.ok(!r.stderr.includes('ENTRYPOINT_MUST_NOT_RUN'));
});
test('additive offline guard blocks external sockets and dotenv reads in actual child processes',async()=>{
 const dir=await fixture(),probe=resolve(dir,'guard-probe.cjs'),dotenv=resolve(dir,'apps/web/.env.synthetic'),sentinel=resolve(dir,'no-native-network.cjs');
 // Even a broken test guard must not reach DNS/native I/O during this negative test.
 await writeFile(sentinel,"require('node:net').Socket.prototype.connect=function(){throw Error('UNEXPECTED_NATIVE_SOCKET_CALL');};\n",{flag:'wx'});
 await writeFile(dotenv,'SYNTHETIC_ONLY=not-a-secret\n',{flag:'wx'});
 await writeFile(probe,`let fileBlocked=false,networkBlocked=false;
try{require('node:fs').readFileSync(${JSON.stringify(dotenv)});}catch(e){fileBlocked=e.message==='Real environment files excluded from E2 preload verification';}
try{require('node:net').connect(443,'outside.example.invalid');}catch(e){networkBlocked=e.message==='External network excluded from E2 preload verification';}
process.stdout.write(JSON.stringify({fileBlocked,networkBlocked})+'\\n');\n`,{flag:'wx'});
 const r=await subprocess(['--require',sentinel,'--require',guard,'--require',resolve(dir,'scripts/stage-e2-managed-env.cjs'),probe]);
 assert.equal(r.code,0);assert.deepEqual(JSON.parse(r.stdout),{fileBlocked:true,networkBlocked:true});
});
