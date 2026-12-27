import {configuration,resolveValues,requiredValues,type Configuration} from "../../apps/web/src/documents/model";
import {pdf} from "../../apps/web/src/documents/safe-pdf";
import {paintDocument} from "../../apps/web/src/documents/pdf-output";
export const id="11111111-1111-4111-8111-111111111111";
export function examples(config:Configuration){
 const ar=config.locale==="ar";
 return resolveValues({schemaVersion:1,version:1,agencyId:id,rentalId:id,number:"SRS-2026-018",
 parties:{agency:{name:ar?"أطلس للكراء":"Atlas Mobilité",city:ar?"الدار البيضاء":"Casablanca"},
 primaryDriver:{fullName:ar?"ليلى أمين":"Leïla Amine"},secondaryDriver:{fullName:ar?"إلياس سليم":"Ilyès Sélim"},
 vehicle:{registrationNumber:"TEST-042",make:"Dacia",model:"Logan"}},
 terms:{start:"20/12/2026 10:00",end:"23/12/2026 10:00",billableDays:3,dailyRateMinor:"12345",depositMinor:"50000",totalMinor:"37035",paidMinor:"10000",remainingMinor:"27035",currency:"MAD"}},
 id,id,Object.fromEntries(config.custom.map(k=>[k,ar?"مثال":"Exemple"])),"2026-12-20");
}
export async function samplePdf(bytes:Uint8Array,raw:Configuration,font:Uint8Array){
 const config=configuration(raw),values=examples(config);
 const ar=config.locale==="ar";
 for(const m of config.mappings)values[m.field]??=ar?"مثال":"Exemple";
 requiredValues(config,values);
 const doc=await pdf(bytes);
 return paintDocument(doc,config,{format:"pdf",values,font,preview:true});
}
