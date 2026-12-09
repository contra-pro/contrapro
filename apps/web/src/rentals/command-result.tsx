"use client";
import {useEffect,useRef,useState} from "react";
import {isRecord} from "../../../../packages/application/src/agency-management";
import type {Locale} from "../i18n/locales";
import {operationsCopy} from "../operations/copy";
import {rentalMessages} from "./messages";
import {isDriverFailure} from "./driver-eligibility";
import {isInspectionFailure} from "../../../../packages/application/src/rentals/operational-inspection";
import {inspectionCopy} from "./inspection-copy";
import {isDocumentFailure,workflowCopy} from './workflow';
export function RentalCommandResult({locale,command,send,onConfirmed}:{locale:Locale;command:object;send:(locale:Locale,body:object)=>Promise<unknown>;onConfirmed:()=>void}){
 const original=useRef(command),flight=useRef(false),alive=useRef(true),ref=useRef<HTMLParagraphElement>(null),[pending,setPending]=useState(false),[message,setMessage]=useState("");
 const copy=operationsCopy(locale),general=rentalMessages(locale);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);useEffect(()=>{if(message)ref.current?.focus();},[message]);
 async function check(replay:boolean){
  if(flight.current)return;flight.current=true;setPending(true);
  try{
   const value=await send(locale,replay?original.current:{action:"reconcile",command:original.current});
   if(!alive.current)return;
   if(replay){if(!isRecord(value)||!isRecord(original.current)||value.id!==original.current.id||value.version!==Number(original.current.version)+1)throw Error("uncertain");}
   else{
    if(!isRecord(value))throw Error("uncertain");if(value.status==="not-recorded"){setMessage(copy.notRecorded);return;}if(value.status!=="confirmed")throw Error("uncertain");
    if(!isRecord(value.result)||!isRecord(original.current)||value.result.id!==original.current.id||value.result.version!==Number(original.current.version)+1)throw Error("uncertain");
   }
   setMessage(copy.success);onConfirmed();
  }catch(error){if(alive.current){const code=error instanceof Error?error.message:"uncertain";setMessage(isDocumentFailure(code)?workflowCopy(locale).errors[code]:isDriverFailure(code)?general.licences[code]:isInspectionFailure(code)?inspectionCopy(locale).errors[code]:code==="quota"?general.quota:code==="restricted"?general.restricted:code==="conflict"?general.conflict:code==="forbidden"?general.forbidden:code==="invalid"?general.invalid:general.uncertain);}}
  finally{flight.current=false;if(alive.current)setPending(false);}
 }
 return <section aria-busy={pending}><p ref={ref} tabIndex={-1} role="status" aria-live="polite">{message||general.uncertain}</p><button type="button" disabled={pending} onClick={()=>void check(false)}>{copy.reconcile}</button><button type="button" disabled={pending} onClick={()=>void check(true)}>{copy.retry}</button></section>;
}
