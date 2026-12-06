"use client";
import Link from "next/link";
import { useEffect,useRef,useState,type FormEvent } from "react";
import type { Locale } from "../i18n/locales";
import { AuthField } from "../components/auth-form";
import { platformEmailCopy } from "./platform-email-copy";
import type { PlatformEmailCode,PlatformEmailView } from "./platform-email";
import styles from "./security.module.css";
import { emailDiagnostic,parseEmailDiagnostic,type EmailDiagnostic } from "./platform-email-diagnostic";
import { isPlatformEmailOtp,platformEmailOtpLength,platformEmailOtpPattern } from "./platform-email-code";
export function PlatformEmailWorkspace({locale,configured,initial={status:"login"},initialError=null,initialDiagnostic=null}:{locale:Locale;configured:boolean;initial?:PlatformEmailView;initialError?:PlatformEmailCode|null;initialDiagnostic?:EmailDiagnostic|null}){
 const c=platformEmailCopy(locale),[view,setView]=useState<PlatformEmailView>(initial),[busy,setBusy]=useState(false),[error,setError]=useState<PlatformEmailCode|null>(configured?initialError:"unavailable"),[clock,setClock]=useState(0),[code,setCode]=useState("");
 const flight=useRef(false),feedback=useRef<HTMLDivElement>(null);
 const [diagnostic,setDiagnostic]=useState<EmailDiagnostic|null>(parseEmailDiagnostic(initialDiagnostic));
 const locked=error==="unknown"||error==="unavailable"||error==="forbidden"||error==="attempts";
 useEffect(()=>{const tick=()=>setClock(Date.now());tick();const t=setInterval(tick,1000);return()=>clearInterval(t);},[]);
 async function run(action:"state"|"login"|"verify"|"resend"|"logout",fields:Record<string,string>={}){
  if(flight.current||!configured)return;
  if(action==="verify"&&!isPlatformEmailOtp(code)){setError("invalid-request");return;}
  flight.current=true;setBusy(true);setError(null);setDiagnostic(null);const submitted=code;setCode("");let responseStatus:number|undefined;
  try{
   const r=await fetch(`/${locale}/auth/security/action`,{method:action==="state"?"GET":"POST",credentials:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(90000),...(action==="state"?{}:{headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...fields,...(action==="verify"?{code:submitted}:{})})})});
   responseStatus=r.status;const v=await r.json();
   if(r.ok&&v?.ok===true&&["login","code-sent","verified"].includes(v.status)&&(v.status!=="verified"||(v.verified===true&&v.assurance==="password-email-otp"))){
    setView({status:v.status,...(Number.isSafeInteger(v.expiresAt)?{expiresAt:v.expiresAt}:{}),...(Number.isSafeInteger(v.resendAt)?{resendAt:v.resendAt}:{}),platformReady:v.platformReady===true});
   }else{const failure:PlatformEmailCode=typeof v?.code==="string"&&Object.hasOwn(c.errors,v.code)?v.code:action==="state"?"unavailable":"unknown";setError(failure);setDiagnostic(parseEmailDiagnostic(v?.diagnostic)??emailDiagnostic(`client-${action}`,{httpStatus:r.status,code:"invalid_response"}));}
  }catch{setError(action==="state"?"unavailable":"unknown");setDiagnostic(emailDiagnostic(`client-${action}`,{httpStatus:responseStatus,code:"network_or_response_failure"}));}finally{flight.current=false;setBusy(false);requestAnimationFrame(()=>feedback.current?.focus());}
 }
 function login(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,data=new FormData(form);const email=String(data.get("email")??""),password=String(data.get("password")??"");const input=form.elements.namedItem("password") as HTMLInputElement;if(input)input.value="";void run("login",{email,password});}
 const expired=view.status!=="login"&&clock>0&&(view.expiresAt??0)<=clock;
 return <section className={styles.root} aria-busy={busy}>
  <div ref={feedback} className="auth-feedback" tabIndex={-1} role={error?"alert":"status"} aria-live="polite">{busy?c.busy:error?c.errors[error]:expired?(view.status==="verified"?c.errors.expired:c.expired):view.status==="verified"?c.verified:view.status==="code-sent"?c.waiting:c.scope}</div>
  {error&&diagnostic&&<p className="auth-context-note"><span>{locale==="ar"?"تفاصيل التشخيص":"Détail du diagnostic"} : </span><bdi dir="ltr">{diagnostic.operation}{diagnostic.httpStatus?` · HTTP ${diagnostic.httpStatus}`:""}{diagnostic.code?` · ${diagnostic.code}`:""}{diagnostic.state?` · ${diagnostic.state}`:""}</bdi></p>}
  {/* Before hydration, fail closed at the JSON-only handler; never put secrets in a native GET URL. */}
  {view.status==="login"&&!locked&&<form className="auth-forms" method="post" action={`/${locale}/auth/security/action`} onSubmit={login}>
   <AuthField name="email" label={c.email} type="email" autoComplete="username" required maxLength={320} disabled={busy}/>
   <AuthField name="password" label={c.password} type="password" lang={locale} autoComplete="current-password" required maxLength={128} disabled={busy}/>
   <button type="submit" disabled={busy||!configured}>{c.login}</button>
  </form>}
  {view.status==="code-sent"&&!locked&&!expired&&<>
   <form className="auth-forms" method="post" action={`/${locale}/auth/security/action`} onSubmit={e=>{e.preventDefault();void run("verify");}} noValidate>
    <AuthField name="otp" label={c.code} hint={c.hint} type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" pattern={platformEmailOtpPattern} minLength={platformEmailOtpLength} maxLength={platformEmailOtpLength} value={code} onChange={e=>setCode(e.target.value)} disabled={busy} required/>
    <p className="auth-context-note">{c.remaining} : <bdi>{Math.max(0,Math.ceil(((view.expiresAt??0)-clock)/1000))}</bdi></p>
    <button type="submit" disabled={busy}>{c.verify}</button>
   </form>
   <button type="button" className="auth-secondary" disabled={busy||(view.resendAt??0)>clock} onClick={()=>void run("resend")}>{c.resend}{(view.resendAt??0)>clock&&<> · <bdi>{Math.ceil(((view.resendAt??0)-clock)/1000)}</bdi></>}</button>
  </>}
  {view.status==="verified"&&!expired&&<><p>{view.platformReady?c.mapped:c.unmapped}</p>{view.platformReady&&<Link className="auth-secondary" href={`/${locale}/platform`} prefetch={false}>{c.platform}</Link>}</>}
  {expired&&!locked&&<button type="button" className="auth-secondary" disabled={busy} onClick={()=>{setView({status:"login"});setError(null);}}>{c.restart}</button>}
  <button type="button" className="auth-secondary" disabled={busy||!configured} onClick={()=>void run("state")}>{c.reload}</button>
  {view.status!=="login"&&<button type="button" className="auth-secondary" disabled={busy} onClick={()=>void run("logout")}>{c.logout}</button>}
  <Link href={`/${locale}/sign-in`} prefetch={false}>{c.agency}</Link>
 </section>;
}
