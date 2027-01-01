"use client";
import Link from "next/link";
import {ProfileRoles} from "./sidebar-profile";
import {useContext,useEffect,useState,useSyncExternalStore} from "react";
import type {Locale} from "../i18n/locales";
import {overviewModules} from "./operational-model";
import {SignOutForm} from "./sign-out-form";
import {dashboardLabels} from "./operational-copy";
import css from "./account-options.module.css";

import {subscribe,theme,empty,language,useHiddenAlerts} from "./account-preferences";
export type MyRole={roles:string[];signer:boolean;eligible:boolean;name:string;manage:boolean};
export function AccountOptions({locale,role}:{locale:Locale;role:MyRole|null}){
 const publish=useContext(ProfileRoles),label=role?.roles.join(" · ")??"";
 useEffect(()=>{publish(label);return ()=>publish("");},[publish,label]);
 const ar=locale==="ar",labels=dashboardLabels(locale);
 const categories=[...overviewModules,"licence"] as const;
 const hidden=useHiddenAlerts(),dark=useSyncExternalStore(subscribe,theme,empty)==="dark";
 const lang=useSyncExternalStore(subscribe,language,empty);
 const [error,setError]=useState(false);
 function save(key:string,value:string){
   try{
     if(key==="language"){
       document.cookie="srs-language="+value+"; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");
       if(language()!==value)throw Error();
     }else localStorage.setItem(key,value);
     setError(false);window.dispatchEvent(new Event("contratpro-ui"));
   }catch{setError(true);}
 }
 return <div className={css.options}>
   <details><summary>{ar?"الأمان":"Sécurité"}</summary>
     <div className={css.line}>
       <Link prefetch={false} href={`/${locale}/forgot-password`}>{ar?"إعادة تعيين كلمة المرور عبر البريد الإلكتروني":"Réinitialiser mon mot de passe par e-mail"}</Link>
       <SignOutForm locale={locale}/>
     </div>
     <small>{ar?"تسجيل الخروج يخص هذه الجلسة فقط.":"La déconnexion concerne uniquement cette session."}</small>
   </details>
   <details><summary>{ar?"تفضيلات هذا المتصفح":"Préférences sur ce navigateur"}</summary>
     <div className={css.line}>
       <label>{ar?"لغة الصفحة الرئيسية":"Langue à l’ouverture du site"}
         <select value={lang||"fr"} onChange={e=>save("language",e.target.value)}>
           <option value="fr">Français</option><option value="ar">العربية</option>
         </select>
       </label>
       <label>{ar?"المظهر":"Apparence"}
         <select value={dark?"dark":"light"} onChange={e=>save("contratpro.theme",e.target.value)}>
           <option value="light">{ar?"فاتح":"Clair"}</option><option value="dark">{ar?"داكن":"Sombre"}</option>
         </select>
       </label>
     </div>
     <small>{ar?"تطبق اللغة عند فتح الموقع من العنوان الرئيسي.":"La langue s’applique à l’ouverture de la racine du site. Les liens FR et AR restent dans leur langue."}</small>
     <p>{ar?"إظهار في قائمة الإشعارات":"Afficher dans la cloche de notifications"}</p>
     <div className={css.toggles}>{categories.map(k=><label key={k}>
       <input type="checkbox" checked={!hidden.includes(k)} onChange={e=>save("contratpro.alerts.hidden",categories.filter(x=>x===k?!e.target.checked:hidden.includes(x)).join(","))}/>
       {k==="licence"?(ar?"رخص السياقة":"Permis de conduire"):labels[k]}
     </label>)}</div>
     {error&&<p role="alert">{ar?"تعذر حفظ التفضيلات.":"Impossible d’enregistrer ce choix dans le navigateur."}</p>}
   </details>
   <details><summary>{ar?"توقيعي":"Ma signature"}</summary>
    <p>{!role?(ar?"تعذر التحقق من صلاحية التوقيع.":"Habilitation non vérifiée."):!role.signer?
      (ar?"لم يتم تعيينك للتوقيع عن هذه الوكالة.":"Vous n’êtes pas désigné pour signer au nom de cette agence."):
      role.eligible?(ar?"يمكنك التوقيع عن هذه الوكالة.":"Vous pouvez signer au nom de cette agence."):(ar?"تم تعيينك، لكن التوقيع غير متاح حالياً.":"Vous êtes désigné, mais la signature est actuellement indisponible.")}</p>
    {role?.signer&&role.name&&<p>{ar?"اسم الموقّع":"Nom du signataire"} · <bdi>{role.name}</bdi></p>}
    {role?.manage&&<Link prefetch={false} href={`/${locale}/app/team`}>{ar?"إدارة الموقّعين":"Gérer les signataires"}</Link>}
   </details>
 </div>;
}
