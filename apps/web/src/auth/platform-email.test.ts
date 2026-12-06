import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CookieMethodsServer } from "@supabase/ssr";
vi.mock("server-only", () => ({}));
import { createPlatformEmailHandler, platformEmailCookie } from "./platform-email-handler";
import { AUTH_PROJECT_URL } from "./config";
import { PlatformEmailFault } from "./platform-email";
import { emailDiagnostic,parseEmailDiagnostic } from "./platform-email-diagnostic";
import { isPlatformEmailOtp,platformEmailOtpLength,platformEmailOtpPattern } from "./platform-email-code";
it("uses one strict eight-digit string contract, preserving leading zeroes without coercion",()=>{
 expect(platformEmailOtpLength).toBe(8);expect(platformEmailOtpPattern).toBe("[0-9]{8}");
 for(const code of ["00000000","01234567","12345678"])expect(isPlatformEmailOtp(code)).toBe(true);
 for(const code of ["", "123456", "1234567", "123456789", "01234567\n", "01234567\r\n", " 01234567", "01234567 ", "٠١٢٣٤٥٦٧", "abcdefgh",12345678,null,undefined])expect(isPlatformEmailOtp(code)).toBe(false);
});
beforeEach(()=>{vi.spyOn(console,"warn").mockImplementation(()=>{});});
afterEach(()=>vi.restoreAllMocks());
const subject="10000000-0000-4000-8000-000000000001",oldSession="20000000-0000-4000-8000-000000000001",newSession="20000000-0000-4000-8000-000000000002",challenge="30000000-0000-4000-8000-000000000001";
const origin="http://localhost:3001",now=1800000000000;
function fixture(){
 let cookies:CookieMethodsServer,verified=false,state="waiting",nonceHash="";
 const user={id:subject,email:"admin@example.invalid",email_confirmed_at:"2026-01-01"};
 const claims={sub:subject,session_id:oldSession,exp:now/1000+3600,iss:AUTH_PROJECT_URL+"/auth/v1",aud:"authenticated",role:"authenticated",aal:"aal1"};
 const auth={signInWithPassword:vi.fn(async()=>({data:{user},error:null as unknown})),
  signInWithOtp:vi.fn(async()=>({data:{user:null,session:null},error:null as unknown})),
  verifyOtp:vi.fn(async()=>{claims.session_id=newSession;await cookies.setAll!([{name:"sb-synthetic-auth-token",value:"synthetic-email-session",options:{path:"/"}}],{});return {data:{user},error:null as unknown};}),
  getUser:vi.fn(async()=>({data:{user},error:null as unknown})),getClaims:vi.fn(async()=>({data:{claims},error:null as unknown})),signOut:vi.fn(async()=>({error:null as unknown})),
 };
 const userRpc=vi.fn(async(name:string)=>({data:name.includes("revoke")?{ok:true}:{verified,platformReady:verified,expiresAt:verified?now+600000:null},error:null}));
 const issuer=vi.fn(async(action:string,input:Record<string,unknown>)=>{
  if(action==="login")return {ok:true,subject};
  if(action==="begin"){state="sending";nonceHash=String(input.browserHash);return {ok:true,expiresAt:now+300000,resendAt:now+60000};}
  if(input.browserHash!==nonceHash)return {ok:false,code:"expired"};
  if(action==="peek")return {ok:true,state,expiresAt:now+300000,resendAt:now+60000};
  if(action==="claim"){if(state!=="waiting")return {ok:false,code:"unknown"};state="verifying";return {ok:true};}
  if(action==="sent"){state="waiting";return {ok:true};}
  if(action==="invalid"){state="waiting";return {ok:true};}
  if(action==="failed"){state="failed";return {ok:true};}
  if(action==="complete"){if(state!=="verifying")return {ok:false,code:"unknown"};verified=true;state="verified";return {ok:true};}
  if(action==="resend"){nonceHash=String(input.nextHash);state="sending";return {ok:true,expiresAt:now+300000,resendAt:now+60000};}
  throw Error("UNEXPECTED_TEST_ACTION");
 });
 const client={auth,rpc:userRpc} as unknown as SupabaseClient;
 const handler=createPlatformEmailHandler({origin:()=>origin,client:c=>{cookies=c;return client;},issuer:()=>issuer,now:()=>now,id:()=>challenge,nonce:()=>"a".repeat(64)});
 const request=(body?:object,cookie="",requestOrigin=origin)=>new NextRequest(`${origin}/fr/auth/security/action`,{method:body?"POST":"GET",headers:{origin:requestOrigin,cookie,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const login=async()=>{const r=await handler(request({action:"login",email:user.email,password:"synthetic-password"}),"fr");return {r,cookie:`${platformEmailCookie}=${r.cookies.get(platformEmailCookie)?.value}`};};
 return {handler,request,login,auth,issuer,user,userRpc,claims,setVerified:(v:boolean)=>{verified=v;}};
}
it("password → official email OTP → real AAL1 session → database-bound proof, no MFA enrollment or privilege grant",async()=>{
 const f=fixture(),{r,cookie}=await f.login();expect(r.status).toBe(200);expect(await r.json()).toMatchObject({status:"code-sent"});
 expect(f.auth.signInWithOtp).toHaveBeenCalledExactlyOnceWith({email:"admin@example.invalid",options:{shouldCreateUser:false}});
 const result=await f.handler(f.request({action:"verify",code:"01234567"},cookie),"fr");expect(result.status).toBe(200);expect(await result.json()).toMatchObject({status:"verified",assurance:"password-email-otp",supabaseAal:"aal1"});
 expect(f.auth.verifyOtp).toHaveBeenCalledExactlyOnceWith({email:"admin@example.invalid",token:"01234567",type:"email"});
 expect(f.claims.aal).toBe("aal1");expect(f.issuer).toHaveBeenCalledWith("complete",expect.objectContaining({session:newSession}));
 expect(result.cookies.get("sb-synthetic-auth-token")?.value).toBe("synthetic-email-session");expect(result.cookies.get(platformEmailCookie)?.value).toBe("");
 const text=await (await f.handler(f.request(),"fr")).text();expect(text).not.toMatch(/admin@example|10000000|20000000|refresh_token/);
});
it("denies accounts outside the explicit Admin allowlist before password authentication or email",async()=>{
 const f=fixture();f.issuer.mockResolvedValueOnce({ok:false,code:"credentials"});expect((await f.login()).r.status).toBe(401);expect(f.auth.signInWithPassword).not.toHaveBeenCalled();expect(f.auth.signInWithOtp).not.toHaveBeenCalled();
});
it("never sends email without successful password identity verification",async()=>{
 const f=fixture();f.auth.signInWithPassword.mockResolvedValueOnce({data:{user:null as never},error:{code:"invalid_credentials",status:400}});expect((await f.login()).r.status).toBe(401);expect(f.auth.signInWithOtp).not.toHaveBeenCalled();
});
it("rejects a password-only session, fake metadata and an email-OTP session without the pending browser challenge",async()=>{
 const f=fixture();Object.assign(f.user,{user_metadata:{email_verified:true,aal:"aal2"}});
 const r=await f.handler(f.request({action:"verify",code:"01234567"}),"fr");expect(r.status).toBe(409);expect(f.auth.verifyOtp).not.toHaveBeenCalled();
 expect(await (await f.handler(f.request(),"fr")).json()).toMatchObject({status:"login"});
});
it.each(["sub","session_id","iss","aud","role","exp"])("rejects invalid initial identity %s",async key=>{
 const f=fixture();Object.assign(f.claims,{[key]:key==="exp"?0:"invalid"});expect((await f.login()).r.status).toBe(401);expect(f.auth.signInWithOtp).not.toHaveBeenCalled();
});
it("rejects identity switch during official verify, never issues a proof or clears security failure",async()=>{
 const f=fixture(),{cookie}=await f.login();f.auth.verifyOtp.mockImplementationOnce(async()=>{f.user.id=newSession;f.claims.sub=newSession;return {data:{user:f.user},error:null};});
 const r=await f.handler(f.request({action:"verify",code:"01234567"},cookie),"fr");expect(r.status).toBe(409);expect(await r.json()).toMatchObject({code:"unknown"});expect(f.issuer.mock.calls.some(([a])=>a==="complete")).toBe(false);
});
it("validates format before consuming an attempt and preserves leading zeroes",async()=>{
 const f=fixture(),{cookie}=await f.login();for(const code of ["","123","123456","1234567","123456789","٠١٢٣٤٥٦٧","０１２３４５６７","abcdefgh"," 01234567","01234567 ","01234567\n",12345678,null]){expect((await f.handler(f.request({action:"verify",code},cookie),"fr")).status).toBe(422);}
 expect(f.auth.verifyOtp).not.toHaveBeenCalled();expect(f.issuer.mock.calls.some(([a])=>a==="claim")).toBe(false);
});
it("honors persistent quotas and cooldowns before sending or verification",async()=>{
 const f=fixture(),{cookie}=await f.login();f.issuer.mockResolvedValueOnce({ok:false,code:"rate-limited"});
 const r=await f.handler(f.request({action:"resend"},cookie),"fr");expect(r.status).toBe(429);expect(f.auth.signInWithOtp).toHaveBeenCalledTimes(1);
});
it("keeps ambiguous remote effects blocked and never automatically replays verify",async()=>{
 const f=fixture(),{cookie}=await f.login();f.auth.verifyOtp.mockRejectedValueOnce(Error("PRIVATE token details"));
 const r=await f.handler(f.request({action:"verify",code:"01234567"},cookie),"fr");expect(r.status).toBe(409);expect(await r.text()).not.toContain("PRIVATE");
 const again=await f.handler(f.request({action:"verify",code:"01234567"},cookie),"fr");expect(again.status).toBe(409);expect(f.auth.verifyOtp).toHaveBeenCalledTimes(1);
});
it("permits explicit correction after an acknowledged invalid code only, without resending an email",async()=>{
 const f=fixture(),{cookie}=await f.login();f.auth.verifyOtp.mockResolvedValueOnce({data:{user:null as never},error:{status:403,code:"otp_expired"}});
 const r=await f.handler(f.request({action:"verify",code:"00000000"},cookie),"fr");expect(r.status).toBe(422);expect(f.issuer).toHaveBeenCalledWith("invalid",expect.anything());expect(f.auth.signInWithOtp).toHaveBeenCalledTimes(1);
});
it("revokes the database receipt before local Auth logout",async()=>{
 const f=fixture();f.setVerified(true);const r=await f.handler(f.request({action:"logout"}),"fr");expect(r.status).toBe(200);expect(f.userRpc).toHaveBeenCalledWith("contratpro_platform_email_revoke");expect(f.auth.signOut).toHaveBeenCalledWith({scope:"local"});
});
it("still clears local Auth after session expiry, without falsely claiming database revocation",async()=>{
 const f=fixture();f.claims.exp=0;f.userRpc.mockResolvedValueOnce({data:null as never,error:{code:"42501"} as never});
 const r=await f.handler(f.request({action:"logout"}),"fr");expect(r.status).toBe(409);expect(await r.json()).toMatchObject({ok:false,code:"unknown"});expect(f.auth.signOut).toHaveBeenCalledWith({scope:"local"});expect(r.cookies.get(platformEmailCookie)?.value).toBe("");expect(f.issuer).not.toHaveBeenCalled();
});
it("rejects CSRF, unexpected operations/fields, unsupported locale and missing server authority",async()=>{
 const f=fixture();expect((await f.handler(f.request({action:"login",email:f.user.email,password:"synthetic"},"","https://foreign.example"),"fr")).status).toBe(403);
 expect((await f.handler(f.request({action:"verify",code:"01234567",subject}),"fr")).status).toBe(422);
 expect((await f.handler(f.request({action:"enroll"}),"fr")).status).toBe(422);
 expect((await f.handler(f.request(),"en")).status).toBe(404);
 const h=createPlatformEmailHandler({origin:()=>origin,client:()=>{throw Error("MUST_NOT_CREATE_AUTH");},issuer:()=>{throw Error("PRIVATE KEY MISSING");},now:()=>now,id:()=>challenge,nonce:()=>"a".repeat(64)});
 const r=await h(f.request({action:"login",email:f.user.email,password:"synthetic"}),"fr");expect(r.status).toBe(503);expect(await r.text()).not.toContain("PRIVATE");
});
it("native pre-hydration form POST is rejected before any issuer, Auth or email operation",async()=>{
 const f=fixture();
 for(const fields of [{email:"admin@example.invalid",password:"synthetic-password"},{otp:"01234567"}]){
  const request=new NextRequest(`${origin}/fr/auth/security/action`,{method:"POST",headers:{origin,"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(fields as Record<string,string>)});
  const response=await f.handler(request,"fr");expect(response.status).toBe(422);expect(await response.json()).toMatchObject({ok:false,code:"invalid-request",stage:"request"});
 }
 expect(f.issuer).not.toHaveBeenCalled();expect(f.auth.signInWithPassword).not.toHaveBeenCalled();expect(f.auth.signInWithOtp).not.toHaveBeenCalled();expect(f.auth.verifyOtp).not.toHaveBeenCalled();expect(f.auth.getUser).not.toHaveBeenCalled();expect(f.userRpc).not.toHaveBeenCalled();
});
it("distinguishes an issuer credential refusal before any password login or email attempt",async()=>{
 const f=fixture();f.issuer.mockRejectedValueOnce(new PlatformEmailFault("unavailable",503,emailDiagnostic("issuer-login",{httpStatus:401,code:"PGRST301"})));
 const r=(await f.login()).r;expect(r.status).toBe(503);expect(await r.json()).toMatchObject({code:"unavailable",stage:"password",diagnostic:{operation:"issuer-login",httpStatus:401,code:"PGRST301"}});
 expect(f.auth.signInWithPassword).not.toHaveBeenCalled();expect(f.auth.signInWithOtp).not.toHaveBeenCalled();
 const event=vi.mocked(console.warn).mock.calls.at(-1)!;expect(event).toHaveLength(1);expect(typeof event[0]).toBe("string");
 expect(JSON.parse(String(event[0]).replace("[contratpro-platform-email] ",""))).toMatchObject({method:"POST",stage:"password",result:"unavailable",operation:"issuer-login",httpStatus:401,code:"PGRST301"});
});
it.each([401,429,503])("an Auth transport/API refusal HTTP%s is not mislabeled as an incorrect password",async status=>{
 const f=fixture();f.auth.signInWithPassword.mockResolvedValueOnce({data:{user:null as never},error:{status,name:"AuthApiError"}});
 const r=(await f.login()).r;expect(r.status).toBe(status===429?429:503);expect(await r.json()).toMatchObject({code:status===429?"rate-limited":"unavailable",diagnostic:{operation:"auth-password",httpStatus:status}});expect(f.auth.signInWithOtp).not.toHaveBeenCalled();
});
it("preserves a known send failure on state refresh instead of misclassifying it as ambiguous",async()=>{
 const f=fixture();f.auth.signInWithOtp.mockResolvedValueOnce({data:{user:null,session:null},error:{status:403,code:"email_address_not_authorized",message:"PRIVATE"}});
 const {r,cookie}=await f.login();expect(await r.json()).toMatchObject({code:"unavailable",diagnostic:{operation:"auth-send",httpStatus:403,code:"email_address_not_authorized"}});
 const state=await f.handler(f.request(undefined,cookie),"fr");expect(state.status).toBe(503);expect(await state.json()).toMatchObject({code:"unavailable",diagnostic:{operation:"challenge-state",state:"failed"}});
 expect(f.auth.signInWithOtp).toHaveBeenCalledTimes(1);expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain("PRIVATE");
});
it("keeps genuinely uncertain sends blocked on every state refresh and never sends again",async()=>{
 const f=fixture();f.auth.signInWithOtp.mockRejectedValueOnce(Error("PRIVATE provider response"));const {r,cookie}=await f.login();expect(r.status).toBe(409);
 for(let i=0;i<2;i++)expect(await(await f.handler(f.request(undefined,cookie),"fr")).json()).toMatchObject({code:"unknown",diagnostic:{operation:"challenge-state",state:"sending"}});
 expect(f.auth.signInWithOtp).toHaveBeenCalledTimes(1);expect(f.auth.verifyOtp).not.toHaveBeenCalled();
});
it("a transient user validation failure is unavailable, not a missing session, and preserves cookies",async()=>{
 const f=fixture(),{cookie}=await f.login();f.auth.getUser.mockResolvedValueOnce({data:{user:f.user},error:{status:503,code:"unexpected_failure",name:"AuthApiError"}});
 const r=await f.handler(f.request(undefined,cookie),"fr");expect(r.status).toBe(503);expect(await r.json()).toMatchObject({code:"unavailable",diagnostic:{operation:"auth-user",httpStatus:503,code:"unexpected_failure"}});expect(r.cookies.get(platformEmailCookie)).toBeUndefined();expect(f.auth.signInWithOtp).toHaveBeenCalledTimes(1);
});
it("missing/invalid pending cookies never initiate SMTP or silently create a challenge",async()=>{
 const f=fixture();for(const cookie of ["",`${platformEmailCookie}=malformed-private-cookie`])expect(await(await f.handler(f.request(undefined,cookie),"fr")).json()).toMatchObject({status:"login"});
 expect(f.issuer).not.toHaveBeenCalled();expect(f.auth.signInWithOtp).not.toHaveBeenCalled();
});
it("diagnostic filtering never returns provider messages, addresses, keys, tokens or arbitrary fields",()=>{
 expect(parseEmailDiagnostic({operation:"issuer-peek",httpStatus:401,code:"PGRST301",message:"PRIVATE",key:"sb_secret_private",email:"admin@example.invalid"})).toEqual({operation:"issuer-peek",httpStatus:401,code:"PGRST301"});
 expect(parseEmailDiagnostic({operation:"issuer-peek",httpStatus:"PRIVATE",code:"sb_secret_private",state:"PRIVATE"})).toEqual({operation:"issuer-peek",code:"unclassified"});
 expect(parseEmailDiagnostic({operation:"admin@example.invalid"})).toBeNull();
});
