"use client";
import {rentalDateTime as displayInstant} from "../i18n/presentation";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n/locales";
import { billingCopy, featureLabels, stateLabels } from "./copy";
import { features, type Dashboard, type Plan, type Subscription } from "./model";
import styles from "../rentals/workspace.module.css";

import { sendBilling } from "./client";
export { sendBilling } from "./client";
import { BillingHistory } from "./history-workspace";
import { money } from "../i18n/presentation";
function usageAmount(value:unknown):bigint|null{
  return typeof value==="string"&&/^(0|[1-9][0-9]{0,18})$/.test(value)&&BigInt(value)<=9223372036854775807n?BigInt(value):null;
}
export function useBilling<T>(locale:Locale,platform=false) {
  const c=billingCopy(locale),[data,setData]=useState<T|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[needsRefresh,setNeedsRefresh]=useState(false),lock=useRef(false),pending=useRef<{key:string;requestId:string;action:string;input:object}|null>(null);
  const denied=platform?c.forbidden:c.agencyDenied;
  useEffect(()=>{let current=true;sendBilling(locale,"dashboard",{},platform).then(v=>{if(current)setData(v as T);}).catch(e=>{if(current)setMessage(e.message==="forbidden"?denied:c.error);});return()=>{current=false;};},[locale,platform,c.error,denied]);
  const run=async(action:string,input:object={})=>{
    if(lock.current)return;const read=action==="dashboard",key=JSON.stringify({action,input});
    if(!read&&(needsRefresh||pending.current&&pending.current.key!==key)){setMessage(needsRefresh?c.readError:c.pendingRequest);return;}
    lock.current=true;setBusy(true);setMessage("");let confirmed=false;
    try {
      if(!read){if(!pending.current)pending.current={key,requestId:crypto.randomUUID(),action,input:structuredClone(input)};const command=pending.current;await sendBilling(locale,command.action,{...command.input,requestId:command.requestId},platform);confirmed=true;pending.current=null;setUncertain(false);setNeedsRefresh(true);}
      setData(await sendBilling(locale,"dashboard",{},platform) as T);setNeedsRefresh(false);setMessage(confirmed?c.done:"");
    }catch(e){const code=e instanceof Error?e.message:"error";
      if(!read&&!confirmed){if(["invalid","forbidden","conflict","quota","restricted"].includes(code)){pending.current=null;setUncertain(false);}else setUncertain(true);setMessage(code==="quota"?c.quota:code==="restricted"?c.restricted:code==="forbidden"?denied:c.error);}
      else setMessage((confirmed?c.done+" ":"")+c.readError);
    }
    finally {lock.current=false;setBusy(false);}
  };
  const recovery=uncertain?<p role="alert">{c.pendingRequest}<button type="button" disabled={busy} onClick={()=>{const command=pending.current;if(command)void run(command.action,command.input);}}>{c.retryOriginal}</button></p>:null;
  return {data,message,busy,locked:busy||uncertain||needsRefresh,recovery,run};
}
export function SubscriptionDetails({locale,s,plans}:{locale:Locale;s:Subscription|null;plans:Plan[]}) {
  const c=billingCopy(locale),p=plans.find(p=>p.id===s?.plan_id);
  return <section className={styles.panel}><h2>{c.current}</h2>{!s?<p>{c.noSubscription}</p>:<>
    <p>{p?.name??c.empty} · {c.status}: {s.suspended?stateLabels[locale].suspended:stateLabels[locale][s.state]} · {c.revision}: {s.revision}</p>
    {s.trial_end&&<p>{c.trialEnd}: <time dateTime={s.trial_end}>{displayInstant(locale,s.trial_end)}</time></p>}
    {s.period_end&&<p>{c.end}: <time dateTime={s.period_end}>{displayInstant(locale,s.period_end)}</time></p>}
    {s.grace_end&&<p>{c.graceEnd}: <time dateTime={s.grace_end}>{displayInstant(locale,s.grace_end)}</time></p>}
    {s.cancel_at_end&&<p>{stateLabels[locale].cancelled} · {c.end}</p>}
    {s.pending_plan&&<p>{c.pending}: <bdi>{plans.find(p=>p.id===s.pending_plan)?.name??s.pending_plan}</bdi></p>}
  </>}</section>;
}
export function UsageDetails({locale,data}:{locale:Locale;data:Dashboard}) {
  const c=billingCopy(locale),plan=data.plans.find(p=>p.id===data.subscription?.plan_id);
  return <section className={styles.panel}><h2>{c.usage}</h2><ul>{features.filter(f=>f!=="sheets").map(f=>{
    const rows=data.usage.filter(u=>u.metric===f),u=rows.length===1?rows[0]:undefined,limit=plan?.limits[f],used=usageAmount(u?.used),reserved=usageAmount(u?.reserved),finiteLimit=usageAmount(limit);
    const remaining=!plan?c.empty:!plan.features.includes(f)?c.notIncluded:limit===null?c.unlimited:finiteLimit===null?c.limitUnavailable:used===null||reserved===null?c.unmeasured:(finiteLimit-used-reserved<0n?0n:finiteLimit-used-reserved).toString();
    return <li key={f}><strong>{featureLabels[locale][f]}</strong> · {c.used}: {used?.toString()??c.unmeasured} · {c.reserved}: {reserved?.toString()??c.unmeasured} · {c.remaining}: {remaining} · {["vehicles","team","templates","storage"].includes(f)?c.currentCount:c.period}
      {plan?.features.includes(f)&&finiteLimit!==null&&finiteLimit>0n&&used!==null&&reserved!==null&&
        <meter className="srs-meter" aria-label={featureLabels[locale][f]} min={0} max={100} value={quotaPercent(used,reserved,finiteLimit)}/>}
    </li>;
  })}</ul></section>;
}
function quotaPercent(used:bigint,reserved:bigint,limit:bigint){
  return Math.min(100,Number((used+reserved)*10000n/limit)/100);
}
export function PlanDetails({locale,plan}:{locale:Locale;plan:Plan}) {const c=billingCopy(locale);return <>
  <h3>{plan.name} · {c.version} {plan.version}{plan.archived&&` · ${c.archived}`}</h3><p lang={locale}>{locale==="ar"?plan.description_ar:plan.description_fr}</p>
  <p><bdi>{plan.amount_minor} {plan.currency}</bdi> · {c.amount} · {plan.interval==="year"?c.year:c.month}</p>
  {plan.trial_days!==null&&<p>{c.trialDays}: {plan.trial_days}</p>}
  <ul>{plan.features.map(f=><li key={f}>{featureLabels[locale][f]} · {plan.limits[f]===null?c.unlimited:usageAmount(plan.limits[f])===null?c.limitUnavailable:plan.limits[f]}</li>)}</ul>
</>;}
export function AgencyBilling({locale}:{locale:Locale}) {
  const c=billingCopy(locale),op=useBilling<Dashboard>(locale),data=op.data,s=data?.subscription??null;
  const download=async(id:string)=>{try{const record=await sendBilling(locale,"document",{id});const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=`contratpro-internal-${id}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{void op.run("dashboard");}};
  return <section className={styles.root} dir={locale==="ar"?"rtl":"ltr"} aria-busy={op.busy} aria-label={c.title}>
    <p role="status" aria-live="polite">{op.message||(!data?c.loading:"")}</p><button disabled={op.busy} onClick={()=>void op.run("dashboard")}>{c.refresh}</button>{op.recovery}<p>{c.policy}</p>
    {data&&<>{data.a4Enabled&&<BillingHistory locale={locale}/>}<SubscriptionDetails locale={locale} s={s} plans={data.plans}/><UsageDetails locale={locale} data={data}/>
    {s&&<div className={styles.actions}><button disabled={op.locked||s.cancel_at_end} onClick={()=>void op.run("cancel",{revision:s.revision})}>{c.cancel}</button>{s.plan_id&&<button disabled={op.locked} onClick={()=>void op.run("renew",{planId:s.plan_id,revision:s.revision})}>{c.renew}</button>}</div>}
    <section className={styles.panel}><h2>{c.plans}</h2>{data.plans.filter(p=>!p.archived).length===0&&<p>{c.empty}</p>}{data.plans.filter(p=>!p.archived).map(p=><article key={p.id}><PlanDetails locale={locale} plan={p}/><div className={styles.actions}>{!s&&p.trial_days!==null&&<button disabled={op.locked} onClick={()=>void op.run("trial",{planId:p.id})}>{c.trial} · {p.trial_days} {locale==="ar"?"يومًا":"jours"}</button>}<button disabled={op.locked} onClick={()=>void op.run(s?"change":"request",{planId:p.id,...(s?{revision:s.revision}:{})})}>{s?c.change:c.request}</button></div></article>)}</section>
    <form key={JSON.stringify(data.profile)} className={styles.panel} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void op.run("profile",{name:f.get("name"),address:f.get("address"),taxId:f.get("taxId")});}}><h2>{c.profile}</h2><label>{c.name}<input name="name" maxLength={160} defaultValue={data.profile.name??""}/></label><label>{c.address}<textarea name="address" maxLength={1000} defaultValue={data.profile.address??""}/></label><label>{c.taxId}<input name="taxId" maxLength={80} defaultValue={data.profile.taxId??""}/></label><button disabled={op.locked}>{c.save}</button></form>
    <section className={styles.panel}><h2>{c.history}</h2><p>{c.notice}</p>{data.payments.length===0&&<p>{c.empty}</p>}<ul>{data.payments.map(p=><li key={p.id}><bdi>{p.invoice_reference}</bdi><p><bdi>{money(locale,p.amount_minor,p.currency)}</bdi> · {stateLabels[locale][p.state]} · {stateLabels[locale][p.source]}</p><p><time>{p.period_start}</time> — <time>{p.period_end}</time></p>{p.reference&&<p>{c.reference}: <bdi>{p.reference}</bdi></p>}{p.source==="manual"&&p.state==="pending"&&!p.reference&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void op.run("reference",{paymentId:p.id,reference:f.get("reference")});}}><label>{c.reference}<input name="reference" required minLength={3} maxLength={160}/></label><button disabled={op.busy}>{c.save}</button></form>}<button disabled={op.busy} onClick={()=>void download(p.id)}>{c.download}</button></li>)}</ul></section>
    </>}
  </section>;
}
