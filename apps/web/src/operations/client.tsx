"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n/locales";
import { operationsCopy } from "./copy";
import { readRentalOperations } from "./model";
import { rentalCommandConfirmed, rentalCommandNames } from "./rental-command";
export async function sendOperation<T = unknown>(locale: Locale, action: string, input: object = {}): Promise<T> {
 try {const r=await fetch(`/${locale}/app/operations-action`,{method:"POST",redirect:"error",credentials:"same-origin",cache:"no-store",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,input})});
 if(r.redirected)throw Error("unavailable");const b=await r.json();if(!r.ok||b.ok!==true)throw Error(["command-pending","invalid","forbidden","conflict","quota","restricted","expired","not-found"].includes(b.code)?b.code:"unavailable");return (action==="rental"?readRentalOperations(b.value):b.value) as T;
 }catch(e){if(e instanceof Error&&["command-pending","invalid","forbidden","conflict","quota","restricted","expired","not-found"].includes(e.message))throw e;throw Error("unavailable");}
}
export function useOperations<T>(locale: Locale, action: string, input: object = {}, initial?: T) {
 const c=operationsCopy(locale),[data,setData]=useState<T|undefined>(initial),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false);
 const flight=useRef(false),attempt=useRef<{action:string;input:Record<string,unknown>;success:((value:unknown)=>void)|undefined}|null>(null),inputText=JSON.stringify(input);
 const [needsRefresh,setNeedsRefresh]=useState(false),feedbackRef=useRef<HTMLParagraphElement>(null),alive=useRef(true);
 const [canReconcile,setCanReconcile]=useState(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{if(message)feedbackRef.current?.focus();},[message]);
 const refresh=useCallback(async()=>{const value=await sendOperation<T>(locale,action,JSON.parse(inputText) as object);if(alive.current)setData(value);},[locale,action,inputText]);
 useEffect(()=>{if(initial!==undefined)return;let live=true;sendOperation<T>(locale,action,JSON.parse(inputText) as object).then(v=>{if(live)setData(v);}).catch(()=>{if(live)setMessage(c.unavailable);});return()=>{live=false;};},[locale,action,inputText,initial,c.unavailable]);
 const perform=async(cmd:string,p:object,success?:(value:unknown)=>void)=>{
  if(flight.current||needsRefresh||uncertain&&cmd!=="")return;flight.current=true;setBusy(true);setMessage("");
  attempt.current??={action:cmd,input:{requestId:crypto.randomUUID(),...p},success};
  try{const current=attempt.current,v=await sendOperation(locale,current.action,current.input);
   if(action==="rental"&&(rentalCommandNames as readonly string[]).includes(current.action)&&!rentalCommandConfirmed(current.action,current.input,v))throw Error("unavailable");
   if(!alive.current)return;attempt.current=null;setUncertain(false);current.success?.(v);
   try{await refresh();if(alive.current){setNeedsRefresh(false);setMessage(c.success);}}catch{if(alive.current){setNeedsRefresh(true);setMessage(c.savedRefresh);}}
  }
  catch(e){if(!alive.current)return;const code=e instanceof Error?e.message:"unavailable";const pending=code==="unavailable"||code==="command-pending";setMessage(pending?c.uncertain:c[code as keyof typeof c]??c.unavailable);if(pending&&attempt.current){setUncertain(true);setCanReconcile((rentalCommandNames as readonly string[]).includes(attempt.current.action));}else{attempt.current=null;setCanReconcile(false);setUncertain(false);if(code==="conflict")setNeedsRefresh(true);}}
  finally{flight.current=false;if(alive.current)setBusy(false);}
 };
 const reconcile=async()=>{
  const current=attempt.current;if(flight.current||!current||action!=="rental")return;flight.current=true;setBusy(true);
  try{const value=await sendOperation<{status:string;result?:unknown}>(locale,"rental-command-result",{command:current.action,input:current.input});
   if(!alive.current)return;
   if(value.status==="not-recorded"){setMessage(c.notRecorded);return;}if(value.status!=="confirmed")throw Error("unavailable");
   if(!rentalCommandConfirmed(current.action,current.input,value.result))throw Error("unavailable");
   attempt.current=null;setUncertain(false);current.success?.(value.result);
   try{await refresh();if(alive.current){setNeedsRefresh(false);setMessage(c.success);}}catch{if(alive.current){setNeedsRefresh(true);setMessage(c.savedRefresh);}}
  }catch(e){if(alive.current){const code=e instanceof Error?e.message:"unavailable";setMessage(c[code as keyof typeof c]??c.unavailable);}}
  finally{flight.current=false;if(alive.current)setBusy(false);}
 };
 const refreshOnly=async()=>{if(flight.current)return;flight.current=true;setBusy(true);try{await refresh();if(alive.current){setNeedsRefresh(false);setMessage(uncertain?c.unresolved:c.refreshed);}}catch{if(alive.current)setMessage(c.unavailable);}finally{flight.current=false;if(alive.current)setBusy(false);}};
 return {data,busy,uncertain,locked:busy||uncertain||needsRefresh,refresh:()=>void refreshOnly(),perform,
  feedback:<><p ref={feedbackRef} tabIndex={-1} role="status" aria-live="polite">{message||(!data?c.loading:"")}</p>{uncertain&&<>{action==="rental"&&canReconcile&&<button type="button" disabled={busy} onClick={()=>void reconcile()}>{c.reconcile}</button>}<button type="button" disabled={busy} onClick={()=>void perform("",{})}>{c.retry}</button></>}</>};
}
