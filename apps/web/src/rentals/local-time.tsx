"use client";
import {useState} from "react";
import type {Locale} from "../i18n/locales";
import {casablancaWall,resolveWall} from "./casablanca";
export function LocalTime({initial,label,locale,change}:{initial:string;label:string;locale:Locale;change:(s:string)=>void}){
  const [wall,setWall]=useState(()=>casablancaWall(initial).slice(0,16));
  const options=resolveWall(wall);
  const [choice,choose]=useState(()=>options.find(x=>Date.parse(x)===Date.parse(initial))??"");
  const ar=locale==="ar";
  return <div><label>{label}<input required type="datetime-local" step={wall.length>16?1:60} dir="ltr" value={wall} onChange={e=>{
    const next=e.target.value,values=resolveWall(next);
    const instant=values.length===1?values[0]!:"";
    setWall(next);choose(instant);change(instant);
  }}/></label>
  {wall&&!options.length&&<p role="alert">{ar?"هذا الوقت غير موجود بالدار البيضاء":"Heure inexistante à Casablanca"}</p>}
  {options.length>1&&<label>{ar?"هذا التوقيت يتكرر، اختر المرة":"Heure répétée, choisissez le passage"}
    <select value={choice} required onChange={e=>{choose(e.target.value);change(e.target.value);}}>
      <option value="">—</option>{options.map((v,i)=><option key={v} value={v}>{i+1} · UTC{v.slice(-6)}</option>)}
    </select></label>}</div>;
}
