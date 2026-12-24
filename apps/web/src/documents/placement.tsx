"use client";
import {useEffect,useRef,useState} from "react";
import type {PDFDocument} from "pdf-lib";
import type {Locale} from "../i18n/locales";
import type {Configuration} from "./model";
import {fieldLabel} from "./field-labels";
import {documentMessages} from "./messages";
import styles from "./workspace.module.css";

type Size={width:number;height:number};
type Box=Size & {x:number;y:number;page:number};
const a4={width:595,height:842};
export function fits(box:Box,size?:Size){
  return !!size && box.x>=0 && box.y>=0 && box.width>0 && box.height>0 &&
    box.x+box.width<=size.width && box.y+box.height<=size.height;
}
async function openPdf(file:File){
  const {pdf,maxUpload}=await import("./safe-pdf");
  if(!file.size||file.size>maxUpload)throw Error("size");
  const doc=await pdf(new Uint8Array(await file.arrayBuffer()));
  for(const p of doc.getPages()){
    const crop=p.getCropBox(),media=p.getMediaBox();
    if(media.x||media.y||crop.x||crop.y||crop.width!==media.width||crop.height!==media.height||
       !Number.isFinite(media.width+media.height)||Math.min(media.width,media.height)<1)throw Error("geometry");
  }
  return doc;
}
export async function dimensions(file:File){
  return (await openPdf(file)).getPages().map(page=>page.getSize());
}
export async function singlePage(doc:PDFDocument,index:number){
  const {PDFDocument,PDFName}=await import("pdf-lib");
  const copy=await PDFDocument.create();
  const [page]=await copy.copyPages(doc,[index]);
  if(!page)throw Error("page");
  page.node.delete(PDFName.of("Annots"));
  copy.addPage(page);
  return copy.save();
}
function Background({doc,index,title}:{doc:PDFDocument;index:number;title:string}){
  const [url,setUrl]=useState("");
  useEffect(()=>{
    let live=true,href="";
    void singlePage(doc,index).then(bytes=>{
      if(live){href=URL.createObjectURL(new Blob([Uint8Array.from(bytes)],{type:"application/pdf"}));setUrl(href);}
    }).catch(()=>{if(live)setUrl("error");});
    return ()=>{live=false;if(href)URL.revokeObjectURL(href);};
  },[doc,index]);
  return url==="error"?<span role="alert">{title} — PDF ⚠</span>:url?<iframe title={title} tabIndex={-1} src={url+"#toolbar=0&navpanes=0&scrollbar=0&view=Fit"}/>:null;
}
export function adjust(box:Box,size:Size,x:number,y:number,resize:boolean){
  const clamp=(v:number,max:number,min=0)=>Math.min(max,Math.max(min,Math.round(v*100)/100));
  return resize?{...box,width:clamp(x-box.x,size.width-box.x,1),height:clamp(y-box.y,size.height-box.y,1)}:
    {...box,x:clamp(x,size.width-box.width),y:clamp(y,size.height-box.height)};
}

