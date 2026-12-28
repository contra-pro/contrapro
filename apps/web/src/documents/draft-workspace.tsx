"use client";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n/locales";
import type { Template } from "./model";
import type { PreviewArtifact } from "./service";
import { sendDocument,documentOutcomeUncertain } from "./client";
import { documentMessages } from "./messages";
import { ClauseChoice } from "./clause-workspace";
import styles from "./workspace.module.css";
import {workflowCopy,type Workflow} from '../rentals/workflow';
type ConfigurationAttempt={rentalId:string;templateVersionId:string;issueDate:string;custom:Record<string,string>;expectedRevision:number;requestId:string;clauseVersions?:string[]};
function configurationMatches(value:unknown,attempt:ConfigurationAttempt){
  if(!value||typeof value!=="object")return false;const v=value as Record<string,unknown>;
  if(v.templateVersionId!==attempt.templateVersionId||v.issueDate!==attempt.issueDate||v.revision!==attempt.expectedRevision+1||!v.custom||typeof v.custom!=="object"||Array.isArray(v.custom))return false;
  const custom=v.custom as Record<string,unknown>;
  const savedClauses=v.clauseVersions;
  return Object.keys(custom).length===Object.keys(attempt.custom).length&&Object.entries(attempt.custom).every(([k,x])=>custom[k]===x)&&(attempt.clauseVersions===undefined?savedClauses===undefined:Array.isArray(savedClauses)&&savedClauses.length===attempt.clauseVersions.length&&attempt.clauseVersions.every((id,i)=>savedClauses[i]===id));
}

