import "server-only";
import { matchesAppOrigin } from "./request-origin";
import { createHash,randomBytes,randomUUID } from "node:crypto";
import { NextRequest,NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CookieMethodsServer,CookieOptions } from "@supabase/ssr";
import { appOrigin } from "./config";
import { serverAuthClient } from "./server";
import { isLocale } from "../i18n/locales";
import { mfaUuid } from "./mfa";
import { emailDiagnostic,parseEmailDiagnostic,type EmailDiagnostic } from "./platform-email-diagnostic";
import { isPlatformEmailOtp } from "./platform-email-code";
import { commandResult,platformEmailIssuer,platformEmailStatus,platformIdentity,platformPending,readPlatformEmailState,platformEmailCookie,PlatformEmailFault,type EmailCommand } from "./platform-email";
export {platformEmailCookie} from "./platform-email";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
type Input={action:"login";email:string;password:string}|{action:"verify";code:string}|{action:"resend"}|{action:"logout"};
async function input(request:NextRequest):Promise<Input>{
 if(request.headers.get("content-type")?.split(";")[0]!=="application/json")throw new PlatformEmailFault("invalid-request",422);
 const reader=request.body?.getReader();if(!reader)throw new PlatformEmailFault("invalid-request",422);
 const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const p=await reader.read();if(p.done)break;size+=p.value.length;if(size>2048){await reader.cancel();throw Error();}chunks.push(p.value);}
  const v=JSON.parse(new TextDecoder("utf8",{fatal:true}).decode(Buffer.concat(chunks)));
  if(v?.action==="login"&&Object.keys(v).length===3&&typeof v.email==="string"&&v.email.length<=320&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())&&typeof v.password==="string"&&v.password.length>0&&v.password.length<=128)return {...v,email:v.email.trim().toLowerCase()};
  if(v?.action==="verify"&&Object.keys(v).length===2&&isPlatformEmailOtp(v.code))return v;
  if(["resend","logout"].includes(v?.action)&&Object.keys(v).length===1)return v;
  throw Error();
 }catch{throw new PlatformEmailFault("invalid-request",422);}finally{reader.releaseLock();}
}
type Dependencies={origin:()=>string;client:(c:CookieMethodsServer)=>SupabaseClient;issuer:()=>EmailCommand;now:()=>number;id:()=>string;nonce:()=>string};
export function createPlatformEmailHandler(d:Dependencies){
 return async(request:NextRequest,locale:string)=>{
  const pending=new Map<string,{value:string;options?:CookieOptions}>();let secure=true,stage="request";
  const finish=(data:object,status=200)=>{const r=NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});for(const[n,c]of pending)r.cookies.set(n,c.value,c.options??{});if(status===429)r.headers.set("Retry-After","60");return r;};
  const cookie=(value:string)=>pending.set(platformEmailCookie,{value,options:{path:"/",httpOnly:true,secure,sameSite:"strict",maxAge:value?300:0}});
  try{
   if(!isLocale(locale))return finish({ok:false,code:"invalid-request",stage},404);
   const origin=appOrigin(d.origin());secure=origin.startsWith("https:");
   if(!matchesAppOrigin(request, origin)||request.nextUrl.search||!["GET","POST"].includes(request.method)||(request.method==="POST"&&request.headers.get("origin")!==origin)||request.headers.get("sec-fetch-site")==="cross-site")return finish({ok:false,code:"invalid-request",stage},403);
   const v=request.method==="POST"?await input(request):null;
   stage="configuration";const issuer=v&&v.action!=="logout"?d.issuer():null;
   const client=d.client({getAll:()=>request.cookies.getAll(),setAll:values=>{for(const c of values){request.cookies.set(c.name,c.value);pending.set(c.name,c);}}});
   const raw=request.cookies.get(platformEmailCookie)?.value??"",bound=platformPending(raw);
   if(!v){stage="state";const state=await readPlatformEmailState(client,d.issuer,raw,d.now());if(state.status!=="code-sent")cookie("");return finish(state);}
   let identity:Awaited<ReturnType<typeof platformIdentity>>;
   if(v?.action==="login"){
    stage="password";const selected=commandResult(await issuer!("login",{emailHash:hash(v.email)}),emailDiagnostic("issuer-login"));
    if(!mfaUuid(selected.subject))throw new PlatformEmailFault("credentials",401);
    const login=await client.auth.signInWithPassword({email:v.email,password:v.password});
    if(login.error||!login.data.user){
     const rate=login.error?.status===429,credentials=["invalid_credentials","email_not_confirmed","user_banned"].includes(login.error?.code??"");
     throw new PlatformEmailFault(rate?"rate-limited":credentials?"credentials":"unavailable",rate?429:credentials?401:503,emailDiagnostic("auth-password",{httpStatus:login.error?.status,code:login.error?.code??"invalid_response"}));
    }
    identity=await platformIdentity(client,d.now());if(identity.subject!==selected.subject||identity.email!==v.email||login.data.user.id!==identity.subject)throw new PlatformEmailFault("credentials",401);
    const challenge=d.id(),secret=d.nonce();if(!mfaUuid(challenge)||!/^[a-f0-9]{64}$/.test(secret))throw new PlatformEmailFault("unavailable",503);
    const scope={subject:identity.subject,session:identity.session,challenge,browserHash:hash(secret)};
    stage="prepare";const begun=commandResult(await issuer!("begin",scope),emailDiagnostic("issuer-begin"));cookie(challenge+"."+secret);
    stage="send";const sent=await client.auth.signInWithOtp({email:identity.email,options:{shouldCreateUser:false}});
    if(sent.error){const diagnostic=emailDiagnostic("auth-send",{httpStatus:sent.error.status,code:sent.error.code});if(sent.error.status&&sent.error.status<500){commandResult(await issuer!("failed",scope),emailDiagnostic("issuer-failed"));throw new PlatformEmailFault(sent.error.status===429?"rate-limited":"unavailable",sent.error.status===429?429:503,diagnostic);}throw new PlatformEmailFault("unknown",409,diagnostic);}
    commandResult(await issuer!("sent",scope),emailDiagnostic("issuer-sent"));return finish({ok:true,status:"code-sent",expiresAt:begun.expiresAt,resendAt:begun.resendAt});
   }
   if(v?.action==="logout"){
    stage="revoke";let revokeOk=false;try{const revoked=await client.rpc("contratpro_platform_email_revoke");revokeOk=!revoked.error&&revoked.data?.ok===true;}catch{/* Logout still clears local Auth; never claim confirmed revocation. */}
    cookie("");const out=await client.auth.signOut({scope:"local"});if(!revokeOk||out.error)throw new PlatformEmailFault("unknown",409);return finish({ok:true,status:"login"});
   }
   stage="identity";identity=await platformIdentity(client,d.now());
   if(!bound)throw new PlatformEmailFault("expired",409);
   const scope={subject:identity.subject,session:identity.session,challenge:bound.id,browserHash:hash(bound.nonce)};
   if(v.action==="resend"){
    stage="resend";const next=d.nonce();if(!/^[a-f0-9]{64}$/.test(next))throw new PlatformEmailFault("unavailable",503);
    const p=commandResult(await issuer!("resend",{...scope,nextHash:hash(next)}),emailDiagnostic("issuer-resend"));cookie(bound.id+"."+next);
    const nextScope={...scope,browserHash:hash(next)};
    const r=await client.auth.signInWithOtp({email:identity.email,options:{shouldCreateUser:false}});
    if(r.error){const diagnostic=emailDiagnostic("auth-send",{httpStatus:r.error.status,code:r.error.code});if(r.error.status&&r.error.status<500){commandResult(await issuer!("failed",nextScope),emailDiagnostic("issuer-failed"));throw new PlatformEmailFault(r.error.status===429?"rate-limited":"unavailable",r.error.status===429?429:503,diagnostic);}throw new PlatformEmailFault("unknown",409,diagnostic);}
    commandResult(await issuer!("sent",nextScope),emailDiagnostic("issuer-sent"));return finish({ok:true,status:"code-sent",expiresAt:p.expiresAt,resendAt:p.resendAt});
   }
   stage="verify";commandResult(await issuer!("claim",scope),emailDiagnostic("issuer-claim"));
   const result=await client.auth.verifyOtp({email:identity.email,token:v.code,type:"email"});
   if(result.error){const diagnostic=emailDiagnostic("auth-verify",{httpStatus:result.error.status,code:result.error.code});if(result.error.status&&result.error.status<500){commandResult(await issuer!("invalid",scope),emailDiagnostic("issuer-invalid"));throw new PlatformEmailFault(result.error.status===429?"rate-limited":"invalid-code",result.error.status===429?429:422,diagnostic);}throw new PlatformEmailFault("unknown",409,diagnostic);}
   stage="postcheck";const after=await platformIdentity(client,d.now());
   if(after.subject!==identity.subject||after.email!==identity.email||result.data.user?.id!==identity.subject)throw new PlatformEmailFault("unknown",409);
   commandResult(await issuer!("complete",{...scope,session:after.session}),emailDiagnostic("issuer-complete"));
   const status=await platformEmailStatus(client);if(!status.verified)throw new PlatformEmailFault("unknown",409);
   cookie("");return finish({ok:true,status:"verified",assurance:"password-email-otp",supabaseAal:after.aal,...status});
  }catch(e){
   const f=e instanceof PlatformEmailFault?e:new PlatformEmailFault(["send","resend","verify","postcheck","prepare","revoke"].includes(stage)?"unknown":"unavailable",["send","resend","verify","postcheck","prepare","revoke"].includes(stage)?409:503);
   const fallback:Record<string,EmailDiagnostic["operation"]>={state:"state-read",password:"auth-password",identity:"auth-user",prepare:"issuer-begin",send:"auth-send",resend:"auth-send",verify:"auth-verify",postcheck:"proof-status",revoke:"auth-logout"};
   const diagnostic=parseEmailDiagnostic(f.diagnostic)??emailDiagnostic(fallback[stage]??"configuration",{code:"unclassified"});
   console.warn("[contratpro-platform-email] "+JSON.stringify({method:request.method,stage,result:f.code,...diagnostic}));
   return finish({ok:false,code:f.code,stage,diagnostic},f.status);
  }
 };
}
export const handlePlatformEmail=createPlatformEmailHandler({origin:()=>appOrigin(process.env.CONTRATPRO_APP_ORIGIN),client:serverAuthClient,issuer:platformEmailIssuer,now:Date.now,id:randomUUID,nonce:()=>randomBytes(32).toString("hex")});
