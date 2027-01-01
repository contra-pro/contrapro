"use client";
import {createContext,useContext,useEffect,useState} from "react";
import type {Locale} from "../i18n/locales";

export const ProfileRoles=createContext<(roles:string)=>void>(()=>{});
export const RoleLabel=createContext("");
export function displayName(value:unknown){
 if(!value||typeof value!=="object"||!("firstName" in value)||!("lastName" in value))return null;
 const parts=[value.firstName,value.lastName].map(x=>typeof x==="string"?x.trim():"");
 if(parts.some(x=>!x||x.length>100||/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(x)))return null;
 return {name:parts.join(" "),initials:parts.map(x=>Array.from(x)[0]).join("").toUpperCase()};
}
export function SidebarProfile({locale,scope,roleSlot}:{locale:Locale;scope:string;roleSlot?:React.ReactNode}){
 const [person,setPerson]=useState<ReturnType<typeof displayName>>(null);
 const role=useContext(RoleLabel);
 const label=locale==="ar"?"ملفي الشخصي":"Mon profil personnel";
 useEffect(()=>{
   if(!scope)return;
   const controller=new AbortController();
   void fetch('/'+locale+'/app/onboarding-action',{method:"POST",credentials:"same-origin",cache:"no-store",
    headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"account-get"}),signal:controller.signal})
    .then(async response=>{
      if(!response.ok)return;
      const result=await response.json();
      if(!controller.signal.aborted&&result?.ok===true)setPerson(displayName(result.value?.profile));
    }).catch(()=>{ /* Retain the generic account link. */ });
   return ()=>controller.abort();
 },[locale,scope]);
 return <><b aria-hidden="true">{person?<bdi>{person.initials}</bdi>:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>}</b>
 <span><bdi>{person?.name||label}</bdi>{(role||person)&&<small>{role||roleSlot||label}</small>}</span></>;
}
