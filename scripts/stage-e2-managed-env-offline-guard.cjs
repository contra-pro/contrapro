// Additive synthetic-test guard only. Never imported by the managed runtime preload.
// Existing ui-review isolation and any enforced runtime preloads remain unchanged.
const fs = require('node:fs');
const path = require('node:path');
const blocked = value => typeof value === 'string' && /^\.env(?:\.|$)/.test(path.basename(value));
for (const name of ['readFileSync', 'statSync']) {
  const original = fs[name];
  fs[name] = function(file, ...args) {
    if (blocked(file)) throw Object.assign(new Error('Real environment files excluded from E2 preload verification'), {code:'ENOENT'});
    return original.call(this,file,...args);
  };
}
for (const name of ['readFile', 'stat']) {
  const original = fs.promises[name];
  fs.promises[name] = async function(file,...args) {
    if (blocked(file)) throw Object.assign(new Error('Real environment files excluded from E2 preload verification'), {code:'ENOENT'});
    return original.call(this,file,...args);
  };
}
const net = require('node:net');
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function(...args) {
  const normalized=Array.isArray(args[0])?args[0]:args;
  const option=normalized[0],host=typeof option==='object'?option.host:typeof normalized[1]==='string'?normalized[1]:undefined;
  if (host && !['127.0.0.1','localhost','::1'].includes(host)) throw new Error('External network excluded from E2 preload verification');
  return connect.apply(this,args);
};
const expected={NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:'https://gllsiklbvqpxzucvkehw.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_e2_preload_build',CONTRATPRO_APP_ORIGIN:'http://localhost:3000',CONTRATPRO_CLIENTS_VERIFIED:'true',CONTRATPRO_E1_SESSION_DIAGNOSTICS:'0',HOSTNAME:'127.0.0.1',PORT:'3000'};
for(const [key,value]of Object.entries(expected))if(process.env[key]!==value)throw new Error('E2_SYNTHETIC_ENV_BINDING_MISMATCH');
const allowed=new Set(Object.keys(expected));
for(const key of Object.keys(process.env))if(/^(CONTRATPRO_|SUPABASE_|NEXT_PUBLIC_SUPABASE_|RESEND_|GOOGLE_|STRIPE_)/.test(key)&&!allowed.has(key))throw new Error('E2_NON_SYNTHETIC_ENV_REJECTED');
Object.defineProperty(globalThis,Symbol.for('contratpro.e2.preload-offline-verification'),{value:true,writable:false,configurable:false});
