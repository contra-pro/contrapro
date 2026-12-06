import { generateKeyPairSync,sign } from "node:crypto";
import { expect,it,vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("server-only",()=>({}));
import { serverAuthClient } from "./server";
import { createPlatformEmailHandler } from "./platform-email-handler";
import { AUTH_PROJECT_URL } from "./config";
import { platformIssuerKey,platformEmailIssuer } from "./platform-email";
it("real SDK password/token → OTP send/verify → fresh real AAL1 JWT, SSR cookies and independent proof readback; no MFA APIs",async()=>{
 vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL",AUTH_PROJECT_URL);vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY","sb_publishable_synthetic");
 const{privateKey,publicKey}=generateKeyPairSync("rsa",{modulusLength:2048});
 const sub="10000000-0000-4000-8000-000000000001",sid="20000000-0000-4000-8000-000000000001",next="20000000-0000-4000-8000-000000000002",challenge="30000000-0000-4000-8000-000000000001";
 let active=sid,proof=false,claimed=false;const exp=Math.floor(Date.now()/1000)+3600;
 const user=()=>({id:sub,email:"admin@example.invalid",email_confirmed_at:"2026-01-01",aud:"authenticated",role:"authenticated",factors:[{id:challenge,factor_type:"totp",status:"unverified"}]});
 const jwt=()=>{const v=[Buffer.from(JSON.stringify({alg:"RS256",kid:"offline-email-policy",typ:"JWT"})).toString("base64url"),Buffer.from(JSON.stringify({sub,session_id:active,exp,iat:exp-3600,iss:AUTH_PROJECT_URL+"/auth/v1",aud:"authenticated",role:"authenticated",aal:"aal1",amr:[{method:active===sid?"password":"otp",timestamp:exp-3600}]})).toString("base64url")].join(".");return v+"."+sign("RSA-SHA256",Buffer.from(v),privateKey).toString("base64url");};
 const session=()=>({access_token:jwt(),refresh_token:"synthetic-refresh-only",token_type:"bearer",expires_at:exp,expires_in:3600,user:user()});
 const calls:string[]=[];const transport:typeof fetch=async(input,init)=>{
  const u=new URL(typeof input==="string"?input:input instanceof URL?input.href:input.url);expect(u.origin).toBe(AUTH_PROJECT_URL);calls.push(u.pathname);
  const json=(v:unknown)=>new Response(JSON.stringify(v),{status:200,headers:{"Content-Type":"application/json"}});
  if(u.pathname==="/auth/v1/token"){expect(u.searchParams.get("grant_type")).toBe("password");return json(session());}
  if(u.pathname==="/auth/v1/user")return json(user());
  if(u.pathname==="/auth/v1/.well-known/jwks.json")return json({keys:[{...publicKey.export({format:"jwk"}),kid:"offline-email-policy",alg:"RS256",use:"sig"}]});
  if(u.pathname==="/auth/v1/otp"){expect(JSON.parse(String(init?.body))).toMatchObject({email:"admin@example.invalid",create_user:false});return json({});}
  if(u.pathname==="/auth/v1/verify"){expect(JSON.parse(String(init?.body))).toMatchObject({email:"admin@example.invalid",token:"01234567",type:"email"});active=next;return json(session());}
  if(u.pathname==="/rest/v1/rpc/contratpro_platform_email_status")return json({verified:proof,platformReady:proof,expiresAt:Date.now()+600000});
  throw Error("UNEXPECTED_OFFLINE_EMAIL_API");
 };
 const issuer=async(action:string,p:Record<string,unknown>)=>{
  if(action==="login")return{ok:true,subject:sub};
  if(action==="begin"||action==="sent")return{ok:true,expiresAt:Date.now()+300000,resendAt:Date.now()+60000};
  if(action==="claim"){expect(p.session).toBe(sid);claimed=true;return{ok:true};}
  if(action==="complete"){expect(claimed).toBe(true);expect(p.session).toBe(next);proof=true;return{ok:true};}
  throw Error("UNEXPECTED_OFFLINE_ISSUER");
 };
 const h=createPlatformEmailHandler({origin:()=>"http://localhost:3001",client:c=>serverAuthClient(c,transport),issuer:()=>issuer,now:Date.now,id:()=>challenge,nonce:()=>"a".repeat(64)});
 const jar=new Map<string,string>();const request=(body?:object)=>new NextRequest("http://localhost:3001/fr/auth/security/action",{method:body?"POST":"GET",headers:{origin:"http://localhost:3001",cookie:[...jar].map(([k,v])=>k+"="+v).join("; "),...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 try{
  const login=await h(request({action:"login",email:"admin@example.invalid",password:"synthetic-password"}),"fr");expect(login.status).toBe(200);for(const c of login.cookies.getAll())if(c.value)jar.set(c.name,c.value);else jar.delete(c.name);
  const verified=await h(request({action:"verify",code:"01234567"}),"fr");expect(verified.status).toBe(200);expect(await verified.json()).toMatchObject({status:"verified",supabaseAal:"aal1",assurance:"password-email-otp"});for(const c of verified.cookies.getAll())if(c.value)jar.set(c.name,c.value);else jar.delete(c.name);
  expect(await(await h(request(),"ar")).json()).toMatchObject({status:"verified",supabaseAal:"aal1"});
  expect(calls.filter(p=>p==="/auth/v1/otp")).toHaveLength(1);expect(calls.filter(p=>p==="/auth/v1/verify")).toHaveLength(1);expect(calls.some(p=>p.includes("factors")||p.includes("admin"))).toBe(false);
 }finally{vi.unstubAllEnvs();}
});
it("private issuer key classification rejects public/foreign keys and performs only fixed backend RPCs",async()=>{
 vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL",AUTH_PROJECT_URL);vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY","sb_publishable_synthetic");
 try{
  for(const key of ["sb_publishable_wrong",`x.${Buffer.from(JSON.stringify({role:"anon",ref:"gllsiklbvqpxzucvkehw"})).toString('base64url')}.x`,`x.${Buffer.from(JSON.stringify({role:"service_role",ref:"foreign"})).toString('base64url')}.x`]){vi.stubEnv("CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY",key);expect(()=>platformIssuerKey()).toThrow("unavailable");}
  vi.stubEnv("CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY","sb_secret_synthetic_private_test");
  const fetch=vi.spyOn(globalThis,"fetch").mockImplementation(async(input,init)=>{expect(String(input)).toBe(AUTH_PROJECT_URL+"/rest/v1/rpc/contratpro_platform_email_login");expect(new Headers(init?.headers).get("apikey")).toBe("sb_secret_synthetic_private_test");return new Response(JSON.stringify({ok:false,code:"credentials"}),{status:200,headers:{"Content-Type":"application/json"}});});
  const command=platformEmailIssuer();expect(await command("login",{emailHash:"a".repeat(64)})).toMatchObject({ok:false});expect(fetch).toHaveBeenCalledTimes(1);fetch.mockRestore();
 }finally{vi.unstubAllEnvs();}
});
it("real SDK preserves sanitized HTTP/SQL diagnostics and distinguishes selector reads from ambiguous commands",async()=>{
 vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL",AUTH_PROJECT_URL);vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY","sb_publishable_synthetic");vi.stubEnv("CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY","sb_secret_synthetic_private_test");
 const mocked=vi.spyOn(globalThis,"fetch").mockImplementation(async()=>new Response(JSON.stringify({code:"PGRST301",message:"PRIVATE email@example.invalid token sb_secret_sensitive",details:"PRIVATE"}),{status:401,headers:{"Content-Type":"application/json"}}));
 try{const issuer=platformEmailIssuer();
  for(const action of ["login","peek","complete"]){
   try{await issuer(action,{emailHash:"a".repeat(64)});throw Error("EXPECTED_REFUSAL");}catch(e){expect(e).toMatchObject({code:action==="complete"?"unknown":"unavailable",diagnostic:{operation:`issuer-${action}`,httpStatus:401,code:"PGRST301"}});expect(JSON.stringify(e)).not.toMatch(/PRIVATE|example.invalid|sb_secret/);}
  }
  expect(mocked).toHaveBeenCalledTimes(3);
 }finally{mocked.mockRestore();vi.unstubAllEnvs();}
});
