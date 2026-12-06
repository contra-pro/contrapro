// B2 V2 only. Never mutate/filter the actual runtime or delegate a sanitized
// environment to the historical guards. Historical D1/B2 guards stay unchanged.
import assert from 'node:assert/strict';
export const exactDnsOption='--dns-result-order=ipv4first';
export function nodeOptionsPermitted(value){return typeof value==='string'&&(/^\p{White_Space}*$/u.test(value)||value===exactDnsOption);}
export function validateRuntimeEntries(entries,argv=[],{allow=[]}={}){
 assert(Array.isArray(argv)&&argv.length===0,'B2 accepts no extra Node runtime arguments');
 assert(Array.isArray(allow)&&allow.every(n=>n==='B2_BOOTSTRAP_PASSWORD'),'Unapproved runtime exception');
 const names=new Set();for(const {name,value} of entries){assert(typeof name==='string');const key=name.toUpperCase();assert(!names.has(key),'Ambiguous runtime variable');names.add(key);
  if(key==='NODE_OPTIONS'){assert(nodeOptionsPermitted(value),'Unapproved NODE_OPTIONS; never clear or override');continue;}
  assert(!['NODE_DEBUG','NODE_TLS_REJECT_UNAUTHORIZED','SSLKEYLOGFILE'].includes(key),'Unapproved instrumentation/TLS/logging runtime');
  if(/^PG/.test(key)||/^(DATABASE_URL|SUPABASE_|NEXT_PUBLIC_SUPABASE_|B2_|NODE_PG_FORCE_NATIVE$)/.test(key))assert(allow.includes(key),'Conflicting credential/runtime environment');
 }
}
export function runtimeGuard(env=process.env,argv=process.execArgv,options={}){return validateRuntimeEntries(Object.entries(env).map(([name,value])=>({name,value})),argv,options);}