export function Placement({value,change,locale,file,format,selection,onSelect,review,onValidity,onPage}:{selection?:string;onSelect?:(id:string)=>void;review?:boolean;onValidity?:(ok:boolean)=>void;onPage?:(n:Size & {page:number})=>void;value:Configuration;change:(v:Configuration)=>void;locale:Locale;file:File|null;format:string}){
  const [read,setRead]=useState<{file:File;doc:PDFDocument|null}>();
  const [localKey,setKey]=useState(""),[pageNo,go]=useState<number|null>(null),[zoom,scale]=useState(100),[localPreview,show]=useState(false);
  const key=selection??localKey,preview=review??localPreview;
  const select=onSelect??setKey;
  const drag=useRef<{id:number;key:string;dx:number;dy:number;resize:boolean}|null>(null);
  const c=documentMessages(locale);
  const t=(fr:string,ar:string)=>locale==="ar"?ar:fr;
  const pdf=file && format==="pdf"?file:null;
  useEffect(()=>{
    let live=true;
    if(pdf)void openPdf(pdf).then(doc=>{if(live)setRead({file:pdf,doc});},()=>{if(live)setRead({file:pdf,doc:null});});
    return ()=>{live=false;};
  },[pdf]);
  const doc=pdf&&read?.file===pdf?read.doc:undefined;
  const pages=doc?.getPages().map(p=>p.getSize());
  const word=format==="docx";
  const fields=value.mappings.map((box,i)=>({box,key:"m"+i,label:(i+1)+" · "+fieldLabel(box.field,locale)}));
  const zones=value.signatures.map((box,i)=>({box,key:"s"+i,label:c.signatures+" "+(i+1)+" · "+(box.party==="agency"?c.agency:c.client)}));
  const logo=value.logo?[{box:value.logo,key:"logo",label:t("Logo","الشعار")}]:[];
  const items=[...(word?[]:fields),...zones,...logo];
  const current=items.find(item=>item.key===key)??items[0];
  const count=pages?.length??Math.max(1,...items.map(i=>Math.min(50,i.box.page)));
  const page=Math.max(1,Math.min(count,pageNo??current?.box.page??1));
  const size=pages?.[page-1]??a4;
  const invalid=pages?items.filter(({box})=>!fits(box,pages[box.page-1])):[];
  const valid=(!pdf||!!doc)&&!invalid.length;
  useEffect(()=>onValidity?.(valid),[valid,onValidity]);
  useEffect(()=>onPage?.({page,width:size.width,height:size.height}),[page,size.width,size.height,onPage]);
  function update(id:string,x:number,y:number,resize=false){
    const box=items.find(item=>item.key===id)?.box;
    if(!box||preview||(!resize&&(box.width>size.width||box.height>size.height)))return;
    const next=adjust({...box,page},size,x,y,resize);
    if(!fits(next,size))return;
    change({...value,mappings:value.mappings.map((m,i)=>id==="m"+i?{...m,...next}:m),
      signatures:value.signatures.map((s,i)=>id==="s"+i?{...s,...next}:s),
      ...(id==="logo"&&value.logo?{logo:{...value.logo,...next}}:{})});
  }
  function point(e:React.PointerEvent<SVGSVGElement>){
    const r=e.currentTarget.getBoundingClientRect();
    return {x:(e.clientX-r.left)*size.width/r.width,y:(e.clientY-r.top)*size.height/r.height};
  }
  return <section className={styles.placement}>
    {!doc&&!pdf&&<p>{word?t("Placez les champs dans Word. Le plan des signatures est indicatif.","ضع الحقول في Word. مخطط التوقيع تقريبي."):t("Repère indicatif. Sélectionnez le PDF original pour afficher ses pages.","مخطط تقريبي. اختر ملف PDF الأصلي لعرض الصفحات.")}</p>}
    {word&&<><p>{t("Dans Word, gardez chaque balise dans un seul bloc de texte. Vérifiez les signatures après conversion.","ضع كل وسم في مقطع نصي واحد في Word. تحقق من التوقيعات بعد التحويل.")}</p>
      {fields.map(({box,key})=><code dir="ltr" key={key}>{"{{"+box.field+"}}"}</code>)}</>}
    {pdf&&!doc?<p role="status">{doc===null?t("PDF non pris en charge. Vérifiez le format, le cadrage et la rotation.","ملف غير مدعوم. تحقق من التنسيق والقص والدوران.") : c.loading}</p>:<>
      {invalid.length>0&&<p role="alert">{t("Hors page","خارج الصفحة")} · {invalid.map(i=>i.label).join("، ")}</p>}
      {(current||doc)&&<>
        {current&&!preview&&<label>{t("Élément à déplacer","العنصر المراد نقله")}<select value={current.key} onChange={e=>{select(e.target.value);go(null);}}>
          {items.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}</select></label>}
        <div className={styles.tools}>
          <button type="button" disabled={page===1} onClick={()=>go(page-1)}>{t("Précédente","السابقة")}</button>
          <span>{c.page} <bdi>{page} / {count}</bdi></span>
          <button type="button" disabled={page===count} onClick={()=>go(page+1)}>{t("Suivante","التالية")}</button>
          <button type="button" disabled={zoom<=50} onClick={()=>scale(zoom-25)}>−</button>
          <button type="button" title={t("Ajuster à la largeur","ملاءمة العرض")} onClick={()=>scale(100)}>{zoom===100?t("Largeur","العرض"):zoom+"%"}</button>
          <button type="button" disabled={zoom>=300} onClick={()=>scale(zoom+25)}>+</button>
          {review===undefined&&<button type="button" aria-pressed={preview} onClick={()=>show(!preview)}>{preview?t("Modifier","تعديل"):t("Aperçu fictif","معاينة تجريبية")}</button>}
        </div>
        <details><summary>{t("Aide au placement","مساعدة التموضع")}</summary><p>{doc?t("Fond PDF local","خلفية PDF محلية"):t("Repère A4 indicatif","مخطط A4 تقريبي")} · <bdi>{size.width.toFixed(1)} × {size.height.toFixed(1)} pt</bdi></p>
        <p>{preview?t("Simulation indicative, sans signature ni émission.","معاينة تقريبية بدون توقيع أو إصدار."):t("Cliquez pour placer sur cette page. Glissez le cadre ou sa poignée. Flèches pour déplacer, Maj pour 10 points, Alt pour redimensionner.","انقر لوضع العنصر هنا. اسحب الإطار أو المقبض. الأسهم للتحريك وShift لعشر نقاط وAlt للتحجيم.")}</p></details>
        {!current&&doc&&!preview&&<p>{t("Choisissez un champ, puis cliquez sur le document.","اختر حقلاً ثم انقر على المستند.")}</p>}
        <div className={styles.scroll} dir="ltr"><div className={styles.paper} style={{width:zoom+"%",aspectRatio:size.width+"/"+size.height}}>
          {doc&&<Background doc={doc} index={page-1} key={page} title={c.page+" "+page}/>}
          <svg className={styles.canvas} role="group" tabIndex={0} aria-label={current?.label??c.page} direction="ltr"
            viewBox={`0 0 ${size.width} ${size.height}`} preserveAspectRatio="none"
            onPointerDown={e=>{
              if(!current||preview||!e.isPrimary||e.button!==0)return;
              const target=(e.target as Element).closest("[data-box]");
              const id=target?.getAttribute("data-box")??current.key;
              const box=items.find(i=>i.key===id)!.box;
              const p=point(e);
              const resize=target?.hasAttribute("data-size")??false;
              select(id);go(page);e.currentTarget.setPointerCapture(e.pointerId);
              drag.current={id:e.pointerId,key:id,dx:target?p.x-box.x-(resize?box.width:0):0,dy:target?p.y-box.y-(resize?box.height:0):0,resize};
              if(!target)update(id,p.x,p.y);
            }}
            onPointerMove={e=>{const d=drag.current;if(d?.id===e.pointerId){const p=point(e);update(d.key,p.x-d.dx,p.y-d.dy,d.resize);}}}
            onLostPointerCapture={()=>{drag.current=null;}}
            onClick={e=>{if(current&&e.detail===0&&e.clientX&&e.clientY){const r=e.currentTarget.getBoundingClientRect();update(current.key,(e.clientX-r.left)*size.width/r.width,(e.clientY-r.top)*size.height/r.height);}}}
            onKeyDown={e=>{
              if(!current||preview||current.box.page!==page)return;
              const step=e.shiftKey?10:1,box=current.box;
              const dx=e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0;
              const dy=e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0;
              if(dx||dy){e.preventDefault();update(current.key,box.x+dx+(e.altKey?box.width:0),box.y+dy+(e.altKey?box.height:0),e.altKey);}
            }}>
            {items.filter(i=>i.box.page===page).map(({box,label,key})=>{
              const chosen=current?.key===key;
              const sample="party" in box?(box.party==="agency"?c.agency:c.client):"field" in box?
                (/date/i.test(box.field)?"19/12/2026":/total|price|rate|deposit/i.test(box.field)?"1 200 MAD":/number/i.test(box.field)?"TEST-001":value.locale==="ar"?"مثال تجريبي":"Exemple test"):"";
              return <g key={key}>
                {preview?(key==="logo"&&value.logo?.data.startsWith("data:image/png;base64,")?<image href={value.logo.data} x={box.x} y={box.y} width={box.width} height={box.height}/>:<text x={"rtl" in box?(box.rtl?box.x+box.width:box.x):box.x+box.width/2} y={box.y+box.height/2} textAnchor={"rtl" in box?(box.rtl?"end":"start"):"middle"} dominantBaseline="middle" fontSize={Math.min("fontSize" in box?box.fontSize:12,box.height,box.width/Math.max(1,sample.length)*1.6)}>{sample}</text>):
                  <rect data-box={key} x={box.x} y={box.y} width={Math.max(0,box.width)} height={Math.max(0,box.height)}
                    fill="currentColor" fillOpacity={chosen?0.22:0.08} stroke="currentColor" strokeWidth={chosen?2:1}><title>{label}</title></rect>}
                {!preview&&box.width>35&&box.height>=10&&<text pointerEvents="none" x={box.x+box.width/2} y={box.y+box.height/2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(12,box.height*.65,box.width/Math.max(1,label.length)*1.5)}>{label}</text>}
              </g>;
            })}
            {!preview&&current?.box.page===page&&<rect data-size="" data-box={current.key} x={current.box.x+current.box.width-12} y={current.box.y+current.box.height-12} width="12" height="12" fill="currentColor" cursor="nwse-resize"/>}
          </svg>
        </div></div>
        {current&&!preview&&<output dir="ltr">P{current.box.page} · X {current.box.x} · Y {current.box.y} · {current.box.width} × {current.box.height} pt</output>}
      </>}
    </>}
  </section>;
}
