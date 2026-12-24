import {configuration,requiredValues,type Configuration} from "./model";
import {pdf} from "./safe-pdf";
import {paintDocument} from "./pdf-output";

export async function browserPreview(bytes:Uint8Array,raw:Configuration){
 const config=configuration(raw),ar=config.locale==="ar";
 const doc=await pdf(bytes);
 const values:Record<string,string>={
  "agency.name":ar?"وكالة تجريبية":"Agence exemple","contract.number":"EX-001",
  "primaryDriver.fullName":ar?"ليلى أمين":"Leïla Exemple","secondaryDriver.fullName":ar?"سليم عادل":"Éric Exemple",
  "vehicle.registrationNumber":"TEST-001","rental.currency":"MAD","rental.start":"10/05/2026 10:00",
  "rental.end":"12/05/2026 10:00","rental.billableDays":"2","rental.dailyRateMinor":"250.00",
  "rental.totalMinor":"500.00","rental.paidMinor":"100.00","rental.remainingMinor":"400.00","rental.depositMinor":"1500.00"
 };
 for(const m of config.mappings)values[m.field]??=ar?"مثال":"Exemple";
 requiredValues(config,values);
 const res=await fetch("/fonts/noto-arabic-63111b5b.ttf",{credentials:"omit",mode:"same-origin",redirect:"error"});
 if(!res.ok)throw Error("unavailable");
 const font=await res.arrayBuffer();
 if(font.byteLength!==844676||Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",font)),n=>n.toString(16).padStart(2,"0")).join("")!=="63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e")throw Error("unavailable");
 return paintDocument(doc,config,{format:"pdf",values,font:new Uint8Array(font),preview:true});
}
