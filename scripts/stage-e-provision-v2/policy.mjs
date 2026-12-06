import assert from 'node:assert/strict';
export const actions=['Check','Prepare','Assess','EnrollAdminTotp','BootstrapAdmin','Run'];
export const tokens={Assess:'E2-ASSESS-REAL-AUTHORITY-READONLY',EnrollAdminTotp:'E2-ENROLL-TOTP-INDEPENDENT-EXISTING-ACCOUNT',BootstrapAdmin:'E2-BOOTSTRAP-ONE-INDEPENDENT-AAL2-ADMIN',Run:'E2-PROVISION-TEST-AGENCY-KEYS-PLAN-SIGNER'};
export function runtimeConflict(env){
 for(const [name,options]of Object.entries(env)){if(name.toUpperCase()==='NODE_OPTIONS'&&options!==undefined&&!/^[ \t\r\n]*$/.test(options)&&options!=='--dns-result-order=ipv4first')return 'NODE_OPTIONS';}
 return Object.keys(env).find(k=>/^(?:PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|DATABASE_URL$|NODE_DEBUG$|NODE_TLS_REJECT_UNAUTHORIZED$|SSLKEYLOGFILE$|NODE_EXTRA_CA_CERTS$|NODE_PG_FORCE_NATIVE$|NODE_USE_ENV_PROXY$|HTTPS?_PROXY$|ALL_PROXY$|SSL_CERT_FILE$|SSL_CERT_DIR$|OPENSSL_CONF$|CP_BACKUP_PASSPHRASE$|B2_)/i.test(k))??null;
}
export function assertPublicConfig(config,bindings){
 assert.equal(config.NEXT_PUBLIC_SUPABASE_URL,bindings.projectUrl);const key=config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;assert.ok(typeof key==='string'&&key.length<8192);
 if(!key.startsWith('sb_publishable_')){const pieces=key.split('.');assert.equal(pieces.length,3);const value=JSON.parse(Buffer.from(pieces[1],'base64url').toString('utf8'));assert.equal(value.role,'anon');}
 return {url:bindings.projectUrl,key};
}
export function assertClaims(claims,user,bindings,requireAal2=false){
 assert.equal(claims.sub,user.id);assert.match(user.id,/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i);assert.equal(claims.iss,bindings.projectUrl+'/auth/v1');
 assert.ok(claims.aud==='authenticated'||Array.isArray(claims.aud)&&claims.aud.includes('authenticated'));
 assert.equal(claims.role,'authenticated');
 assert.ok(typeof claims.exp==='number'&&claims.exp>Date.now()/1000+120);if(requireAal2)assert.equal(claims.aal,'aal2');return user.id;
}
export function boundedFetch(bindings,fetchImpl=fetch){let requests=0;return async(input,init)=>{
 const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
 const auth=u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='password'
  ||u.pathname==='/auth/v1/user'||u.pathname==='/auth/v1/logout'&&u.searchParams.get('scope')==='local'
  ||u.pathname==='/auth/v1/.well-known/jwks.json'
  ||/^\/auth\/v1\/factors(?:\/[a-f0-9-]{36}\/(?:challenge|verify))?$/.test(u.pathname);
 const rpc=/^\/rest\/v1\/rpc\/(contratpro_billing_platform|contratpro_billing_agency|contratpro_a1)$/.test(u.pathname);
 if(u.origin!==bindings.projectUrl||u.username||u.password||!auth&&!rpc||++requests>bindings.maxSupabaseRequests)throw Error('E_ENDPOINT_OR_REQUEST_BUDGET');
 const signal=init?.signal?AbortSignal.any([init.signal,AbortSignal.timeout(bindings.requestTimeoutMs)]):AbortSignal.timeout(bindings.requestTimeoutMs);
 return fetchImpl(input,{...init,signal,redirect:'error'});
};}
export function safeCode(error){return typeof error?.code==='string'&&/^[A-Z0-9]{5}$/.test(error.code)?error.code:'LOCAL_GUARD';}
