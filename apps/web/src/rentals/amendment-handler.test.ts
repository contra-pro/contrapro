import {expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {AgencyContext} from '../auth/identity';
import {handleRentals} from './handler';
vi.mock('server-only',()=>({}));
const id='97000000-0000-4000-8000-000000000001',agency='97000000-0000-4000-8000-000000000002',origin='https://contratpro.example';
const value={id,rentalId:id,reference:'AV-SYNTHETIC-1',state:'proposed',pinned:false,baseVersion:2,oldEnd:'2026-12-11T12:00:00Z',newEnd:'2026-12-12T12:00:00Z',oldTotalMinor:'35000',newTotalMinor:'70000',differenceMinor:'35000',deadline:'2026-12-11T12:00:00Z',sessionId:null,artifactId:null,appliedVersion:null,rootSessionId:id,predecessorId:null,resolutionCode:null};
function fixture(){
 const rpc=vi.fn(async(name:string)=>({data:name==='contratpro_rental_capabilities'?{contractVersion:2,read:true,write:true}:name==='contratpro_rental_amendments'?[value]:value,error:null}));
 const context:AgencyContext={access:{status:'authorized',userId:id,agencyId:agency,membershipId:id,agencyName:'Synthetic'},canonical:{userId:id,subject:id,expiresAt:9999999999999},choices:[]};
 return {rpc,deps:{origin:()=>origin,client:()=>({rpc} as unknown as SupabaseClient),context:async()=>context,ready:()=>true,amendmentsReady:()=>true}};
}
const req=(body:object)=>new NextRequest(`${origin}/fr/app/rental-action`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
it('passes only validated original amendment intent to the existing extend receipt/journal path',async()=>{
 const f=fixture(),input={action:'propose',end:value.newEnd,templateVersionId:id,issueDate:'2026-12-10',custom:{}};
 const res=await handleRentals(req({action:'amendment',id,version:2,requestId:id,input}),'fr',f.deps);
 expect(res.status).toBe(200);expect(f.rpc).toHaveBeenLastCalledWith('contratpro_rental_command',{p_agency_id:agency,p_id:id,p_version:2,p_request_id:id,p_operation:'extend',p_data:{amendment:input}});
 expect(await res.json()).toMatchObject({ok:true,value:{state:'proposed'}});
});
it('reads the scoped history and keeps the activation flag closed',async()=>{
 const f=fixture();expect((await handleRentals(req({action:'amendments',id}),'ar',f.deps)).status).toBe(200);
 f.deps.amendmentsReady=()=>false;expect((await handleRentals(req({action:'amendments',id}),'fr',f.deps)).status).toBe(503);
});
it('rejects caller pricing/agency and does not accept malformed successful readbacks',async()=>{
 const f=fixture();expect((await handleRentals(req({action:'amendment',id,version:2,requestId:id,input:{action:'apply',amendmentId:id,totalMinor:1}}),'fr',f.deps)).status).toBe(400);
 expect(f.rpc).toHaveBeenCalledTimes(1);
 expect((await handleRentals(req({action:'amendments',id,agencyId:agency}),'fr',f.deps)).status).toBe(400);
});
