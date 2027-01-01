"use client";
import board from "./contract-list.module.css";
import {detailTab,rememberDetailTab} from "./detail-tab";
import {ClientForm} from "../components/client-form";
import type {ClientPermissions} from "../../../../packages/application/src/clients";
import Link from "next/link";
import {displayRows,missed,overdueReturn,paymentState} from "./list-display";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Locale } from "../i18n/locales";
import { isRecord, isUuid } from "../../../../packages/application/src/agency-management";
import { validateRentalCreateInput } from "../../../../packages/domain/src/rentals/create-input";
import { parseRentalTimestamp } from "../../../../packages/domain/src/rentals/timestamps";
import type { RentalChoice, RentalPage, RentalView } from "./data";
import {LocalTime} from "./local-time";
import {calculateRentalPrice} from "../../../../packages/domain/src/rentals/pricing";
import { formatRentalMad } from "./form";
import { rentalMessages } from "./messages";
import { isDriverFailure } from "./driver-eligibility";
import { isInspectionFailure } from "../../../../packages/application/src/rentals/operational-inspection";
import { inspectionCopy } from "./inspection-copy";
import { reviewIdentity, type DraftIdentity } from "./draft-identity";
import { RentalInspectionPanel } from "./inspection-workspace";
import { RentalCommandResult } from "./command-result";
import {isDocumentFailure,readWorkflow,workflowCopy,vehicleCanReserve,type Workflow} from "./workflow";
import {RentalAmendments} from './amendment-workspace';
import {ActionIcon} from "../signing/action-icon";
import trip from "./handover.module.css";
import {HandoverGuide} from "./handover-guide";
import visual from "../signing/signed.module.css";
import styles from "./workspace.module.css";
import {sendDocument} from "../documents/client";
import { RentalDocuments, RentalTemplateChoice } from "../documents/workspace";
import { DraftPreview } from "../documents/draft-workspace";
import { SheetsDashboard } from "../sheets/workspace";
import { sendOperation } from "../operations/client";
import { operationsCopy } from "../operations/copy";
import { RentalOperationsPanel } from "../operations/rental";
import { ConfirmAction } from "../components/confirm-action";
import { UnsavedChanges } from "../components/unsaved-changes";
import { LoadingState,ErrorState,StatusBadge,Pagination } from "../components/ui";
import { rentalDateTime as dateTime } from "../i18n/presentation";

