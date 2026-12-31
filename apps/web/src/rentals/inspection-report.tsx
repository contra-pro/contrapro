"use client";
import {useRef,useState} from "react";
import type {OperationalInspection as Reading} from "../../../../packages/application/src/rentals/operational-inspection";
import type {Locale} from "../i18n/locales";
import {ActionIcon} from "../signing/action-icon";
import {casablancaWall} from "./casablanca";
import {inspectionCopy} from "./inspection-copy";

export type ReportInfo={reference:string;client:string;vehicle:string};
type Props={locale:Locale;info:ReportInfo;start:Reading|undefined;end:Reading|undefined};
type Row=[string,string,string];
export function reportRows({locale,info,start,end}:Props):Row[]{
  const ar=locale==="ar", c=inspectionCopy(locale);
  const rows:Row[]=[
    [ar?"العقد":"Contrat",info.reference,""],
    [ar?"العميل":"Client",info.client,""],
    [ar?"السيارة":"Véhicule",info.vehicle,""]
  ];
  if(!start&&!end) throw Error("No readings");
  if(start&&end){
    const km=end.mileage-start.mileage;
    rows.push([ar?"المسافة المقطوعة":"Distance parcourue",km>=0?km+" km":"—",""]);
    const diff=end.fuelLevel-start.fuelLevel;
    rows.push([ar?"تغيّر الوقود":"Écart de carburant",(diff>0?"+":"")+diff+"/4",""]);
  }
  const time=(r:Reading)=>casablancaWall(r.occurredAt).replace(/^(....)-(..)-(..)T/,"$3/$2/$1 ");
  function pair(label:string,get:(r:Reading)=>string){
    rows.push([label,start?get(start):"—",end?get(end):"—"]);
  }
  pair(ar?"الوقت الفعلي بالدار البيضاء":"Heure réelle (Casablanca)",time);
  pair(ar?"العداد":"Kilométrage",r=>r.mileage+" km");
  pair(ar?"الوقود":"Carburant",r=>r.fuelLevel+"/4");
  pair(c.exterior,r=>r.exterior==="good"?c.good:c.attention);
  pair(c.interior,r=>r.interior==="good"?c.good:c.attention);
  pair(c.damagePresent,r=>r.damagePresent?r.damage:c.no);
  pair(c.notes,r=>r.notes||"—");
  pair(ar?"صالحة للكراء":"Apte à la location",r=>r.roadworthy?c.yes:ar?"لا":"Non");
  return rows;
}

