// Only bundled by the synthetic viewer. All writes stay in this browser origin.
import {amendmentInput,readAmendment} from "../../apps/web/src/rentals/amendments";
import {validOperationalInspection} from "../../packages/application/src/rentals/operational-inspection";
import {resolveValues,requiredValues,capturedConfiguration,configuration} from "../../apps/web/src/documents/model";
import {pdf as safePdf} from "../../apps/web/src/documents/safe-pdf";
import {paintDocument} from "../../apps/web/src/documents/pdf-output";
const decode=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function encode(data:Uint8Array){
 let raw="";
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192));
 return btoa(raw);
}
import { PDFDocument } from "pdf-lib";
import { balances, paymentInput } from "../../apps/web/src/operations/model";
import { validateRentalCreateInput } from "../../packages/domain/src/rentals/create-input";
import { validateClient } from "../../packages/application/src/clients";
import { validateVehicleInput } from "../../packages/application/src/vehicles";
import { capture } from "../../apps/web/src/signing/model";

import {atlas} from "./premium-data";
const uuid=()=>crypto.randomUUID(), now=()=>new Date().toISOString();
const ok=(value:unknown)=>Response.json({ok:true,value});
const fail=(code="invalid")=>Response.json({ok:false,code},{status:422});
const find=(items,id)=>items.find(x=>x.id===id);
const name=c=>c.firstName+" "+c.lastName;
const car=v=>[v.make,v.model,v.registration].join(" · ");
const token=s=>s.id.replaceAll("-","").repeat(2);
const money=n=>(Number(n)/100).toFixed(2)+" MAD";
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
const page=(items,n=1)=>({items:items.slice((n-1)*20,n*20),total:items.length,page:n});
const match=(text,q)=>text.toLowerCase().includes((q??"").trim().toLowerCase());
const pdfResponse=bytes=>new Response(bytes,{headers:{"Content-Type":"application/pdf"}});

// Rasterize local text for Arabic shaping without fetching fonts.
async function render(lines:string[],ar:boolean,base?:string){
 const pdf=base?await PDFDocument.load(base,{updateMetadata:false}):await PDFDocument.create();
 pdf.setCreationDate(new Date(0));pdf.setModificationDate(new Date(0));
 for(let i=0;i<lines.length;i+=23){
  const canvas=document.createElement("canvas");canvas.width=1190;canvas.height=1684;
  const ctx=canvas.getContext("2d")!;ctx.fillStyle="white";ctx.fillRect(0,0,1190,1684);
  ctx.direction=ar?"rtl":"ltr";ctx.textAlign=ar?"right":"left";
  ["SIMULATION · CONTRATPRO",...lines.slice(i,i+23)].forEach((line,j)=>{
   ctx.fillStyle=j?"#173b56":"#6749ba";ctx.font=j?"30px Arial":"bold 40px Arial";
   ctx.fillText(line,ar?1110:80,100+j*64,1030);
  });
  const image=await pdf.embedJpg(canvas.toDataURL("image/jpeg",.85));
  pdf.addPage([595,842]).drawImage(image,{x:0,y:0,width:595,height:842});
 }
 return pdf.save({useObjectStreams:false});
}

