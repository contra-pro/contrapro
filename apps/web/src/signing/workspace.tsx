"use client";
import {signedThroughAmendment} from "./applied-amendment";
import type {Amendment} from "../rentals/amendments";
import {eligibleSigningArtifacts} from "./model";
import {actionValue,pdfDownload} from "../documents/response";
import { useCallback,useEffect,useRef,useState,useSyncExternalStore } from "react";
import type { Locale } from "../i18n/locales";
import type { Artifact } from "../documents/model";
import { consent,type Capture,type Session,type SigningState,type Assurance } from "./model";
import { signingMessages } from "./messages";
import {ActionIcon} from "./action-icon";
import compact from "./signed.module.css";
import styles from "./workspace.module.css";
import { DeliveryPanel } from "../delivery/workspace";
import { rentalDateTime as dateTime } from "../i18n/presentation";
import { StatusBadge } from "../components/ui";
import { DrawingPad } from "./drawing-pad";
import { drawingNotice,type Drawing } from "./representation";
type PublicSession={id:string;version:number;state:SigningState;locale:Locale;clientName:string;expiresAt:string;reviewChecksum:string;originalChecksum:string;assurance:Assurance;finalChecksum:string|null;clientVerified?:boolean};
export async function sendSigning(locale:Locale,action:string,input:object,token?:string,binary=false):Promise<unknown>{
  const response=await fetch(token?`/${locale}/sign/action`:`/${locale}/app/signing-action`,{method:"POST",redirect:"error",credentials:token?"omit":"same-origin",cache:"no-store",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,input,...(token?{token}:{})})});
  if(response.redirected)throw Error("unavailable");if(!response.ok){const e=await response.json();throw Error(e.code??"unavailable");}
  if(!binary)return actionValue(response);
  if(action!=="evidence")return pdfDownload(response);
  if(token||response.headers.get("content-type")?.split(";")[0]!=="application/json")throw Error("unavailable");
  const blob=await response.blob(),proof=JSON.parse(await blob.text());
  if(!("sessionId" in input)||proof?.session?.id!==input.sessionId||proof.integrity?.algorithm!=="sha256-chain")throw Error("unavailable");
  return blob;
}
function useOperation(locale:Locale){const c=signingMessages(locale),[busy,setBusy]=useState(false),[message,setMessage]=useState("");const flight=useRef(false),ids=useRef(new Map<string,string>());
  const command=(action:string,input:object)=>{const key=JSON.stringify({action,input});if(!ids.current.has(key))ids.current.set(key,crypto.randomUUID());return {...input,requestId:ids.current.get(key)!};};
  const run=async(work:()=>Promise<void>)=>{if(flight.current)return;flight.current=true;setBusy(true);setMessage("");try{await work();}catch(e){const code=e instanceof Error?e.message:"unavailable";setMessage(c.errors[code as keyof typeof c.errors]??c.errors.unavailable);}finally{flight.current=false;setBusy(false);}};
  return{busy,run,command,feedback:<p role="status" aria-live="polite">{busy?c.loading:message}</p>};}
