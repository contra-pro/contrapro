"use client";
import {useSyncExternalStore} from "react";
export function subscribe(fn:()=>void){
 window.addEventListener("storage",fn);window.addEventListener("contratpro-ui",fn);
 return ()=>{window.removeEventListener("storage",fn);window.removeEventListener("contratpro-ui",fn);};
}
export function read(key:string){try{return localStorage.getItem(key)??"";}catch{return "";}}
export function empty(){return "";}
export function alerts(){return read("contratpro.alerts.hidden");}
export function theme(){return read("contratpro.theme");}
export function language(){return document.cookie.split("; ").find(v=>v.startsWith("srs-language="))?.slice(13)==="ar"?"ar":"fr";}
export function useHiddenAlerts(){
 return useSyncExternalStore(subscribe,alerts,empty).split(",");
}