export function installDemo(seed,premium=false,unified=false){
 if(location.origin!=="http://127.0.0.1:3316")throw Error("Loopback viewer only");
 const {aid,locale,overview}=seed, ar=locale==="ar";
 const prefix="/"+locale+"/app";
 const storage=premium?sessionStorage:localStorage;
 const key=premium?"contratpro.review.atlas.v2":"contratpro.review.agency.v1";
 if(premium&&!storage.getItem(key))storage.setItem(key,JSON.stringify(atlas(seed)));
 if(!storage.getItem(key)){
  const rental={...seed.rental,createdAt:now(),payments:[],revision:1,archived:false,locations:{pickup:"Rabat",returnLocation:"Rabat"}};
  storage.setItem(key,JSON.stringify({clients:[{...seed.client,licenceNumber:"TEST001",licenceIssueDate:"2020-01-01",licenceExpiryDate:"2035-12-31"}],
   vehicles:[{...seed.vehicle,rentalStatus:"available"}],rentals:[rental],templates:[seed.template],clauses:[],sessions:[],files:[],profile:seed.profile,brand:seed.brand}));
 }
 const read=()=>JSON.parse(storage.getItem(key)!);
 const db=read();
 const tasks=db.rentals.map(r=>({id:r.id,state:r.state,reference:r.contract_number,at:r.starts_at}));
 overview.rentals.groups={drafts:tasks.filter(t=>t.state==="brouillon"),active:tasks.filter(t=>t.state==="en_cours"),pickups:tasks.filter(t=>t.state==="confirme"),returns:[],activity:tasks};
 overview.signing.groups.signing=db.sessions.filter(s=>s.state==="awaiting_client").map(s=>({id:s.rentalId,reference:find(db.rentals,s.rentalId).contract_number,state:s.state,at:s.expiresAt}));
 overview.delivery.groups.delivery=[];overview.sheets.groups.sheets=[];
 const fallback=window.fetch;
 window.fetch=async(input,init)=>{
  const url=new URL(input instanceof Request?input.url:String(input),location.origin);
  if(url.origin!==location.origin)throw Error("External request blocked");
  const path=url.pathname;
  if(path==="/api/navigation")return Response.json({ok:true,features:{archive:true},capabilities:{clients:true,vehicles:true,rentals:true,templates:true,billing:true,team:true,branding:true,delivery:unified,sheets:unified}});
  const before=storage.getItem(key)!,d=JSON.parse(before);
  const body=init?.body?JSON.parse(String(init.body)):{},a=body.action,p=body.input??body;
  const save=(response)=>{
   if(storage.getItem(key)!==before)return fail("conflict");
   storage.setItem(key,JSON.stringify(d));return response;
  };
  const put=v=>save(ok(v));
  const r=find(d.rentals,p.rentalId??body.id);
  const client=x=>find(d.clients,x.client_id),vehicle=x=>find(d.vehicles,x.vehicle_id);
  const versions=d.templates.flatMap(t=>t.versions);
  const selected=d.templates.find(t=>t.isDefault&&!t.archived)??d.templates.find(t=>!t.archived);
  const available=x=>["available","rented"].includes(vehicle(x)?.rentalStatus)&&!vehicle(x).archived&&
    !d.rentals.some(y=>y.id!==x.id&&y.vehicle_id===x.vehicle_id&&["confirme","en_cours"].includes(y.state)&&Date.parse(y.starts_at)<Date.parse(x.ends_at)&&Date.parse(y.ends_at)>Date.parse(x.starts_at));
  const terms=(x,data)=>{
   const checked=validateRentalCreateInput(data);if(!checked.ok)throw Error();
   const t=checked.value;
   Object.assign(x,{client_id:t.clientId,vehicle_id:t.vehicleId,starts_at:data.start,ends_at:data.end,billable_days:t.billableDays,
    daily_rate_minor:String(t.dailyRateMinor),deposit_minor:String(t.depositMinor),total_minor:String(t.rentalTotalMinor),preview:null});
   if(x.secondaryClientId===x.client_id||!client(x)||client(x).archived||!vehicle(x)||BigInt(balances(x.total_minor,x.payments).depositHeldMinor)>t.depositMinor)throw Error();
  };
  const lines=(x,config)=>{
   const chosen=x.binding?.clauseVersions??config?.clauseVersions??[];
   return [d.profile.name,x.contract_number??(ar?"مسودة":"Brouillon"),name(client(x)),car(vehicle(x)),
    x.starts_at+" → "+x.ends_at,x.billable_days+" × "+money(x.daily_rate_minor),
    (ar?"المجموع ":"Total ")+money(x.total_minor),(ar?"الضمان ":"Caution ")+money(x.deposit_minor),
    ...Object.values(x.binding?.custom??{}).map(String),...chosen.flatMap(id=>{
     const c=find(d.clauses,id);return c?[c.title,...c[ar?"ar":"fr"].match(/.{1,55}/gu)??[]]:[];
    })];
  };
  try{
   if(unified&&path.endsWith("/agency-action")&&a==="select"&&body.agencyId===aid)return Response.json({ok:true,destination:prefix});
   if(path.endsWith("/agency-action")&&["profile","settings"].includes(a)){
    d[a]=body.data;return save(Response.json({ok:true,destination:prefix}));
   }
   if(path.endsWith("/client-action")||path.endsWith("/vehicle-action")){
    const clients=path.endsWith("/client-action"),collection=clients?"clients":"vehicles",list=d[collection];
    if(a==="list"){
     const q=body.query??body,items=list.filter(x=>!x.archived&&match(Object.values(x).join(" "),q.search)&&(!clients||!q.identityType||q.identityType==="all"||x.identityType===q.identityType));
     const size=clients&&[10,20,50].includes(q.pageSize)?q.pageSize:20;
     const slice=items.slice((q.page-1)*size,q.page*size);
     return Response.json({ok:true,page:{items:clients?slice:projectFleet(d,slice),total:items.length,page:q.page,query:q,search:q.search??""}});
    }
    const old=find(list,body.id);
    if(a!=="create"&&(!old||old.version!==body.version))return fail("conflict");
    if(a==="archive"){
     if(d.rentals.some(x=>["brouillon","confirme","en_cours"].includes(x.state)&&[x.client_id,x.vehicle_id,x.secondaryClientId].includes(old.id)))return fail("conflict");
     old.archived=true;return save(Response.json({ok:true,destination:prefix+"/"+collection}));
    }
    const valid=clients?validateClient(body.data):validateVehicleInput(body.data);
    if(!valid.ok||!["create","update"].includes(a))return fail();
    const item={...valid.value,id:old?.id??uuid(),version:(old?.version??0)+1};
    if(!clients&&list.some(x=>x.id!==item.id&&x.registration.toUpperCase()===item.registration.toUpperCase()))return fail("conflict");
    if(old)Object.assign(old,item);else list.unshift(item);
    return save(Response.json({ok:true,id:item.id,version:item.version}));
   }
   if(path.endsWith("/operations-action")){
    if(a==="branding")return ok(d.brand);
    if(a==="branding-save"){d.brand={...d.brand,...p,revision:d.brand.revision+1};return put(d.brand);}
    if(a==="rental-create"){
     const x={id:uuid(),agency_id:aid,state:"brouillon",contract_number:null,version:1,revision:1,createdAt:now(),locations:p.locations,payments:[],secondaryClientId:null,archived:false};
     terms(x,p.details);d.rentals.unshift(x);return put({...x,number:null});
    }
    if(a==="rental")return ok({...r,totalMinor:r.total_minor,depositPlannedMinor:r.deposit_minor,...balances(r.total_minor,r.payments),canPay:true,signerId:r.signerId??null,eligibleSigners:[{id:seed.team.members[0].id,name:"Responsable Exemple"}]});
    if(["payment","locations","signer-select"].includes(a)){
     if(p.revision!==r.revision)return fail("conflict");
     if(a==="payment"){
      r.payments.push({...paymentInput(p.payment),id:uuid()});
      if(BigInt(balances(r.total_minor,r.payments).depositHeldMinor)>BigInt(r.deposit_minor))return fail();
     }else if(a==="locations"){r.locations=p.locations;r.preview=null;}else r.signerId=p.membershipId;
     return put({id:r.id,revision:++r.revision});
    }
   }
   if(path.endsWith("/rental-action")){
    if(a==="list")return ok(page(d.rentals,body.page));
    if(a==="choices")return ok(page((body.kind==="client"?d.clients:d.vehicles).filter(x=>!x.archived).map(x=>({id:x.id,label:body.kind==="client"?name(x):car(x)})).filter(x=>match(x.label,body.search)),body.page));
    if(a==="detail"&&r){
     const other=d.rentals.find(x=>x.id!==r.id&&x.vehicle_id===r.vehicle_id&&x.state==="en_cours");
     return ok({...r,physicalUnavailable:!!other,overdueConflict:!!other&&r.state==="confirme"&&Date.parse(other.ends_at)<Date.now()});
    }
    if(a==="document")return ok({parties:{primaryDriver:{fullName:name(client(r))},vehicle:{registrationNumber:vehicle(r).registration}}});
    if(a==="archive"){
     const items=d.rentals.map(x=>{
      const sessions=d.sessions.filter(s=>s.rentalId===x.id);
      return {id:x.id,version:x.version,reference:x.contract_number,state:x.state,createdAt:x.createdAt,start:x.starts_at,end:x.ends_at,client:name(client(x)),vehicle:car(vehicle(x)),archived:x.archived,payment:balances(x.total_minor,x.payments).status,issued:d.files.some(f=>f.rentalId===x.id&&f.status==="issued"),agencySigned:sessions.some(s=>s.agencySignature),clientSigned:sessions.some(s=>s.clientSignature),completed:sessions.some(s=>s.state==="completed")};
     }).filter(x=>match([x.reference,x.client,x.vehicle].join(" "),p.query)&&["state","payment"].every(k=>!p[k]||p[k]==="all"||p[k]===x[k])&&
      (p.archived==="all"||x.archived===(p.archived==="yes"))&&(p.signature==="all"||({none:!x.agencySigned,agency:x.agencySigned,client:x.clientSigned,completed:x.completed,issued:x.issued})[p.signature])&&
      (!p.from||x.start.slice(0,10)>=p.from)&&(!p.to||x.start.slice(0,10)<=p.to)&&(!p.createdFrom||x.createdAt.slice(0,10)>=p.createdFrom)&&(!p.createdTo||x.createdAt.slice(0,10)<=p.createdTo));
     return ok({...page(items,p.page),asOf:p.asOf??now()});
    }
    if(a==="archive-mark"){
     const target=find(d.rentals,p.id??p.rentalId);
     if(!["termine","annule"].includes(target.state)||typeof p.archived!=="boolean")return fail();
     target.archived=p.archived;return put(true);
    }
    if(a==="amendments"&&r)return ok((r.amendments??[]).map(readAmendment));
    if(a==="amendment"&&r&&r.version===body.version&&["confirme","en_cours"].includes(r.state)){
     const input=amendmentInput(p),history=r.amendments??=[];
     const change=end=>{
      const next=structuredClone(r);
      terms(next,{clientId:r.client_id,vehicleId:r.vehicle_id,start:r.starts_at,end,dailyRateMinor:Number(r.daily_rate_minor),depositMinor:Number(r.deposit_minor)});
      if(!available(next)||Date.parse(end)<=Date.parse(r.ends_at))throw Error();
      return next;
     };
     if(input.action==="propose"){
      const roots=d.sessions.filter(x=>x.rentalId===r.id&&x.state==="completed"&&!x.original.amendmentId);
      if(roots.length!==1||!find(versions,input.templateVersionId)?.base||history.some(x=>!["applied","declined","cancelled","expired"].includes(x.state)))return fail("conflict");
      const next=change(input.end);
      const row={id:uuid(),rentalId:r.id,reference:r.contract_number+"-A"+(history.length+1),state:"proposed",pinned:false,baseVersion:r.version,
       newBillableDays:next.billable_days,oldEnd:r.ends_at,newEnd:input.end,oldTotalMinor:r.total_minor,newTotalMinor:next.total_minor,differenceMinor:String(BigInt(next.total_minor)-BigInt(r.total_minor)),
       deadline:new Date(Date.now()+86400000).toISOString(),sessionId:null,artifactId:null,appliedVersion:null,rootSessionId:roots[0].id,
       predecessorId:history.find(x=>x.state==="applied")?.id??null,resolutionCode:null,input};
      history.unshift(row);return put(readAmendment(row));
     }
     const row=find(history,input.amendmentId);
     if(input.action==="cancel"&&!row.pinned&&["proposed","partially_signed"].includes(row.state)){
      if(row.sessionId)find(d.sessions,row.sessionId).state="cancelled";
      row.state="cancelled";
     }else if(input.action==="apply"&&row.state==="finalized"&&row.baseVersion===r.version){
      const signed=find(d.sessions,row.sessionId);
      if(signed.state!=="completed"||signed.artifactId!==row.artifactId||await hash(decode(d.blobs[signed.id]))!==signed.finalChecksum)return fail("conflict");
      const next=change(row.newEnd);
      if(next.total_minor!==row.newTotalMinor)return fail("conflict");
      r.ends_at=row.newEnd;r.billable_days=next.billable_days;r.total_minor=row.newTotalMinor;r.version++;
      row.state="applied";row.appliedVersion=r.version;
     }else return fail("conflict");
     return put(readAmendment(row));
    }
    if(a==="inspections"&&r){
     const v=vehicle(r);
     return ok({items:r.inspections??[],vehicle:{version:v.version,mileage:Number(v.mileage??0),state:v.archived?"archived":"active",rentalStatus:v.rentalStatus},
      legacyDepartureMissing:r.state==="en_cours"&&!r.inspections?.length,physicallyOut:d.rentals.some(x=>x.id!==r.id&&x.vehicle_id===v.id&&x.state==="en_cours")});
    }
    if(!r||r.version!==body.version)return fail("conflict");
    if(["inspect","cancel","start","complete"].includes(a)&&r.amendments?.some(x=>!["applied","cancelled","declined","expired"].includes(x.state)))return fail("conflict");
    if(a==="inspect"){
     const v=vehicle(r),i=body.inspection,departure=body.stage==="departure",prior=r.inspections?.[0];
     if(!validOperationalInspection(i)||body.vehicleVersion!==v.version||body.stage!==(r.state==="confirme"?"departure":r.state==="en_cours"?"return":null)||!body.stage)return fail("conflict");
     if(i.mileage<(Number(v.mileage??0)))return fail("inspection-mileage");
     if(departure&&(!i.roadworthy||!available(r)||d.rentals.some(x=>x.id!==r.id&&x.vehicle_id===v.id&&x.state==="en_cours")))return fail("vehicle-operationally-unavailable");
     if(!departure&&!prior&&(!i.legacyAcknowledged||!i.notes.trim()))return fail("inspection-legacy");
     if(prior&&Date.parse(i.occurredAt)<Date.parse(prior.payload.occurredAt))return fail("inspection-time");
     (r.inspections??=[]).push({stage:body.stage,payload:i,actorMembershipId:seed.team.members[0].id,recordedAt:now(),rentalVersion:r.version+1,
      vehicleBeforeVersion:v.version,vehicleAfterVersion:v.version+1,mileageFloor:Number(v.mileage??0),legacyDepartureMissing:!departure&&!prior});
     v.version++;v.mileage=String(i.mileage);
     if(!i.roadworthy)v.rentalStatus="maintenance";
     r.state=departure?"en_cours":"termine";
    }else if(a==="update"&&r.state==="brouillon")terms(r,JSON.parse(body.data));
    else if(a==="driver"&&r.state==="brouillon"){if(body.clientId===r.client_id||body.clientId&&!d.clients.some(c=>!c.archived&&c.id===body.clientId))return fail();r.secondaryClientId=body.clientId;r.preview=null;}
    else if(a==="confirm"&&r.state==="brouillon"){
     if(!available(r)||!r.preview)return fail("conflict");
     r.state="confirme";r.contract_number="SIM-"+String(d.rentals.filter(x=>x.contract_number).length+1).padStart(4,"0");
    }else if(a==="start"&&!unified&&r.state==="confirme"){
     if(!available(r)||d.rentals.some(x=>x.id!==r.id&&x.vehicle_id===r.vehicle_id&&x.state==="en_cours"))return fail("conflict");
     r.state="en_cours";
    }
    else if(a==="complete"&&!unified&&r.state==="en_cours"&&body.returnConfirmed)r.state="termine";
    else if(a==="cancel"&&["confirme","brouillon"].includes(r.state))r.state="annule";
    else if(a==="extend"&&["confirme","en_cours"].includes(r.state)&&!d.files.some(f=>f.rentalId===r.id&&f.status==="issued")&&Date.parse(body.end)>Date.parse(r.ends_at)){
     terms(r,{clientId:r.client_id,vehicleId:r.vehicle_id,start:r.starts_at,end:body.end,dailyRateMinor:Number(r.daily_rate_minor),depositMinor:Number(r.deposit_minor)});
     if(!available(r))return fail("conflict");
    }else return fail();
    r.version++;return put(r);
   }
   if(path.endsWith("/document-action")){
    if(a==="list")return ok(d.templates);
    if(a==="clauses")return ok(d.clauses);
    if(a==="clause-save"){
     if(d.clauses.filter(c=>c.clauseId===p.id).length!==p.expectedRevision)return fail("conflict");
     const c={...p,title:p.title.trim(),id:uuid(),agencyId:aid,clauseId:p.id,revision:p.expectedRevision+1};d.clauses.unshift(c);return put(c);
    }
    if(a==="save"){
     let t=find(d.templates,p.templateId);
     if(!t){t={id:p.templateId,agencyId:aid,versions:[],archived:false,isDefault:false};d.templates.push(t);}
     if(t.versions.length!==p.expectedRevision)return fail("conflict");
     const base=p.base64??find(versions,p.sourceVersionId)?.base;
     if(p.base64&&!p.filename.toLowerCase().endsWith(".pdf"))return fail("unsupported");
     if(base)await safePdf(decode(base));
     t.name=p.name;t.versions.unshift({id:uuid(),templateId:t.id,agencyId:aid,name:p.name,format:"pdf",base,config:p.config,revision:t.versions.length+1});return put(t.versions[0]);
    }
    if(a==="default"||a==="archive"){
     for(const t of d.templates)if(a==="default")t.isDefault=t.id===p.templateId;else if(t.id===p.templateId){t.archived=true;t.isDefault=false;}
     return put(true);
    }
    if(a==="preview")return pdfResponse(await render([find(versions,p.id).name],ar,find(versions,p.id).base));
    if(a==="history")return ok(d.files.filter(f=>f.rentalId===p.rentalId));
    if(a==="selection")return ok(r.selection??selected?.versions[0].id??null);
    if(a==="select"){r.selection=p.templateVersionId;r.preview=null;r.binding=null;return put(true);}
    if(a==="confirmed-input"||a==="draft-input")return ok(r.binding??null);
    if(a==="draft-configure"){
     if((r.binding?.revision??0)!==p.expectedRevision)return fail("conflict");
     r.binding={...p,revision:p.expectedRevision+1};r.preview=null;return put(r.binding);
    }
    const amendment=p.amendmentId?find(r.amendments,p.amendmentId):null;
    if(p.amendmentId&&(!amendment||amendment.state!=="proposed"||amendment.baseVersion!==r.version||Date.parse(amendment.deadline)<=Date.now()))return fail("conflict");
    if(a==="amendment-input"&&amendment)return ok(amendment.input);
    if(a==="preview-generate"||a==="generate"){
     const binding=amendment?.input??r.binding??p;
     const v=find(versions,binding.templateVersionId??p.templateVersionId);
     if(p.templateVersionId&&v.id!==p.templateVersionId||p.rentalVersion!==undefined&&r.version!==p.rentalVersion)return fail("conflict");
     if(amendment&&a==="generate"&&amendment.artifactId)return fail("conflict");
     const f={id:uuid(),agencyId:aid,rentalId:r.id,rentalVersion:r.version,templateVersionId:v.id,requestId:p.requestId,createdAt:now(),status:p.status??"preview",stale:false,expiresAt:new Date(Date.now()+86400000).toISOString(),lines:lines(r,v.config),ar,signing:{order:["agency","client"],zones:v.config.signatures,evidence:null}};
     if(v.base){
      
      const driver=c=>c&&({...c,fullName:name(c),drivingLicenseNumber:c.licenceNumber});
      const snap={agencyId:aid,rentalId:r.id,schemaVersion:1,version:r.version,number:r.contract_number??"SIM",
       parties:{agency:{...d.profile,logoData:d.brand?.logoData},primaryDriver:driver(client(r)),secondaryDriver:driver(find(d.clients,r.secondaryClientId)),vehicle:{...vehicle(r),registrationNumber:vehicle(r).registration}},
       terms:{...r.locations,start:r.starts_at,end:r.ends_at,billableDays:r.billable_days,dailyRateMinor:r.daily_rate_minor,depositMinor:r.deposit_minor,totalMinor:r.total_minor,...balances(r.total_minor,r.payments),currency:"MAD"}};
      if(amendment){
       const root=find(d.sessions,amendment.rootSessionId);
       f.amendmentId=amendment.id;
       snap.amendment={...amendment,rootReference:r.contract_number,rootOriginalChecksum:root.original.checksum,rootFinalChecksum:root.finalChecksum};
       snap.number=amendment.reference;
       Object.assign(snap.terms,{end:amendment.newEnd,totalMinor:amendment.newTotalMinor,...balances(amendment.newTotalMinor,r.payments),
        billableDays:amendment.newBillableDays});
      }
      const cfg=capturedConfiguration(configuration(v.config),snap);
      const ids=binding.clauseVersions??cfg.clauseVersions;
      if(ids)cfg.clauses=ids.map(id=>{
       const c=find(d.clauses,id);
       if(!c?.enabled||c.agencyId!==aid)throw Error();
       return c;
      });
      const values=resolveValues(snap,aid,r.id,binding.custom??{},binding.issueDate??now().slice(0,10));
      const date=new Intl.DateTimeFormat("fr-FR",{timeZone:"Africa/Casablanca",dateStyle:"short",timeStyle:"short"});
      for(const key of ["rental.start","rental.end"])values[key]=date.format(new Date(values[key]));
      if(amendment){
       const label=cfg.locale==="ar"?"ملحق":"Avenant";
       cfg.clauses=[...(cfg.clauses??[]),{id:amendment.id,enabled:true,title:label+(cfg.locale==="ar"?"\n":" ")+amendment.reference,
        fr:"Contrat "+r.contract_number+" · Nouveau retour "+values["rental.end"]+" · Supplément "+values["amendment.differenceMinor"]+" MAD",
        ar:"العقد\n"+r.contract_number+"\nموعد الإرجاع الجديد\n"+values["rental.end"]+"\nالزيادة بالدرهم\n"+values["amendment.differenceMinor"]+" MAD"}];
      }
      requiredValues(cfg,values);
      const doc=await safePdf(decode(v.base));
      doc.setTitle("SIMULATION • "+f.lines[1]);
      const data=await paintDocument(doc,cfg,{format:"pdf",font:seed.demoFont,values,preview:f.status!=="issued"});
      f.ar=cfg.locale==="ar";f.frozen=true;f.checksum=await hash(data);
      if(a==="generate")(d.blobs??={})[f.id]=encode(data);else r.previewBytes=encode(data);
     }else f.checksum=await hash(await render(f.lines,ar));
     if(a==="generate"){
      d.files.unshift(f);
      if(amendment)amendment.artifactId=f.id;
     }else r.preview=f;
     return put(f);
    }
    if(a==="download"||a==="preview-download"){
     const f=a==="download"?find(d.files,p.id):r.preview;
     if((p.amendmentId??null)!==(f.amendmentId??null)&&a==="preview-download")return fail("conflict");
     const data=f.frozen?decode(a==="download"?d.blobs[f.id]:r.previewBytes):await render(f.lines,f.ar,find(versions,f.templateVersionId).base);
     if(await hash(data)!==f.checksum)return fail("conflict");
     return pdfResponse(data);
    }
   }
   if(path.endsWith("/signing-action")||path.endsWith("/sign/action")){
    const guest=path.endsWith("/sign/action");
    if(guest&&!["get","verify","document","client-sign","decline","finalize","final-pdf"].includes(a))return fail();
    const s=d.sessions.find(x=>guest?token(x)===body.token:x.id===p.sessionId);
    if(a==="list")return ok(d.sessions.filter(x=>x.rentalId===p.rentalId));
    if(a==="create"){
     const f=find(d.files,p.artifactId);
     if(f.rentalVersion!==find(d.rentals,f.rentalId).version||f.status!=="issued"||d.sessions.some(x=>x.artifactId===f.id&&x.state!=="cancelled"))return fail("conflict");
     const x={id:uuid(),artifactId:f.id,original:f,rentalId:f.rentalId,clientName:f.lines[2],locale:f.ar?"ar":"fr",assurance:"simple",version:1,state:"awaiting_agency",expiresAt:new Date(Date.now()+86400000).toISOString(),reviewChecksum:f.checksum};
     if(f.amendmentId){
      const row=find(find(d.rentals,f.rentalId).amendments,f.amendmentId);
      if(row.state!=="proposed"||row.artifactId!==f.id||row.sessionId)return fail("conflict");
      row.sessionId=x.id;
     }
     d.sessions.unshift(x);return put(x);
    }
    if(!s)return fail();
    if(a==="get")return ok(s);
    if(a==="verify"&&guest&&s.state==="awaiting_client"&&p.code==="12345678"){s.clientVerified=true;s.challengeId=uuid();return put({session:s,challengeId:s.challengeId});}
    const legacy=()=>render([...s.original.lines,...[s.agencySignature,s.clientSignature].filter(Boolean)],s.original.ar,find(versions,s.original.templateVersionId).base);
    const bytes=async()=>{
     if(!s.original.frozen)return legacy();
     const data=decode(d.blobs[s.agencySignature?s.id:s.artifactId]);
     if(await hash(data)!==s.reviewChecksum)throw Error();
     return data;
    };
    const stamp=async(party,prior)=>{
     if(!s.original.frozen)return hash(await legacy());
     const zones=s.original.signing.zones.filter(z=>z.party===party);
     if(!zones.length)throw Error();
     const config={locale:s.locale,custom:["signature"],signatures:[],mappings:zones.map(z=>({...z,field:"custom.signature",required:true,fontSize:10,rtl:s.locale==="ar"}))};
     const data=await paintDocument(await PDFDocument.load(prior),config,{format:"pdf",font:seed.demoFont,values:{"custom.signature":(s.original.ar?"محاكاة · ":"SIM · ")+s[party+"Signature"]}});
     d.blobs[s.id]=encode(data);
     return hash(data);
    };
    if(a==="document"||a==="final-pdf"){
     if(guest&&!s.clientVerified||a==="final-pdf"&&s.state!=="completed")return fail();
     const data=await bytes();
     if(await hash(data)!==(s.finalChecksum??s.reviewChecksum))return fail("conflict");
     return pdfResponse(data);
    }
    const row=s.original.amendmentId?find(find(d.rentals,s.rentalId).amendments,s.original.amendmentId):null;
    if(row&&(row.sessionId!==s.id||!row.pinned&&Date.parse(row.deadline)<=Date.now()))return fail("conflict");
    if(a==="agency-sign"&&s.state==="awaiting_agency"&&!guest){
     const prior=await bytes();s.agencySignature=(s.original.ar?"الوكالة · ":"Agence · ")+capture(p.capture,s.locale,s.original.checksum).typedName;s.reviewChecksum=await stamp("agency",prior);s.state="agency_signed";
    }else if(["invite","renew"].includes(a)&&["agency_signed","awaiting_client"].includes(s.state)&&s.agencySignature&&!s.clientSignature&&!guest){
     s.state="awaiting_client";s.version++;s.clientVerified=false;
     const href="/"+locale+"/sign/"+s.id+(unified?"?ui=4":"")+"#token="+token(s);
     document.getElementById("demo-invite")?.remove();
     const link=document.createElement("a");link.href=href;link.id="demo-invite";link.textContent=ar?"فتح توقيع العميل · 12345678":"Signer comme client · 12345678";
     const response=put({url:location.origin+href,code:"12345678"});
     if(response.ok){document.querySelector(unified?".atlas-page":".fixture-warning")?.append(" ",link);link.scrollIntoView({block:"center"});}
     return response;
    }else if(a==="client-sign"&&guest&&s.state==="awaiting_client"&&s.clientVerified&&p.challengeId===s.challengeId){
     const cap=capture(p.capture,s.locale,s.reviewChecksum);if(cap.typedName.toLowerCase()!==s.clientName.toLowerCase())return fail();
     const prior=await bytes();s.clientSignature=(s.original.ar?"العميل · ":"Client · ")+cap.typedName;s.state="client_signed";s.reviewChecksum=await stamp("client",prior);
    }else if(a==="finalize"&&s.state==="client_signed"){if(await hash(await bytes())!==s.reviewChecksum)return fail("conflict");s.state="completed";s.finalChecksum=s.reviewChecksum;}
    else if(a==="cancel"&&!guest&&s.state!=="completed")s.state="cancelled";
    else if(a==="decline"&&guest&&s.state==="awaiting_client")s.state="declined";
    else return fail();
    if(row){
     if(s.state==="agency_signed")row.state="partially_signed";
     if(s.state==="client_signed"){row.state="consented";row.pinned=true;}
     if(s.state==="completed")row.state="finalized";
     if(["cancelled","declined"].includes(s.state)){if(row.pinned)return fail();row.state=s.state;}
    }
    s.version++;return put(s);
   }
   if(path.endsWith("/billing/action")&&a==="dashboard"){
    const plan={id:aid,plan_key:"simulation",version:1,name:"Démo",description_fr:"Offre fictive",description_ar:"باقة تجريبية",interval:"month",amount_minor:"0",currency:"MAD",features:["contracts","templates","vehicles"],limits:{contracts:"100",templates:"12",vehicles:"20"},archived:false};
    return ok({plans:[plan],usage:plan.features.map((metric,i)=>({metric,bucket:"demo",used:String([d.rentals,d.templates,d.vehicles][i].length),reserved:"0"})),payments:[],profile:{},subscription:{agency_id:aid,revision:1,state:"active",plan_id:aid,period_start:now(),period_end:new Date(Date.now()+2592000000).toISOString(),trial_end:null,grace_end:null,cancel_at_end:false,pending_plan:null,suspended:false}});
   }
   return fallback(input,init);
  }catch{return fail();}
 };
 function projectFleet(state,vehicles){
  return vehicles.map(x=>state.rentals.some(r=>r.vehicle_id===x.id&&r.state==="en_cours")?{...x,rentalStatus:"rented"}:x);
 }
 const vehicles=projectFleet(db,db.vehicles.filter(x=>!x.archived));
 return {...db,clients:db.clients.filter(x=>!x.archived),vehicles};
}
