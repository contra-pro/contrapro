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
 {link("",copy.dashboard,0)}
 {permissions.rentals&&link("/rentals",ar?"الكراءات":"Locations",1)}
 {permissions.vehicles&&link("/vehicles",vehicleMessages(locale).title,3)}
 {permissions.clients&&link("/clients",copy.clients,2)}
 {permissions.archive&&link("/archive",ar?"الأرشيف":"Archives",6)}
 <details className="navigation-group" open={inSettings}><summary aria-label={ar?"الإعدادات":"Paramètres"}><NavigationIcon index={4}/><span className="navigation-copy">{ar?"الإعدادات":"Paramètres"}</span></summary><div>
 {permissions.templates&&link("/templates",ar?"نماذج العقود":"Modèles de contrat",4)}{permissions.delivery&&link("/deliveries",ar?"التسليم والتذكيرات":"Livraisons et rappels",5)}{permissions.sheets&&link("/sheets","Google Sheets",4)}
 {link("/settings",ar?"إعدادات الوكالة":"Réglages de l’agence",4)}{link("/profile",copy.profile,2)}{permissions.team&&link("/team",ar?"الفريق والموقعون":"Équipe et signataires",2)}{permissions.branding&&link("/branding",ar?"هوية الوكالة":"Identité et marque",4)}{permissions.billing&&link("/billing",ar?"الاشتراك والفوترة":"Abonnement et facturation",4)}{link("/select",copy.select,0)}{link("/onboarding",copy.create,0)}
 </div></details>
 </nav>;
}
