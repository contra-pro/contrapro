"use client";
import {InspectionReportButton,type ReportInfo} from "./inspection-report";
import {ActionIcon} from "../signing/action-icon";
import {useEffect,useState} from "react";
import type {Locale} from "../i18n/locales";
import {rentalDateTime} from "../i18n/presentation";
import {sendOperation} from "../operations/client";
import type {RentalOperations} from "../operations/model";
import {formatRentalMad} from "./form";
import {readInspectionHistory} from "./inspection-workspace";
import {fetchRentalAction} from "./amendment-workspace";
import {readAmendment} from "./amendments";
import {sendSigning} from "../signing/workspace";
import type {Session} from "../signing/model";

export function RentalRecordDetails({id,locale,info=null,documents=false}:{id:string;locale:Locale;info?:ReportInfo|null;documents?:boolean}){
 const [open,setOpen]=useState(false);
 const ar=locale==="ar";
 return <details onToggle={e=>setOpen(e.currentTarget.open)}>
   <summary>{documents?(ar?"التفاصيل والوثائق":"Détails et PDF"):(ar?"تفاصيل":"Détails")}</summary>
   {open&&<RecordContent info={info} key={id+locale} id={id} locale={locale} documents={documents}/>}
 </details>;
}

function RecordContent({id,locale,documents,info}:{info:ReportInfo|null;id:string;locale:Locale;documents:boolean}){
 const ar=locale==="ar";
 const [finance,setFinance]=useState<RentalOperations|null>(null);
 const [inspection,setInspection]=useState<ReturnType<typeof readInspectionHistory>|null>(null);
 const [files,setFiles]=useState<{id:string;label:string}[]>([]);
 const [busy,setBusy]=useState(false),[failure,setFailure]=useState(false),[loaded,setLoaded]=useState(false);
 useEffect(()=>{
   let live=true;
   const request=(action:string)=>fetchRentalAction(locale,{action,id});
   const financial=sendOperation<RentalOperations>(locale,"rental",{rentalId:id});
   const physical=request("inspections").then(readInspectionHistory);
   const signed=async()=>{
     if(!documents)return [];
     const [list,links]=await Promise.all([sendSigning(locale,"list",{rentalId:id}),request("amendments").catch(()=>null)]);
     if(!Array.isArray(list)||list.some(row=>row?.rentalId!==id))throw Error("unavailable");
     const refs=Array.isArray(links)?links.map(readAmendment).filter(a=>a.rentalId===id):[];
     return (list as Session[]).filter(row=>row.state==="completed").map(row=>{
       const match=refs.find(a=>a.artifactId&&a.artifactId===row.artifactId);
       const label=match?match.reference:refs.some(a=>a.rootSessionId===row.id)?(ar?"العقد الأصلي":"Contrat original"):"PDF v"+row.original.rentalVersion;
       return {id:row.id,label};
     });
   };
   void Promise.allSettled([financial,physical,signed()]).then(([money,reading,docs])=>{
     if(!live)return;
     if(money.status==="fulfilled")setFinance(money.value);
     if(reading.status==="fulfilled")setInspection(reading.value);
     if(docs.status==="fulfilled")setFiles(docs.value);
     setLoaded(true);
   });
   return ()=>{live=false;};
 },[id,locale,documents,ar]);
 const departure=inspection?.items.find(x=>x.stage==="departure")?.payload;
 const returned=inspection?.items.find(x=>x.stage==="return")?.payload;
 async function download(file:{id:string;label:string}){
   setBusy(true);setFailure(false);
   try{
     const pdf=await sendSigning(locale,"final-pdf",{sessionId:file.id},undefined,true) as Blob;
     const a=document.createElement("a"),url=URL.createObjectURL(pdf);
     a.href=url;a.download=file.label.replace(/[^\p{L}\p{N}_-]/gu,"-")+"-"+id.slice(0,8)+".pdf";
     window.setTimeout(()=>URL.revokeObjectURL(url),60000);a.click();
   }catch{setFailure(true)}finally{setBusy(false)}
 }
 if(!loaded)return <small role="status">{ar?"تحميل…":"Chargement…"}</small>;
 return <div style={{overflowWrap:"anywhere",display:"grid",gap:6}}>
   {returned&&<span>{ar?"الإرجاع الفعلي":"Retour effectif"} · <bdi>{rentalDateTime(locale,returned.occurredAt)}</bdi></span>}
   {departure&&returned&&returned.mileage>=departure.mileage&&<span>{documents&&<>{ar?"المسافة المقطوعة":"Distance parcourue"} </>}<bdi dir="ltr">{returned.mileage-departure.mileage} km</bdi></span>}
   {documents&&departure&&returned&&<span>{ar?"الوقود عند التسليم والإرجاع":"Carburant départ / retour"} · <bdi dir="ltr">{departure.fuelLevel}/4 → {returned.fuelLevel}/4</bdi></span>}
   {finance&&<>
     <span>{ar?"الكراء":"Loyer"} · <bdi>{formatRentalMad(BigInt(finance.totalMinor??(BigInt(finance.paidMinor)+BigInt(finance.remainingMinor))))}</bdi></span>
     <span>{ar?"المتبقي":"Reste à payer"} · <bdi>{formatRentalMad(BigInt(finance.remainingMinor))}</bdi></span>
     <span>{ar?"الضمان المحتفظ به":"Caution détenue"} · <bdi>{formatRentalMad(BigInt(finance.depositHeldMinor))}</bdi></span>
   </>}
   {(!finance||!returned)&&<small>{ar?"بعض التفاصيل غير متاحة":"Certaines données sont indisponibles."}</small>}
   {files.map(file=><button type="button" key={file.id} disabled={busy} onClick={()=>void download(file)}><ActionIcon name="download"/>{ar?"تنزيل":"Télécharger"} <bdi>{file.label}</bdi></button>)}
   {documents&&info&&returned&&<InspectionReportButton locale={locale} info={info} start={departure} end={returned}/>}
   {documents&&!files.length&&<small>{ar?"لا توجد وثائق موقعة متاحة":"Aucun PDF signé accessible."}</small>}
   {failure&&<small role="alert">{ar?"تعذر التنزيل":"Téléchargement indisponible."}</small>}
 </div>;
}
