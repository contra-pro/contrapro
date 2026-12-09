import {expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {AgencyContext} from '../auth/identity';
import {handleRentals} from './handler';
import {documentFailures} from './workflow';
vi.mock('server-only',()=>({}));
const origin='https://contratpro.example',id='97000000-0000-4000-8000-000000000001',agency='97000000-0000-4000-8000-000000000002';
function fixture(code:string|null=null){
 const value={rentalVersion:1,document:{mode:'none',ready:true,reason:'no-template',templateVersionId:null,templateArchived:false,previewRequestId:null},primaryLabel:'Synthetic',secondaryLabel:null,vehicleLabel:'Synthetic',vehicleStatus:'available',vehicleActive:true,completedSignatures:0,pendingSignatures:0};
 const rpc=vi.fn(async(name:string)=>name==='contratpro_rental_capabilities'?{data:{contractVersion:2,read:true,write:true},error:null}:code?{data:null,error:{code,message:'PRIVATE_MARKER'}}:{data:value,error:null});
 const context:AgencyContext={access:{status:'authorized',userId:id,agencyId:agency,membershipId:id,agencyName:'Synthetic'},canonical:{userId:id,subject:id,expiresAt:9999999999999},choices:[]};
 return {rpc,deps:{origin:()=>origin,client:()=>({rpc} as unknown as SupabaseClient),context:async()=>context,ready:()=>true,workflowReady:()=>true}};
}
const request=(body:object)=>new NextRequest(`${origin}/fr/app/rental-action`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
it('reads the scoped workflow without invoking a mutation',async()=>{
 const f=fixture(),response=await handleRentals(request({action:'workflow',id}),'ar',f.deps);expect(response.status).toBe(200);expect(await response.json()).toMatchObject({ok:true,value:{document:{mode:'none',ready:true}}});
 expect(f.rpc).toHaveBeenLastCalledWith('contratpro_rental_workflow',{p_agency_id:agency,p_id:id});
});
it.each(Object.entries(documentFailures))('keeps direct HTTP confirmation refusal %s explicit',async(code,safe)=>{
 const f=fixture(code),response=await handleRentals(request({action:'confirm',id,version:1,requestId:id}),'fr',f.deps);expect(response.status).toBe(422);expect(await response.json()).toEqual({ok:false,code:safe});expect(f.rpc).toHaveBeenCalledTimes(2);
});
it('requires separate workflow activation and rejects caller-supplied agency',async()=>{
 const f=fixture();f.deps.workflowReady=()=>false;expect((await handleRentals(request({action:'workflow',id}),'fr',f.deps)).status).toBe(503);f.rpc.mockClear();
 expect((await handleRentals(request({action:'workflow',id,agencyId:agency}),'fr',f.deps)).status).toBe(400);expect(f.rpc).not.toHaveBeenCalled();
});
