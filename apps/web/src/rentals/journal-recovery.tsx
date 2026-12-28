"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import type {Locale} from '../i18n/locales';
import {isRecord,isUuid} from '../../../../packages/application/src/agency-management';
type Send=(action:string,input:Record<string,unknown>)=>Promise<unknown>;
const copy={fr:{title:'Actions interrompues',help:'Si une action a été coupée (navigateur fermé, connexion perdue), reprenez-la ici. Rien n’est renvoyé automatiquement.',load:'Actualiser les commandes',resume:'Reprendre la commande originale',resolve:'Vérifier puis abandonner sans effet',prepared:'Préparée, résultat à vérifier',confirmed:'Exécution confirmée',refused:'Commande refusée, aucun effet de cette tentative',abandoned:'Abandon sans effet confirmé',verification_required:'Vérification indépendante nécessaire',unavailable:'La commande reste conservée. Impossible de confirmer son résultat ; actualisez avant toute nouvelle action.',pending:'Une vérification est en cours. Actualisez avant toute nouvelle action.',previous:'Page précédente',next:'Page suivante',others:'Inclure les commandes des autres opérateurs',kinds:{create:'Création de location',payment:'Paiement ou caution',update:'Brouillon',driver:'Conducteur secondaire',locations:'Lieux', 'signer-select':'Signataire',select:'Modèle de contrat','draft-configure':'Configuration du brouillon',confirm:'Confirmation',cancel:'Annulation',departure:'Départ',return:'Retour',extend:'Prolongation','archive-mark':'Archivage'}},ar:{title:'العمليات المتوقفة',help:'بعد انقطاع الاتصال أو إغلاق المتصفح، استرجع الأمر الأصلي من هنا. لا تتم إعادة الإرسال تلقائياً.',load:'تحديث الأوامر',resume:'استئناف الأمر الأصلي',resolve:'التحقق ثم الإلغاء دون أثر',prepared:'تم التحضير، يجب التحقق من النتيجة',confirmed:'تم تأكيد التنفيذ',refused:'تم رفض الأمر دون أثر لهذه المحاولة',abandoned:'تم تأكيد الإلغاء دون أثر',verification_required:'يلزم تحقق مستقل',unavailable:'الأمر محفوظ. تعذر تأكيد النتيجة؛ حدّث المعلومات قبل أي إجراء جديد.',pending:'التحقق جارٍ. حدّث المعلومات قبل أي إجراء جديد.',previous:'الصفحة السابقة',next:'الصفحة التالية',others:'إظهار أوامر المشغّلين الآخرين',kinds:{create:'إنشاء كراء',payment:'دفعة أو ضمان',update:'المسودة',driver:'السائق الثاني',locations:'أماكن التسليم','signer-select':'الموقّع',select:'نموذج العقد','draft-configure':'إعداد المسودة',confirm:'التأكيد',cancel:'الإلغاء',departure:'التسليم',return:'الإرجاع',extend:'التمديد','archive-mark':'الأرشفة'}}};
export const journalCopy=(locale:Locale)=>copy[locale];
async function sendJournal(locale:Locale,action:string,input:Record<string,unknown>){
 const response=await fetch(`/${locale}/app/journal-action`,{method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,input})});
 const value:unknown=await response.json();if(!response.ok||!isRecord(value)||value.ok!==true)throw Error('unavailable');return value.value;
}
type Item={id:string;kind:keyof typeof copy.fr.kinds;state:'prepared'|'verification_required'|'confirmed'|'refused'|'abandoned';revision:number;canExecute?:boolean};
function items(value:unknown):Item[]{
 if(!isRecord(value)||!Array.isArray(value.items)||value.items.length>20)throw Error('unavailable');
 return value.items.map(x=>{if(!isRecord(x)||!isUuid(x.id)||!Object.hasOwn(copy.fr.kinds,String(x.kind))||!['prepared','verification_required','confirmed','refused','abandoned'].includes(String(x.state))||!Number.isSafeInteger(x.revision)||Number(x.revision)<1)throw Error('unavailable');return x as Item;});
}
export function JournalRecovery({locale,send}:{locale:Locale;send?:Send}){
 const c=journalCopy(locale),[entries,setEntries]=useState<Item[]>([]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[page,setPage]=useState(1),[others,setOthers]=useState(false),[canOthers,setCanOthers]=useState(false),flight=useRef(false);
 const [outcome,setOutcome]=useState("");
 const call=useCallback((action:string,input:Record<string,unknown>)=>send?send(action,input):sendJournal(locale,action,input),[send,locale]);
 const load=useCallback(async()=>{if(flight.current)return;flight.current=true;setBusy(true);setMessage('');setOutcome('');try{const raw=await call('list',{page,unresolvedOnly:false,includeOthers:others});setEntries(items(raw));setCanOthers(isRecord(raw)&&raw.canReconcileOthers===true);}catch{setMessage(c.unavailable);}finally{flight.current=false;setBusy(false);}},[call,page,others,c.unavailable]);
 useEffect(()=>{
  let active=true;flight.current=true;
  void call('list',{page,unresolvedOnly:false,includeOthers:others}).then(raw=>{if(active){setEntries(items(raw));setCanOthers(isRecord(raw)&&raw.canReconcileOthers===true);setMessage('');}}).catch(()=>{if(active)setMessage(c.unavailable);}).finally(()=>{if(active){flight.current=false;setBusy(false);}});
  return()=>{active=false;flight.current=false;};
 },[call,page,others,c.unavailable]);
 async function action(item:Item,mode:'execute'|'resolve'){
  if(flight.current)return;flight.current=true;setBusy(true);setMessage('');setOutcome('');
  try{const value=await call(mode,{id:item.id});if(!isRecord(value)||value.id!==item.id)throw Error();
   if(value.state==='pending-verification'){setMessage(c.pending);return;}
   const updated=items({items:[{...item,state:value.state,revision:value.revision}]})[0]!;setEntries(all=>all.map(x=>x.id===item.id?updated:x));
   if(updated.state==="confirmed"||updated.state==="refused"||updated.state==="abandoned")setOutcome(c[updated.state]);
  }catch{setMessage(c.unavailable);}finally{flight.current=false;setBusy(false);}
 }
 const open=entries.filter(x=>x.state==='prepared'||x.state==='verification_required').length;
 if(!message&&!busy&&!open&&!others&&!canOthers&&page===1&&entries.length<20)return outcome?<p role="status" dir={locale==="ar"?"rtl":"ltr"}>{outcome}</p>:null;
 return <section dir={locale==='ar'?'rtl':'ltr'} aria-busy={busy} aria-label={c.title} className="v41-panel">{outcome&&<p role="status">{outcome}</p>}{message&&<p role="alert">{message}</p>}<details><summary>{c.title}{open>0?` (${open})`:''}</summary><p>{c.help}</p>
  <button type="button" disabled={busy} onClick={()=>void load()}>{c.load}</button>
  {canOthers&&<label><input type="checkbox" checked={others} disabled={busy} onChange={e=>{setOutcome('');setPage(1);setOthers(e.target.checked);}}/>{c.others}</label>}
  {!open&&!busy&&!message&&<p>{locale==="ar"?"لا توجد عمليات لاستئنافها في هذه الصفحة.":"Aucune action à reprendre sur cette page."}</p>}
  <ul>{entries.map(item=><li key={item.id} hidden={item.state==="confirmed"||item.state==="refused"||item.state==="abandoned"}><span>{c.kinds[item.kind]}</span> · <span role="status">{c[item.state]}</span>
   {item.state==='prepared'&&item.canExecute!==false&&<button type="button" disabled={busy} onClick={()=>void action(item,'execute')}>{c.resume}</button>}
   {item.state==='prepared'&&<button type="button" disabled={busy} onClick={()=>void action(item,'resolve')}>{c.resolve}</button>}
  </li>)}</ul>
  <button type="button" disabled={busy||page===1} onClick={()=>{setOutcome("");setPage(p=>p-1);}}>{c.previous}</button><button type="button" disabled={busy||entries.length!==20} onClick={()=>{setOutcome("");setPage(p=>p+1);}}>{c.next}</button></details>
 </section>;
}
