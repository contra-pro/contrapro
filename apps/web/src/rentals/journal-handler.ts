import 'server-only';
import {NextRequest,NextResponse} from 'next/server';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {CookieMethodsServer,CookieOptions} from '@supabase/ssr';
import {matchesAppOrigin} from '../auth/request-origin';
import {appOrigin} from '../auth/config';
import {serverAuthClient} from '../auth/server';
import {supabaseAgencyContext,type AgencyContext} from '../auth/identity';
import {readSelection,selectionCookie} from '../agency/selection';
import {isLocale} from '../i18n/locales';
import {isRecord,isUuid} from '../../../../packages/application/src/agency-management';
import {parseExactCommandJson} from '../../../../packages/domain/src/rentals/command-json';
import {journalEnabled,journalRuntimeService} from './journal-runtime';
type Service={list(page:number,unresolvedOnly:boolean,includeOthers:boolean):Promise<unknown>;execute(id:string):Promise<unknown>;resolve(id:string):Promise<unknown>};
type Dependencies={ready():boolean;origin():string;client(cookies:CookieMethodsServer):SupabaseClient;context(client:SupabaseClient,selection?:{userId:string;agencyId:string}):Promise<AgencyContext>;service(client:SupabaseClient,context:AgencyContext):Service};
const production:Dependencies={ready:journalEnabled,origin:()=>appOrigin(process.env.CONTRATPRO_APP_ORIGIN),client:serverAuthClient,context:(client,selection)=>supabaseAgencyContext(client,process.env.CONTRATPRO_AUTH_ACCESS_VERIFIED==='true',Date.now,selection),service:journalRuntimeService};
export async function handleJournal(request:NextRequest,locale:string,deps:Dependencies=production){
 const pending=new Map<string,{value:string;options:CookieOptions}>();
 const reply=(value:object,status=200)=>{const response=NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});for(const [name,cookie]of pending)response.cookies.set(name,cookie.value,cookie.options);return response;};
 const fail=(code:string,status:number)=>reply({ok:false,code},status);
 try{
  if(!isLocale(locale))return fail('not-found',404);const origin=appOrigin(deps.origin());
  if(request.method!=='POST'||!matchesAppOrigin(request,origin)||request.headers.get('origin')!==origin)return fail('forbidden',403);
  if(!deps.ready())return fail('unavailable',503);
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json'||!request.body)return fail('invalid',400);
  const reader=request.body.getReader();let text='',size=0;const decoder=new TextDecoder('utf-8',{fatal:true});
  try{for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>4096){void reader.cancel().catch(()=>{});return fail('invalid',400);}text+=decoder.decode(chunk.value,{stream:true});}text+=decoder.decode();}finally{reader.releaseLock();}
  let b:unknown;try{b=parseExactCommandJson(text,4096);}catch{return fail('invalid',400);}
  if(!isRecord(b)||Object.keys(b).sort().join()!=='action,input'||!isRecord(b.input)||!['list','execute','resolve'].includes(String(b.action)))return fail('invalid',400);
  const p=b.input;if(b.action==='list'){
   if(Object.keys(p).sort().join()!=='includeOthers,page,unresolvedOnly'||!Number.isSafeInteger(p.page)||Number(p.page)<1||Number(p.page)>10000||typeof p.unresolvedOnly!=='boolean'||typeof p.includeOthers!=='boolean')return fail('invalid',400);
  }else if(Object.keys(p).join()!=='id'||!isUuid(p.id))return fail('invalid',400);
  const client=deps.client({getAll:()=>request.cookies.getAll(),setAll:values=>{for(const c of values){request.cookies.set(c.name,c.value);pending.set(c.name,c);}}});
  const context=await deps.context(client,readSelection(request.cookies.get(selectionCookie)?.value));
  if(context.access.status==='signed-out')return fail('signed-out',401);
  if(context.access.status!=='authorized'||!context.canonical||context.canonical.userId!==context.access.userId)return fail('forbidden',403);
  const service=deps.service(client,context),value=b.action==='list'?await service.list(Number(p.page),Boolean(p.unresolvedOnly),Boolean(p.includeOthers)):b.action==='execute'?await service.execute(String(p.id)):await service.resolve(String(p.id));
  return reply({ok:true,value});
 }catch(error){const code=isRecord(error)&&typeof error.code==='string'?error.code:null;return fail(code==='42501'?'forbidden':code==='P0002'?'not-found':'unavailable',code==='42501'?403:code==='P0002'?404:503);}
}