export function SignatureCapture({locale,documentLocale,checksum,disabled,onSign,initialName=""}:{initialName?:string;locale:Locale;documentLocale:Locale;checksum:string;disabled:boolean;onSign:(value:Capture)=>void}){
  const c=signingMessages(locale),[name,setName]=useState(initialName),[review,setReview]=useState(false),[identity,setIdentity]=useState(false),[agreed,setAgreed]=useState(false),[draw,setDraw]=useState(false),[appearance,setAppearance]=useState<Drawing|null>(null);
  return <form onSubmit={e=>{e.preventDefault();if(review&&identity&&agreed&&(!draw||appearance))onSign({typedName:name,reviewed:true,identityConfirmed:true,consent:true,consentVersion:consent[documentLocale].version,reviewedChecksum:checksum,executionRecordVersion:"b1-v1",...(draw&&appearance?{drawing:appearance,drawingNotice:drawingNotice[documentLocale]}:{})});}}>
    <fieldset disabled={disabled}><legend>{c.simple}</legend><label>{c.name}<input autoComplete="name" minLength={2} maxLength={100} required value={name} onChange={e=>{setName(e.target.value);setAgreed(false);}} /></label>
      <p>{c.limit}</p><label><input type="checkbox" checked={draw} onChange={e=>{setDraw(e.target.checked);setAgreed(false);setAppearance(null);}}/>{locale==="ar"?"إضافة رسم اختياري إلى اسمي":"Dessiner aussi ma signature (facultatif)"}</label>
      {draw&&<DrawingPad locale={locale} disabled={disabled} onChange={v=>{setAppearance(v);setAgreed(false);}}/>}
      <p lang={documentLocale} dir={documentLocale==="ar"?"rtl":"ltr"}>{consent[documentLocale].text}</p>{draw&&<p lang={documentLocale} dir={documentLocale==="ar"?"rtl":"ltr"}>{drawingNotice[documentLocale]}</p>}
      <details><summary>{locale==="ar"?"بصمة نسخة المستند":"Empreinte de cette version du document"}</summary><p><bdi>{checksum}</bdi></p></details><label><input type="checkbox" checked={review} onChange={e=>setReview(e.target.checked)} required />{c.review}</label>
      <label><input type="checkbox" checked={identity} onChange={e=>setIdentity(e.target.checked)} required />{c.identity}</label><label><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)} required />{c.consent}</label>
      <p>{locale==="ar"?"يؤكد الزر التالي توقيع النسخة ذات البصمة المعروضة أعلاه.":"Le bouton suivant confirme la signature de la version dont l’empreinte figure ci-dessus."}</p><button className={styles.primary} type="submit" disabled={!review||!identity||!agreed||(draw&&!appearance)}>{c.sign}</button>
    </fieldset></form>;
}
function FilePreview({blob,close,locale}:{blob:Blob;close:()=>void;locale:Locale}){const c=signingMessages(locale),link=useRef<HTMLAnchorElement>(null),frame=useRef<HTMLIFrameElement>(null);
  useEffect(()=>{const u=URL.createObjectURL(blob);if(link.current)link.current.href=u;link.current?.scrollIntoView?.({block:"center"});if(frame.current)frame.current.src=u;return()=>URL.revokeObjectURL(u);},[blob]);
  return <section><button type="button" onClick={close}>{locale==="ar"?"إغلاق":"Fermer"}</button><a className={styles.fileLink} ref={link} download={blob.type==="application/json"?"preuves-signature.json":"contrat.pdf"}>{locale==="ar"?"تنزيل":"Télécharger"}</a><p className="field-hint">{locale==="ar"?"إذا تعذرت قراءة المعاينة على هاتفك، نزّل الملف وافتحه بقارئ PDF.":"Si l’aperçu est difficile à lire sur votre téléphone, téléchargez le fichier et ouvrez-le dans un lecteur PDF."}</p>{blob.type!=="application/json"&&<iframe ref={frame} title={c.preview} className={styles.preview} loading="lazy"/>}</section>;
}
// Browser-owned external state. Fragments never go to the server and are removed
// on subscription. The token is held only in this page's JS memory, not storage.
let invitationMemory="";
function subscribeInvitation(listener:()=>void){const read=()=>{const value=new URLSearchParams(window.location.hash.slice(1)).get("token");window.history.replaceState(null,"",window.location.pathname);if(value&&/^[a-f0-9]{64}$/.test(value)){invitationMemory=value;listener();}};read();window.addEventListener("hashchange",read);return()=>window.removeEventListener("hashchange",read);}
function ManualInvitation({url,code,locale}:{url:string;code:string;locale:Locale}){
 const [linkVisible,setLinkVisible]=useState(false);
 const ar=locale==="ar",[visible,show]=useState(false),[status,setStatus]=useState("");
 const publicLink=typeof window!=="undefined"&&window.location.protocol==="https:"&&url.startsWith(window.location.origin+"/")&&!/^(localhost|127\.|\[::1\])/.test(window.location.hostname);
 async function copy(value:string){
   try{await navigator.clipboard.writeText(value);setStatus(value===code?(ar?"تم نسخ الرمز":"Code copié"):(ar?"تم نسخ الرابط":"Lien copié"));}
   catch{setStatus(ar?"انسخ يدويا":"Copie indisponible. Sélectionnez le champ et copiez manuellement.");}
 }
 return <section>
   <p>{ar?"أرسل الرابط والرمز عبر قناتين منفصلتين. لم يتم إرسال أي رسالة.":"Invitation préparée, non envoyée. Transmettez le code par un autre canal."}</p>
   <label>{ar?"رابط الدعوة":"Lien confidentiel"}<input type={linkVisible?"text":"password"} autoComplete="off" readOnly value={url} dir="ltr"/></label>
   <button type="button" aria-pressed={linkVisible} onClick={()=>setLinkVisible(!linkVisible)}>{linkVisible?(ar?"إخفاء الرابط":"Masquer le lien"):(ar?"إظهار الرابط":"Afficher le lien")}</button>
   <button type="button" data-primary="true" onClick={()=>void copy(url)}>{ar?"نسخ الرابط":"Copier le lien"}</button>
   {publicLink&&typeof navigator.share==="function"?<button type="button" onClick={()=>void navigator.share({url}).catch(()=>setStatus(ar?"لم تتم المشاركة":"Partage interrompu"))}>{ar?"مشاركة الرابط":"Partager le lien"}</button>:!publicLink&&<p>{ar?"رابط محلي للاختبار":"Lien de test local. Utilisez le même appareil."}</p>}
   <label>{ar?"رمز التحقق":"Code de vérification séparé (8 chiffres)"}<input type={visible?"text":"password"} autoComplete="off" readOnly value={code} dir="ltr"/></label>
   <button type="button" aria-pressed={visible} onClick={()=>show(!visible)}>{visible?(ar?"إخفاء":"Masquer le code"):(ar?"إظهار":"Afficher le code")}</button>
   <button type="button" onClick={()=>void copy(code)}>{ar?"نسخ الرمز":"Copier le code"}</button>
   <p role="status">{status}</p>
 </section>;
}
export function AgencySigning({amendments=[],contractRef,claimSession,locale,rentalId,artifacts,deliveryEnabled=false,rentalVersion,canStart=true,onDone}:{amendments?:Amendment[];contractRef?:string|undefined;claimSession?:(id:string)=>boolean;onDone?:(value:string)=>void;locale:Locale;rentalId:string;artifacts:Artifact[];deliveryEnabled?:boolean;rentalVersion?:number;canStart?:boolean}){
  const c=signingMessages(locale),op=useOperation(locale),[sessions,setSessions]=useState<Session[]|null>(null),[selected,setSelected]=useState(""),[assurance,setAssurance]=useState<Assurance>("simple");
  const [blob,setBlob]=useState<Blob|null>(null),[invite,setInvite]=useState<{url:string;code:string;sessionId:string;rentalId:string}|null>(null),[loadError,setLoadError]=useState<"forbidden"|"unavailable"|null>(null);
  const eligible=eligibleSigningArtifacts(artifacts,rentalVersion);
  const currentPdf=eligible.length===1?eligible[0]:undefined;
  const active=currentPdf&&sessions?.find(row=>(row.artifactId??row.original?.id)===currentPdf.id&&!["cancelled","declined","failed","expired"].includes(row.state));
  const done=(active?.state==="completed"||signedThroughAmendment(amendments,rentalId,rentalVersion,artifacts,sessions))?rentalId+":"+rentalVersion:"";
  useEffect(()=>{onDone?.(done);},[done,onDone]);
  const chosen=currentPdf?.id??selected;
  const related=amendments.filter(a=>a.rentalId===rentalId);
  function documentName(artifactId:string,sessionId?:string){
    const amendment=related.find(a=>a.artifactId===artifactId&&!!artifactId);
    if(amendment)return (locale==="ar"?"ملحق ":"Avenant ")+amendment.reference;
    if(sessionId&&related.some(a=>a.rootSessionId===sessionId))return (locale==="ar"?"العقد الأصلي ":"Contrat original ")+(contractRef??"");
    return contractRef??(locale==="ar"?"وثيقة":"Document");
  }
  const sequence=useRef(0);
  const host=useRef<HTMLElement>(null);
  const follow=useRef("");
  const accepted=useRef(new Set<string>());
  const refresh=useCallback(()=>{
    const current=++sequence.current;
    return sendSigning(locale,"list",{rentalId}).then(result=>{
      if(current!==sequence.current)return;
      if(!Array.isArray(result)||result.some(s=>!s||s.rentalId!==rentalId))throw Error("unavailable");
      if(result.some(s=>s.state==="awaiting_agency"&&accepted.current.has(s.id)))throw Error("unavailable");
      setInvite(old=>old&&old.rentalId===rentalId&&result.some(row=>row.id===old.sessionId&&row.state==="awaiting_client")?old:null);
      setSessions(result);setLoadError(null);
    }).catch((error:unknown)=>{
      if(current!==sequence.current)return;
      setInvite(null);setSessions(null);
      setLoadError(error instanceof Error&&error.message==="forbidden"?"forbidden":"unavailable");
    });
  },[locale,rentalId]);
  useEffect(()=>{const counter=sequence;void refresh();return()=>{counter.current++;};},[refresh]);
  const waiting=sessions?.some(s=>s.state==="awaiting_client");
  useEffect(()=>{
    if(!waiting||op.busy)return;
    let reading=false,live=true;
    const check=()=>{
      const element=host.current;
      if(!live||reading||!element||element.closest("[hidden]")||document.visibilityState!=="visible")return;
      reading=true;
      void refresh().finally(()=>{reading=false;});
    };
    const timer=window.setInterval(check,15000);
    window.addEventListener("focus",check);
    document.addEventListener("visibilitychange",check);
    return()=>{live=false;window.clearInterval(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check);};
  },[waiting,op.busy,refresh]);
  useEffect(()=>{
    if(op.busy||!follow.current||!host.current)return;
    const id=follow.current;
    const el=Array.from(host.current.querySelectorAll<HTMLElement>("[data-sign-next]")).find(node=>node.dataset.signNext===id);
    if(!el)return;
    follow.current="";
    if(el.closest("[hidden]"))return;
    el.focus({preventScroll:true});
    el.scrollIntoView?.({block:"center"});
  },[op.busy,sessions]);
  async function command(action:string,input:object){
    if(action==="create"&&(!canStart||!eligible.some(a=>a.id===(input as {artifactId?:unknown}).artifactId)))throw Error("modified-document");
    const id="sessionId" in input&&typeof input.sessionId==="string"?input.sessionId:"";
    if(action==="agency-sign"&&accepted.current.has(id))return refresh();
    // Discard any list request that started before the mutation.
    ++sequence.current;
    const value=await sendSigning(locale,action,op.command(action,input));
    if(id&&["agency-sign","invite","renew"].includes(action)){
      if(action==="agency-sign"){
        accepted.current.add(id);
        setSessions(null);
      }
      setBlob(null);
      follow.current=id;
    }
    await refresh();
    return value;
  }
  useEffect(()=>{
    if(!claimSession||!currentPdf||!canStart||op.busy||(!sessions&&!loadError))return;
    if(!claimSession(currentPdf.id)||loadError||!sessions||sessions.length||active||assurance!=="simple")return;
    void op.run(async()=>{await command("create",{artifactId:currentPdf.id,assurance:"simple",providerId:null});});
  });
  return <section ref={host} className={styles.root+" "+compact.signing} dir={locale==="ar"?"rtl":"ltr"}><div className={compact.bar}><h2>{related.length?(locale==="ar"?"الوثائق والتوقيعات":"Documents et signatures"):c.title}</h2><button disabled={op.busy} onClick={()=>void op.run(refresh)}><ActionIcon name="refresh"/>{c.reload}</button></div>{op.feedback}{loadError&&<p role="alert">{c.errors[loadError]}</p>}
    <fieldset hidden={!!active||!eligible.length} disabled={op.busy||!canStart||!!loadError||sessions===null}><legend>{c.start}</legend>{chosen&&<strong><bdi>{documentName(chosen)}</bdi></strong>}<details open={eligible.length>1||!chosen}><summary>{locale==="ar"?"خيارات التوقيع":"Options de signature"}</summary><label>{c.artifact}<select value={chosen} onChange={e=>setSelected(e.target.value)}><option value="">—</option>{eligible.map(a=><option key={a.id} value={a.id}>{a.rentalVersion} · {dateTime(locale,a.createdAt)}</option>)}</select></label>
      <label>{c.assurance}<select value={assurance} onChange={e=>setAssurance(e.target.value as Assurance)}><option value="simple">{c.simple}</option><option disabled value="external-advanced">{c.advanced}</option><option disabled value="external-qualified-requested">{c.qualified}</option></select></label></details>
      <button data-primary="true" className={styles.primary} disabled={!chosen||!eligible.some(a=>a.id===chosen)} onClick={()=>void op.run(async()=>{await command("create",{artifactId:chosen,assurance,providerId:null});requestAnimationFrame(()=>window.document.querySelector<HTMLElement>("[data-sign-active]")?.scrollIntoView?.({block:"center"}));})}>{locale==="ar"?"بدء التوقيع":"Commencer la signature"}</button>
    </fieldset>{blob&&<FilePreview blob={blob} locale={locale} close={()=>setBlob(null)}/>}{loadError?null:!sessions?<p role="status">{c.loading}</p>:!sessions.length?<p>{c.empty}</p>:[...sessions].sort((a,b)=>Number(b.id===active?.id)-Number(a.id===active?.id)).map(s=><article className={s.state==="completed"?compact.finished:undefined} key={s.id+":"+s.state+":"+s.version}>
      <div className={s.state==="completed"?compact.file:compact.pass}><div className={compact.bar}><h3>{s.state==="completed"&&<span className={compact.symbol}><ActionIcon name="file"/></span>}<bdi>{documentName(s.artifactId??s.original?.id,s.id)}</bdi></h3>
      <p><StatusBadge tone={s.state==="completed"?"success":"neutral"}>{c.states[s.state]}</StatusBadge></p></div>
      {s.original?.createdAt&&<p>{locale==="ar"?"نسخة الوثيقة":"Version du document"} <bdi>{s.original.rentalVersion}</bdi> · <bdi>{dateTime(locale,s.original.createdAt)}</bdi></p>}
      {s.clientSignature?.at&&<p>{locale==="ar"?"توقيع العميل":"Signature client"} · <bdi>{dateTime(locale,s.clientSignature.at)}</bdi></p>}{s.state!=="completed"&&<SignatureSteps locale={locale} state={s.state}/>}{s.state!=="completed"&&<p>{c.expires}: <bdi>{dateTime(locale,s.expiresAt)}</bdi></p>}
      {s.state!=="completed"&&<button data-sign-active={s.state==="awaiting_agency"?true:undefined} className={s.state==="awaiting_agency"?styles.primary:undefined} disabled={op.busy} onClick={()=>void op.run(async()=>setBlob(await sendSigning(locale,"document",{sessionId:s.id},undefined,true) as Blob))}>{c.preview}</button>}
      {s.state==="awaiting_agency"&&<SignatureCapture key={`${s.id}:${s.version}`} locale={locale} documentLocale={s.locale} checksum={s.original.checksum} disabled={op.busy} onSign={value=>void op.run(async()=>{await command("agency-sign",{sessionId:s.id,version:s.version,capture:value});})}/>}
      {s.state==="agency_signed"&&<p role="status">{locale==="ar"?"وقّعت الوكالة. حضّر الآن دعوة العميل.":"Signature de l’agence enregistrée. Préparez maintenant l’invitation du client."}</p>}
      {s.state==="agency_signed"&&<button data-sign-next={s.id} data-primary={s.state==="agency_signed"} disabled={op.busy} onClick={()=>void op.run(async()=>{const v=await command(s.state==="agency_signed"?"invite":"renew",{sessionId:s.id,version:s.version}) as {url:string;code:string};if(!deliveryEnabled)setInvite({...v,sessionId:s.id,rentalId});})}>{s.state==="agency_signed"?c.invite:c.renew}</button>}
      {s.recoveryAvailable&&s.state==="awaiting_client"&&<button disabled={op.busy} onClick={()=>void op.run(async()=>{await command("revoke-invitation",{sessionId:s.id,version:s.version});setInvite(null);})}>{locale==="ar"?"إبطال الدعوة الحالية":"Révoquer l’invitation actuelle"}</button>}
      {["client_signed","finalization_pending","reconciliation_required"].includes(s.state)&&<button data-primary="true" className={styles.primary} disabled={op.busy} onClick={()=>void op.run(async()=>{await sendSigning(locale,"finalize",{sessionId:s.id});await refresh();})}>{c.finalize}</button>}
      {s.state==="completed"&&<><p role="status" className={compact.success}><ActionIcon name="check"/>{c.complete}</p><div className={compact.pdf}><button data-primary="true" className={styles.primary} disabled={op.busy} onClick={()=>void op.run(async()=>{
        const pdf=await sendSigning(locale,"final-pdf",{sessionId:s.id},undefined,true) as Blob;
        const a=document.createElement("a"),href=URL.createObjectURL(pdf);
        a.href=href;a.download=documentName(s.artifactId,s.id).replace(/[^a-zA-Z0-9_-]+/g,"-")+"-v"+(s.original?.rentalVersion??"")+"-"+s.original.checksum.slice(0,10)+".pdf";a.click();window.setTimeout(()=>URL.revokeObjectURL(href),60000);
      })}><ActionIcon name="download"/>{c.download}</button>
      <button disabled={op.busy} onClick={()=>void op.run(async()=>setBlob(await sendSigning(locale,"final-pdf",{sessionId:s.id},undefined,true) as Blob))}><ActionIcon name="eye"/>{locale==="ar"?"عرض العقد الموقّع":"Voir le PDF signé"}</button></div></>}
      <details><summary>{locale==="ar"?"خيارات وأدلة":"Options et preuves"}</summary>
      {s.state==="awaiting_client"&&<button disabled={op.busy} onClick={()=>void op.run(async()=>{const v=await command("renew",{sessionId:s.id,version:s.version}) as {url:string;code:string};if(!deliveryEnabled)setInvite({...v,sessionId:s.id,rentalId});})}>{c.renew}</button>}
        {s.state==="completed"&&<button disabled={op.busy} onClick={()=>void op.run(async()=>setBlob(await sendSigning(locale,"document",{sessionId:s.id},undefined,true) as Blob))}>{c.preview}</button>}
      {!["completed","expired","declined","cancelled","failed"].includes(s.state)&&<button disabled={op.busy} onClick={()=>void op.run(async()=>{await command("cancel",{sessionId:s.id,version:s.version});setInvite(null);})}>{c.cancel}</button>}
      <button disabled={op.busy} onClick={()=>void op.run(async()=>setBlob(await sendSigning(locale,"evidence",{sessionId:s.id},undefined,true) as Blob))}>{c.evidence}</button></details>
      {s.state==="awaiting_client"&&<p tabIndex={-1} role="status" data-sign-next={s.id}>{deliveryEnabled
        ?(locale==="ar"?"بانتظار توقيع العميل. راجع عمليات التسليم أدناه وأرسل الرابط والرمز بشكل منفصل.":"En attente de la signature du client. Vérifiez les livraisons ci-dessous et transmettez le lien et le code séparément.")
        :(locale==="ar"?"بانتظار توقيع العميل. شارك الرابط والرمز بشكل منفصل.":"En attente de la signature du client. Partagez le lien et le code séparément.")}</p>}
      </div>
      {deliveryEnabled&&<DeliveryPanel key={`${s.id}:${s.version}`} locale={locale} sessionId={s.id}/>}
    </article>)}{invite&&invite.rentalId===rentalId&&sessions?.some(row=>row.id===invite.sessionId&&row.state==="awaiting_client")&&<ManualInvitation key={invite.url} locale={locale} url={invite.url} code={invite.code}/>}</section>;
}
function SignatureSteps({locale,state}:{locale:Locale;state:string}){
 const ar=locale==="ar";
 const stage=["awaiting_agency","agency_signed","awaiting_client","client_signed","finalization_pending","reconciliation_required","completed"].indexOf(state);
 if(stage<0)return null;
 const current=stage===0?0:stage<=2?1:2;
 return <ol className="workflow-steps" aria-label={ar?"مراحل التوقيع":"Étapes de signature"}>
  {(ar?["توقيع الوكالة","توقيع العميل","النسخة النهائية"]:["Signature agence","Signature client","Document final"]).map((label,i)=>
   <li key={label} aria-current={i===current?"step":undefined}>{label}</li>)}
 </ol>;
}
export function ClientSigning({locale:initialLocale}:{locale:Locale}){
  const [locale,setLocale]=useState(initialLocale),c=signingMessages(locale),op=useOperation(locale),token=useSyncExternalStore(subscribeInvitation,()=>invitationMemory,()=>""),[session,setSession]=useState<PublicSession|null>(null),[code,setCode]=useState(""),[challenge,setChallenge]=useState(""),[blob,setBlob]=useState<Blob|null>(null),[loadError,setLoadError]=useState("");
  useEffect(()=>{if(!token)return;let live=true;sendSigning(initialLocale,"get",{},token).then(s=>{if(live)setSession(s as PublicSession);}).catch(e=>{if(live)setLoadError(e instanceof Error?e.message:"unavailable");});return()=>{live=false;};},[token,initialLocale]);
  const refresh=async()=>{
    const next=await sendSigning(locale,"get",{},token) as PublicSession;
    if(!next.clientVerified||next.id!==session?.id||next.version!==session.version)setChallenge("");
    setSession(next);
  };
  const verified=!!challenge&&session?.state==="awaiting_client";
  const complete=session?.state==="completed";
  useEffect(()=>{if(verified||complete)document.getElementById("signing-document")?.scrollIntoView?.({block:"start"});},[verified,complete]);
  return <main className={styles.root} lang={locale} dir={locale==="ar"?"rtl":"ltr"}><a href="#signing-document" className="skip-link">{locale==="ar"?"الانتقال إلى المستند":"Aller au document"}</a><p className="brand" dir="ltr">SmartRentSign</p><h1>{locale==="ar"?"توقيع المستند":"Signature du document"}</h1><nav aria-label={locale==="ar"?"اللغة":"Langue"}><button aria-pressed={locale==="fr"} onClick={()=>setLocale("fr")}>Français</button><button aria-pressed={locale==="ar"} onClick={()=>setLocale("ar")}>العربية</button></nav>
    {op.feedback}{loadError&&<p role="alert">{c.errors[loadError as keyof typeof c.errors]??c.errors.unavailable}</p>}{!token?<p>{c.missing}</p>:<><button disabled={op.busy} onClick={()=>void op.run(refresh)}>{c.reload}</button>{!session?<p role="status">{c.loading}</p>:<><h2 id="signing-document">{locale==="ar"?"مراجعة المستند والتوقيع":"Revue et signature du document"}</h2><SignatureSteps locale={locale} state={session.state}/><p><StatusBadge tone={session.state==="completed"?"success":"neutral"}>{c.states[session.state]}</StatusBadge></p>{session.clientName&&<p>{session.clientName}</p>}{!complete&&<><p>{c.limit}</p><p>{c.expires}: <bdi>{dateTime(locale,session.expiresAt)}</bdi></p></>}
      {session.clientVerified&&["awaiting_client","client_signed","finalization_pending","reconciliation_required"].includes(session.state)&&<button disabled={op.busy} onClick={()=>void op.run(async()=>setBlob(await sendSigning(locale,"document",{},token,true) as Blob))}>{c.preview}</button>}
      {blob&&<FilePreview blob={blob} locale={locale} close={()=>setBlob(null)}/>}{session.state==="awaiting_client"&&<>{!verified?<><p>{locale==="ar"?"أدخل رمز التحقق المكون من 8 أرقام الذي تلقيته عبر قناة منفصلة. لا تشارك الرمز أو الرابط.":"Saisissez le code à 8 chiffres reçu par un canal distinct. Ne partagez ni le code ni le lien."}</p><form onSubmit={e=>{e.preventDefault();void op.run(async()=>{const result=await sendSigning(locale,"verify",op.command("verify",{code}),token) as {challengeId:string;session:PublicSession};if(result.session.id!==session.id||!result.challengeId)throw Error("unavailable");setChallenge(result.challengeId);setSession(result.session);setCode("");});}}><label>{c.code}<input dir="ltr" inputMode="numeric" autoComplete="one-time-code" type="password" pattern="[0-9]{8}" minLength={8} maxLength={8} value={code} onChange={e=>setCode(e.target.value)} required/></label><button className={styles.primary} disabled={op.busy}>{c.verify}</button></form></>:<p role="status">{locale==="ar"?"تم التحقق من الرمز":"Code vérifié"}</p>}
        {verified&&<SignatureCapture initialName={session.clientName} locale={locale} documentLocale={session.locale} checksum={session.reviewChecksum} disabled={op.busy} onSign={value=>void op.run(async()=>{const signed=await sendSigning(locale,"client-sign",op.command("client-sign",{version:session.version,challengeId:challenge,capture:value}),token) as PublicSession;
          setChallenge("");setSession(signed);setBlob(null);
          if(signed.id===session.id&&signed.state==="client_signed"){
            const result=await sendSigning(locale,"finalize",{},token) as PublicSession;
            if(result.id!==signed.id)throw Error("unavailable");
            setSession(result);
          }})}/>}
        <button className={styles.refuse} disabled={op.busy} onClick={()=>void op.run(async()=>setSession(await sendSigning(locale,"decline",op.command("decline",{version:session.version}),token) as PublicSession))}>{c.decline}</button></>}
      {["client_signed","finalization_pending","reconciliation_required"].includes(session.state)&&<button className={styles.primary} disabled={op.busy} onClick={()=>void op.run(async()=>setSession(await sendSigning(locale,"finalize",{},token) as PublicSession))}>{c.finalize}</button>}
      {session.state==="completed"&&<><p role="status">{c.complete}</p><button className={styles.primary} disabled={op.busy} onClick={()=>void op.run(async()=>{
        const pdf=await sendSigning(locale,"final-pdf",{},token,true) as Blob;
        setBlob(pdf);
        const a=document.createElement("a");const href=URL.createObjectURL(pdf);
        a.href=href;a.download="document-signe-"+session.originalChecksum.slice(0,12)+".pdf";a.click();window.setTimeout(()=>URL.revokeObjectURL(href),60000);
      })}>{locale==="ar"?"تنزيل المستند الموقّع":"Télécharger le document signé (PDF)"}</button></>}
    </>}</>}</main>;
}
