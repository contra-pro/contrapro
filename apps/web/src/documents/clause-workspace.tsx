"use client";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n/locales";
import type { ClauseVersion } from "./clauses";
import { sendDocument } from "./client";
import { documentMessages } from "./messages";

export function ClauseManager({locale}:{locale:Locale}) {
  const ar=locale==="ar",c=documentMessages(locale),[versions,setVersions]=useState<ClauseVersion[]>([]),[edit,setEdit]=useState<ClauseVersion|null>(null),[title,setTitle]=useState(""),[fr,setFr]=useState(""),[arabic,setArabic]=useState(""),[enabled,setEnabled]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState("");
  type Save = {id:string;expectedRevision:number;title:string;fr:string;ar:string;enabled:boolean};
  const flight=useRef(false),intent=useRef<Save|null>(null),[pending,setPending]=useState(false),[loadFailed,setLoadFailed]=useState(false),[saved,setSaved]=useState(false);
  const reloadCopy=ar?"إعادة تحميل البنود":"Recharger les clauses",verifyCopy=ar?"التحقق من الحفظ":"Vérifier la sauvegarde";
  const uncertainCopy=ar?"لم يتأكد الحفظ. تحقق من البنود دون إرسال حفظ جديد. أبقِ هذه الصفحة مفتوحة؛ لا تنشئ البند مرة أخرى.":"Sauvegarde non confirmée. Vérifiez les clauses sans envoyer de nouvelle sauvegarde. Gardez cette page ouverte ; ne recréez pas la clause.";
  function rows(value:unknown):ClauseVersion[]{
    if(!Array.isArray(value)||!value.every(v=>v&&typeof v==="object"&&["id","clauseId","agencyId","title","fr","ar"].every(k=>typeof v[k]==="string")&&["id","clauseId","agencyId"].every(k=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v[k]))&&Number.isSafeInteger(v.revision)&&v.revision>0&&typeof v.enabled==="boolean"))throw Error("unavailable");
    return value;
  }
  function matches(v:ClauseVersion,current:Save){return v.clauseId===current.id&&v.revision===current.expectedRevision+1&&v.title===current.title.trim()&&v.fr===current.fr&&v.ar===current.ar&&v.enabled===current.enabled;}
  async function load(){try{
    const next=rows(await sendDocument(locale,"clauses"));setVersions(next);setLoadFailed(false);
    const current=intent.current;
    if(current){const matches=next.filter(v=>v.clauseId===current.id&&v.revision===current.expectedRevision+1);
      if(matches.length===1&&matches[0]!.title===current.title.trim()&&matches[0]!.fr===current.fr&&matches[0]!.ar===current.ar&&matches[0]!.enabled===current.enabled){intent.current=null;setPending(false);reset();setError("");setSaved(true);}
    }
  }catch{setLoadFailed(true);}}
  useEffect(()=>{let live=true;sendDocument(locale,"clauses").then(v=>{if(live){setVersions(rows(v));setLoadFailed(false);}}).catch(()=>{if(live)setLoadFailed(true);});return()=>{live=false;};},[locale]);
  function reset(){setEdit(null);setTitle("");setFr("");setArabic("");setEnabled(true);}
  async function reload(){if(flight.current)return;flight.current=true;setBusy(true);try{await load();}finally{flight.current=false;setBusy(false);}}
  async function save(){if(flight.current||intent.current)return;flight.current=true;setBusy(true);setError("");setSaved(false);
    const input:Save={id:edit?.clauseId??crypto.randomUUID(),expectedRevision:edit?.revision??0,title,fr,ar:arabic,enabled};intent.current=input;
    try{const [ack]=rows([await sendDocument(locale,"clause-save",input)]);if(!ack||!matches(ack,input))throw Error("unavailable");intent.current=null;setPending(false);reset();setSaved(true);await load();}
    catch(e){const code=e instanceof Error?e.message:"unavailable";
      if(["invalid","forbidden","conflict","quota","restricted"].includes(code)){intent.current=null;setPending(false);setError(c.errors[code as keyof typeof c.errors]);}
      else{setPending(true);setError("");}
    }finally{flight.current=false;setBusy(false);}
  }
  return <section dir={ar?"rtl":"ltr"}><h2>{ar?"بنود العقد":"Clauses du contrat"}</h2>
    <p>{ar?"تضاف البنود في ملحق. راجع الصياغة قانونياً؛ لا تتغير الإصدارات السابقة.":"Les clauses sont ajoutées en annexe. Faites valider leur rédaction ; les versions précédentes sont conservées."}</p>
    {error&&<p role="alert">{error}</p>}{loadFailed&&<p role="alert">{c.errors.unavailable}</p>}
    {pending&&<p role="alert">{uncertainCopy}</p>}
    {(loadFailed||pending)&&<button type="button" disabled={busy} onClick={()=>void reload()}>{pending?verifyCopy:reloadCopy}</button>}
    <p role="status" aria-live="polite">{busy?c.loading:saved?c.success:""}</p>
    <form onSubmit={e=>{e.preventDefault();void save();}}>
      <fieldset disabled={busy||pending}><legend>{edit?c.edit:ar?"إضافة بند":"Ajouter une clause"}</legend>
        <label>{ar?"عنوان البند":"Titre de la clause"}<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label>Français<textarea lang="fr" dir="ltr" required maxLength={8000} value={fr} onChange={e=>setFr(e.target.value)}/></label>
        <label>العربية<textarea lang="ar" dir="rtl" required maxLength={8000} value={arabic} onChange={e=>setArabic(e.target.value)}/></label>
        <label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>{ar?"مفعّل":"Activée"}</label>
        <button type="submit">{c.save}</button><button type="button" onClick={reset}>{c.cancel}</button>
      </fieldset>
    </form>
    <ul>{versions.map(v=><li key={v.id}>{v.title} · {v.revision} · {v.enabled?(ar?"مفعّل":"Activée"):(ar?"معطّل":"Désactivée")}
      <button type="button" disabled={busy||pending||versions.some(x=>x.clauseId===v.clauseId&&x.revision>v.revision)} onClick={()=>{setSaved(false);setEdit(v);setTitle(v.title);setFr(v.fr);setArabic(v.ar);setEnabled(v.enabled);}}>{c.edit}</button>
      <details><summary>{c.versions}</summary><p lang="fr" dir="ltr">{v.fr}</p><p lang="ar" dir="rtl">{v.ar}</p></details>
    </li>)}</ul>
  </section>;
}

