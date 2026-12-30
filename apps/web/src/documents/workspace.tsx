"use client";
import { casablancaDisplay } from "../rentals/casablanca-zone";
import { rentalDateTime } from "../i18n/presentation";
import { standardContractBase64, standardContractConfig, standardContractFile, standardContractName } from "./standard-contract";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n/locales";
import { Placement } from "./placement";
import { configuration, fields, type Artifact, type Configuration, type Mapping, type Template, type TemplateVersion, type Zone } from "./model";
import { docxLayout } from "./docx-layout";
import { documentMessages } from "./messages";
import styles from "./workspace.module.css";
import {fetchRentalAction} from "../rentals/amendment-workspace";
import {appliedFor} from "../signing/applied-amendment";
import {readAmendment,type Amendment} from "../rentals/amendments";
import { AgencySigning } from "../signing/workspace";
import { sendOperation } from "../operations/client";
import { operationsCopy } from "../operations/copy";
import { ClauseChoice, ClauseManager } from "./clause-workspace";
import { fieldLabel } from "./field-labels";
import { sendDocument,documentOutcomeUncertain } from "./client";
export { sendDocument } from "./client";
function useStatus(locale: Locale) {
  const c = documentMessages(locale); const [status, setStatus] = useState(""); const [busy, setBusy] = useState(false);
  const flight = useRef(false);
  const run = async (work: () => Promise<void>,message=c.success) => { if (flight.current) return; flight.current = true; setBusy(true); setStatus(""); try { await work(); setStatus(message); } catch (e) { const code = e instanceof Error ? e.message : "unavailable"; setStatus(c.errors[code as keyof typeof c.errors] ?? c.errors.unavailable); } finally { flight.current = false; setBusy(false); } };
  return { busy, run, feedback: <p role="status" aria-live="polite">{busy ? c.loading : status}</p> };
}
const box = { page: 1, x: 20, y: 20, width: 200, height: 24 };
export function MappingEditor({ locale, value, change, a1Enabled=false,file=null,format='pdf',review=false,onValidity }: {file?:File|null;format?:string;review?:boolean;onValidity?:(ok:boolean)=>void; locale: Locale; value: Configuration; change: (v: Configuration) => void; a1Enabled?:boolean;a2Enabled?:boolean }) {
  const c = documentMessages(locale);
  const [logoError,setLogoError]=useState(false);
  const logoRequest=useRef(0);
  const latest=useRef(value);
  useEffect(()=>{latest.current=value;},[value]);
  useEffect(()=>()=>{logoRequest.current++;},[]);
  function numeric<T extends Pick<Mapping, "page" | "x" | "y" | "width" | "height">>(v: T, onChange: (v: T) => void) { return <details><summary>{locale==="ar"?"الموضع والأبعاد":"Position et dimensions"}</summary>{(["page", "x", "y", "width", "height"] as const).map(key =>
    <label key={key}>{c[key]}<input type="number" step={key === "page" ? 1 : "any"} min={key === "page" ? 1 : 0} value={v[key]} onChange={e => onChange({ ...v, [key]: Number(e.target.value) })} required /></label>)}</details>; }
  const tr=(fr:string,ar:string)=>locale==="ar"?ar:fr;
  const [query,search]=useState("");
  const [selected,select]=useState("");
  const [expanded]=useState(()=>typeof window==="undefined"||window.innerWidth>1030);
  const [{page,width,height},setPage]=useState({page:1,width:595,height:842});
  const all=[...fields,...value.custom.filter(Boolean).map(k=>"custom."+k)];
  const groups=new Map<string,string[]>();
  for(const field of all){
    const label=fieldLabel(field,locale);
    if(!label.toLowerCase().includes(query.trim().toLowerCase()))continue;
    const name=label.split(" / ")[0]!;
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name)!.push(field);
  }
  const keys=[...value.mappings.map((_,i)=>"m"+i),...value.signatures.map((_,i)=>"s"+i),...(value.logo?["logo"]:[])];
  const active=keys.includes(selected)?selected:keys[0]??"";
  const start={...box,page,x:Math.min(20,width*.05),y:Math.min(20+32*(keys.length%8),height*.6),width:Math.min(200,width*.85),height:Math.min(28,height*.3)};
  function signature(party:Zone["party"]):Zone{
    const w=Math.min(200,width*.4),h=Math.min(56,height*.1);
    const row=value.signatures.filter(z=>z.page===page&&z.party===party).length;
    return {party,page,width:w,height:h,x:party==="agency"?width*.06:width*.94-w,y:Math.max(0,height*.88-h-row*(h+10))};
  }
  function addField(field:string){
    select("m"+value.mappings.length);
    // Drafts have no contract number yet. A second driver is optional.
    const required=field!=="contract.number"&&!field.startsWith("secondaryDriver.");
    change({...value,mappings:[...value.mappings,{...start,field,required,rtl:value.locale==="ar",fontSize:12}]});
  }
  return <div className={review?styles.review:styles.studio}>
    {!review&&<details className={styles.panel} open={expanded}>
      <summary>{tr("Ajouter au contrat","إضافة إلى العقد")}</summary>
      <div className={styles.stack}>
      <input type="search" aria-label={tr("Rechercher un champ","بحث عن حقل")} placeholder={tr("Rechercher un champ","بحث عن حقل")} value={query} onChange={e=>search(e.target.value)}/>
      <div className={styles.catalog}>
      {!groups.size&&<p>{tr("Aucun champ trouvé","لم يتم العثور على حقل")}</p>}
      {Array.from(groups,([group,ids])=><details key={group} open={!!query}>
        <summary>{group}</summary>
        {ids.map(field=><button type="button" key={field} data-field={field} onClick={()=>addField(field)} disabled={value.mappings.length>=150}>＋ {fieldLabel(field,locale).split(" / ").slice(1).join(" / ")}</button>)}
      </details>)}
      </div>
      <details><summary>{tr("Champs personnalisés","حقول مخصصة")}</summary>
      <label>{c.custom}<input value={value.custom.join(",")} onChange={e=>change({...value,custom:e.target.value?e.target.value.split(",").map(s=>s.trim()):[]})}/></label>
      <small>{tr("Exemple · agence_depart, option","مثال · agence_depart, option")}</small></details>
      <strong>{c.signatures}</strong>
      <div className={styles.tools}>{(["agency","client"] as const).map(party=><button type="button" data-party={party} key={party} disabled={value.signatures.length>=20} onClick={()=>{
        select("s"+value.signatures.length);
        change({...value,signatures:[...value.signatures,signature(party)]});
      }}>＋ {c[party]}</button>)}</div>
      <details><summary>{tr("Logo de l’agence","شعار الوكالة")}</summary>
    {a1Enabled&&<label><input type="checkbox" checked={value.agencyLogo??false} onChange={e=>{const request=++logoRequest.current;setLogoError(false);if(!e.target.checked){change({...value,agencyLogo:false,logo:null});return;}
      void sendOperation<{logoData:string|null}>(locale,"branding").then(b=>{if(request!==logoRequest.current)return;if(!b.logoData)throw Error();select('logo');change({...latest.current,agencyLogo:true,logo:{...start,width:Math.min(width*.8,80),height:Math.min(height*.3,40),...latest.current.logo,data:b.logoData}});}).catch(()=>{if(request===logoRequest.current)setLogoError(true);});}}/>{operationsCopy(locale).useLogo}</label>}
    {logoError&&<p role="alert">{c.errors["missing-values"]}</p>}
    <label>{locale === "ar" ? "شعار الوكالة PNG (200 كيلوبايت)" : "Logo de l’agence PNG (200 Ko)"}<input type="file" accept="image/png" onChange={e => { const file=e.target.files?.[0];if(!file)return;const request=++logoRequest.current;setLogoError(false);e.target.value="";
      if(file.type!=="image/png"||!file.size||file.size>204800){setLogoError(true);return;}
      const reader = new FileReader(); reader.onerror=()=>{if(request===logoRequest.current)setLogoError(true);};
      reader.onload=()=>{if(request!==logoRequest.current)return;select('logo');change({...latest.current,agencyLogo:false,logo:{...start,width:Math.min(width*.8,80),height:Math.min(height*.3,40),...latest.current.logo,data:String(reader.result)}});}; reader.readAsDataURL(file); }} /></label>
</details></div></details>}
    <Placement locale={locale} file={file} format={format} value={value} change={change} selection={active} onSelect={select} review={review} {...(onValidity?{onValidity}:{})} onPage={setPage}/>
    {!review&&<details className={styles.panel} open={expanded}>
      <summary>{tr("Propriétés","الخصائص")}</summary>
      {format==="docx"&&keys.length>0&&<label>{c.field}<select value={active} onChange={e=>select(e.target.value)}>{keys.map((k,i)=><option key={k} value={k}>{i+1} · {k==="logo"?"Logo":k.startsWith("m")?fieldLabel(value.mappings[Number(k.slice(1))]!.field,locale):c.signatures}</option>)}</select></label>}
      {!active&&<p>{tr("Ajoutez un élément ou sélectionnez-le sur le document pour le modifier.","أضف عنصراً أو اختره على المستند لتعديله.")}</p>}
    {active==="logo"&&value.logo && <fieldset><legend>{locale === "ar" ? "موضع الشعار" : "Position du logo"}</legend>{numeric(value.logo, v => change({ ...value, logo: v }))}
      <button type="button" onClick={() => {logoRequest.current++;change({...value,agencyLogo:false,logo:null});}}>{c.remove}</button></fieldset>}
{value.mappings.map((m, i) => active==="m"+i&&<fieldset key={i}><legend>{c.field} {i + 1}</legend>
      <label>{c.field}<select value={m.field} onChange={e => change({ ...value, mappings: value.mappings.map((v, n) => n === i ? { ...v, field: e.target.value } : v) })}>
        {[...fields, ...value.custom.map(k => `custom.${k}`)].map(f => <option key={f} value={f}>{fieldLabel(f,locale)}</option>)}</select></label>
      {numeric(m, v => change({ ...value, mappings: value.mappings.map((old, n) => n === i ? v as Mapping : old) }))}
      <label>{c.size}<input type="number" min="6" max="48" value={m.fontSize} onChange={e => change({ ...value, mappings: value.mappings.map((v, n) => n === i ? { ...v, fontSize: Number(e.target.value) } : v) })} /></label>
      {(["required", "rtl"] as const).map(key => <label key={key}><input type="checkbox" checked={m[key]} onChange={e => change({ ...value, mappings: value.mappings.map((v, n) => n === i ? { ...v, [key]: e.target.checked } : v) })} />{c[key]}</label>)}
      <button type="button" onClick={() => change({ ...value, mappings: value.mappings.filter((_, n) => n !== i) })}>{c.remove}</button>
    </fieldset>)}

{value.signatures.map((zone, i) => active==="s"+i&&<fieldset key={i}><legend>{c.signatures} {i + 1}</legend>
      <label>{c.field}<select value={zone.party} onChange={e => change({ ...value, signatures: value.signatures.map((z, n) => n === i ? { ...z, party: e.target.value as "agency" | "client" } : z) })}><option value="agency">{c.agency}</option><option value="client">{c.client}</option></select></label>
      {numeric(zone, v => change({ ...value, signatures: value.signatures.map((old, n) => n === i ? v as Zone : old) }))}
      <button type="button" onClick={() => change({ ...value, signatures: value.signatures.filter((_, n) => n !== i) })}>{c.remove}</button>
    </fieldset>)}
    </details>}
  </div>;
}
async function asBase64(file: File) { const bytes = new Uint8Array(await file.arrayBuffer()); let text = ""; for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(text); }
function Preview({ url, close, locale }: { url: string; close: () => void; locale: Locale }) {
  const c = documentMessages(locale);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return <section aria-label={c.preview}><button type="button" onClick={close}>{c.cancel}</button><a href={url} download="contrat.pdf">{c.download}</a><iframe className={styles.preview} src={url} title={c.preview} /></section>;
}
export function TemplateLibrary({ locale, a1Enabled=false,a2Enabled=false,localRender }: { localRender?:(bytes:Uint8Array,config:Configuration)=>Promise<Uint8Array>; locale: Locale; a1Enabled?:boolean;a2Enabled?:boolean }) {
  const c = documentMessages(locale), status = useStatus(locale);
  const sourceInput=useRef<HTMLInputElement>(null);
  const [layoutState,setLayoutState]=useState<"loaded"|"loading"|"error"|null>(null);
  const [items, setItems] = useState<Template[] | null>(null), [edit, setEdit] = useState<TemplateVersion | null>(null), [name, setName] = useState("");
  const [config, setConfig] = useState<Configuration>({ locale, custom: [], mappings: [], signatures: [] }), [file, setFile] = useState<File | null>(null), [url, setUrl] = useState(""), [loadError, setLoadError] = useState(false);
  const refresh = async () => {setItems(await sendDocument(locale, "list") as Template[]);setLoadError(false);};
  useEffect(() => { let live = true; sendDocument(locale, "list").then(v => { if (live) setItems(v as Template[]); }).catch(() => { if (live) setLoadError(true); }); return () => { live = false; }; }, [locale]);
  const [view,setView]=useState<"library"|"import"|"editor"|"review"|"clauses">("library");
  const [query,search]=useState(""),[language,filterLang]=useState(""),[kind,filterKind]=useState("");
  const [confirmed,confirmReview]=useState(false);
  const [visited,visit]=useState(false);
  const [valid,setValid]=useState(false);
  const tr=(fr:string,ar:string)=>locale==="ar"?ar:fr;
  const format=file?file.name.split(".").pop()?.toLowerCase()??"":edit?.format??"";
  const shown=items?.filter(t=>t.name.toLowerCase().includes(query.trim().toLowerCase())&&(!kind||t.versions[0]?.format===kind)&&(!language||t.versions[0]?.config.locale===language));
  const review=view==="review",editing=review||view==="editor";
  function reset(){
    setLayoutState(null);
    if(sourceInput.current)sourceInput.current.value="";
    setUrl("");setEdit(null);setName("");setFile(null);setConfig({locale,custom:[],mappings:[],signatures:[]});
    setView("library");setValid(false);
  }
  function back(){
    if((file||edit||name)&&!window.confirm(tr("Quitter sans enregistrer les modifications ?","الخروج دون حفظ التعديلات؟")))return;
    reset();
  }
  return <div className={styles.root+" "+styles.templates} dir={locale==="ar"?"rtl":"ltr"}>
    {status.feedback}
    {view==="library"&&<section id="template-library" className={styles.stack}>
      <header className={styles.bar}><h2>{tr("Bibliothèque","المكتبة")}</h2>
        {a2Enabled&&<button type="button" disabled={status.busy} onClick={()=>{visit(true);setView("clauses");}}>{tr("Clauses","البنود")}</button>}
        {items&&!items.some(t=>!t.archived&&t.name===standardContractName)&&<button type="button" data-standard disabled={status.busy} onClick={()=>void status.run(async()=>{
          const templateId=crypto.randomUUID();
          await sendDocument(locale,"save",{templateId,expectedRevision:0,name:standardContractName,config:standardContractConfig,base64:standardContractBase64,filename:standardContractFile,mime:"application/pdf"});
          if(!items.some(t=>t.isDefault&&!t.archived))await sendDocument(locale,"default",{templateId});
          await refresh();
        })}>{tr("Ajouter le contrat prêt à l’emploi","إضافة العقد الجاهز")}</button>}
        <button type="button" data-import className={styles.primary} disabled={status.busy||!items} onClick={()=>setView("import")}>＋ {c.upload}</button>
      </header>
      {!!items?.length&&<div className={styles.filters}>
        <input type="search" value={query} placeholder={tr("Rechercher un modèle","البحث عن نموذج")} aria-label={c.name} onChange={e=>search(e.target.value)}/>
        <select aria-label={c.language} value={language} onChange={e=>filterLang(e.target.value)}><option value="">{tr("Toutes les langues","كل اللغات")}</option><option value="fr">Français</option><option value="ar">العربية</option></select>
        <select aria-label={tr("Format","الصيغة")} value={kind} onChange={e=>filterKind(e.target.value)}><option value="">{tr("Tous les formats","كل الصيغ")}</option><option value="pdf">PDF</option><option value="docx">DOCX</option></select>
      </div>}
      {items?.length&&!shown?.length?<p role="status">{tr("Aucun résultat. Modifiez vos filtres.","لا نتائج. غيّر خيارات البحث.")}</p>:null}
    {loadError ? <p role="alert">{c.errors.unavailable}<button type="button" disabled={status.busy} onClick={()=>void status.run(refresh)}>{c.retry}</button></p> : !items ? <p role="status">{c.loading}</p> : !items.length ? <p>{c.empty}</p> : <ul className="srs-library">{shown?.map(t => <li key={t.id}><h3>{t.name}</h3><div className={styles.tools}><bdi>{t.versions[0]?.config.locale==="ar"?"العربية":"Français"} · {t.versions[0]?.format.toUpperCase()} · v{t.versions[0]?.revision}</bdi><strong>{t.archived ? c.archived : t.isDefault ? c.currentDefault : ""}</strong></div>
      <fieldset disabled={status.busy || t.archived}>
        <button onClick={() => { if(sourceInput.current)sourceInput.current.value=""; setView('import'); setEdit(t.versions[0]!); setConfig(structuredClone(t.versions[0]!.config)); setName(t.name); setFile(null); }}>{c.edit}</button>
        <button onClick={() => void status.run(async () => { await sendDocument(locale, "save", { templateId: crypto.randomUUID(), expectedRevision: 0, name: `${t.name.slice(0, 110)} (2)`, config: t.versions[0]!.config, sourceVersionId: t.versions[0]!.id }); await refresh(); })}>{c.duplicate}</button>
        <button onClick={() => void status.run(async () => { await sendDocument(locale, "default", { templateId: t.id }); await refresh(); })}>{c.default}</button>
        <button onClick={() => void status.run(async () => { await sendDocument(locale, "archive", { templateId: t.id }); await refresh(); })}>{c.archive}</button>
      </fieldset><details><summary>{c.versions}</summary><ul>{t.versions.map(v => <li key={v.id}>{v.revision} · {v.name} · {v.format.toUpperCase()} · {v.config.locale.toUpperCase()} <details><summary>{tr("Empreinte","البصمة")}</summary><bdi>{v.checksum}</bdi></details>
        {v.format === "pdf" && <button disabled={status.busy} onClick={() => void status.run(async () => setUrl(URL.createObjectURL(await sendDocument(locale, "preview", { id: v.id }, true) as Blob)))}>{c.preview}</button>}</li>)}</ul></details>
    </li>)}</ul>}{url && <Preview url={url} locale={locale} close={() => setUrl("")} />}
    </section>}
    {a2Enabled&&<div hidden={view!=="clauses"} id="template-clauses" className={styles.stack}>
      <button type="button" onClick={reset}>{tr("Retour aux modèles","العودة إلى النماذج")}</button>
      {visited&&<ClauseManager locale={locale}/>}
    </div>}
    <form id="template-editor" hidden={view!=="import"&&!editing} onSubmit={e=>{e.preventDefault();
      if(view==="import"&&(!layoutState||layoutState==="loaded")){setValid(false);setView("editor");}
    }}>
      <fieldset disabled={status.busy} className={styles.frame}>
        <header className={styles.bar}>
          <button type="button" onClick={back}>{tr("Mes modèles","نماذجي")}</button>
          <strong dir="auto">{editing?name:c.upload}</strong>
          {editing&&<button type="button" onClick={()=>{setUrl("");setView(review?"editor":"import");}}>{review?c.edit:tr("Document","الملف")}</button>}
          {view==="editor"&&<button type="button" disabled={!valid} data-review onClick={()=>{confirmReview(false);setView("review");}}>{tr("Aperçu","معاينة")}</button>}
          {editing&&<button key={view} type="button" className={styles.primary} disabled={!valid||status.busy||(review&&!confirmed)} data-save onClick={()=>{
            if(!review){confirmReview(false);setView("review");return;}
            if(!confirmed)return;confirmReview(false);
            void status.run(async()=>{
      configuration(config);
      if(file && (!file.size||file.size>10*1024*1024)) throw Error("invalid");
      const input = { templateId: edit?.templateId ?? crypto.randomUUID(), expectedRevision: edit?.revision ?? 0, name, config,
        ...(file ? { base64: await asBase64(file), filename: file.name, mime: file.type } : { sourceVersionId: edit?.id }) };
      await sendDocument(locale, "save", input); await refresh(); reset();
            });
          }}>{review?tr("Confirmer l’enregistrement","تأكيد الحفظ"):c.save}</button>}
        </header>
        <div hidden={view!=="import"} className={styles.importer}>
          <label>{c.name}<input value={name} maxLength={120} onChange={e=>setName(e.target.value)} required/></label>
          <label>{c.file}<input ref={sourceInput} type="file" accept=".pdf,.docx" required={!edit} onChange={e=>{
            const next=e.target.files?.[0]??null;setFile(next);
            if(layoutState==="loaded")setConfig({locale:config.locale,custom:[],mappings:[],signatures:[],clauseVersions:config.clauseVersions??[]});
            setLayoutState(null);
            if(next&&!name)setName(next.name.replace(/\.(pdf|docx)$/i,"").slice(0,120));
          }}/></label>
          {edit&&!file&&<p>{tr("Original conservé","الملف الأصلي محفوظ")} · {edit.format.toUpperCase()} v{edit.revision}</p>}
          {!edit&&file&&/\.docx$/i.test(file.name)&&view==="import"&&<div>
            <label>{tr("Configuration du DOCX (.json, facultatif)","إعدادات ملف الوورد (.json، اختياري)")}
              <input type="file" accept=".json" disabled={layoutState==="loaded"||layoutState==="loading"} onChange={async e=>{
                const input=e.currentTarget, layout=input.files?.[0];
                if(!layout)return;setLayoutState("loading");
                try{
                  const parsed=await docxLayout(file,layout);
                  if(!input.isConnected||sourceInput.current?.files?.[0]!==file||input.files?.[0]!==layout)return;
                  setConfig(current=>({...parsed,clauseVersions:current.clauseVersions??[]}));
                  setLayoutState("loaded");
                }catch{if(input.isConnected&&input.files?.[0]===layout)setLayoutState("error");}
              }}/>
            </label>
            {layoutState==="error"&&<p role="alert">{tr("Configuration invalide ou prévue pour un autre document.","إعدادات غير صالحة أو تخص مستندًا آخر.")}</p>}
            {layoutState==="loaded"&&<p role="status">{config.mappings.length} {tr("champs","حقول")} · {config.signatures.length} {tr("zones","مناطق")}</p>}
          </div>}
          <label>{c.language}<select value={config.locale} onChange={e=>setConfig({...config,locale:e.target.value as Locale})}><option value="fr">Français</option><option value="ar">العربية</option></select></label>
          {a2Enabled&&view==="import"&&<ClauseChoice locale={locale} value={config.clauseVersions??[]} change={clauseVersions=>setConfig({...config,clauseVersions})}/>}
          <details><summary>{tr("Conseils pour votre fichier","إرشادات الملف")}</summary><p>{c.limits}</p></details>
          {file&&(!file.size||file.size>10485760||!["pdf","docx"].includes(format))&&<p role="alert">{c.errors.unsupported}</p>}
          <button type="submit" className={styles.primary} disabled={!!layoutState&&layoutState!=="loaded"||!name.trim()||!["pdf","docx"].includes(format)||!!file&&(!file.size||file.size>10485760)}>{tr("Ouvrir l’éditeur","فتح المحرر")}</button>
        </div>
        {review&&<label><input type="checkbox" checked={confirmed} onChange={e=>confirmReview(e.target.checked)}/>{tr("J’ai vérifié le document et les emplacements","راجعت المستند والمواضع")}</label>}
        {review&&<p role="status">{tr("Aperçu fictif · Vérifiez avant de confirmer","معاينة تجريبية · تحقق قبل التأكيد")} · {format.toUpperCase()} · {config.locale.toUpperCase()} · v{(edit?.revision??0)+1} · {config.mappings.length} {tr("champs","حقول")} · {config.signatures.length} {tr("zones","مواضع")} · {config.clauseVersions?.length??0} {tr("clauses","بنود")}</p>}
        {review&&(file||edit)&&format==="pdf"&&<div className={styles.tools}>
          <button type="button" data-local-render onClick={()=>void status.run(async()=>{
            const ids=config.clauseVersions??[];
            const clauses=ids.length?await sendDocument(locale,"clauses") as NonNullable<Configuration["clauses"]>:[];
            const selected=ids.map(id=>{
              const matches=clauses.filter(v=>v.id===id&&v.enabled);
              if(matches.length!==1)throw Error("missing-values");
              return matches[0]!;
            });
            const source=file??await sendDocument(locale,"preview",{id:edit!.id},true) as Blob;
            const render=localRender??(await import("./browser-preview")).browserPreview;
            const bytes=await render(new Uint8Array(await source.arrayBuffer()),{...config,clauses:selected});
            setUrl(URL.createObjectURL(new Blob([Uint8Array.from(bytes)],{type:"application/pdf"})));
          },tr("PDF de démonstration prêt","الملف التجريبي جاهز"))}>{tr("Générer le PDF de démonstration","إنشاء ملف تجريبي")}</button>
          {url&&<a target="_blank" rel="noopener noreferrer" href={url}>{tr("Ouvrir pour imprimer","فتح للطباعة")}</a>}
        </div>}
        {review&&url&&<Preview url={url} locale={locale} close={()=>setUrl("")}/>}
        {editing&&<MappingEditor locale={locale} value={config} change={setConfig} file={file} format={format} review={review} onValidity={setValid} a1Enabled={a1Enabled}/>}
      </fieldset>
    </form>
  </div>;
}
export function RentalDocuments({ amendmentsEnabled=false,contractRef,claimIssue, locale, rentalId, rentalVersion, signingEnabled=false,deliveryEnabled=false,a2Enabled=false,canGenerate=true,afterDeparture=false,onDone }: { amendmentsEnabled?:boolean;contractRef?:string|undefined;claimIssue?:()=>boolean; afterDeparture?:boolean; onDone?: (value:string)=>void; locale: Locale; rentalId: string; rentalVersion: number; signingEnabled?:boolean;deliveryEnabled?:boolean;a2Enabled?:boolean;canGenerate?:boolean }) {
  const c = documentMessages(locale), status = useStatus(locale), [templates, setTemplates] = useState<Template[]>([]), [history, setHistory] = useState<Artifact[]>([]);
  const [selected, setSelected] = useState(""), [date, setDate] = useState(() => casablancaDisplay(Date.now()).toISOString().slice(0, 10)), [custom, setCustom] = useState<Record<string, string>>({}), [url, setUrl] = useState("");
  const [retry, setRetry] = useState<object | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [confirmed,setConfirmed]=useState(false);
  const [amendmentStatus,setAmendmentStatus]=useState<"loading"|"ready"|"error">("loading");
  const [amendments,setAmendments]=useState<Amendment[]>([]);
  useEffect(()=>{
    if(!amendmentsEnabled)return;
    let live=true;
    void fetchRentalAction(locale,{action:"amendments",id:rentalId}).then(data=>{
      if(!Array.isArray(data))throw Error("unavailable");
      const rows=data.map(readAmendment);
      if(rows.some(row=>row.rentalId!==rentalId))throw Error("unavailable");
      if(live){setAmendments(rows);setAmendmentStatus("ready");}
    }).catch(()=>{if(live)setAmendmentStatus("error");});
    return ()=>{live=false;};
  },[locale,rentalId,amendmentsEnabled]);
  const [historyPending,setHistoryPending]=useState(false);
  const refresh = async () => {
    const items=await sendDocument(locale,"history",{rentalId});
    if(!Array.isArray(items))throw Error("unavailable");
    setHistory(items);
    setHistoryPending(false);
  };
  useEffect(() => { let live = true; Promise.all([sendDocument(locale, "list"), sendDocument(locale, "history", { rentalId }), sendDocument(locale, "selection", { rentalId }),a2Enabled?sendDocument(locale,"confirmed-input",{rentalId}):Promise.resolve(null)]).then(([t, h, selected,binding]) => { if (live) { const items = (t as Template[]).filter(x => !x.archived || !!binding); setTemplates(items); setHistory(h as Artifact[]);setConfirmed(!!binding);if(binding){const input=binding as {templateVersionId:string;custom:Record<string,string>;issueDate:string};setSelected(input.templateVersionId);setCustom(input.custom);setDate(input.issueDate);}else setSelected(typeof selected === "string" && items.some(x => x.versions.some(v => v.id === selected)) ? selected : (items.find(x => x.isDefault) ?? items[0])?.versions[0]?.id ?? ""); } }).catch(() => { if (live) setLoadError(true); }); return () => { live = false; }; }, [locale, rentalId,a2Enabled]);
  const version = templates.flatMap(t => t.versions).find(v => v.id === selected);
  const alreadyIssued=history.some(item=>item.status==="issued"&&item.rentalId===rentalId&&item.rentalVersion===rentalVersion);
  const covered=appliedFor(amendments,rentalId,rentalVersion).length>0;
  const unchecked=amendmentsEnabled&&!alreadyIssued&&amendmentStatus!=="ready"&&history.some(d=>d.rentalId===rentalId&&d.status==="issued");
  const preventPreparation=covered||unchecked;
  const priorIssue=afterDeparture&&history.some(item=>item.rentalId===rentalId&&item.status==="issued");
  const foldHistory=(preventPreparation||alreadyIssued||priorIssue||!canGenerate)&&!retry&&!historyPending;
  const sessionOnce=useRef("");
  useEffect(()=>{
    if((unchecked&&amendmentStatus==="loading")||!claimIssue||(!confirmed&&!loadError))return;
    if(!claimIssue()||preventPreparation||loadError||!confirmed||!canGenerate||!signingEnabled||alreadyIssued||priorIssue||retry||historyPending||status.busy||!selected||!date)return;
    void status.run(()=>generate("issued",true));
  });
  const signing=signingEnabled&&(alreadyIssued||history.length>0||!canGenerate)&&<AgencySigning contractRef={contractRef} amendments={amendments} claimSession={(artifactId:string)=>{const match=sessionOnce.current===artifactId;sessionOnce.current="";return match;}} {...(onDone?{onDone}:{})} locale={locale} rentalId={rentalId} artifacts={history} rentalVersion={rentalVersion} canStart={canGenerate&&!historyPending&&!status.busy&&!retry} deliveryEnabled={deliveryEnabled}/>;
  async function generate(kind: "draft" | "issued",start=false) { if(preventPreparation||!canGenerate||historyPending||loadError||(kind==="issued"&&alreadyIssued))return;const input = retry ?? { rentalId, rentalVersion, templateVersionId: selected, requestId: crypto.randomUUID(), issueDate: date, custom, status: kind };
    setRetry(input); try { const issued=await sendDocument(locale, "generate", input);
      setRetry(null); setHistoryPending(true);
      if(start&&issued&&typeof issued==="object"&&"id" in issued&&typeof issued.id==="string")sessionOnce.current=issued.id;
      try{await refresh();}catch(error){sessionOnce.current="";throw error;} }
    catch (error) { if (!documentOutcomeUncertain(error)) setRetry(null); throw error; } }
  return <section className={styles.root} dir={locale === "ar" ? "rtl" : "ltr"}>{status.feedback}
    {loadError&&<p role="alert">{c.errors.unavailable}</p>}
    {unchecked&&amendmentStatus==="error"&&<p role="alert">{locale==="ar"?"تعذر التحقق من الملاحق. أعد تحميل الصفحة قبل إصدار العقد.":"Impossible de vérifier les avenants. Rechargez la page avant toute émission."}</p>}
    {afterDeparture&&signing}
    <details key={foldHistory?"issued":"prepare"} open={!foldHistory}><summary>{foldHistory?c.history:locale==="ar"?"إعداد العقد":"Préparer le contrat"}</summary><p>{locale==='ar'?'إصدار PDF لا يعني توقيعه. راجع حالة التوقيعات بشكل منفصل.':'Émettre un PDF ne signifie pas le signer. Consultez séparément l’état des signatures.'}</p>
    <fieldset disabled={status.busy || !!retry || historyPending || !canGenerate} hidden={preventPreparation||alreadyIssued||!canGenerate}><legend>{c.template}</legend><label>{c.template}<select disabled={confirmed} value={selected} onChange={e => { setSelected(e.target.value); setCustom({}); }}><option value="">—</option>{templates.flatMap(t => t.versions.map(v => <option key={v.id} value={v.id}>{t.name} · {v.revision}</option>))}</select></label>
      <label>{c.issueDate}<input disabled={confirmed} type="date" value={date} onChange={e => setDate(e.target.value)} required /></label>
      {version?.config.custom.map(k => <label key={k}>{k}<input disabled={confirmed} maxLength={2000} value={custom[k] ?? ""} onChange={e => setCustom({ ...custom, [k]: e.target.value })} /></label>)}
      <details><summary>{locale==="ar"?"خيارات إضافية":"Autres options"}</summary><button disabled={!selected||loadError} onClick={() => void status.run(() => generate("draft"))}>{c.generate}</button></details>
      <button data-guide={priorIssue?undefined:"next"} disabled={!selected||loadError||alreadyIssued} onClick={() => void status.run(() => generate("issued"))}>{signingEnabled?(locale==="ar"?"إصدار العقد للتوقيع":"Émettre le contrat pour signature"):c.issue}</button>
      {alreadyIssued&&<p role="status">{locale==="ar"?"صدرت هذه النسخة بالفعل. افتح الملف من السجل.":"PDF déjà émis pour cette révision. Ouvrez-le depuis l’historique."}</p>}
    </fieldset>{retry && <button disabled={status.busy} onClick={() => void status.run(() => generate("draft"))}>{c.retry}</button>}
    {historyPending&&<p role="alert">
      {locale==="ar"?"تم إنشاء المستند. حدّث السجل قبل المتابعة.":"Document généré. Rechargez l’historique avant de continuer."}
      <button type="button" disabled={status.busy} onClick={()=>void status.run(refresh)}>{locale==="ar"?"تحديث السجل":"Recharger l’historique"}</button>
    </p>}
    <ul>{history.map(a => <li key={a.id}><strong><bdi>{amendments.find(item=>item.rentalId===rentalId&&item.artifactId===a.id)?.reference??contractRef}</bdi></strong> · {a.status === "issued" ? locale === "ar" ? "صادر" : "Émis" : locale === "ar" ? "مسودة" : "Brouillon"} · {a.rentalVersion} · <bdi><time dateTime={a.createdAt}>{rentalDateTime(locale, a.createdAt)}</time></bdi><details><summary>SHA-256</summary><bdi>{a.checksum}</bdi></details><button disabled={status.busy} onClick={() => void status.run(async () => setUrl(URL.createObjectURL(await sendDocument(locale, "download", { id: a.id }, true) as Blob)))}>{c.preview} / {c.download}</button></li>)}</ul>
    {url && <Preview url={url} locale={locale} close={() => setUrl("")} />}
    </details>
    {!afterDeparture&&signing}
  </section>;
}
export function RentalTemplateChoice({ locale, rentalId, choose, frozen=false }: { choose?:(id:string)=>void;frozen?:boolean;locale: Locale; rentalId: string | null }) {
  const c = documentMessages(locale), status = useStatus(locale), [templates, setTemplates] = useState<Template[]>([]), [selected, setSelected] = useState("");
  const [failed,setFailed]=useState(false),[reload,setReload]=useState(0);
  useEffect(() => { let live = true; sendDocument(locale, "list").then(t => { if (live) { const items = (t as Template[]).filter(x => !x.archived); setTemplates(items); setSelected((items.find(x => x.isDefault) ?? items[0])?.versions[0]?.id ?? "");setFailed(false); } }).catch(() => {if(live)setFailed(true);}); return () => { live = false; }; }, [locale,reload]);
  useEffect(()=>{choose?.(selected);},[selected,choose]);
  return <fieldset disabled={status.busy||frozen}><label>{locale==="ar"?"نموذج العقد":"Modèle de contrat"}<select value={selected} onChange={e => setSelected(e.target.value)}><option value="">—</option>{templates.flatMap(t => t.versions.map(v => <option key={v.id} value={v.id}>{t.name} · {v.revision}</option>))}</select></label>
    {choose?<p>{locale==="ar"?"سيتم ربط النموذج المحدد عند حفظ المسودة.":"Le modèle choisi sera associé à l’enregistrement du brouillon."}</p>:<p>{locale === "ar" ? "احفظ المسودة ثم اربط إصدار النموذج المختار قبل التأكيد." : "Enregistrez le brouillon, puis associez la version choisie avant confirmation."}</p>}
    {failed&&<p role="alert">{c.errors.unavailable}<button type="button" onClick={()=>setReload(v=>v+1)}>{c.retry}</button></p>}
    {!choose&&<button type="button" disabled={!rentalId || !selected} onClick={() => void status.run(async () => { await sendDocument(locale, "select", { rentalId, templateVersionId: selected }); })}>{locale === "ar" ? "ربط النموذج بالعقد" : "Associer le modèle au contrat"}</button>}{status.feedback}
  </fieldset>;
}
