import {casablancaDisplay} from "../rentals/casablanca-zone";

export function licenceWindow(date:string,at:number){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(at))return null;
 const end=Date.parse(date+"T00:00:00Z");
 if(!Number.isFinite(end)||new Date(end).toISOString().slice(0,10)!==date)return null;
 const today=casablancaDisplay(at).toISOString().slice(0,10);
 const days=(end-Date.parse(today+"T00:00:00Z"))/86400000;
 if(days>30)return null;
 return {days,level:days<0?"expired":days===0?"today":days<=7?"week":days<=15?"soon":"month"};
}
export type DeadlinePage={total:number;page:number;checked:number;missing:number;failed:number;
 undated:{id:string;name:string}[];
 alerts:{id:string;name:string;date:string;days:number;level:string}[]};

export function licenceSummary(data:Pick<DeadlinePage,"alerts"|"missing"|"failed">,ar:boolean){
 const n=data.alerts.length,m=data.missing,f=data.failed;
 const parts:string[]=[];
 if(n)parts.push(ar?"رخص للمراجعة: "+n:n+" à vérifier");
 if(m)parts.push(ar?"ملفات بدون تاريخ انتهاء: "+m:m+(m===1?" fiche sans date d’expiration":" fiches sans date d’expiration"));
 if(f)parts.push(ar?"تعذر التحقق: "+f:f+(f===1?" fiche non vérifiée":" fiches non vérifiées"));
 return parts.join(" · ")||(ar?"لا تنبيهات في هذه الصفحة":"Aucune alerte sur cette page");
}
