import {randomUUID} from 'node:crypto';
import {NextRequest} from 'next/server';
import type {SupabaseClient} from '@supabase/supabase-js';
import {expect,it,vi} from 'vitest';
import {handleJournal} from './journal-handler';
vi.mock('server-only',()=>({}));
const origin='https://local.invalid';
function fixture(){
 const access={status:'authorized' as const,userId:randomUUID(),agencyId:randomUUID(),membershipId:randomUUID(),agencyName:'Synthetic'};
 const service={list:vi.fn(async()=>({items:[]})),execute:vi.fn(async(id:string)=>({id,state:'confirmed',revision:2,result:{}})),resolve:vi.fn(async(id:string)=>({id,state:'abandoned',revision:2}))};
 const deps={ready:()=>true,origin:()=>origin,client:()=>({} as SupabaseClient),context:async()=>({access,canonical:{userId:access.userId,subject:randomUUID(),expiresAt:2000000000000},choices:[]}),service:()=>service};
 const request=(value:unknown,o=origin)=>new NextRequest(origin+'/fr/app/journal-action',{method:'POST',headers:{Origin:o,'Content-Type':'application/json'},body:JSON.stringify(value)});
 return {deps,service,request};
}
it('accepts only an original intent identifier for an explicit resume',async()=>{
 const f=fixture(),id=randomUUID();expect((await handleJournal(f.request({action:'execute',input:{id}}),'fr',f.deps)).status).toBe(200);expect(f.service.execute).toHaveBeenCalledExactlyOnceWith(id);
 expect((await handleJournal(f.request({action:'execute',input:{id,arguments:{amount:1}}}),'fr',f.deps)).status).toBe(400);expect(f.service.execute).toHaveBeenCalledTimes(1);
});
it('lists bounded private metadata and sets no-store',async()=>{
 const f=fixture(),r=await handleJournal(f.request({action:'list',input:{page:1,unresolvedOnly:true,includeOthers:false}}),'ar',f.deps);expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toContain('no-store');expect(f.service.list).toHaveBeenCalledExactlyOnceWith(1,true,false);
});
it('rejects foreign origins, closed activation, malformed inputs and mismatched current identity without calling the service',async()=>{
 const f=fixture(),body={action:'execute',input:{id:randomUUID()}};
 expect((await handleJournal(f.request(body,'https://foreign.invalid'),'fr',f.deps)).status).toBe(403);
 expect((await handleJournal(f.request(body),'fr',{...f.deps,ready:()=>false})).status).toBe(503);
 expect((await handleJournal(f.request({action:'execute',input:{id:'invalid'}}),'fr',f.deps)).status).toBe(400);
 const current=await f.deps.context();current.canonical.userId=randomUUID();expect((await handleJournal(f.request(body),'fr',{...f.deps,context:async()=>current})).status).toBe(403);expect(f.service.execute).not.toHaveBeenCalled();
});
