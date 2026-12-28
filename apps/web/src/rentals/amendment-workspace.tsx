"use client";
import {casablancaWall} from "./casablanca";
import {extensionQuote} from "./extension-quote";
import {useCallback,useEffect,useRef,useState} from 'react';
import type {Locale} from '../i18n/locales';
import {rentalDateTime} from '../i18n/presentation';
import {LocalTime} from "./local-time";
import {sendDocument} from '../documents/client';
import type {Template} from '../documents/model';
import {readAmendment,type Amendment,type AmendmentInput} from './amendments';
import {isRecord} from '../../../../packages/application/src/agency-management';
import styles from './workspace.module.css';
import documentStyles from '../documents/workspace.module.css';
type Sender=(locale:Locale,body:object)=>Promise<unknown>;
const send:Sender=async(locale,body)=>{
 const r=await fetch(`/${locale}/app/rental-action`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const v:unknown=await r.json();if(r.redirected||!isRecord(v)||!r.ok||v.ok!==true)throw Error('uncertain');return v.value;
};
const labels={fr:{title:'Avenants contractuels',reload:'Actualiser les avenants',prepare:'Proposer la prolongation',apply:'Appliquer l’avenant',cancel:'Annuler la proposition',end:'Nouvelle fin proposée',template:'Modèle d’avenant',issue:'Date d’émission',current:'Conditions actuelles',proposed:'Conditions proposées',difference:'Différence tarifaire',hold:'Créneau supplémentaire réservé provisoirement',pinned:'Réservation conservée après consentement complet ; aucune expiration automatique.',uncertain:'Résultat incertain : consulter la reprise des commandes avant toute nouvelle tentative.',error:'Les avenants ne peuvent pas être vérifiés. Actualisez.',empty:'Aucun avenant.',preview:'Préparer l’aperçu',issueDocument:'Émettre l’avenant',history:'Consultez les documents et signatures ci-dessous ; une proposition ou une signature ne modifie pas les conditions appliquées.',states:{proposed:'Proposé — non appliqué',partially_signed:'Agence signée — client en attente',consented:'Deux consentements — PDF à finaliser',finalized:'PDF finalisé — prêt à appliquer',applied:'Avenant appliqué',declined:'Refusé',cancelled:'Annulé',expired:'Expiré',resolution_required:'Consentement conservé — résolution nécessaire'}},
 ar:{title:'الملاحق التعاقدية',reload:'تحديث الملاحق',prepare:'اقتراح التمديد',apply:'تطبيق الملحق',cancel:'إلغاء الاقتراح',end:'النهاية الجديدة المقترحة',template:'نموذج الملحق',issue:'تاريخ الإصدار',current:'الشروط الحالية',proposed:'الشروط المقترحة',difference:'فرق السعر',hold:'الفترة الإضافية محجوزة مؤقتاً',pinned:'يبقى الحجز بعد موافقة الطرفين دون انتهاء تلقائي.',uncertain:'النتيجة غير مؤكدة: راجع استرداد الأوامر قبل أي محاولة جديدة.',error:'تعذر التحقق من الملاحق. حدّث البيانات.',empty:'لا يوجد ملحق.',preview:'إعداد المعاينة',issueDocument:'إصدار الملحق',history:'راجع الوثائق والتوقيعات أدناه؛ الاقتراح أو التوقيع لا يغيّر الشروط المطبقة.',states:{proposed:'مقترح — غير مطبق',partially_signed:'الوكالة وقعت — في انتظار العميل',consented:'موافقة الطرفين — إنهاء PDF مطلوب',finalized:'PDF نهائي — جاهز للتطبيق',applied:'تم تطبيق الملحق',declined:'مرفوض',cancelled:'ملغى',expired:'منتهي',resolution_required:'الموافقة محفوظة — الحل مطلوب'}}};
const mad=(s:string)=>`${BigInt(s)/100n}.${(BigInt(s)%100n).toString().padStart(2,'0')}`;
function createLock(){let held=false;return{acquire(){if(held)return false;held=true;return true;},release(){held=false;}};}
export function RentalAmendments({currentRental,visible=true,locale,rentalId,version,send:request=send,documents=sendDocument,onApplied}:{currentRental?:{starts_at:string;ends_at:string;daily_rate_minor:string;total_minor:string};visible?:boolean;locale:Locale;rentalId:string;version:number;send?:Sender;documents?:typeof sendDocument;onApplied?:()=>void}){
 const c=labels[locale],[items,setItems]=useState<Amendment[]|null>(null),[templates,setTemplates]=useState<Template[]>([]),[template,setTemplate]=useState(''),[end,setEnd]=useState(''),[issue,setIssue]=useState(()=>casablancaWall(new Date().toISOString()).slice(0,10)),[custom,setCustom]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false),[status,setStatus]=useState('');
 const [lock]=useState(createLock),feedback=useRef<HTMLParagraphElement>(null);
 const [preview,setPreview]=useState<{id:string;version:number;url:string}|null>(null);
 const previewUrl=preview?.url??'';
 useEffect(()=>()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);},[previewUrl]);
 const refresh=useCallback(async()=>{const v=await request(locale,{action:'amendments',id:rentalId});if(!Array.isArray(v))throw Error();const rows=v.map(readAmendment);if(rows.some(a=>a.rentalId!==rentalId))throw Error();setItems(rows);},[request,locale,rentalId]);
 useEffect(()=>{if(!visible)return;let active=true;void Promise.resolve().then(()=>{if(active)setItems(null);});void request(locale,{action:'amendments',id:rentalId}).then(v=>{if(!Array.isArray(v))throw Error();const rows=v.map(readAmendment);if(rows.some(a=>a.rentalId!==rentalId))throw Error();if(active)setItems(rows);}).catch(()=>{if(active)setStatus(c.error);});return()=>{active=false;};},[visible,locale,rentalId,request,c.error]);
 useEffect(()=>{let active=true;void documents(locale,'list').then(v=>{if(active&&Array.isArray(v)){const list=v as Template[];setTemplates(list);const options=list.flatMap(t=>t.archived?[]:t.versions);if(options.length===1)setTemplate(old=>old||options[0]!.id);}}).catch(()=>{});return()=>{active=false;};},[locale,documents]);
 useEffect(()=>{if(status)feedback.current?.focus();},[status]);
 const run=async(work:()=>Promise<void>,mutation=false)=>{if(mutation&&blocked||!lock.acquire())return;setBusy(true);setStatus('');try{await work();}catch{if(mutation){setBlocked(true);setStatus(c.uncertain);}else setStatus(c.error);}finally{lock.release();setBusy(false);}};
 const command=async(input:AmendmentInput)=>{const a=readAmendment(await request(locale,{action:'amendment',id:rentalId,version,requestId:crypto.randomUUID(),input}));await refresh();if(a.state==='applied')onApplied?.();};
 const quote=currentRental&&end?extensionQuote(currentRental,end):null;
 const selected=templates.flatMap(t=>t.archived?[]:t.versions).find(v=>v.id===template);
 const active=items?.some(a=>!['applied','declined','cancelled','expired'].includes(a.state));
 const ready=(a:Amendment)=>preview?.id===a.id&&preview.version===a.baseVersion&&version===a.baseVersion;
 const nextStep=(a:Amendment)=>{const ar=locale==='ar';
  if(a.state==='proposed'&&!a.artifactId)return ready(a)
   ?(ar?'الخطوة 2 من 4: راجع المعاينة ثم اضغط على الزر الأزرق لإصدار الملحق.':'Étape 2 sur 4 : vérifiez l’aperçu, puis émettez l’avenant avec le bouton bleu.')
   :(ar?'الخطوة 1 من 4: اضغط على الزر الأزرق لتحضير المعاينة.':'Étape 1 sur 4 : préparez l’aperçu avec le bouton bleu.');
  if(a.state==='proposed'||a.state==='partially_signed')return ar?'الخطوة 3 من 4: وقّع الملحق في قسم «المستندات والتوقيع».':'Étape 3 sur 4 : faites signer l’avenant dans « Documents et signature ».';
  if(a.state==='finalized'||a.state==='resolution_required')return ar?'الخطوة 4 من 4: طبّق الملحق لتغيير تاريخ الإرجاع.':'Étape 4 sur 4 : appliquez l’avenant pour changer la date de retour.';
  return '';};
 return <section className={`${styles.root} ${styles.panel} ${styles.amendments}`} dir={locale==='ar'?'rtl':'ltr'} aria-label={c.title}><h3>{c.title}</h3><p>{c.history}</p>
 <p ref={feedback} role="status" aria-live="polite" tabIndex={-1}>{status}</p><button type="button" disabled={busy} onClick={()=>void run(refresh)}>{c.reload}</button>
 {items===null?<p aria-busy="true">{locale==='ar'?'جار تحميل الملاحق…':'Chargement des avenants…'}</p>:!items.length?<p>{c.empty}</p>:items.map(a=><article key={a.id}>
 <h4><bdi>{a.reference}</bdi></h4><p>{c.states[a.state]}</p>{nextStep(a)&&<p className={styles.guideText} data-next-step>{nextStep(a)}</p>}<dl><dt>{a.state==='applied'?(locale==='ar'?'قبل التطبيق':'Avant application'):c.current}</dt><dd><bdi>{rentalDateTime(locale,a.oldEnd)} · {mad(a.oldTotalMinor)} MAD</bdi></dd><dt>{a.state==='applied'?(locale==='ar'?'الشروط المطبقة':'Conditions appliquées'):c.proposed}</dt><dd><bdi>{rentalDateTime(locale,a.newEnd)} · {mad(a.newTotalMinor)} MAD</bdi></dd><dt>{c.difference}</dt><dd><bdi>{mad(a.differenceMinor)} MAD</bdi></dd></dl>
 {a.pinned&&a.state!=='applied'?<p>{c.pinned}</p>:['proposed','partially_signed'].includes(a.state)&&<p>{c.hold} : <bdi>{rentalDateTime(locale,a.oldEnd)} → {rentalDateTime(locale,a.newEnd)} · {rentalDateTime(locale,a.deadline)}</bdi></p>}
 {a.state==='proposed'&&!a.artifactId&&[false,true].map(generate=><button key={String(generate)} className={generate&&!ready(a)?styles.guide:undefined} disabled={busy||blocked} onClick={()=>void run(async()=>{
   setPreview(null);
   const input={rentalId,amendmentId:a.id,requestId:a.id};
   if(generate)await documents(locale,'preview-generate',input);
   const pdf=await documents(locale,'preview-download',input,true);
   if(!(pdf instanceof Blob)||!pdf.size)throw Error();
   setPreview({id:a.id,version:a.baseVersion,url:URL.createObjectURL(pdf)});
 })}>{generate?c.preview:locale==='ar'?'فتح المعاينة الموجودة':'Ouvrir l’aperçu existant'}</button>)}
 {a.state==='proposed'&&!a.artifactId&&<>
 {ready(a)?
 <button className={styles.guide} disabled={busy||blocked} onClick={()=>void run(async()=>{
   let v:unknown;
   try{v=await documents(locale,'amendment-input',{rentalId,amendmentId:a.id});}
   catch{setStatus(c.error);return;}
   if(!isRecord(v)||typeof v.templateVersionId!=='string'||typeof v.issueDate!=='string'||!isRecord(v.custom)){setStatus(c.error);return;}
   await documents(locale,'generate',{...v,rentalId,amendmentId:a.id,rentalVersion:a.baseVersion,requestId:a.id,status:'issued'});
   setPreview(null);
   await refresh();
 },true)}>{c.issueDocument}</button>:<p>{locale==='ar'?'حضّر المعاينة وراجعها قبل إصدار الملحق.':'Préparez et vérifiez l’aperçu avant d’émettre l’avenant.'}</p>}</>}
 {['finalized','resolution_required'].includes(a.state)&&<button className={styles.guide} disabled={busy||blocked} onClick={()=>void run(()=>command({action:'apply',amendmentId:a.id}),true)}>{a.state==='resolution_required'?(locale==='ar'?'إعادة فحص الملحق وتطبيقه':'Réexaminer et appliquer l’avenant'):c.apply}</button>}
 {!a.pinned&&['proposed','partially_signed'].includes(a.state)&&<button disabled={busy||blocked} onClick={()=>void run(()=>command({action:'cancel',amendmentId:a.id}),true)}>{c.cancel}</button>}
 </article>)}
 {previewUrl&&<section><a href={previewUrl} download="avenant-apercu.pdf">{locale==='ar'?'تنزيل المعاينة':'Télécharger l’aperçu'}</a><button onClick={()=>setPreview(null)}>{locale==='ar'?'إغلاق المعاينة':'Fermer l’aperçu'}</button><iframe title={c.preview} src={previewUrl} className={documentStyles.preview}/></section>}
 {!active&&<form onSubmit={e=>{e.preventDefault();void run(async()=>{if(!end||(currentRental&&!quote))throw Error('invalid');await command({action:'propose',end:new Date(end).toISOString(),templateVersionId:template,issueDate:issue,custom});},true);}}><fieldset disabled={busy||blocked||active||items===null}><legend>{c.prepare}</legend>
 {currentRental&&<p>{locale==="ar"?"موعد الإرجاع الحالي":"Retour actuel"} · <strong>{rentalDateTime(locale,currentRental.ends_at)}</strong></p>}
 <LocalTime label={c.end+" · Casablanca"} initial="" locale={locale} change={setEnd}/><label>{c.template}<select required value={template} onChange={e=>{setTemplate(e.target.value);setCustom({});}}><option value="">—</option>{templates.filter(t=>!t.archived).flatMap(t=>t.versions.map(v=><option key={v.id} value={v.id}>{t.name} · {v.revision}</option>))}</select></label>
 <label>{c.issue}<input type="date" required value={issue} onChange={e=>setIssue(e.target.value)}/></label>
 {selected?.config.custom.map(key=><label key={key}>{key}<input maxLength={2000} value={custom[key]??''} onChange={e=>setCustom({...custom,[key]:e.target.value})}/></label>)}
 {currentRental&&end&&<p role="status">{quote?<>{locale==="ar"?"أيام إضافية":"Jours supplémentaires"} · {quote.days} · +{mad(quote.extra)} MAD<br/>{locale==="ar"?"المجموع بعد التطبيق":"Total après application"} · <strong>{mad(quote.total)} MAD</strong> · {locale==="ar"?"الضمان دون تغيير":"Caution inchangée"}</>:(locale==="ar"?"تحقق من تاريخ التمديد.":"Vérifiez la nouvelle fin. Elle doit suivre le retour actuel.")}</p>}
 {(!end||!template)&&<p className={styles.guideText}>{locale==="ar"?"اختر تاريخ الإرجاع الجديد والنموذج ليشتغل الزر.":"Choisissez la nouvelle fin et le modèle pour activer le bouton."}</p>}
 <button className={styles.guide} disabled={!template||!issue||!end||!!(currentRental&&!quote)} type="submit">{c.prepare}</button></fieldset></form>}</section>;
}