export function ClauseChoice({locale,value,change}:{locale:Locale;value:string[];change:(ids:string[])=>void}) {
  const [versions,setVersions]=useState<ClauseVersion[]>([]),[error,setError]=useState(false),c=documentMessages(locale);
  async function load(){try{setVersions(await sendDocument(locale,"clauses") as ClauseVersion[]);setError(false);}catch{setError(true);}}
  useEffect(()=>{let live=true;sendDocument(locale,"clauses").then(v=>{if(live)setVersions(v as ClauseVersion[]);}).catch(()=>{if(live)setError(true);});return()=>{live=false;};},[locale]);
  return <fieldset><legend>{locale==="ar"?"البنود وترتيبها في الملحق":"Clauses et ordre dans l’annexe"}</legend>
    {error&&<p role="alert">{c.errors.unavailable}<button type="button" onClick={()=>void load()}>{c.retry}</button></p>}
    <ol>{value.map((id,i)=><li key={id}>{versions.find(v=>v.id===id)?.title??c.loading}
      <button type="button" disabled={i===0} aria-label={locale==="ar"?"نقل إلى الأعلى":"Monter"} onClick={()=>{const next=[...value];[next[i-1],next[i]]=[next[i]!,next[i-1]!];change(next);}}>↑</button>
      <button type="button" onClick={()=>change(value.filter(v=>v!==id))}>{c.remove}</button>
    </li>)}</ol>
    <label>{locale==="ar"?"إضافة إصدار بند":"Ajouter une version de clause"}<select value="" onChange={e=>{if(e.target.value)change([...value,e.target.value]);}}><option value="">—</option>{versions.filter(v=>!value.includes(v.id)).map(v=><option key={v.id} value={v.id}>{v.title} · {v.revision} · {v.enabled?"✓":"—"}</option>)}</select></label>
  </fieldset>;
}
