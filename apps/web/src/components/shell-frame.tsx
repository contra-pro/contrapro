"use client";
import {useRef,useState,useSyncExternalStore,useEffect,type ReactNode} from 'react';
import type {Locale} from '../i18n/locales';
const subscribe=(f:()=>void)=>{window.addEventListener('contratpro-ui',f);window.addEventListener('storage',f);return()=>{window.removeEventListener('contratpro-ui',f);window.removeEventListener('storage',f);};};
function read(key:string,fallback:string){try{return localStorage.getItem(key)??fallback;}catch{return fallback;}}
function write(key:string,value:string){try{localStorage.setItem(key,value);}catch{}window.dispatchEvent(new Event('contratpro-ui'));}
import {NavigationIcon as Icon} from "./navigation-icon";
import {ProfileRoles,RoleLabel} from "./sidebar-profile";
import css from "./agency-shell.module.css";

export function ShellFrame({locale,area,header,navigation,account,children,agencyUI=false}:{
 locale:Locale;area:string;header:ReactNode;navigation:ReactNode;account?:ReactNode;children:ReactNode;agencyUI?:boolean
}){
 const ar=locale==="ar", [mobile,setMobile]=useState(false);
 const trigger=useRef<HTMLButtonElement>(null),close=useRef<HTMLButtonElement>(null);
 const bar=useRef<HTMLElement>(null);
 const expanded=useSyncExternalStore(subscribe,()=>read("contratpro.sidebar","expanded"),()=>"expanded")==="expanded";
 const theme=useSyncExternalStore(subscribe,()=>read("contratpro.theme","light"),()=>"light");
 const expand=()=>write("contratpro.sidebar",expanded?"collapsed":"expanded");
 const dismiss=()=>{setMobile(false);trigger.current?.focus();};
 useEffect(()=>{
   if(!agencyUI)return;
   const outside=(e:Event)=>{
     const search=bar.current?.querySelector<HTMLDetailsElement>("details.header-disclosure[open]");
     if(search&&e.target instanceof Node&&!search.contains(e.target))search.open=false;
   };
   document.addEventListener("pointerdown",outside);
   document.addEventListener("focusin",outside);
   return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside);};
 },[agencyUI]);
 useEffect(()=>{
   if(!mobile)return;
   const wide=window.matchMedia?.("(min-width:1024px)");
   const resize=()=>{if(wide?.matches)setMobile(false);};
   const key=(e:KeyboardEvent)=>{
     if(e.key==="Escape"){
       const settings=document.querySelector<HTMLDetailsElement>("#agency-sidebar details.navigation-group[open]");
       if(settings){e.preventDefault();settings.open=false;settings.querySelector("summary")?.focus();return;}
       e.preventDefault();dismiss();
     }
     if(agencyUI&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k")e.preventDefault();
   };
   document.addEventListener("keydown",key,true);
   wide?.addEventListener("change",resize);
   const overflow=document.body.style.overflow;
   if(agencyUI){document.body.style.overflow="hidden";close.current?.focus();}
   return ()=>{
     document.removeEventListener("keydown",key,true);
     wide?.removeEventListener("change",resize);
     if(agencyUI)document.body.style.overflow=overflow;
   };
 },[mobile,agencyUI]);
 const blocked=agencyUI&&mobile;
 const collapseLabel=expanded?(ar?"تصغير القائمة":"Réduire la navigation"):(ar?"توسيع القائمة":"Déployer la navigation");
 const [role,setRole]=useState("");
 const dark=theme==="dark";
 return <div className={"shell cp-production"+(agencyUI?" "+css.frame:"")} data-area={area} data-theme={theme} data-expanded={blocked||expanded} data-mobile={mobile}>
  <a className="skip-link" inert={blocked} href="#main">{ar?"الانتقال إلى المحتوى":"Aller au contenu"}</a>
  <header className="masthead" ref={bar} inert={blocked}>
   <button ref={trigger} className="shell-mobile-toggle" type="button" aria-controls="agency-sidebar" aria-expanded={mobile} onClick={()=>setMobile(!mobile)} aria-label={ar?"فتح القائمة":"Ouvrir la navigation"}>{agencyUI?<Icon index={16}/>:"☰"}</button>
   {agencyUI&&<button className={css.pin} type="button" aria-expanded={expanded} aria-controls="agency-sidebar" aria-label={collapseLabel} title={collapseLabel} onClick={expand}><Icon index={15}/></button>}
   {agencyUI&&<span className={css.compactBrand} aria-label="SmartRentSign"><span className="brand-mark" aria-hidden="true"/></span>}
   {header}
   <button className="shell-theme-toggle" type="button" onClick={()=>write("contratpro.theme",dark?"light":"dark")} title={ar?"تبديل المظهر":"Changer le thème"} aria-label={ar?"تبديل المظهر":"Changer le thème"} aria-pressed={dark}>{agencyUI?<Icon index={dark?19:18}/>:dark?"☀":"☾"}</button>
  </header>
  <button className="shell-backdrop" hidden={!mobile} type="button" tabIndex={agencyUI?-1:0} onClick={dismiss} aria-label={ar?"إغلاق القائمة":"Fermer la navigation"}/>
  <div className="workspace">
   <aside className="sidebar" id="agency-sidebar" aria-label={ar?"القائمة الرئيسية":"Navigation principale"}
    onClick={e=>{if((e.target as Element).closest("a"))setMobile(false);}}
    onClickCapture={e=>{const summary=(e.target as Element).closest("summary");
      if(agencyUI&&!expanded&&!mobile&&summary){
        if(summary.parentElement?.hasAttribute("open"))e.preventDefault();
        write("contratpro.sidebar","expanded");
      }}}>
    <div className="sidebar-wordmark">
     <span className="brand-mark" aria-hidden="true">S</span><span className="sidebar-copy">SmartRentSign</span>
     {agencyUI&&<button type="button" ref={close} className={css.close} aria-label={ar?"إغلاق القائمة":"Fermer le menu"} onClick={dismiss}><Icon index={17}/></button>}
    </div>
    <div>{navigation}</div>
    <div className="sidebar-account"><RoleLabel.Provider value={role}>{account}</RoleLabel.Provider>
     {!agencyUI&&<button className="sidebar-collapse" type="button" aria-expanded={expanded} onClick={expand} aria-label={ar?"توسيع أو تصغير القائمة":"Déployer ou réduire la navigation"}><span aria-hidden="true">{expanded?"‹":"›"}</span><span className="sidebar-copy">{ar?"تصغير":"Réduire"}</span></button>}
    </div>
   </aside>
   <main id="main" tabIndex={-1} inert={blocked}><ProfileRoles.Provider value={setRole}>{children}</ProfileRoles.Provider></main>
  </div>
 </div>;
}
