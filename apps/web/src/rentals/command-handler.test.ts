import {expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {AgencyContext} from '../auth/identity';
import {handleRentals} from './handler';
vi.mock('server-only',()=>({}));
const origin='https://contratpro.example',id='95000000-0000-4000-8000-000000000001',agency='95000000-0000-4000-8000-000000000002';
const command={action:'extend',id,version:2,requestId:id,end:'2026-12-15T00:00:00Z'};
function fixture(value:unknown={status:'confirmed',result:{id,version:3}}){
 const rpc=vi.fn(async(name:string)=>name==='contratpro_rental_capabilities'?{data:{contractVersion:2,read:true,write:true},error:null}:{data:value,error:null});
 const context:AgencyContext={access:{status:'authorized',userId:id,agencyId:agency,membershipId:id,agencyName:'Synthetic'},canonical:{userId:id,subject:id,expiresAt:9999999999999},choices:[]};
 return {rpc,deps:{origin:()=>origin,client:()=>({rpc} as unknown as SupabaseClient),context:async()=>context,ready:()=>true,commandsReady:()=>true}};
}
const request=(c:object=command)=>new NextRequest(`${origin}/fr/app/rental-action`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({action:'reconcile',command:c})});
it('reads only the original receipt under the canonical agency without invoking a mutation',async()=>{
 const f=fixture();expect((await handleRentals(request(),'fr',f.deps)).status).toBe(200);
 expect(f.rpc.mock.calls.map(x=>x[0])).toEqual(['contratpro_rental_capabilities','contratpro_rental_command_result']);
 expect(f.rpc).toHaveBeenLastCalledWith('contratpro_rental_command_result',{p_agency_id:agency,p_id:id,p_version:2,p_request_id:id,p_operation:'extend',p_data:{end:command.end}});
});
it.each([{...command,version:0},{...command,agencyId:agency},{...command,action:'payment'},{...command,end:'invalid'}])('rejects invalid original command %# without writing',async c=>{
 const f=fixture();expect((await handleRentals(request(c),'ar',f.deps)).status).toBe(400);expect(f.rpc).toHaveBeenCalledTimes(1);
});
it('requires coordinated activation and never claims a malformed receipt as successful',async()=>{
 const f=fixture({status:'confirmed',result:{id,version:99}});expect((await handleRentals(request(),'fr',f.deps)).status).toBe(503);
 f.deps.commandsReady=()=>false;f.rpc.mockClear();expect((await handleRentals(request(),'fr',f.deps)).status).toBe(503);expect(f.rpc).toHaveBeenCalledTimes(1);
});