export async function sendRental(locale: Locale, body: object) {
  const response = await fetch(`/${locale}/app/rental-action`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result: unknown = await response.json();
  if (response.redirected || !isRecord(result)) throw Error("uncertain");
  if (!response.ok || result.ok !== true) throw Error(typeof result.code === "string" && (isDriverFailure(result.code) || isInspectionFailure(result.code) || isDocumentFailure(result.code) || ['amendment-required',"command-pending", "quota", "restricted", "invalid", "invalid-input", "forbidden", "conflict", "not-found"].includes(result.code)) ? result.code : "uncertain");
  return result.value as unknown;
}
type Sender = typeof sendRental;
function useFeedback(locale: Locale) {
  const [message, setMessage] = useState(""); const ref = useRef<HTMLParagraphElement>(null); const copy = rentalMessages(locale);
  useEffect(() => { if (message) ref.current?.focus(); }, [message]);
  const failure = (error: unknown) => { const code = error instanceof Error ? error.message : "uncertain";
    if(code==='amendment-required'){setMessage(locale==='ar'?'العقد موقع. أنشئ ملحقاً ووقّعه ثم طبّقه قبل تغيير الشروط.':'Le contrat est signé. Préparez, signez puis appliquez un avenant pour modifier ses conditions.');return;}
    setMessage(isDocumentFailure(code) ? workflowCopy(locale).errors[code] : isDriverFailure(code) ? copy.licences[code] : isInspectionFailure(code) ? inspectionCopy(locale).errors[code] : code === "command-pending" ? copy["command-pending"] : code === "quota" ? copy.quota : code === "restricted" ? copy.restricted : code === "invalid" || code === "invalid-input" ? copy.invalid : code === "conflict" ? copy.conflict : code === "forbidden" ? copy.forbidden : copy.uncertain); };
  return { message, setMessage, failure, element: <p ref={ref} tabIndex={-1} role="status" aria-live="polite">{message}</p> };
}

export function RentalListScreen({ locale, send = sendRental }: { locale: Locale; send?: Sender }) {
 const copy=rentalMessages(locale),ar=locale==='ar',t=(fr:string,a:string)=>ar?a:fr;
 const [page,setPage]=useState(1),[value,setValue]=useState<RentalPage|null>(null),[failed,setFailed]=useState(false),[revision,refresh]=useState(0);
 const [query,setQuery]=useState(''),[state,setState]=useState(''),[payment,setPayment]=useState(''),[sort,setSort]=useState('');
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{let alive=true;send(locale,{action:'list',page}).then(data=>{if(alive){setValue(data as RentalPage);setNow(Date.now());setFailed(false);}}).catch(()=>{if(alive)setFailed(true);});return()=>{alive=false;};},[locale,page,send,revision]);
 useEffect(()=>{
   const next=Math.min(...(value?.items??[]).filter(row=>row.state==="confirme"||row.state==="en_cours").map(row=>Date.parse(row.ends_at)+(row.state==="en_cours"?1:0)).filter(t=>t>now));
   const tick=()=>setNow(Date.now());
   const timer=Number.isFinite(next)?setTimeout(tick,Math.min(86400000,Math.max(1,next-Date.now()+1))):undefined;
   window.addEventListener("focus",tick);document.addEventListener("visibilitychange",tick);
   return ()=>{if(timer!==undefined)clearTimeout(timer);window.removeEventListener("focus",tick);document.removeEventListener("visibilitychange",tick);};
 },[value,now]);
 const rows=value?.items??[],items=displayRows(rows,query,state,sort,now,payment);
 const filtered=!!(query.trim()||state||payment);
 const clear=()=>{setQuery("");setState("");setPayment("");setSort("");};
 const count=(key:string)=>displayRows(rows,"",key,"",now).length;
 const states:[string,string][]=[["",t("Tous", "الكل")],...Object.entries(copy.states),...(count("missed")||state==="missed"?[["missed",t("Départs manqués","تسليمات فائتة")] as [string,string]]:[]),...(count("overdue")||state==="overdue"?[["overdue",t("Retours en retard","إرجاعات متأخرة")] as [string,string]]:[])];
 const payments={paid:t("Payé","مؤدى"),partial:t("Partiel","أداء جزئي"),unpaid:t("À régler","غير مؤدى"),unknown:t("Non renseigné","غير محدد"),"not-applicable":t("Sans objet","غير معني")};
 return <div className={styles.root+" "+board.list} dir={ar?'rtl':'ltr'}>
 <div className={board.heading}><div aria-live="polite">{value&&!failed&&<>
   <strong>{filtered?t("Résultats","نتائج البحث"):t("Tous les contrats","كل العقود")}</strong>
   <bdi>{filtered?items.length:value.total}</bdi>
   {filtered&&<small>{t("sur","من أصل")} {rows.length} {t("sur cette page","في هذه الصفحة")}</small>}
 </>}</div>
 <Link className={`dashboard-primary-action ${styles.cta} ${board.create}`} href={`/${locale}/app/rentals/new`}><ActionIcon name="plus"/>{copy.create}</Link></div>
 {failed?<ErrorState title={copy.unavailable}><button type="button" onClick={()=>{setFailed(false);setValue(null);refresh(n=>n+1);}}>{copy.reload}</button></ErrorState>:!value?<LoadingState label={copy.loading}/>:<>
 <div className={board.filterBar}>
  <div className={board.stateFilters} role="group" aria-label={t("Filtrer par état","تصفية حسب الحالة")}>
   {states.map(([key,label])=><button type="button" key={key} data-state-filter={key||"all"} aria-pressed={state===key} onClick={()=>setState(key)}><span>{label}</span><bdi>{count(key)}</bdi></button>)}
  </div>
  <small className={board.scope}>{t("Compteurs, recherche et filtres : cette page uniquement.","العدادات والبحث والتصفية: هذه الصفحة فقط.")}{(count("missed")>0||count("overdue")>0)&&t(" Les retards sont inclus dans leur état de contrat."," التأخر محسوب أيضاً ضمن حالة العقد.")}</small>
 </div>
 <div className={board.tools}>
  <label>{t("Contrat, client ou véhicule","العقد أو العميل أو السيارة")}<span className={board.search}><ActionIcon name="search"/><input type="search" placeholder={t("N° de contrat, nom ou immatriculation","رقم العقد، الاسم أو الترقيم")} value={query} maxLength={100} onChange={e=>setQuery(e.target.value)}/></span></label>
  <label>{t("Paiement du loyer","أداء الكراء")}<select data-payment-filter value={payment} onChange={e=>setPayment(e.target.value)}><option value="">{t("Tous","الكل")}</option>{Object.entries(payments).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
  <label>{t("Trier","الترتيب")}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="">{t("Par défaut","الترتيب الافتراضي")}</option><option value="start-asc">{t("Départ croissant","التسليم تصاعدياً")}</option><option value="start-desc">{t("Départ décroissant","التسليم تنازلياً")}</option><option value="end-asc">{t("Retour croissant","الإرجاع تصاعدياً")}</option><option value="end-desc">{t("Retour décroissant","الإرجاع تنازلياً")}</option><option value="reference">{t("Référence","رقم العقد")}</option></select></label>
  <button type="button" disabled={!query&&!state&&!payment&&!sort} onClick={clear}><ActionIcon name="reset"/>{t("Réinitialiser","إعادة الضبط")}</button>
 </div>
 {!items.length?<div className={board.empty} role="status"><ActionIcon name={filtered?"search":"file"}/><strong>{filtered?t("Aucun contrat correspondant sur cette page","لا توجد عقود مطابقة في هذه الصفحة"):copy.empty}</strong>
 {filtered&&<button type="button" onClick={clear}>{t("Effacer les filtres","مسح عوامل التصفية")}</button>}</div>:<div className={`table-region ${styles.rentalRows} ${board.rows}`} role="region" tabIndex={0} aria-label={copy.title}>
 <table><caption>{copy.title}</caption><thead><tr>
 <th scope="col">{t("Contrat","العقد")}</th><th scope="col">{t("Client et véhicule","العميل والسيارة")}</th><th scope="col">{t("Période prévue","الفترة المبرمجة")}</th><th scope="col">{t("Loyer et paiement","الإيجار والأداء")}</th><th scope="col">{t("État","الحالة")}</th>
 </tr></thead><tbody>{items.map(item=>{
   const info=item.info,late=missed(item,now),overdue=overdueReturn(item,now),paid=paymentState(item);
   const stamp=(s:string)=>dateTime(locale,s).split(" · ")[0];
   return <tr key={item.id} data-rental-state={item.state}>
     <th scope="row"><Link href={`/${locale}/app/rentals/${item.id}`} prefetch={false}><ActionIcon name="file"/><bdi>{item.contract_number??copy.draft}</bdi></Link></th>
     <td><bdi>{info?.customer||"—"}</bdi><small><ActionIcon name="car"/> <bdi>{info?.car||"—"}</bdi></small></td>
     <td><time dateTime={item.starts_at}><bdi>{stamp(item.starts_at)}</bdi></time><small>{t("au ","إلى ")}<time dateTime={item.ends_at}><bdi>{stamp(item.ends_at)}</bdi></time></small></td>
     <td><bdi dir="ltr">{info?.amount&&/^\d{1,19}$/.test(info.amount)?formatRentalMad(BigInt(info.amount)):"—"}</bdi>
       {paid!=="not-applicable"&&<small data-payment={paid}>{payments[paid]}</small>}</td>
     <td><StatusBadge tone={item.state==='termine'?'success':item.state==='confirme'||item.state==='en_cours'?'warning':'neutral'}>{copy.states[item.state]}</StatusBadge>
     {late&&<small className={board.exception}>{t("Départ manqué","فات موعد التسليم")}</small>}
     {overdue&&<small className={board.exception}>{t("Retour en retard","إرجاع متأخر")}</small>}
     {(late||overdue||item.state==="confirme"||item.state==="en_cours"||item.state==="brouillon")&&<Link prefetch={false} className={board.rowAction} href={`/${locale}/app/rentals/${item.id}#actions`}>{t("Voir les actions","عرض الإجراءات")}</Link>}</td>
   </tr>;
 })}</tbody></table></div>}
 {(page>1||value.total>20)&&<Pagination page={page} total={value.total} previous={copy.previous} next={copy.next} label={copy.page} onPage={p=>{setValue(null);setPage(p);}}/>}</>}
 </div>;
}

function Choices({ locale, kind, label, value, onChange, send, disabled = false, optional = false, exclude, vehicleStates={}, selectedLabel, onLabel }: {
  locale: Locale; kind: "client" | "vehicle"; label: string; value: string; onChange: (id: string) => void; send: Sender; disabled?: boolean; optional?: boolean; exclude?:string; vehicleStates?:Record<string,string>; selectedLabel?:string; onLabel?: (label: string) => void;
}) {
  const copy = rentalMessages(locale), id = useId(); const [search, setSearch] = useState(""); const [query, setQuery] = useState(""); const [page, setPage] = useState(1);
  const [choices, setChoices] = useState<{ items: RentalChoice[]; total: number }>({ items: [], total: 0 }); const [error, setError] = useState(false);
  const [refreshChoices,reloadChoices]=useState(0);
  const [selected, setSelected] = useState<RentalChoice | null>(null);
  useEffect(() => { let alive = true; send(locale, { action: "choices", kind, search: query, page }).then(data => {
    if (alive) { setChoices(data as typeof choices); setError(false); }
  }).catch(() => { if (alive) setError(true); }); return () => { alive = false; }; }, [locale, kind, query, page, send, refreshChoices]);
  const vehicleShortcut=useRef(false);const [shortcutMiss,setShortcutMiss]=useState(false);

  useEffect(()=>{
    if(query===search||disabled)return;
    const timeout=setTimeout(()=>{setQuery(search);setPage(1);},300);
    return ()=>clearTimeout(timeout);
  },[search,query,disabled]);
  useEffect(()=>{
    if(kind!=="vehicle"||disabled||vehicleShortcut.current||value||!choices.items.length||typeof window==="undefined")return;
    vehicleShortcut.current=true;
    const match=choices.items.find(item=>window.location.hash==="#vehicle="+item.id);
    if(match){window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);void Promise.resolve().then(()=>{setSelected(match);onChange(match.id);onLabel?.(match.label);});}
    else if(/^#vehicle=[0-9a-f-]{36}$/i.test(window.location.hash))void Promise.resolve().then(()=>setShortcutMiss(true));
  },[choices,kind,value,disabled,onChange,onLabel]);
  const selectedChoice = selected?.id===value?selected:(value?{id:value,label:selectedLabel||(locale==="ar"?"الاختيار الحالي":"Sélection actuelle")}:null);
  const items = selectedChoice && !choices.items.some(item => item.id === selectedChoice.id) ? [selectedChoice, ...choices.items] : choices.items;
  return <div className={styles.panel}>
    <label htmlFor={`${id}-search`}>{copy.search} · {label}<input id={`${id}-search`} value={search} maxLength={100} disabled={disabled} onChange={e => setSearch(e.target.value)} /></label>
    <button type="button" disabled={disabled} onClick={() => { setPage(1); setQuery(search);reloadChoices(x=>x+1); }}>{copy.search}</button>
    <label htmlFor={id}>{label}<select id={id} value={value} required={!optional} disabled={disabled} onChange={e => { onChange(e.target.value); const picked=items.find(item => item.id === e.target.value) ?? null; setSelected(picked); onLabel?.(picked?.label ?? ""); }}>
      <option value="">{optional ? copy.none : copy.choose}</option>{items.map(item => <option disabled={item.id===exclude} key={item.id} value={item.id}>{item.label}{vehicleStates[item.id]?" · "+vehicleStates[item.id]:""}</option>)}</select></label>
    {shortcutMiss&&!value&&<p role="status">{locale==="ar"?"ابحث برقم التسجيل لاختيار السيارة.":"Véhicule absent de cette page. Recherchez son immatriculation."}</p>}
    {error && <p role="alert">{copy.unavailable}</p>}<div className={styles.actions} hidden={page === 1 && choices.total <= 20}>
      <button type="button" disabled={disabled || page === 1} onClick={() => setPage(page - 1)}>{copy.previous}</button>
      <button type="button" disabled={disabled || page >= 10000 || page * 20 >= choices.total} onClick={() => setPage(page + 1)}>{copy.next}</button></div>
  </div>;
}
function amount(raw: string): number | null {
  if (!/^(0|[1-9][0-9]{0,10})([.,][0-9]{1,2})?$/.test(raw)) return null;
  const [whole, fraction = ""] = raw.split(/[.,]/); const minor = BigInt(whole!) * 100n + BigInt(fraction.padEnd(2, "0"));
  return minor <= 1000000000000n ? Number(minor) : null;
}
function madInput(minor: string) { return `${BigInt(minor) / 100n}.${(BigInt(minor) % 100n).toString().padStart(2, "0")}`; }
export function RentalEditor({ vehicleStates={},inline, locale, initial, send = sendRental, onSaved, documentsEnabled = false, a1Enabled = false,a2Enabled=false,commandsEnabled=false }: { locale: Locale; vehicleStates?:Record<string,string>;inline?:ClientPermissions|null; initial?: RentalView; send?: Sender; onSaved?: () => void; documentsEnabled?: boolean; a1Enabled?: boolean;a2Enabled?:boolean;commandsEnabled?:boolean }) {
  const copy = rentalMessages(locale), id = useId(), feedback = useFeedback(locale); const busy = useRef(false);
  const [pending, setPending] = useState(false); const [locked, setLocked] = useState(false); const [retryAllowed, setRetryAllowed] = useState(false); const [created, setCreated] = useState<string | null>(null);
  const [clientId, setClient] = useState(initial?.client_id ?? ""), [vehicleId, setVehicle] = useState(initial?.vehicle_id ?? "");
  const [start, setStart] = useState(initial?.starts_at ?? ""), [end, setEnd] = useState(initial?.ends_at ?? "");
  const [rate, setRate] = useState(initial ? madInput(initial.daily_rate_minor) : ""), [deposit, setDeposit] = useState(initial ? madInput(initial.deposit_minor) : "0");
  const [adding,setAdding]=useState(false);const addingRef=useRef(false);
  const [newClient,setNewClient]=useState("");
  const [startDefault,setStartDefault]=useState("");
  const [preparePreview,setPreparePreview]=useState(false);
  const [openDraft,setOpenDraft]=useState("");
  // Full page load on purpose: the contract page reads "#review" when it mounts.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  useEffect(()=>{if(openDraft&&!pending&&created===openDraft)window.location.assign("/"+locale+"/app/rentals/"+openDraft+"#review");},[openDraft,pending,created,locale]);
  let duration:number|undefined;
  if(start&&end)try{duration=Number(calculateRentalPrice({startMicroseconds:parseRentalTimestamp(start),endMicroseconds:parseRentalTimestamp(end),dailyRateMinor:100n,depositMinor:0n}).billableDays);}catch{/* incomplete dates */}
  const [model,setModel]=useState("");
  const [pickup,setPickup]=useState(""),[returnLocation,setReturnLocation]=useState("");const a1Copy=operationsCopy(locale);
  const attempt = useRef<object | null>(null); const alive = useRef(true);
  const [unresolvedCommand,setUnresolvedCommand]=useState<object|null>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const data = { clientId, vehicleId, start, end, dailyRateMinor: amount(rate), depositMinor: amount(deposit) };
  const review = validateRentalCreateInput(data);
  let estimate: ReturnType<typeof calculateRentalPrice> | null = null;
  if(data.dailyRateMinor!==null&&data.depositMinor!==null&&start&&end){
    try{estimate=calculateRentalPrice({startMicroseconds:parseRentalTimestamp(start),endMicroseconds:parseRentalTimestamp(end),
      dailyRateMinor:BigInt(data.dailyRateMinor),depositMinor:BigInt(data.depositMinor)});}catch{/* Incomplete or invalid interval. */}
  }
  const dirty=!created&&(pending||locked||clientId!==(initial?.client_id??"")||vehicleId!==(initial?.vehicle_id??"")||start!==(initial?.starts_at??"")||end!==(initial?.ends_at??"")||rate!==(initial?madInput(initial.daily_rate_minor):"")||deposit!==(initial?madInput(initial.deposit_minor):"0")||!!pickup||!!returnLocation);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy.current || created || (locked && (!!initial || !retryAllowed))) return;
    if (!attempt.current) {
      if (!review.ok) { feedback.setMessage(copy.invalid); return; }
      if(a1Enabled&&!initial&&(!pickup.trim()||!returnLocation.trim())){feedback.setMessage(copy.invalid);return;}
      attempt.current = a1Enabled&&!initial?{action:"rental-create",requestId:crypto.randomUUID(),details:data,locations:{pickup,returnLocation}}:{ action: initial ? "update" : "create", requestId: crypto.randomUUID(), data: JSON.stringify(data),
        ...(initial ? { id: initial.id, version: initial.version } : {}) };
    }
    busy.current = true; setPending(true);
    try { const savedAttempt=attempt.current as {requestId:string;details:unknown;locations:unknown};
      const result = a1Enabled&&!initial?await sendOperation(locale,"rental-create",{requestId:savedAttempt.requestId,details:savedAttempt.details,locations:savedAttempt.locations}):await send(locale, attempt.current);
      if (!alive.current) return;
      if (!isRecord(result) || !isUuid(result.id) || (initial && (result.id!==initial.id || result.version!==initial.version+1))) throw Error("uncertain");
      let linked=true;
      if(!initial&&documentsEnabled&&a2Enabled&&model&&!locked){
        try{await sendDocument(locale,"select",{rentalId:result.id,templateVersionId:model});}
        catch{linked=false;}
      }
      if(!alive.current)return;
      setLocked(true);
      if(!initial&&linked&&!locked&&send===sendRental&&a2Enabled&&documentsEnabled&&model){
        if(preparePreview){
          try{
            const {casablancaWall}=await import("./casablanca");
            await sendDocument(locale,"draft-configure",{rentalId:result.id,templateVersionId:model,custom:{},issueDate:casablancaWall(new Date().toISOString()).slice(0,10),expectedRevision:0,requestId:crypto.randomUUID()});
            if(!alive.current)return;
            await sendDocument(locale,"preview-generate",{rentalId:result.id,requestId:crypto.randomUUID()});
          }catch{
            setCreated(result.id);feedback.setMessage(locale==="ar"?"تم حفظ المسودة. راجع حالة المعاينة قبل المتابعة.":"Brouillon enregistré. Ouvrez le contrat pour vérifier la configuration et l’état de l’aperçu avant de poursuivre.");
            onSaved?.();return;
          }
        }
        if(alive.current)setOpenDraft(result.id);
      }
      if(!alive.current)return;setCreated(result.id);
      feedback.setMessage(linked?copy.saved:locale==="ar"?"تم حفظ المسودة. تحقق من النموذج في العقد.":"Brouillon enregistré. Vérifiez le modèle dans le contrat.");
      onSaved?.();
    } catch (error) {
      if (!alive.current) return;
      feedback.failure(error);
      const code = error instanceof Error ? error.message : "uncertain";
      if(initial && !isDriverFailure(code) && !isInspectionFailure(code) && !["conflict","forbidden","not-found","invalid","invalid-input","quota","restricted"].includes(code))setUnresolvedCommand(attempt.current);
      if (["invalid", "invalid-input"].includes(code)) attempt.current = null; else { setLocked(true); setRetryAllowed(!["conflict", "forbidden", "not-found"].includes(code)); }
    } finally { busy.current = false; if (alive.current) setPending(false); }
  }
  // New rentals are filled in four steps. Every field stays mounted, so submission is unchanged.
  const wizard=!initial,ar=locale==="ar";
  const [step,setStep]=useState(0),[clientLabel,setClientLabel]=useState(""),[vehicleLabel,setVehicleLabel]=useState(""),[stepError,setStepError]=useState("");
  const heading=useRef<HTMLHeadingElement>(null);
  const off=(...steps:number[])=>wizard&&!steps.includes(step);
  const steps=ar?["العميل","المركبة والمدة","الثمن","التأكيد"]:["Client","Véhicule et dates","Prix","Vérification"];
  function go(next:number){setStepError("");feedback.setMessage("");setStep(next);requestAnimationFrame(()=>heading.current?.focus());}
  function forward(){
    const problem=step===0?(!clientId?(ar?"اختر العميل.":"Choisissez un client."):"")
      :step===1?(!vehicleId?(ar?"اختر المركبة.":"Choisissez un véhicule."):!start||!end?(ar?"أدخل تاريخ المغادرة والإرجاع.":"Indiquez le départ et le retour."):Date.parse(end)<=Date.parse(start)?(ar?"يجب أن يكون الإرجاع بعد التسليم.":"Le retour doit suivre le départ."):a1Enabled&&(!pickup.trim()||!returnLocation.trim())?(ar?"أدخل مكان التسليم والإرجاع.":"Indiquez les lieux de départ et de retour."):"")
      :!review.ok||!estimate?(ar?"تحقق من ثمن اليوم والضمان.":"Vérifiez le tarif journalier et la caution."):"";
    if(problem)setStepError(problem);else {
      if(step===0&&!start&&!startDefault){const now=new Date();now.setUTCSeconds(0,0);setStartDefault(now.toISOString());setStart(now.toISOString());}
      go(step+1);
    }
  }
  return <section className={wizard?`${styles.root} ${styles.wizard}`:undefined}>
    {inline&&newClient&&<section hidden={!adding}>
      <ClientForm key={newClient} locale={locale} permissions={inline} requestId={newClient} onCreated={(key,name)=>{if(addingRef.current){setClient(key);setClientLabel(name);}addingRef.current=false;setNewClient("");setAdding(false);}}/>
      <button type="button" onClick={()=>{addingRef.current=false;setAdding(false);}}>{ar?"العودة إلى الاختيار":"Retour au choix du client"}</button>
    </section>}
    <form hidden={adding} onSubmit={submit} onKeyDown={e=>{if(wizard&&step<3&&e.key==="Enter"&&(e.target as HTMLElement).tagName==="INPUT")e.preventDefault();}} noValidate aria-busy={pending} dir={locale === "ar" ? "rtl" : "ltr"}>
    <UnsavedChanges when={dirty} locale={locale}/>
    {!wizard&&<>
    <p>{locale==="ar"?"احفظ المسودة أولاً. إذا ربطت نموذجاً، أنشئ معاينة حديثة وراجعها قبل التأكيد. الحفظ أو التأكيد لا يعني إصدار PDF أو توقيع العقد.":"Enregistrez d’abord le brouillon. Si un modèle est associé, préparez et consultez un aperçu frais avant confirmation. Enregistrer ou confirmer ne signifie ni émettre un PDF ni signer le contrat."}</p>
    <ol className="workflow-steps" aria-label={locale==="ar"?"مراحل العقد":"Étapes du contrat"}>{(locale==="ar"?["المسودة","النموذج والمعاينة","التأكيد","الإصدار والتوقيع"]:["Brouillon","Modèle et aperçu","Confirmation","Émission et signature"]).map((step,i)=><li key={step} aria-current={i===0?"step":undefined}>{step}</li>)}</ol>
    </>}
    {wizard&&<><ol className="workflow-steps" aria-label={ar?"خطوات الكراء":"Étapes de la location"}>{steps.map((name,i)=><li key={name} aria-current={i===step?"step":undefined}>{name}</li>)}</ol>
    <h3 ref={heading} tabIndex={-1}>{(ar?["من سيكتري المركبة؟","متى وبأي مركبة؟","ما هو الثمن؟","راجع ثم احفظ"]:["Qui loue le véhicule ?","Quel véhicule, et quand ?","Quel est le prix ?","Vérifiez puis enregistrez"])[step]}</h3></>}
    {!initial && <><div hidden={off(0)}><Choices locale={locale} kind="client" selectedLabel={clientLabel} label={copy.client} value={clientId} onChange={setClient} onLabel={setClientLabel} send={send} disabled={locked || pending} />
      {inline?<button type="button" disabled={pending||locked} onClick={()=>{if(!newClient)setNewClient(crypto.randomUUID());addingRef.current=true;setAdding(true);}}>{ar?"+ عميل جديد":"+ Nouveau client"}</button>:<p><a href={`/${locale}/app/clients/new`} target="_blank" rel="noreferrer">{ar?"+ عميل جديد (نافذة جديدة)، ثم اضغط بحث":"+ Nouveau client (nouvel onglet), puis cliquez sur Rechercher"}</a></p>}</div>
      <div hidden={off(1)}><Choices locale={locale} kind="vehicle" vehicleStates={vehicleStates} label={copy.vehicle} value={vehicleId} onChange={setVehicle} onLabel={setVehicleLabel} send={send} disabled={locked || pending} /></div></>}
    <p id={`${id}-hint`} hidden={off(1)}>{locale==="ar"?"توقيت الدار البيضاء تلقائي. تحتسب كل فترة 24 ساعة بدأت.":"Heure de Casablanca automatique. Toute tranche de 24 h commencée est facturée."}</p>
    <fieldset hidden={off(1)} disabled={locked || pending} className={styles.grid} aria-describedby={`${id}-hint`}>
      <legend>{ar?"مدة الكراء":"Période"}</legend>
      <LocalTime key={startDefault} initial={initial?.starts_at??startDefault} label={copy.start} locale={locale} change={setStart}/>
      <LocalTime initial={initial?.ends_at??""} label={copy.end} locale={locale} change={setEnd}/>
      {duration!==undefined&&<strong role="status">{copy.days} · {duration}</strong>}
      {start&&end&&Date.parse(end)<=Date.parse(start)&&<p role="alert">{locale==="ar"?"يجب أن يكون الإرجاع بعد التسليم.":"Le retour doit suivre le départ."}</p>}
    </fieldset>
    {a1Enabled&&!initial&&<fieldset hidden={off(1)} disabled={locked||pending} className={styles.grid}><legend>{a1Copy.terms}</legend><label>{a1Copy.pickup}<input required maxLength={400} value={pickup} onChange={e=>setPickup(e.target.value)}/></label><label>{a1Copy.returnLocation}<input required maxLength={400} value={returnLocation} onChange={e=>setReturnLocation(e.target.value)}/></label><button type="button" disabled={!pickup.trim()} onClick={()=>setReturnLocation(pickup)}>{ar?"نفس مكان التسليم":"Même lieu que le départ"}</button></fieldset>}
    <fieldset hidden={off(2)} disabled={locked || pending} className={styles.grid}>
      <legend>{ar?"التسعير":"Tarification"}</legend>
      {([["rate",copy.rate,rate,setRate],["deposit",copy.deposit,deposit,setDeposit]] as const).map(([key,label,value,setter])=>
        <label key={key}>{label}<input dir="ltr" required inputMode="decimal" maxLength={14} value={value} onChange={e=>setter(e.target.value)}/></label>)}
    </fieldset>
    {wizard&&step===3&&<dl><dt>{copy.client}</dt><dd><bdi>{clientLabel}</bdi></dd><dt>{copy.vehicle}</dt><dd><bdi>{vehicleLabel}</bdi></dd><dt>{copy.start}</dt><dd><bdi>{start?dateTime(locale,start):"—"}</bdi></dd><dt>{copy.end}</dt><dd><bdi>{end?dateTime(locale,end):"—"}</bdi></dd>{a1Enabled&&<><dt>{a1Copy.pickup}</dt><dd><bdi>{pickup}</bdi></dd><dt>{a1Copy.returnLocation}</dt><dd><bdi>{returnLocation}</bdi></dd></>}</dl>}
    {estimate&&<section hidden={off(2,3)} className="srs-total" aria-live="polite">
      <span>{copy.days} · {estimate.billableDays} × <bdi>{formatRentalMad(estimate.dailyRateMinor)}</bdi></span>
      <strong>{copy.total} · <bdi>{formatRentalMad(estimate.rentalTotalMinor)}</bdi></strong>
      {!initial&&<span>{locale==="ar"?"المتبقي قبل أي دفعة":"Solde avant versement"} · <bdi>{formatRentalMad(estimate.rentalTotalMinor)}</bdi></span>}
      <span>{copy.deposit} · <bdi>{formatRentalMad(estimate.depositMinor)}</bdi> ({locale==="ar"?"منفصل":"à part"})</span>
    </section>}
    {documentsEnabled && !(initial&&a2Enabled) && <div hidden={off(3)||!!(created&&a2Enabled&&!initial)}><RentalTemplateChoice {...(a2Enabled&&!initial?{choose:setModel,frozen:pending||locked}:{})} locale={locale} rentalId={initial?.id??created} /></div>}
    {wizard&&step===3&&model&&a2Enabled&&documentsEnabled&&!created&&<label className={styles.check}><input type="checkbox" checked={preparePreview} disabled={locked||pending} onChange={e=>setPreparePreview(e.target.checked)}/>{ar?"إعداد المعاينة عند الحفظ بالإعدادات الافتراضية":"Préparer l’aperçu à l’enregistrement avec les valeurs par défaut"}</label>}
    {feedback.element}
    <div className={wizard?styles.wizardNav:undefined}>
    {stepError&&<p role="alert">{stepError}</p>}
    {wizard&&step>0&&!created&&<button type="button" disabled={locked||pending} onClick={()=>go(step-1)}>{ar?"رجوع":"Retour"}</button>}
    {wizard&&step<3&&<button type="button" className={styles.next} onClick={forward}>{ar?"متابعة":"Continuer"}</button>}
    {created ? <Link className={styles.cta} href={`/${locale}/app/rentals/${created}`}>{locale==="ar"?"فتح العقد":"Ouvrir le contrat"}</Link> : <button type="submit" hidden={off(3)} className={wizard?styles.next:undefined} disabled={pending || (locked && (!!initial || !retryAllowed))}>{pending ? copy.pending : locked && retryAllowed ? copy.retry : initial ? copy.update : copy.save}</button>}
    </div>
    {locked && initial && <button type="button" onClick={() => window.location.reload()}>{copy.reload}</button>}
    {locked && initial && commandsEnabled && unresolvedCommand && <RentalCommandResult locale={locale} command={unresolvedCommand} send={send} onConfirmed={()=>{attempt.current=null;setUnresolvedCommand(null);feedback.setMessage(copy.saved);onSaved?.();}}/>}
  </form></section>;
}

