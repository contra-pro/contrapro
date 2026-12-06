// Pure, redacted classification. Never loads environment files into process.env.
export const flagNames = ['AUTH_ACCESS','CANONICAL_PROVISIONING','AGENCY_WRITES','CLIENTS','VEHICLES','RENTALS','DOCUMENTS','A1','A2','SIGNING','DELIVERY','RESEND','A3','SHEETS','BILLING','A4','A5','STORAGE_CLEANUP'].map(k=>`CONTRATPRO_${k}_VERIFIED`);
export const secretNames = ['AUTH_FLOW_SECRET','AGENCY_OPERATIONS_SECRET','DOCUMENT_RENDERER_SECRET','SIGNING_SECRET','SIGNING_STORAGE_SERVICE_KEY','DELIVERY_GATEWAY_SECRET','DELIVERY_ENCRYPTION_KEY','DELIVERY_DERIVATION_KEY','DELIVERY_HISTORICAL_KEYS','RESEND_API_KEY','RESEND_WEBHOOK_SECRETS','GOOGLE_CLIENT_SECRET','SHEETS_GATEWAY_SECRET','SHEETS_ENCRYPTION_KEY','SHEETS_HISTORICAL_KEYS','MAINTENANCE_GATEWAY_SECRET','MAINTENANCE_ACCESS_SECRET','MAINTENANCE_STORAGE_SERVICE_KEY'].map(k=>`CONTRATPRO_${k}`);
export const resourceNames = ['DOCUMENT_FONT_PATH','DOCX_IMAGE','EMAIL_FROM','EMAIL_REPLY_TO','GOOGLE_CLIENT_ID','DELIVERY_KEY_ID','SHEETS_KEY_ID','WORKER_ORIGIN'].map(k=>`CONTRATPRO_${k}`);
export function classifyConfiguration(values) {
 const present=key=>typeof values[key]==='string'&&values[key].length>0;
 const flag=value=>value===undefined?'ABSENT':value==='true'?'TRUE':value==='false'?'FALSE':'OTHER_REDACTED';
 const distinct=(...keys)=>keys.every(present)?new Set(keys.map(k=>values[k])).size===keys.length:null;
 return {
  projectMatches:values.NEXT_PUBLIC_SUPABASE_URL==='https://gllsiklbvqpxzucvkehw.supabase.co',
  originMatchesLocalhost:values.CONTRATPRO_APP_ORIGIN==='http://localhost:3000',
  publishableKeyPresent:present('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
  flags:Object.fromEntries(flagNames.map(key=>[key,flag(values[key])])),
  secrets:Object.fromEntries(secretNames.map(key=>[key,present(key)?'PRESENT_VALUE_WITHHELD':'ABSENT'])),
  resources:Object.fromEntries(resourceNames.map(key=>[key,present(key)?'PRESENT_VALUE_WITHHELD':'ABSENT'])),
  deliveryKeysDistinct:distinct('CONTRATPRO_DELIVERY_GATEWAY_SECRET','CONTRATPRO_DELIVERY_ENCRYPTION_KEY','CONTRATPRO_DELIVERY_DERIVATION_KEY','CONTRATPRO_SIGNING_SECRET'),
  sheetsKeysDistinct:distinct('CONTRATPRO_SHEETS_GATEWAY_SECRET','CONTRATPRO_SHEETS_ENCRYPTION_KEY'),
  maintenanceKeysDistinct:distinct('CONTRATPRO_MAINTENANCE_GATEWAY_SECRET','CONTRATPRO_MAINTENANCE_ACCESS_SECRET'),
  databaseBindings:'NOT_OBSERVED',ownerProcessEnvironment:'NOT_OBSERVED',providersContacted:false,
 };
}
