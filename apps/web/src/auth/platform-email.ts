import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AUTH_PROJECT_URL, publicAuthConfig } from "./config";
import { mfaUuid } from "./mfa";
import { createHash } from "node:crypto";
import { emailDiagnostic,type EmailDiagnostic } from "./platform-email-diagnostic";
export type PlatformEmailCode="credentials"|"forbidden"|"expired"|"attempts"|"rate-limited"|"invalid-code"|"unknown"|"unavailable"|"invalid-request";
export class PlatformEmailFault extends Error {
  constructor(public code:PlatformEmailCode,public status:number,public diagnostic?:EmailDiagnostic){super(code);}
}
export type EmailCommand=(action:string,input:Record<string,unknown>)=>Promise<Record<string,unknown>>;
export const platformEmailCookie="contratpro-platform-email";
export type PlatformEmailView={status:"login"|"code-sent"|"verified";expiresAt?:number;resendAt?:number;platformReady?:boolean};
export function platformIssuerKey(){
 const key=process.env.CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY;
 if(typeof key!=="string"||key.length>8192)throw new PlatformEmailFault("unavailable",503,emailDiagnostic("configuration",{code:typeof key==="string"?"server_key_invalid":"server_key_missing"}));
 let valid=/^sb_secret_[A-Za-z0-9_-]+$/.test(key);
 if(!valid)try{const parts=key.split("."),p=JSON.parse(Buffer.from(parts[1]??"","base64url").toString("utf8"));valid=parts.length===3&&p.role==="service_role"&&p.ref==="gllsiklbvqpxzucvkehw";}catch{valid=false;}
 if(!valid)throw new PlatformEmailFault("unavailable",503,emailDiagnostic("configuration",{code:"server_key_invalid"}));
 return key;
}
/** Separate backend issuer; never supplied to the browser or used as the user's JWT. */
export function platformEmailIssuer():EmailCommand{
 publicAuthConfig();const key=platformIssuerKey();
 const client=createClient(AUTH_PROJECT_URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000)})}});
 return async(action,p)=>{
  const r=action==="login"?await client.rpc("contratpro_platform_email_login",{p_email_hash:p.emailHash}):await client.rpc("contratpro_platform_email_command",{
   p_action:action,p_subject:p.subject,p_session:p.session,p_challenge:p.challenge??null,p_browser_hash:p.browserHash??null,p_next_hash:p.nextHash??null,
  });
  if(r.error||!r.data||typeof r.data!=="object"||Array.isArray(r.data)){
   const operation=action==="login"?"issuer-login":action==="peek"?"issuer-peek":`issuer-${action}`;
   const diagnostic=emailDiagnostic(operation as EmailDiagnostic["operation"],{httpStatus:r.status,code:r.error?.code??"invalid_response"});
   // login selection and peek never dispatch an Auth email or verification; do not imply they did.
   throw new PlatformEmailFault(action==="login"||action==="peek"?"unavailable":"unknown",action==="login"||action==="peek"?503:409,diagnostic);
  }
  return r.data as Record<string,unknown>;
 };
}
export async function platformIdentity(client:SupabaseClient,now=Date.now()){
 const u=await client.auth.getUser(),c=await client.auth.getClaims(),claims=c.data?.claims;
 for(const [operation,error] of [["auth-user",u.error],["auth-claims",c.error]] as const)if(error){
  const invalidSession=["AuthSessionMissingError","AuthInvalidJwtError","AuthInvalidTokenResponseError"].includes(error.name)||["bad_jwt","invalid_credentials","session_not_found","user_not_found","refresh_token_not_found","refresh_token_already_used"].includes(error.code??"");
  const unavailable=!invalidSession||(error.status??0)>=500;
  throw new PlatformEmailFault(unavailable?"unavailable":"credentials",unavailable?503:401,emailDiagnostic(operation,{httpStatus:error.status,code:error.code??error.name}));
 }
 if(u.error||c.error||!u.data.user||!claims||!mfaUuid(claims.sub)||claims.sub!==u.data.user.id||
  claims.iss!==AUTH_PROJECT_URL+"/auth/v1"||claims.aud!=="authenticated"||claims.role!=="authenticated"||
  !mfaUuid(claims.session_id)||!["aal1","aal2"].includes(String(claims.aal))||typeof claims.exp!=="number"||!Number.isSafeInteger(claims.exp*1000)||claims.exp*1000<=now||
  typeof u.data.user.email!=="string"||!u.data.user.email_confirmed_at)throw new PlatformEmailFault("credentials",401,emailDiagnostic("auth-claims",{code:"claims_rejected"}));
 return {subject:claims.sub,session:claims.session_id,email:u.data.user.email.trim().toLowerCase(),aal:claims.aal as "aal1"|"aal2"};
}
export async function platformEmailStatus(client:SupabaseClient){
 const r=await client.rpc("contratpro_platform_email_status");
 if(r.error||!r.data||typeof r.data.verified!=="boolean"||typeof r.data.platformReady!=="boolean")throw new PlatformEmailFault("unavailable",503,emailDiagnostic("proof-status",{httpStatus:r.status,code:r.error?.code??"invalid_response"}));
 return {verified:r.data.verified,platformReady:r.data.platformReady,expiresAt:typeof r.data.expiresAt==="number"?r.data.expiresAt:null};
}
export function platformPending(raw:string){const[id,nonce,extra]=raw.split(".");return raw.length<=256&&id&&mfaUuid(id)&&nonce&&/^[a-f0-9]{64}$/.test(nonce)&&!extra?{id,nonce}:null;}
export async function readPlatformEmailState(client:SupabaseClient,issuer:()=>EmailCommand,raw:string,now=Date.now()){
 let identity:Awaited<ReturnType<typeof platformIdentity>>;
 try{identity=await platformIdentity(client,now);}catch(e){if(e instanceof PlatformEmailFault&&e.code==="credentials")return {ok:true,status:"login" as const};throw e;}
 const status=await platformEmailStatus(client);
 if(status.verified)return {ok:true,status:"verified" as const,assurance:"password-email-otp",supabaseAal:identity.aal,...status};
 const pending=platformPending(raw);if(!pending)return {ok:true,status:"login" as const};
 const p=commandResult(await issuer()("peek",{subject:identity.subject,session:identity.session,challenge:pending.id,browserHash:createHash("sha256").update(pending.nonce).digest("hex")}),emailDiagnostic("issuer-peek"));
 if(p.state!=="waiting")throw new PlatformEmailFault(p.state==="failed"?"unavailable":p.state==="revoked"?"expired":"unknown",p.state==="failed"?503:409,emailDiagnostic("challenge-state",{state:p.state}));
 if(!Number.isSafeInteger(p.expiresAt)||!Number.isSafeInteger(p.resendAt))throw new PlatformEmailFault("unavailable",503);
 return {ok:true,status:"code-sent" as const,expiresAt:p.expiresAt as number,resendAt:p.resendAt as number};
}
/** Additional backend gate; the same condition is independently enforced by SQL billing_admin(). */
export async function requirePlatformEmail(client:SupabaseClient){
 const identity=await platformIdentity(client);const status=await platformEmailStatus(client);
 if(!status.verified||!status.platformReady)throw new PlatformEmailFault("forbidden",403);return identity;
}
export function commandResult(value:Record<string,unknown>,diagnostic?:EmailDiagnostic){
 if(value.ok===true)return value;
 const codes:PlatformEmailCode[]=["credentials","forbidden","expired","attempts","rate-limited","invalid-code","unknown"];
 const code=codes.includes(value.code as PlatformEmailCode)?value.code as PlatformEmailCode:"unavailable";
 throw new PlatformEmailFault(code,code==="credentials"?401:code==="forbidden"?403:["attempts","rate-limited"].includes(code)?429:code==="invalid-code"?422:code==="unavailable"?503:409,diagnostic);
}
