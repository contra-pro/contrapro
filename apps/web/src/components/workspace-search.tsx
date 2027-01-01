"use client";
import {NavigationIcon} from "./navigation-icon";
import {PremiumIcon} from "./premium-icon";
import {useState,useRef,useEffect,useCallback} from 'react';import Link from 'next/link';import type {Locale} from '../i18n/locales';import {modules,type Module} from './navigation-model';
type Destination=Module|"archive";
const normalize=(value:string)=>value.trim().normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
function hideDialog(dialog:HTMLDialogElement|null){
 if(!dialog?.open)return;
 if(typeof dialog.close==="function")dialog.close();else dialog.open=false;
}
export function WorkspaceSearch({locale}:{locale:Locale}){const ar=locale==='ar',[query,setQuery]=useState(''),[allowed,setAllowed]=useState<Destination[]>([]),[state,setState]=useState<'idle'|'loading'|'ready'|'error'>('idle'),details=useRef<HTMLDetailsElement>(null);const modal=useRef<HTMLDialogElement>(null);
const names:Record<Destination,string>={archive:ar?"الأرشيف":"Archives",clients:ar?'العملاء والسائقون':'Clients et conducteurs',vehicles:ar?'المركبات':'Véhicules',rentals:ar?'عقود الكراء':'Contrats',templates:ar?'نماذج العقود':'Modèles de contrat',delivery:ar?'التسليم والتذكيرات':'Livraisons et rappels',sheets:'Google Sheets',billing:ar?'الاشتراك':'Abonnement',team:ar?'الفريق والموقعون':'Équipe et signataires',branding:ar?'هوية الوكالة':'Identité de l’agence'};async function load(){if(state==='loading')return;setState('loading');setAllowed([]);try{const r=await fetch('/api/navigation',{credentials:'same-origin',cache:'no-store'}),value:unknown=await r.json();if(!r.ok||!value||typeof value!=='object'||!('ok'in value)||value.ok!==true||!('capabilities'in value)||!value.capabilities||typeof value.capabilities!=='object')throw Error();const capabilities=value.capabilities;const destinations:Destination[]=modules.filter(k=>k in capabilities&&(capabilities as Record<string,unknown>)[k]===true);
if(destinations.includes("rentals")&&"features" in value&&value.features&&typeof value.features==="object"&&"archive" in value.features&&value.features.archive===true)destinations.push("archive");
setAllowed(destinations);setState('ready');}catch{setState('error');}}
const dismiss=useCallback((focus=true)=>{
 const root=details.current;
 if(!root)return;
 hideDialog(modal.current);
 root.open=false;
 if(focus)root.querySelector("summary")?.focus();
},[]);
useEffect(()=>{
 const close=(e:KeyboardEvent)=>{
  const root=details.current;
  if(!root||e.defaultPrevented)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();root.open=true;
    root.querySelector("input")?.focus();
  }
  if(e.key==="Escape"&&root.open){e.preventDefault();dismiss();}
 };
 document.addEventListener("keydown",close);
 return ()=>document.removeEventListener("keydown",close);
},[dismiss]);
const results=allowed.filter(k=>normalize(names[k]+" "+(k==="rentals"?(ar?"الكراءات":"locations"):"")).includes(normalize(query)));
const icons:Record<Destination,number>={rentals:1,clients:2,vehicles:3,archive:6,templates:4,delivery:5,sheets:11,billing:12,team:13,branding:14};
return <details ref={details} className="header-disclosure" onToggle={e=>{
 const dialog=modal.current;
 if(e.currentTarget.open){
   if(dialog&&!dialog.open){
     if(typeof dialog.showModal==="function")dialog.showModal();else dialog.open=true;
   }
   dialog?.querySelector("input")?.focus();void load();
 }else{hideDialog(dialog);setQuery("");}
}}>
 <summary className="mp-search" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k" aria-label={ar?"البحث عن مساحة عمل":"Rechercher un espace de travail"}>
  <PremiumIcon n="search"/><span>{ar?"بحث…":"Rechercher…"}</span><kbd>Ctrl K</kbd>
 </summary>
 <dialog ref={modal} data-finder="" aria-label={ar?"البحث في القائمة":"Recherche rapide"} onCancel={e=>{e.preventDefault();dismiss();}}
  onClick={e=>{if(e.target===e.currentTarget)dismiss();}}
  onKeyDown={e=>{
    const input=e.currentTarget.querySelector("input");
    const links=Array.from(e.currentTarget.querySelectorAll("a"));
    if(!links.length)return;
    const index=links.indexOf(document.activeElement as HTMLAnchorElement);
    if(e.key==="Enter"&&document.activeElement===input&&!e.nativeEvent.isComposing){e.preventDefault();links[0]?.click();}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
     e.preventDefault();
     const next=index<0?(e.key==="ArrowDown"?0:links.length-1):index+(e.key==="ArrowDown"?1:-1);
     (links[next]??input)?.focus();
    }
  }}>
  <div data-finder-body="">
   <div data-query=""><PremiumIcon n="search"/>
    <input aria-label={ar?"البحث في المساحات المسموح بها":"Rechercher parmi vos espaces autorisés"} placeholder={ar?"البحث في القائمة…":"Rechercher une rubrique…"} type="search" value={query} onChange={e=>setQuery(e.target.value)}/>
    <button type="button" aria-label={ar?"إغلاق":"Fermer"} onClick={()=>dismiss()}>Esc</button>
   </div>
   {state==="loading"?<p role="status">{ar?"جار التحميل":"Chargement…"}</p>:state==="error"?<p role="status">{ar?"تعذر التحقق من الصلاحيات":"Impossible de vérifier les accès."}</p>:
    <><p role="status">{ar?"الأقسام المتاحة":"Rubriques accessibles"} · {results.length}</p>
    <ul>{results.map(k=><li key={k}><Link href={`/${locale}/app/${k==="delivery"?"deliveries":k}`} prefetch={false} onClick={()=>dismiss(false)}>
      <NavigationIcon index={icons[k]}/>{names[k]}<PremiumIcon n={ar?"left":"right"}/>
    </Link></li>)}
    {state==="ready"&&!results.length&&<li>{query.trim()?(ar?"لا توجد نتائج":"Aucun résultat"):(ar?"لا مساحة متاحة":"Aucun espace disponible.")}</li>}</ul></>}
   <footer>{ar?"↑ ↓ للتنقل · Enter للفتح":"↑ ↓ Naviguer · Entrée pour ouvrir"}</footer>
  </div>
 </dialog>
</details>;
}
