import {NextResponse} from "next/server";
import {getClientScope} from "../../../clients/server";
import {listClients,clientDetail} from "../../../clients/data";
import {licenceWindow,type DeadlinePage} from "../../../components/licence-window";

export async function GET(request:Request){
 const respond=(data:DeadlinePage|null,status:number)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
 const page=Number(new URL(request.url).searchParams.get("page")??1);
 if(!Number.isInteger(page)||page<1||page>10000)return respond(null,400);
 try{
   const scope=await getClientScope();
   if(scope.status==="unavailable")return respond(null,503);
   if(scope.status!=="ready"||!scope.permissions.read||scope.agencyScope!==request.headers.get("x-agency-scope"))return respond(null,403);
   const {client,agencyId}=scope,at=Date.now();
   const list=await listClients(client,agencyId,{page,pageSize:20,identityType:"all",search:""});
   if(list.items.length!==Math.min(20,Math.max(0,list.total-(page-1)*20)))return respond(null,503);
   const result:DeadlinePage={total:list.total,page,checked:0,missing:0,failed:0,undated:[],alerts:[]};
   for(let i=0;i<list.items.length;i+=4){
     if(request.signal.aborted)return respond(null,503);
     const batch=await Promise.all(list.items.slice(i,i+4).map(r=>clientDetail(client,agencyId,r.id).catch(()=>null)));
     for(const record of batch){
       if(!record){result.failed++;continue;}
       if(!record.licenceExpiryDate){result.missing++;result.undated.push({id:record.id,name:record.firstName+" "+record.lastName});continue;}
       result.checked++;
       const warning=licenceWindow(record.licenceExpiryDate,at);
       if(warning)result.alerts.push({id:record.id,name:record.firstName+" "+record.lastName,date:record.licenceExpiryDate,...warning});
     }
   }
   result.alerts.sort((a,b)=>a.days-b.days);
   return respond(result,200);
 }catch{return respond(null,503);}
}
