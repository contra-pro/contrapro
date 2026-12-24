import {actionValue} from "../documents/response";
import type { Locale } from "../i18n/locales";
export async function sendDelivery(locale:Locale,action:string,input:object){const response=await fetch(`/${locale}/app/delivery-action`,{method:"POST",redirect:"error",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,input})});return actionValue(response);}
