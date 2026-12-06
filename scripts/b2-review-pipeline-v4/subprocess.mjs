import assert from 'node:assert/strict';import {resolve} from 'node:path';import {fresh,sha} from '../b2-private-review-recovery-v2/core.mjs';import {boundedRead} from '../d1-readonly-session.mjs';
export const fail=code=>Object.assign(Error(code),{code});
export function restoreArgs(kind,archive,list){
 const common=['--file=-'];
 if(kind==='schema')return ['--schema-only',...common,archive];
 if(kind==='sequences'){assert(list);return ['--use-list',list,...common,archive];}
 if(kind==='journal')return ['--data-only','--schema=migration_control','--table=journal','--strict-names',...common,archive];
 throw fail('UNREVIEWED_EXTRACTION_OPERATION');
}
export async function extract(exe,args,path,name,{transport=boundedRead}={}){
 // Text generation only: no connection/restore switches or inherited credentials.
 if(!args.includes('--file=-')||args.some(a=>/^--(?:dbname|host|port|username)(?:=|$)|^-[dhpU]$/.test(a)))throw fail('OFFLINE_ARGUMENT_BINDING_REJECTED');
 await fresh(resolve(path,name+'.started.json'),{status:'STARTED_NO_RETRY',budgetMs:30000,maxBytes:4194304});
 const r=await transport(exe,args,{SystemRoot:process.env.SystemRoot??'C:/Windows'},{budgetMs:30000,maxBytes:4194304});
 await fresh(resolve(path,name+'.stdout'),r.stdout);await fresh(resolve(path,name+'.stderr'),r.stderr);
 await fresh(resolve(path,name+'.json'),{status:r.status,pid:r.pid,exitCode:r.exitCode,terminationConfirmed:r.terminationConfirmed,signal:r.signal??null,stdoutSha256:sha(r.stdout),stderrSha256:sha(r.stderr),budgetMs:30000,maxBytes:4194304,arguments:args});
 if(!r.terminationConfirmed)throw fail('EXTRACTION_TERMINATION_UNCONFIRMED');
 if(r.status==='DEADLINE_EXCEEDED')throw fail('EXTRACTION_DEADLINE_EXCEEDED');
 if(r.status==='OUTPUT_LIMIT_EXCEEDED')throw fail('EXTRACTION_OUTPUT_LIMIT_EXCEEDED');
 if(r.status!=='CAPTURED'||r.exitCode!==0||r.stderr.length)throw fail('EXTRACTION_PROCESS_REJECTED');
 try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(r.stdout);}catch{throw fail('EXTRACTION_OUTPUT_NOT_UTF8');}
}
