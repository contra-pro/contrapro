import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {AgencyContext} from '../auth/identity';
import {isRecord} from '../../../../packages/application/src/agency-management';
import {JournalCryptoFault} from './journal-crypto';
import {journalTransport,journalService} from './journal-transport';
import type {JournalKeys} from './journal-service';
export const journalEnabled=()=>process.env.CONTRATPRO_PRIVATE_COMMAND_JOURNAL_VERIFIED==='true';
export function journalKeys(env:NodeJS.ProcessEnv=process.env):JournalKeys{
 let ring:unknown;try{ring=JSON.parse(env.CONTRATPRO_JOURNAL_ENCRYPTION_KEYS??'');}catch{throw new JournalCryptoFault();}
 if(!isRecord(ring)||Object.keys(ring).length<1||Object.keys(ring).length>20||Object.entries(ring).some(([id,key])=>!/^[A-Za-z0-9_-]{1,40}$/.test(id)||typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)))throw new JournalCryptoFault();
 return {encryptionKeys:ring as Record<string,string>,encryptionKeyId:env.CONTRATPRO_JOURNAL_ENCRYPTION_KEY_ID??'',attestationKeyId:env.CONTRATPRO_JOURNAL_ATTESTATION_KEY_ID??'',attestationKey:env.CONTRATPRO_JOURNAL_ATTESTATION_KEY??'',...(env.CONTRATPRO_AGENCY_OPERATIONS_SECRET?{a1Key:env.CONTRATPRO_AGENCY_OPERATIONS_SECRET}:{})};
}
function actor(context:AgencyContext){
 if(context.access.status!=='authorized'||!context.canonical||context.canonical.userId!==context.access.userId)throw new JournalCryptoFault();
 return {agencyId:context.access.agencyId,userId:context.access.userId,memberId:context.access.membershipId};
}
export function journalRuntimeClient(client:SupabaseClient,context:AgencyContext){return journalEnabled()?journalTransport(client,actor(context),journalKeys()):client;}
export function journalRuntimeService(client:SupabaseClient,context:AgencyContext){
 if(!journalEnabled())throw new JournalCryptoFault();return journalService(client,actor(context),journalKeys());
}
