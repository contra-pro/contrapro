import 'server-only';
import { startLocalTrial } from '../agency/handler';
import { readAgencyProfile } from '../agency/profile';
import { matchesAppOrigin } from "../auth/request-origin";
import {NextRequest,NextResponse} from 'next/server';import type {SupabaseClient} from '@supabase/supabase-js';import type {CookieMethodsServer,CookieOptions} from '@supabase/ssr';
import {serverAuthClient} from '../auth/server';import {appOrigin} from '../auth/config';import {supabaseAgencyContext,type AgencyContext} from '../auth/identity';import {readSelection,selectionCookie} from '../agency/selection';import {isLocale} from '../i18n/locales';import {isRecord,isUuid} from '../../../../packages/application/src/agency-management';import {personalInput,onboardingInput,approvedLegalRelease,blankOnboarding} from './model';
type Dependencies={origin():string;ready(kind:'account'|'agency'):boolean;client(cookies:CookieMethodsServer):SupabaseClient;context(client:SupabaseClient,selection?:{userId:string;agencyId:string}):Promise<AgencyContext>};
const production:Dependencies={origin:()=>appOrigin(process.env.CONTRATPRO_APP_ORIGIN),ready:k=>process.env.CONTRATPRO_AUTH_ACCESS_VERIFIED==='true'&&(k==='account'?process.env.CONTRATPRO_CANONICAL_PROVISIONING_VERIFIED==='true':process.env.CONTRATPRO_AGENCY_WRITES_VERIFIED==='true'),client:serverAuthClient,context:(c,s)=>supabaseAgencyContext(c,process.env.CONTRATPRO_AUTH_ACCESS_VERIFIED==='true',Date.now,s)};
export async function handleRegistration(request:NextRequest,locale:string,deps:Dependencies=production){const pending:{name:string;value:string;options:CookieOptions}[]=[];const reply=(body:object,status=200)=>{const r=NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});for(const c of pending)r.cookies.set(c.name,c.value,c.options);return r;};let mutation=false;
try{
 if(!isLocale(locale))return reply({ok:false,code:'not-found'},404);const origin=appOrigin(deps.origin());if(request.method!=='POST'||!matchesAppOrigin(request, origin)||request.headers.get('origin')!==origin||request.nextUrl.search||request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({ok:false,code:'forbidden'},403);
 const reader=request.body?.getReader();if(!reader)throw Error();let bytes=0;const parts:Uint8Array[]=[];try{for(;;){const r=await reader.read();if(r.done)break;bytes+=r.value.length;if(bytes>12000){await reader.cancel();throw Error();}parts.push(r.value);}}finally{reader.releaseLock();}
 const input:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)));if(!isRecord(input)||typeof input.action!=='string'||Object.keys(input).some(k=>!['action','data','revision','requestId'].includes(k)))return reply({ok:false,code:'invalid'},400);
 const account=input.action.startsWith('account-');if(!['account-get','account-save','load','draft','finalize','agency','update-agency','new'].includes(input.action))return reply({ok:false,code:'invalid'},400);
 if(!deps.ready(account?'account':'agency'))return reply({ok:false,code:'unavailable'},503);
 const client=deps.client({getAll:()=>request.cookies.getAll(),setAll:values=>{for(const c of values){request.cookies.set(c.name,c.value);pending.push(c);}}}),context=await deps.context(client,readSelection(request.cookies.get(selectionCookie)?.value));
 if(!context.canonical||context.canonical.expiresAt<=Date.now()||!['authorized','onboarding','selection-required'].includes(context.access.status))return reply({ok:false,code:'forbidden'},403);
 if(context.access.status==='authorized'&&context.access.userId!==context.canonical.userId)return reply({ok:false,code:'forbidden'},403);
 const verified=await client.auth.getUser();if(verified.error||verified.data.user?.id!==context.canonical.subject||!verified.data.user.email_confirmed_at)return reply({ok:false,code:'forbidden'},403);
 let data:unknown={},rpc='contratpro_onboarding',args:Record<string,unknown>={p_action:input.action};
 if(input.action==='new')data=blankOnboarding(locale);
 if(account){rpc='contratpro_account_profile';args={p_action:input.action==='account-get'?'get':'save'};if(input.action==='account-save'){const parsed=personalInput(input.data);if(!parsed.ok)return reply({ok:false,code:'invalid',errors:parsed.errors},400);data=parsed.value;}}
 else if(['draft','finalize','update-agency'].includes(input.action)){const parsed=onboardingInput(input.data,input.action==='draft'?0:3);if(!parsed.ok)return reply({ok:false,code:'invalid',errors:parsed.errors},400);data=parsed.value;if(!Number.isSafeInteger(input.revision)||Number(input.revision)<0)return reply({ok:false,code:'invalid'},400);args.p_revision=input.revision;}
 if(['agency','update-agency'].includes(input.action)){if(context.access.status!=='authorized')return reply({ok:false,code:'forbidden'},403);args.p_agency_id=context.access.agencyId;}
 mutation=['account-save','draft','finalize','update-agency','new'].includes(input.action);if(mutation&&!isUuid(input.requestId))return reply({ok:false,code:'invalid'},400);
 const r=await client.rpc(rpc,{...args,p_data:data,...(mutation?{p_request_id:input.requestId}:{})});if(r.error)return reply({ok:false,code:r.error.code==='42501'?'forbidden':r.error.code==='40001'?'conflict':mutation?'uncertain':'unavailable'},r.error.code==='42501'?403:503);
 if(input.action==='account-get'){const user=await client.auth.getUser();if(user.error||user.data.user?.id!==context.canonical.subject||!user.data.user.email_confirmed_at)return reply({ok:false,code:'forbidden'},403);return reply({ok:true,value:{...(isRecord(r.data)?r.data:{}),email:user.data.user.email??'',legalReady:approvedLegalRelease!==null}});}
 if(input.action==='finalize'){if(!isRecord(r.data)||!isUuid(r.data.agencyId)||r.data.userId!==context.canonical.userId)return reply({ok:false,code:'uncertain'},503);const after=await deps.context(client,{userId:context.canonical.userId,agencyId:r.data.agencyId});if(after.access.status!=='authorized'||after.access.agencyId!==r.data.agencyId)return reply({ok:false,code:'uncertain'},503);pending.push({name:selectionCookie,value:`${context.canonical.userId}:${r.data.agencyId}`,options:{path:'/',httpOnly:true,sameSite:'lax',secure:origin.startsWith('https:')}});
   // The agency is already durable. Never report an uncertain creation for a billing failure.
   let trial: string | undefined;
   if (origin === 'http://127.0.0.1:3318' && process.env.CONTRATPRO_BILLING_VERIFIED === 'true' &&
       process.env.CONTRATPRO_LOCAL_TRIAL_PLAN && isUuid(input.requestId)) {
     trial = 'check';
     try {
       const profile = await readAgencyProfile(client, r.data.agencyId);
       if (after.access.userId === context.canonical.userId && profile?.isOwner && profile.agencyId === r.data.agencyId)
         trial = await startLocalTrial(client, r.data.agencyId, input.requestId);
     } catch { /* Show the billing state without replaying onboarding. */ }
   }
   return reply({ok:true,value:r.data,destination:`/${locale}/app`,trial});
 }
 return reply({ok:true,value:r.data});
}catch{return reply({ok:false,code:mutation?'uncertain':'unavailable'},503);}}
