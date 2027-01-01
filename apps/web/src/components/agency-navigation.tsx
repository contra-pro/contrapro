"use client";
import Link from "next/link";
import {useEffect,useState,useSyncExternalStore} from "react";
import type {Locale} from "../i18n/locales";
import {agencyManagementMessages} from "../i18n/agency-management";
import {vehicleMessages} from "../i18n/vehicles";
import {modules,type Module} from "./navigation-model";
import {NavigationIcon} from "./navigation-icon";
const subscribe=(listener:()=>void)=>{window.addEventListener("popstate",listener);return()=>window.removeEventListener("popstate",listener);};
const currentPath=()=>window.location.pathname;
export function AgencyNavigation({locale}:{locale:Locale}){
 const copy=agencyManagementMessages(locale),ar=locale==="ar",[permissions,setPermissions]=useState<Partial<Record<Module|"archive",boolean>>>({}),path=useSyncExternalStore(subscribe,currentPath,()=>"");
 useEffect(()=>{let live=true;fetch("/api/navigation",{credentials:"same-origin",cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const value:unknown=await r.json();if(!value||typeof value!=="object"||!("ok"in value)||value.ok!==true||!("capabilities"in value)||!value.capabilities||typeof value.capabilities!=="object")throw Error();const capabilities=value.capabilities as Record<string,unknown>;
 const features="features"in value&&value.features&&typeof value.features==="object"?value.features as Record<string,unknown>:{};
 if(live)setPermissions({...Object.fromEntries(modules.map(k=>[k,capabilities[k]===true])),archive:capabilities.rentals===true&&features.archive===true});}).catch(()=>{if(live)setPermissions({});});return()=>{live=false;};},[path]);
 const link=(suffix:string,label:string,index:number)=><Link key={suffix} href={`/${locale}/app${suffix}`} aria-label={label} aria-current={(suffix?path.startsWith(`/${locale}/app${suffix}`):path===`/${locale}/app`)?"page":undefined} prefetch={false}><NavigationIcon index={index}/><span className="navigation-copy">{label}</span></Link>;
 // Daily work stays one click away; everything occasional sits under one "Settings" group.
 const settings=["/templates","/deliveries","/sheets","/settings","/profile","/team","/branding","/billing","/select","/onboarding"];
 const inSettings=settings.some(suffix=>path.startsWith(`/${locale}/app${suffix}`));
 return <nav className="agency-navigation" aria-label={copy.dashboard}>
 <div data-section="">{ar?"مساحة العمل":"Espace de travail"}</div>
 {link("",copy.dashboard,0)}
 {permissions.rentals&&link("/rentals",ar?"الكراءات":"Locations",1)}
 {permissions.vehicles&&link("/vehicles",vehicleMessages(locale).title,3)}
 {permissions.clients&&link("/clients",copy.clients,2)}
 {permissions.archive&&link("/archive",ar?"الأرشيف":"Archives",6)}
 <details key={path} className="navigation-group" open={inSettings}
   onToggle={e=>{const t=e.currentTarget;t.querySelector("summary")?.setAttribute("aria-label",t.open?(ar?"العودة إلى القائمة":"Retour au menu"):(ar?"الإعدادات":"Paramètres"));const viewport=e.currentTarget.closest("aside")?.children.item(1);if(viewport)viewport.scrollTop=0;}}
   onKeyDown={e=>{if(!e.defaultPrevented&&e.key==="Escape"&&e.currentTarget.open){
     e.preventDefault();e.currentTarget.open=false;e.currentTarget.querySelector("summary")?.focus();
   }}}>
   <summary aria-label={inSettings?(ar?"العودة إلى القائمة":"Retour au menu"):(ar?"الإعدادات":"Paramètres")}><NavigationIcon index={7}/><span className="navigation-copy">{ar?"الإعدادات":"Paramètres"}</span>
    <span data-back="">{ar?"العودة إلى القائمة":"Retour au menu"}</span>
   </summary>
   <div>
    <div data-section="">{ar?"الوكالة":"Agence"}</div>
    {link("/profile",copy.profile,8)}
    {permissions.team&&link("/team",ar?"الفريق والموقعون":"Équipe et signataires",13)}
    {permissions.branding&&link("/branding",ar?"هوية الوكالة":"Identité et marque",14)}
    {link("/settings",ar?"إعدادات الوكالة":"Réglages de l’agence",7)}
    {(permissions.templates||permissions.delivery||permissions.sheets)&&<div data-section="">{ar?"العقود والتكاملات":"Contrats et intégrations"}</div>}
    {permissions.templates&&link("/templates",ar?"نماذج العقود":"Modèles de contrat",4)}
    {permissions.delivery&&link("/deliveries",ar?"التسليم والتذكيرات":"Livraisons et rappels",5)}
    {permissions.sheets&&link("/sheets","Google Sheets",11)}
    <div data-section="">{ar?"إدارة الوكالات":"Gestion des agences"}</div>
    {permissions.billing&&link("/billing",ar?"الاشتراك والفوترة":"Abonnement et facturation",12)}
    {link("/select",copy.select,9)}
    {link("/onboarding",copy.create,10)}
   </div>
 </details>
 </nav>;
}