export function RentalDetailScreen({ identity=null, locale, id, send = sendRental, documentsEnabled = false, signingEnabled=false,deliveryEnabled=false,sheetsEnabled=false,a1Enabled=false,a2Enabled=false,inspectionsEnabled=false,commandsEnabled=false,workflowEnabled=false,amendmentsEnabled=false }: { identity?:DraftIdentity|null; locale: Locale; id: string; send?: Sender; documentsEnabled?: boolean; signingEnabled?:boolean;deliveryEnabled?:boolean;sheetsEnabled?:boolean;a1Enabled?:boolean;a2Enabled?:boolean;inspectionsEnabled?:boolean;commandsEnabled?:boolean;workflowEnabled?:boolean;amendmentsEnabled?:boolean }) {
  const copy = rentalMessages(locale), feedback = useFeedback(locale); const [rental, setRental] = useState<RentalView | null>(null);
  const [generation, reload] = useState(0), [failed, setFailed] = useState<false|"denied"|"temporary">(false), [pending, setPending] = useState(false), [blocked, setBlocked] = useState(false);
  const [approved, approve] = useState(false), [returned, returnVehicle] = useState(false), [end, setEnd] = useState(""), [driver, setDriver] = useState("");
  const [previewReady,setPreviewReady]=useState(false),[workflow,setWorkflow]=useState<Workflow|null>(null),[workflowFailed,setWorkflowFailed]=useState(false);
  const [handoverHost,setHandoverHost]=useState<HTMLDivElement|null>(null);
  const [departureHost,setDepartureHost]=useState<HTMLElement|null>(null);
  const [returnHost,setReturnHost]=useState<HTMLElement|null>(null);
  const [settlementHost,setSettlementHost]=useState<HTMLDivElement|null>(null);
  const displayedVersion=rental?.version,w=workflowCopy(locale);
  const checkWorkflow=useCallback(async()=>{const value=readWorkflow(await send(locale,{action:'workflow',id}));if(value.rentalVersion!==displayedVersion)throw Error('conflict');setWorkflow(value);setWorkflowFailed(false);return value;},[locale,id,send,displayedVersion]);
  useEffect(()=>{if(!workflowEnabled||!displayedVersion)return;let live=true;void send(locale,{action:'workflow',id}).then(value=>{if(live){setWorkflow(readWorkflow(value));setWorkflowFailed(false);}}).catch(()=>{if(live)setWorkflowFailed(true);});return()=>{live=false;};},[workflowEnabled,displayedVersion,locale,id,send,generation]);
  const [balanceHost,setBalanceHost]=useState<HTMLDivElement|null>(null);
  const [signedFor,setSignedFor]=useState("");
  const [tab,selectTab]=useState("resume");
  function setTab(key:string){
    selectTab(key);
    rememberDetailTab(key);
  }
  const [documentEpoch,refreshDocuments]=useState(0);
  const [quick,setQuick]=useState(false);
  const issueOnce=useRef("");
  const [afterDeparture,setAfterDeparture]=useState(false);
  useEffect(()=>{
    let live=true;
    const restore=()=>{if(live)selectTab(detailTab(window.location.hash));};
    void Promise.resolve().then(restore);
    window.addEventListener("hashchange",restore);
    return ()=>{live=false;window.removeEventListener("hashchange",restore);};
  },[id]);
  const command=useRef<object|null>(null);
  const [unresolvedCommand,setUnresolvedCommand]=useState<object|null>(null);
  const [document, setDocument] = useState<unknown>(undefined); const flight = useRef(false); const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { let active = true; send(locale, { action: "detail", id }).then(value => { if (active) { setRental(value as RentalView); setDriver((value as RentalView).secondaryClientId ?? ""); setEnd(""); setFailed(false); } }).catch(error => { if (active) setFailed(error instanceof Error && ["not-found","forbidden"].includes(error.message)?"denied":"temporary"); }); return () => { active = false; }; }, [locale, id, send, generation]);
  const [clock,setClock]=useState(()=>Date.now());
  useEffect(()=>{
    if(rental?.state!=="confirme"&&rental?.state!=="en_cours")return;
    let timer:ReturnType<typeof setTimeout>;
    const tick=()=>{
      clearTimeout(timer);
      const now=Date.now();
      setClock(now);
      const next=rental.state==="confirme"&&now<Date.parse(rental.starts_at)?Date.parse(rental.starts_at):Date.parse(rental.ends_at)+(rental.state==="en_cours"?1:0);
      if(next>now)timer=setTimeout(tick,Math.min(next-now,86400000));
    };
    tick();
    window.addEventListener("focus",tick);
    return ()=>{clearTimeout(timer);window.removeEventListener("focus",tick)};
  },[rental,inspectionsEnabled]);
  async function mutate(action: string) {
    if(action==="start" && rental && !(Date.now()>=Date.parse(rental.starts_at)&&Date.now()<Date.parse(rental.ends_at)))return;
    if (!rental || flight.current || blocked || !approved || (action==="start"&&rental.physicalUnavailable)) return;
    if(action==="driver"&&driver===rental.client_id){feedback.setMessage(copy.invalid);return;}
    if (action === "extend") { try { if (parseRentalTimestamp(end) <= parseRentalTimestamp(rental.ends_at)) throw Error(); } catch { feedback.setMessage(copy.invalid); return; } }
    flight.current = true; setPending(true);
    try { if(action==='confirm'&&workflowEnabled){const current=await checkWorkflow();if(!vehicleCanReserve(current))throw Error('vehicle-operationally-unavailable');if(!current.document.ready)throw Error(current.document.reason==='template-unavailable'?'document-template-unavailable':'document-preview-required');}command.current={ action, id, version: rental.version, requestId: crypto.randomUUID(),
      ...(action === "complete" ? { returnConfirmed: returned } : action === "extend" ? { end } : action === "driver" ? { clientId: driver || null } : {}) };
      const value = await send(locale, command.current);
      if (!alive.current) return;
      if(!isRecord(value)||value.id!==id||value.version!==rental.version+1)throw Error("uncertain");
      command.current=null;
      if(action==="confirm"&&documentsEnabled&&signingEnabled){
        if(quick&&previewReady&&a2Enabled&&workflowEnabled&&value.state==="confirme")issueOnce.current=id+":"+value.version;
        guideTo("documents");
      }
      setRental(value as RentalView); setEnd(""); setDocument(undefined); approve(false); returnVehicle(false); feedback.setMessage(copy.saved);
    } catch (error) { if (alive.current) { const code=error instanceof Error?error.message:"uncertain";if(isDocumentFailure(code)||isDriverFailure(code)||isInspectionFailure(code)||["invalid","invalid-input","forbidden","conflict","not-found","quota","restricted"].includes(code))command.current=null;else if(["driver","confirm","cancel","extend"].includes(action))setUnresolvedCommand(command.current);feedback.failure(error); setBlocked(true); } }
    finally { flight.current = false; if (alive.current) setPending(false); }
  }
  if (failed==="denied") return <ErrorState title={locale==="ar"?"العقد غير موجود أو غير متاح لهذه الوكالة.":"Contrat introuvable ou inaccessible pour cette agence."}><Link href={`/${locale}/app/rentals`}>{copy.back}</Link></ErrorState>;
  if (failed) return <ErrorState title={copy.unavailable}><button type="button" onClick={()=>{setFailed(false);reload(v=>v+1);}}>{copy.reload}</button></ErrorState>;
  if (!rental) return <LoadingState label={copy.loading}/>;
  const workflowCurrent=!workflowFailed&&workflow?.rentalVersion===rental.version;
  const early=clock<Date.parse(rental.starts_at);
  const outside=early || !(clock<Date.parse(rental.ends_at));
  const draft = rental.state === "brouillon", reserved = ["confirme", "en_cours"].includes(rental.state);
  const ar=locale==="ar";
  const tabs:[string,string][]=[["resume",ar?"ملخص":"Résumé"],["actions",ar?"الإجراءات":"Actions"]];
  if(a1Enabled)tabs.push(["finance",ar?"الدفعات والضمان":"Paiements et caution"]);
  tabs.push(["documents",ar?"الوثائق والتوقيع":"Documents et signature"]);
  if(amendmentsEnabled&&!draft)tabs.push(["amendments",ar?"ملحق العقد":"Avenant"]);
  if(sheetsEnabled)tabs.push(["sheets","Google Sheets"]);
  const current=tabs.some(([key])=>key===tab)?tab:"resume";
  const {missing,unknown}=reviewIdentity(rental,identity,ar);
  const joiner=ar?"، ":" · ";
  const notice=draft && (missing.length>0 || unknown.length>0) ? (
    <aside className={styles.fuelNotice} role="status">
      {missing.length>0 && <><strong>{ar?"معلومات ناقصة في الملفات":"Informations manquantes dans les fiches"}</strong>
        <span>{missing.join(joiner)}</span></>}
      {unknown.length>0 && <span>{ar?"تعذّر التحقق من":"À vérifier manuellement"} · {unknown.join(joiner)}</span>}
      {missing.length>0&&<div><Link href={`/${locale}/app/profile`}>{ar?"ملف الوكالة":"Profil de l’agence"}</Link> · <Link href={`/${locale}/app/clients/${rental.client_id}`}>{ar?"ملف العميل":"Fiche client"}</Link></div>}
      {missing.length>0 && <span>{ar?"أكمل ملف العميل أو الوكالة ثم أعد تحميل الصفحة.":"Complétez la fiche client ou le profil de l’agence, puis rechargez cette page."}</span>}
      <span>{ar?"راجع العقد قبل التأكيد.":"Vérifiez le contrat avant de confirmer."}</span>
    </aside>
  ) : null;
  const late=missed(rental,clock),returnLate=overdueReturn(rental,clock);
  const signed=documentsEnabled&&signingEnabled&&signedFor===id+":"+rental.version;
  const focused=["resume","actions","finance"].includes(current);
  function guideTo(target:string){
    if(target==="actions")setAfterDeparture(false);
    setTab(target);
    requestAnimationFrame(()=>window.document.querySelector<HTMLElement>('[data-pane="'+target+'"]:not([hidden])')?.scrollIntoView?.({block:"start"}));
  }
  const Box=reserved&&!late&&inspectionsEnabled?"details":"section";
  const pane=(key:string)=>({className:styles.pane,hidden:current!==key,"data-pane":key});
  return <div className={styles.root+" "+visual.view+" "+styles.detail+(focused?" "+trip.root:"")} dir={locale === "ar" ? "rtl" : "ltr"} aria-busy={pending}><Link className={styles.backLink} href={`/${locale}/app/rentals`}>{copy.back}</Link>
    <UnsavedChanges when={!!unresolvedCommand} locale={locale}/>
    <div className={visual.title+" "+styles.detailHeading} data-rental-state={rental.state}><h2><bdi>{rental.contract_number ?? copy.draft}</bdi></h2><p><StatusBadge tone={rental.state==="termine"?"success":rental.state==="brouillon"||rental.state==="annule"?"neutral":"warning"}>{copy.states[rental.state]}</StatusBadge></p></div>
    {late&&!blocked&&<section className={styles.panel} data-next-step>
      <h3>{ar?"فات موعد التسليم":"Départ manqué"}</h3>
      <p>{ar?"انتهت فترة الكراء دون تسجيل التسليم.":"La période de location est terminée sans remise enregistrée."} <bdi>{dateTime(locale,rental.ends_at)}</bdi></p>
      <p>{ar?"لتغيير الموعد، أنشئ حجزاً جديداً. لن يتم إلغاء هذا العقد أو تحويل دفعاته تلقائياً.":"Pour reporter, créez une nouvelle réservation. Ce contrat reste inchangé et aucun paiement n’est transféré."}</p>
      <div className={styles.actions}>
        <Link className={styles.cta} href={`/${locale}/app/rentals/new`}>{ar?"حجز تواريخ جديدة":"Réserver de nouvelles dates"}</Link>
        <button type="button" disabled={pending} onClick={()=>{approve(false);setTab("actions");requestAnimationFrame(()=>window.document.getElementById("rental-workflow")?.scrollIntoView?.({block:"center"}));}}>{ar?"مراجعة الإلغاء":"Examiner l’annulation"}</button>
      </div>
    </section>}
    {rental.state==="confirme"&&!late&&!blocked&&(current==="resume"||current==="actions")&&
      <HandoverGuide locale={locale} signed={!!signed} canReview={!!(signingEnabled&&documentsEnabled)}
        inspecting={current==="actions"} unavailable={!!rental.physicalUnavailable}
        planned={dateTime(locale,rental.starts_at)} navigate={guideTo}/>}
    {rental.state==="en_cours"&&!blocked&&current==="resume"&&<section className={trip.ongoing} data-next-step>
      <div className={trip.tripHead}>
        <div><h3><ActionIcon name="car"/>{ar?"الكراء جارٍ":"Location en cours"}</h3>
        <p>{ar?"الإرجاع المتوقع":"Retour prévu"} · <bdi>{dateTime(locale,rental.ends_at)}</bdi></p>{returnLate&&<p className={styles.overdueLabel}>{ar?"تجاوز موعد الإرجاع المتوقع":"Retour prévu dépassé"}</p>}</div>
        <button type="button" className={styles.next} onClick={()=>guideTo("actions")}>{ar?"فتح استمارة الإرجاع":"Ouvrir la fiche de retour"}</button>
      </div>
      {inspectionsEnabled&&<div ref={setDepartureHost}/>}
    </section>}
    {rental.state==="termine"&&a1Enabled&&!blocked&&<div ref={setSettlementHost} hidden={current==="finance"} className={styles.settlement}/>}
    <nav className={`detail-navigation ${styles.tabs} ${styles.detailSections}`} aria-label={locale==="ar"?"أقسام العقد":"Sections du contrat"} onKeyDown={e=>{
      const buttons=[...e.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-section]")];
      const pos=buttons.indexOf(e.target as HTMLButtonElement);
      if(pos<0)return;
      const direction=ar?-1:1,idx=e.key==="ArrowRight"?(pos+direction+buttons.length)%buttons.length:e.key==="ArrowLeft"?(pos-direction+buttons.length)%buttons.length:e.key==="Home"?0:e.key==="End"?buttons.length-1:-1;
      if(idx<0)return;
      e.preventDefault();buttons[idx]?.focus();
    }}>{tabs.map(([key,label])=><button data-section={key} key={key} type="button" aria-current={current===key?"true":undefined} onClick={()=>{issueOnce.current="";setTab(key);if(feedback.message===copy.saved)feedback.setMessage("");}}><ActionIcon name={key==="actions"?"check":key==="finance"?"card":key==="amendments"?"calendar":key==="sheets"?"share":key==="documents"?"file":"eye"}/>{label}</button>)}</nav>
    {rental.state==="confirme"&&rental.physicalUnavailable&&<p role="alert">
      {rental.overdueConflict
        ? (locale==="ar"?"تأخر إرجاع المركبة في عقد آخر. لا يمكن تسليمها قبل تسجيل الإرجاع.":"Retour en retard sur un autre contrat. Enregistrez le retour avant de remettre le véhicule.")
        : (locale==="ar"?"لم تُرجع المركبة بعد. تحقق من الإرجاع قبل التسليم.":"Véhicule non restitué. Vérifiez le retour avant le départ.")}
    </p>}
    <div {...pane("resume")}>{notice}{draft&&!blocked&&<section className={styles.panel} data-next-step>
      <h3>{ar?"الخطوة التالية":"Prochaine étape"}</h3>
      <p>{documentsEnabled&&a2Enabled?(ar?"راجع ملف PDF ثم أكد العقد. ما زال العقد مسودة.":"Vérifiez le PDF, puis confirmez le contrat. Pour l’instant, c’est un brouillon."):(ar?"أكد العقد. ما زال العقد مسودة.":"Confirmez le contrat. Pour l’instant, c’est un brouillon.")}</p>
      <button type="button" className={styles.next} onClick={()=>{setTab("actions");requestAnimationFrame(()=>window.document.getElementById(documentsEnabled&&a2Enabled?"rental-documents":"rental-workflow")?.scrollIntoView?.({block:"start"}));}}>{documentsEnabled&&a2Enabled?(ar?"مراجعة PDF":"Vérifier le PDF"):(ar?"الانتقال إلى التأكيد":"Aller à la confirmation")}</button>
    </section>}<dl id="rental-summary" className={trip.summary}><div><dt><ActionIcon name="clock"/>{ar?"التسليم المتوقع":"Départ prévu"}</dt><dd><bdi>{dateTime(locale,rental.starts_at)}</bdi></dd></div><div><dt><ActionIcon name="clock"/>{ar?"الإرجاع المتوقع":"Retour prévu"}</dt><dd><bdi>{dateTime(locale,rental.ends_at)}</bdi></dd></div>
      {rental.state==="termine"&&inspectionsEnabled&&<><div><dt><ActionIcon name="check"/>{ar?"الإرجاع الفعلي":"Retour effectif"}</dt><dd ref={setReturnHost}/></div></>}
      <div><dt><ActionIcon name="person"/>{copy.client}</dt><dd><Link href={`/${locale}/app/clients/${rental.client_id}`}><bdi>{workflowCurrent&&workflow.primaryLabel?workflow.primaryLabel:locale==="ar"?"فتح ملف العميل":"Ouvrir la fiche client"}</bdi></Link></dd></div>
      {rental.secondaryClientId && <><div><dt><ActionIcon name="person"/>{copy.secondary}</dt><dd><Link href={`/${locale}/app/clients/${rental.secondaryClientId}`}><bdi>{workflowCurrent&&workflow.secondaryLabel?workflow.secondaryLabel:locale === "ar" ? "فتح ملف السائق الثاني" : "Ouvrir la fiche du conducteur secondaire"}</bdi></Link></dd></div></>}
      <div><dt><ActionIcon name="car"/>{copy.vehicle}</dt><dd><Link href={`/${locale}/app/vehicles/${rental.vehicle_id}`}><bdi>{workflowCurrent&&workflow.vehicleLabel?workflow.vehicleLabel:locale==="ar"?"فتح ملف المركبة":"Ouvrir la fiche véhicule"}</bdi></Link>{workflowCurrent&&<> · {inspectionCopy(locale).statuses[workflow.vehicleStatus as keyof ReturnType<typeof inspectionCopy>["statuses"]]}{!workflow.vehicleActive?" · "+inspectionCopy(locale).archived:""}</>}</dd></div>
      <div><dt><ActionIcon name="calendar"/>{copy.days}</dt><dd>{rental.billable_days}</dd></div><div><dt><ActionIcon name="card"/>{copy.total}</dt><dd className={styles.amount}><bdi>{formatRentalMad(BigInt(rental.total_minor))}</bdi></dd></div><div><dt><ActionIcon name="lock"/>{ar?"الضمان المتوقع":"Caution prévue"}</dt><dd className={styles.amount}><bdi>{formatRentalMad(BigInt(rental.deposit_minor))}</bdi></dd></div></dl>
    {a1Enabled&&!draft&&<div ref={setBalanceHost} className={trip.balance}/>}
    {workflowEnabled&&(!workflowCurrent?<p role="status">{!workflowFailed&&!workflow?(ar?"تحميل تفاصيل العقد…":"Chargement du détail…"):w.unknown}</p>:!draft&&<section className={trip.record} aria-label={locale==='ar'?'ملخص قبل العملية':'Récapitulatif avant opération'}><dl><dt>{w.signed}</dt><dd>{workflow.completedSignatures??"—"}</dd><dt>{w.pending}</dt><dd>{workflow.pendingSignatures??"—"}</dd></dl>{reserved&&<details><summary>{ar?"التوقيعات والتمديد":"Signatures et prolongation"}</summary><p>{w.renewal}</p></details>}</section>)}</div>
    {rental.physicalUnavailable && <p role="alert">{copy.physical}</p>}
    <div {...pane("actions")} hidden={current!=="actions"||draft||(late&&!pending)}>{inspectionsEnabled&&afterDeparture&&rental.state==="en_cours"&&<section className={trip.ongoing}>
      <div className={trip.tripHead}>
        <div><h3 role="status"><ActionIcon name="check"/>{ar?"تم تسليم السيارة":"Départ enregistré"}</h3>
        {workflowCurrent&&<p><bdi>{workflow.primaryLabel}</bdi> · <bdi>{workflow.vehicleLabel}</bdi></p>}</div>
        <div>{ar?"الإرجاع المتوقع":"Retour prévu"}<br/><strong><bdi>{dateTime(locale,rental.ends_at)}</bdi></strong></div>
      </div>
      <div ref={current==="actions"?setDepartureHost:null}/>
      {a1Enabled&&<div ref={setHandoverHost}/>}
      <div className={trip.tripButtons}>
        {a1Enabled&&<button type="button" onClick={()=>guideTo("finance")}>{ar?"الدفعات والضمان":"Consulter le solde et la caution"}</button>}
        <button type="button" className={styles.next} onClick={()=>setAfterDeparture(false)}>{ar?"فتح استمارة الإرجاع":"Ouvrir la fiche de retour"}</button>
      </div>
    </section>}
    {inspectionsEnabled && <RentalInspectionPanel reportLabels={workflowCurrent?{client:workflow.primaryLabel??"",vehicle:workflow.vehicleLabel??""}:null} departureHost={current==="resume"||current==="actions"?departureHost:null} receiptOnly={afterDeparture&&rental.state==="en_cours"} returnHost={returnHost} key={`inspections:${id}:${rental.version}`} locale={locale} rental={rental} send={send} onBusyChange={busy => { flight.current = busy; setPending(busy); }} onSaved={() => { setAfterDeparture(rental.state==="confirme");setRental(null); setDocument(undefined); approve(false); reload(v => v + 1); }} />}</div>
    {a1Enabled&&<div {...pane("finance")} id="rental-finance"><RentalOperationsPanel balanceHost={reserved&&!blocked?balanceHost:null} key={`operations:${id}:${rental.version}`} locale={locale} rentalId={id} plannedDeposit={rental.deposit_minor}
      handoverHost={rental.state==="en_cours"&&afterDeparture?handoverHost:null}
      settlementHost={rental.state==="termine"&&!blocked?settlementHost:null}
      openFinance={()=>{setTab("finance");requestAnimationFrame(()=>window.document.getElementById("rental-finance")?.scrollIntoView?.({block:"start"}));}} onTermsChanged={()=>{setPreviewReady(false);setRental(null);reload(v=>v+1);}}/></div>}
    <div {...pane("actions")}>{draft&&<details className={styles.optional}><summary>{ar?"تعديل الكراء أو إضافة سائق ثان (اختياري)":"Modifier la location ou ajouter un 2e conducteur (facultatif)"}</summary>{!blocked && <RentalEditor key={`${id}:${rental.version}`} locale={locale} initial={rental} send={send} documentsEnabled={documentsEnabled} a2Enabled={a2Enabled} commandsEnabled={commandsEnabled} onSaved={() => { setRental(null); reload(value => value + 1); }} />}
    {draft && <Choices locale={locale} kind="client" optional exclude={rental.client_id} label={copy.secondary} value={driver} onChange={setDriver} send={send} disabled={blocked || pending} />}
    {draft&&driver===rental.client_id&&<p role="alert">{locale==="ar"?"اختر سائقاً ثانياً مختلفاً عن السائق الرئيسي.":"Le conducteur secondaire doit être différent du conducteur principal."}</p>}
    </details>}
    {documentsEnabled && a2Enabled && draft && <div id="rental-documents"><DraftPreview key={`preview:${id}:${rental.version}`} locale={locale} rentalId={id} onReady={setPreviewReady} {...(workflowEnabled?{checkConfirmation:checkWorkflow}:{})}/></div>}
    <div id="rental-workflow"/>{(draft || reserved) && <Box className={styles.panel}>{Box==="details"&&<summary>{rental.state==="en_cours"?(ar?"تمديد الكراء (اختياري)":"Prolonger la location (facultatif)"):ar?"إلغاء أو تمديد العقد (اختياري)":"Annuler ou prolonger le contrat (facultatif)"}</summary>}
      {notice}
      <label className={styles.check}><input type="checkbox" checked={approved} onChange={e => approve(e.target.checked)} disabled={blocked || pending} />{late?(ar?"راجعت العقد وأريد إلغاءه":"J’ai vérifié le contrat et je souhaite l’annuler"):draft?(ar?"راجعت العقد وأريد تأكيده":"J’ai vérifié le contrat et je veux le confirmer"):copy.confirmAction}</label>
      {draft&&documentsEnabled&&a2Enabled&&!previewReady&&<p>{ar?"للتأكيد، اضغط أولاً على «حفظ وإعادة إنشاء المعاينة».":"Pour confirmer, cliquez d’abord sur « Enregistrer et régénérer l’aperçu »."}</p>}
      <div className={styles.actions}>{draft && <><button hidden={driver===(rental.secondaryClientId??"")} disabled={!approved || pending || blocked || driver===rental.client_id} onClick={() => void mutate("driver")}>{ar?"حفظ السائق الثاني":"Enregistrer le conducteur secondaire"}</button>
        {workflowEnabled&&a2Enabled&&documentsEnabled&&signingEnabled&&previewReady&&<label className={styles.check}><input type="checkbox" disabled={pending||blocked} checked={quick} onChange={e=>setQuick(e.target.checked)}/>{ar?"بعد التأكيد، إصدار العقد وفتح جلسة توقيع بسيطة":"Après confirmation, émettre le PDF et ouvrir une session de signature simple"}</label>}
        <ConfirmAction primary={previewReady||!a2Enabled} label={copy.confirm} title={copy.confirm} description={copy.immutable} confirm={locale==="ar"?"تأكيد العملية":"Confirmer l’opération"} cancel={locale==="ar"?"رجوع":"Revenir"} disabled={!approved||pending||blocked||(workflowEnabled?(!workflowCurrent||!workflow||!vehicleCanReserve(workflow)||!workflow.document.ready||documentsEnabled&&a2Enabled&&!previewReady):documentsEnabled&&a2Enabled&&!previewReady)} onConfirm={()=>void mutate("confirm")}/></>}
        {rental.state==="confirme" && !inspectionsEnabled && outside && <p role="status">{early?(locale==="ar"?"يمكن تسليم السيارة ابتداءً من ":"Remise possible à partir du "):(locale==="ar"?"انتهت فترة الكراء في ":"Période de remise terminée le ")}<bdi>{dateTime(locale,early?rental.starts_at:rental.ends_at)}</bdi></p>}
      {rental.state === "confirme" && !inspectionsEnabled && <ConfirmAction label={copy.handover} title={copy.handover} description={copy.confirmAction} confirm={locale==="ar"?"تأكيد العملية":"Confirmer l’opération"} cancel={locale==="ar"?"رجوع":"Revenir"} disabled={!approved||pending||blocked||outside||rental.physicalUnavailable} onConfirm={()=>void mutate("start")}/>}
        {rental.state !== "en_cours" && <ConfirmAction label={copy.cancel} title={copy.cancel} description={copy.immutable} confirm={locale==="ar"?"تأكيد الإلغاء":"Confirmer l’annulation"} cancel={locale==="ar"?"رجوع":"Revenir"} disabled={!approved||pending||blocked} onConfirm={()=>void mutate("cancel")}/>}</div>
      {reserved && !late && <><fieldset disabled={pending||blocked}><LocalTime key={rental.version} initial="" label={locale==="ar"?"موعد الإرجاع الجديد بتوقيت الدار البيضاء":"Nouveau retour, heure de Casablanca"} locale={locale} change={setEnd}/></fieldset><button disabled={!approved || pending || blocked || !end} onClick={() => void mutate("extend")}>{copy.extend}</button></>}
      {rental.state === "en_cours" && !inspectionsEnabled && <><label className={styles.check}><input type="checkbox" checked={returned} disabled={pending || blocked} onChange={e => returnVehicle(e.target.checked)} />{copy.returnConfirmed}</label>
        <ConfirmAction label={copy.complete} title={copy.complete} description={copy.returnConfirmed} confirm={locale==="ar"?"تأكيد العملية":"Confirmer l’opération"} cancel={locale==="ar"?"رجوع":"Revenir"} disabled={!approved||!returned||pending||blocked} onConfirm={()=>void mutate("complete")}/></>}
    </Box>}</div>
    {blocked && commandsEnabled && unresolvedCommand && <RentalCommandResult locale={locale} command={unresolvedCommand} send={send} onConfirmed={()=>{command.current=null;setUnresolvedCommand(null);setBlocked(false);feedback.setMessage(copy.saved);setRental(null);setDocument(undefined);approve(false);reload(v=>v+1);}}/>}
    {amendmentsEnabled&&!draft&&<div {...pane("amendments")}><RentalAmendments onIssued={()=>refreshDocuments(n=>n+1)} onSign={documentsEnabled&&signingEnabled?()=>guideTo("documents"):undefined} currentRental={rental} visible={current==="amendments"} locale={locale} rentalId={id} version={rental.version} send={send} onApplied={()=>{setRental(null);reload(generation+1);}}/></div>}
    <div {...pane("documents")}>{!(documentsEnabled && a2Enabled && draft)&&<div id="rental-documents"/>}{documentsEnabled && !draft && <RentalDocuments amendmentsEnabled={amendmentsEnabled} contractRef={rental.contract_number??undefined} claimIssue={()=>{if(issueOnce.current!==id+":"+rental.version)return false;issueOnce.current="";return current==="documents"&&rental.state==="confirme";}} afterDeparture={rental.state==="en_cours"||rental.state==="termine"} onDone={setSignedFor} key={`${id}:${rental.version}:${documentEpoch}`} locale={locale} rentalId={id} rentalVersion={rental.version} canGenerate={rental.state!=="annule"} signingEnabled={signingEnabled} deliveryEnabled={deliveryEnabled} a2Enabled={a2Enabled} />}</div>
    {sheetsEnabled && <div {...pane("sheets")} id="rental-sheets"><SheetsDashboard key={`sheets:${id}:${rental.version}`} locale={locale} contractId={id} /></div>}
    <div {...pane("documents")}><details className={styles.panel}><summary>{copy.document}</summary><p>{copy.documentHint}</p><p>{w.separate}</p>
      <button disabled={pending} onClick={() => { void send(locale, { action: "document", id }).then(setDocument).catch(feedback.failure); }}>{copy.document}</button>
      {document !== undefined && (isRecord(document) && isRecord(document.parties) ? <dl>
        <dt>{copy.client}</dt><dd>{isRecord(document.parties.primaryDriver) ? String(document.parties.primaryDriver.fullName ?? "") : copy.none}</dd>
        <dt>{copy.secondary}</dt><dd>{isRecord(document.parties.secondaryDriver) ? String(document.parties.secondaryDriver.fullName ?? "") : copy.none}</dd>
        <dt>{copy.vehicle}</dt><dd>{isRecord(document.parties.vehicle) ? String(document.parties.vehicle.registrationNumber ?? "") : copy.none}</dd>
      </dl> : <p>{copy.none}</p>)}
    </details></div>
    {feedback.element}<button className={styles.reloadDetail} disabled={pending} onClick={() => { setRental(null); if(!command.current)setBlocked(false); setDocument(undefined); approve(false); reload(generation + 1); }}><ActionIcon name="refresh"/>{copy.reload}</button>
  </div>;
}