// Canvas uses the browser's Arabic shaping and bidirectional text support.
export async function renderReport(props:Props){
  const {PDFDocument}=await import("pdf-lib");
  const pdf=await PDFDocument.create(), ar=props.locale==="ar";
  const title=ar?"تقرير فحص السيارة":"Rapport d’inspection du véhicule";
  pdf.setTitle(title+" · "+props.info.reference);
  const canvas=document.createElement("canvas");
  canvas.width=1785;canvas.height=2526;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Canvas unavailable");
  const g=ctx;
  g.scale(3,3);
  const blue="#2156db",ink="#102344",muted="#465b76",light="#eef4ff";
  const x=(left:number,w:number)=>ar?595-left-w:left;
  function box(left:number,y:number,w:number,h:number,color:string){
    g.fillStyle=color;g.fillRect(x(left,w),y,w,h);
  }
  function label(s:string,left:number,y:number,w:number,size=10,bold=false,color=ink){
    g.fillStyle=color;g.font=(bold?"bold ":"")+size+'px "DejaVu Sans", Arial, Tahoma, sans-serif';
    g.direction=/^[+\d-]/.test(s)||!ar&&!/[\u0600-\u06ff]/.test(s)?"ltr":"rtl";
    g.textAlign=ar?"right":"left";
    g.fillText(s,x(left,w)+(ar?w:0),y,w);
  }
  function wrap(s:string,w:number,bold:boolean){
    g.font=(bold?"bold ":"")+'10px "DejaVu Sans", Arial, Tahoma, sans-serif';
    const lines:string[]=[];
    let line="";
    for(const word of s.split(/(\s+)/u)){
      if(g.measureText(line+word).width>w&&line){lines.push(line);line="";}
      for(const ch of word){
        if(g.measureText(line+ch).width>w&&line){lines.push(line);line="";}
        if(line||ch.trim())line+=ch;
      }
    }
    lines.push(line);
    return lines;
  }
  let y=0;
  function header(){
    box(0,0,595,842,"white");box(0,0,595,5,blue);
    label("SmartRentSign",32,37,190,13,true,blue);
    label(props.info.reference,385,37,178,11,true);
    label(title,32,73,531,21,true);
    label(ar?"وثيقة مستقلة غير موقعة مبنية على الفحوصات المسجلة":"Document indépendant non signé · Relevés enregistrés",32,95,531,10,false,muted);
    box(32,793,531,1,"#d6e0ef");
    label(ar?"يبقى العقد الموقّع دون تغيير":"Le contrat signé reste inchangé.",32,812,400,9,false,muted);
    label(String(pdf.getPageCount()+1),535,812,28,10,true,blue);
    y=119;
  }
  async function flush(){
    const image=await pdf.embedPng(canvas.toDataURL("image/png"));
    pdf.addPage([595,842]).drawImage(image,{x:0,y:0,width:595,height:842});
  }
  function headings(){
    box(32,y,531,31,"#16396f");
    label(ar?"بيانات الفحص":"Relevé",41,y+20,137,10,true,"white");
    label(props.start?(ar?"التسليم":"Départ"):(ar?"التسليم غير متوفر":"Départ indisponible"),197,y+20,169,10,true,"white");
    label(props.end?(ar?"الإرجاع":"Retour"):(ar?"الإرجاع غير مسجل":"Retour non enregistré"),385,y+20,169,10,true,"white");
    y+=31;
  }
  header();
  let table=false;
  for(const [key,a,b] of reportRows(props)){
    if(!table&&b){table=true;if(y>695){await flush();header();}else y+=20;headings();}
    const cols=table?[key,a,b]:[key,a], widths=table?[137,169,169]:[137,357];
    const lines=cols.map((s,i)=>wrap(s,widths[i]!,i===0));
    const length=Math.max(...lines.map(col=>col.length));
    let offset=0;
    while(offset<length){
      if(y+32>776||(offset===0&&length<=35&&y+16+16*length>776)){
        await flush();header();if(table)headings();
      }
      const count=Math.min(length-offset,Math.floor((776-y-16)/16));
      const height=16+16*count;
      box(32,y,531,height,table?"#f7f9fc":light);
      box(32,y+height-1,531,1,"#dce5f1");
      lines.forEach((col,i)=>{
        const part=i===0&&offset>=col.length?[key+(ar?" (تابع)":" (suite)")]:col.slice(offset,offset+count);
        part.forEach((s,j)=>label(s,[41,197,385][i]!,y+20+16*j,widths[i]!,10,i===0,i===0?muted:ink));
      });
      offset+=count;y+=height;
    }
  }
  await flush();
  return pdf.save();
}

export function InspectionReportButton(props:Props){
  const lock=useRef(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
  const ar=props.locale==="ar";
  if(!props.info.reference||!props.info.client||!props.info.vehicle||(!props.start&&!props.end))return null;
  async function download(){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError(false);
    try{
      const bytes=await renderReport(props);
      const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:"application/pdf"}));
      window.setTimeout(()=>URL.revokeObjectURL(url),60000);
      const link=document.createElement("a");
      link.href=url;link.download="Inspection-"+props.info.reference+"-"+props.locale+".pdf";link.click();
    }catch{setError(true);}
    finally{lock.current=false;setBusy(false);}
  }
  return <><button type="button" disabled={busy} onClick={()=>void download()}><ActionIcon name="download"/>
    {busy?(ar?"جارٍ الإعداد…":"Préparation…"):(ar?"تنزيل تقرير الفحص PDF":"Rapport d’inspection PDF")}</button>
    {error&&<small role="alert">{ar?"تعذر إعداد التقرير":"Impossible de générer le rapport."}</small>}</>;
}