export function DraftPreview({locale,rentalId,onReady,checkConfirmation}:{locale:Locale;rentalId:string;onReady?:(ready:boolean)=>void;checkConfirmation?:()=>Promise<Workflow>}) {
  const c=documentMessages(locale),ar=locale==="ar",[templates,setTemplates]=useState<Template[]>([]),[selected,setSelected]=useState(""),[custom,setCustom]=useState<Record<string,string>>({}),[date,setDate]=useState(()=>new Date().toISOString().slice(0,10)),[revision,setRevision]=useState(0);
  const [artifact,setArtifact]=useState<PreviewArtifact|null>(null),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[url,setUrl]=useState(""),[retry,setRetry]=useState<string|null>(null),flight=useRef(false);
  const [override,setOverride]=useState(false),[clauses,setClauses]=useState<string[]>([]);
  const [workflow,setWorkflow]=useState<Workflow|null>(null),[configurationUnknown,setConfigurationUnknown]=useState(false),w=workflowCopy(locale);
  const configurationAttempt=useRef<ConfigurationAttempt|null>(null),configurationRecovered=useRef(false);
  const version=templates.flatMap(t=>t.versions).find(v=>v.id===selected);
  useEffect(()=>{onReady?.((checkConfirmation?workflow?.document.ready===true:!!artifact&&!artifact.stale)&&!dirty&&!busy&&!retry&&!configurationUnknown);},[artifact,dirty,busy,retry,onReady,checkConfirmation,workflow,configurationUnknown]);
  async function load(){
    if(checkConfirmation){onReady?.(false);setWorkflow(null);}
    const [items,input,state,current,selection]=await Promise.all([sendDocument(locale,"list"),sendDocument(locale,"draft-input",{rentalId}),sendDocument(locale,"preview-state",{rentalId}),checkConfirmation?.(),sendDocument(locale,"selection",{rentalId})]);
    setTemplates((items as Template[]).filter(t=>!t.archived));
    if(configurationAttempt.current){if(!configurationMatches(input,configurationAttempt.current)){setWorkflow(null);setConfigurationUnknown(true);setError(w.configurationUnknown);return;}configurationAttempt.current=null;configurationRecovered.current=true;}
    if(input){const v=input as {templateVersionId:string;custom:Record<string,string>;issueDate:string;revision:number;clauseVersions?:string[]};setSelected(v.templateVersionId);setCustom(v.custom);setDate(v.issueDate);setRevision(v.revision);setOverride(!!v.clauseVersions);setClauses(v.clauseVersions??[]);}else{setSelected(typeof selection==="string"&&selection?selection:(items as Template[]).find(t=>t.isDefault&&!t.archived)?.versions[0]?.id??"");setCustom({});setRevision(0);setOverride(false);setClauses([]);}
    setArtifact(state as PreviewArtifact|null);setWorkflow(current??null);setConfigurationUnknown(false);setDirty(false);setUrl('');
  }
  useEffect(()=>{let live=true;void Promise.all([sendDocument(locale,"list"),sendDocument(locale,"draft-input",{rentalId}),sendDocument(locale,"preview-state",{rentalId}),checkConfirmation?.(),sendDocument(locale,"selection",{rentalId})]).then(([items,input,state,current,selection])=>{
    if(!live)return;setTemplates((items as Template[]).filter(t=>!t.archived));if(input){const v=input as {templateVersionId:string;custom:Record<string,string>;issueDate:string;revision:number;clauseVersions?:string[]};setSelected(v.templateVersionId);setCustom(v.custom);setDate(v.issueDate);setRevision(v.revision);setOverride(!!v.clauseVersions);setClauses(v.clauseVersions??[]);}else{setSelected(typeof selection==="string"&&selection?selection:(items as Template[]).find(t=>t.isDefault&&!t.archived)?.versions[0]?.id??"");setCustom({});setRevision(0);setOverride(false);setClauses([]);}setArtifact(state as PreviewArtifact|null);setWorkflow(current??null);
  }).catch(()=>{if(live){setError(c.errors.unavailable);setWorkflow(null);}});return()=>{live=false;};},[locale,rentalId,c.errors.unavailable,checkConfirmation]);
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
  const autoOpened=useRef("");
  useEffect(()=>{
    if(!artifact||artifact.stale||dirty||busy||url||retry||configurationUnknown||error||autoOpened.current===artifact.requestId)return;
    if(!window.document.getElementById("rental-documents")?.closest('[data-pane="actions"]:not([hidden])'))return;
    autoOpened.current=artifact.requestId;
    void run(async()=>setUrl(URL.createObjectURL(await sendDocument(locale,"preview-download",{rentalId,requestId:artifact.requestId},true) as Blob)));
  });
  async function run(work:()=>Promise<void>){if(flight.current)return;flight.current=true;setBusy(true);setError("");try{await work();}catch(e){const code=e instanceof Error?e.message:"unavailable";if(checkConfirmation)setWorkflow(null);setError(c.errors[code as keyof typeof c.errors]??c.errors.unavailable);}finally{flight.current=false;setBusy(false);}}
  function change(){onReady?.(false);configurationRecovered.current=false;setDirty(true);setUrl("");}
  async function generate(){
    let requestId=retry;
    if(!requestId){
      if(!configurationRecovered.current){const input:ConfigurationAttempt={rentalId,templateVersionId:selected,issueDate:date,custom:{...custom},expectedRevision:revision,requestId:crypto.randomUUID(),...(override?{clauseVersions:[...clauses]}:{})};configurationAttempt.current=input;
        try{await sendDocument(locale,"draft-configure",input);configurationAttempt.current=null;}catch(e){if(documentOutcomeUncertain(e))setConfigurationUnknown(true);else configurationAttempt.current=null;throw e;}setRevision(v=>v+1);
      }
      configurationRecovered.current=false;requestId=crypto.randomUUID();setRetry(requestId);
    }
    try{const a=await sendDocument(locale,"preview-generate",{rentalId,requestId}) as PreviewArtifact;autoOpened.current=requestId;setArtifact(a);setDirty(false);setRetry(null);if(checkConfirmation)setWorkflow(await checkConfirmation());setUrl(URL.createObjectURL(await sendDocument(locale,"preview-download",{rentalId,requestId},true) as Blob));}
    catch(e){if(!documentOutcomeUncertain(e))setRetry(null);throw e;}
  }
  return <section className={styles.root} dir={ar?"rtl":"ltr"} aria-busy={busy}><h2>{ar?"معاينة المسودة قبل التأكيد":"Aperçu du brouillon avant confirmation"}</h2>
    <p>{ar?"معاينة غير نهائية وغير موقعة. لا تصدر عقداً ولا ترسل دعوات. أعد المعاينة بعد أي تعديل.":"Aperçu non final et non signé. Aucun contrat émis ni invitation envoyée. Régénérez après toute modification."}</p>
    {error&&<p role="alert">{error}</p>}
    {checkConfirmation&&<p role="status" aria-live="polite">{configurationUnknown?w.configurationUnknown:!workflow?w.unknown:workflow.document.mode==='none'?w.noTemplate:workflow.document.templateArchived||workflow.document.reason==='template-unavailable'?w.archived:workflow.document.ready&&!dirty?w.ready:w.required}</p>}
    {(dirty||artifact?.stale)&&<p role="alert">{ar?"المعاينة قديمة. احفظ القيم وأعد إنشاء المعاينة قبل التأكيد.":"Aperçu périmé. Enregistrez les valeurs et régénérez avant confirmation."}</p>}
    <details key={artifact&&!dirty&&!artifact.stale?"ready":"edit"} open={!artifact||dirty||artifact.stale||configurationUnknown}><summary>{ar?"خيارات متقدمة":"Options avancées"}</summary>
    <fieldset disabled={busy||!!retry||configurationUnknown}>
      <label>{c.template}<select value={selected} onChange={e=>{change();setSelected(e.target.value);setCustom({});}}><option value="">—</option>{templates.flatMap(t=>t.versions.map(v=><option key={v.id} value={v.id}>{t.name} · {v.revision}</option>))}</select></label>
      <label>{c.issueDate}<input type="date" required value={date} onChange={e=>{change();setDate(e.target.value);}}/></label>
      {version?.config.custom.map(k=><label key={k}>{k}<input maxLength={2000} required={version.config.mappings.some(m=>m.field===`custom.${k}`&&m.required)} value={custom[k]??""} onChange={e=>{change();setCustom({...custom,[k]:e.target.value});}}/></label>)}
      <label><input type="checkbox" checked={override} onChange={e=>{change();setOverride(e.target.checked);setClauses(version?.config.clauseVersions??[]);}}/>{ar?"تخصيص اختيار البنود لهذا العقد":"Personnaliser la sélection des clauses pour ce contrat"}</label>
      {override&&<ClauseChoice locale={locale} value={clauses} change={v=>{change();setClauses(v);}}/>}
      <button type="button" data-guide={!artifact||dirty||artifact.stale?"next":undefined} disabled={!selected||!date} onClick={()=>void run(generate)}>{ar?"حفظ وإعادة إنشاء المعاينة":"Enregistrer et régénérer l’aperçu"}</button>
    </fieldset></details>
    {retry&&<button type="button" disabled={busy} onClick={()=>void run(generate)}>{c.retry}</button>}
    <button type="button" disabled={busy} onClick={()=>void run(load)}>{ar?"تحديث الحالة":"Actualiser l’état"}</button>
    {artifact&&!artifact.stale&&!dirty&&<button type="button" data-guide={!url?"next":undefined} disabled={busy} onClick={()=>void run(async()=>setUrl(URL.createObjectURL(await sendDocument(locale,"preview-download",{rentalId,requestId:artifact.requestId},true) as Blob)))}>{c.preview}</button>}
    {url&&<section><a href={url} download="apercu-non-final.pdf">{c.download}</a><button type="button" onClick={()=>setUrl("")}>{c.cancel}</button><iframe title={c.preview} src={url} className={styles.preview}/></section>}
  </section>;
}
