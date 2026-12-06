// Local input validation only; no I/O, credentials storage, SQL, SDK or entropy on import.
const fields=Object.freeze({dbPassword:'SQL_PASSWORD',adminEmail:'ADMIN_EMAIL',adminPassword:'ADMIN_PASSWORD',vaultPassphrase:'VAULT_PASSPHRASE',vaultConfirm:'VAULT_CONFIRM'});
const conditions=new Set(['TYPE','EMPTY','TOO_LONG','FORMAT','CONTROL','FRAME_BYTES','TOO_SHORT','MISMATCH','TRANSPORT_FRAME','TRANSPORT_CLOSED','TRANSPORT_READ']);
export function inputDiagnostic(field,condition){
 if(!Object.hasOwn(fields,field)||!conditions.has(condition))return null;
 return {field,condition,remoteAttempted:false};
}
export function safeInputDiagnostic(value){return value&&value.remoteAttempted===false?inputDiagnostic(value.field,value.condition):null;}
export function inputError(diagnostic){
 const d=safeInputDiagnostic(diagnostic);if(!d)throw Error('E_CURRENT_INPUT_DIAGNOSTIC_INVALID');
 return Object.assign(Error('E_CURRENT_INPUT_'+fields[d.field]+'_'+d.condition),{inputDiagnostic:d});
}
export function validatePrivateValue(field,value){
 if(!Object.hasOwn(fields,field))throw Error('E_CURRENT_INPUT_FIELD_INVALID');
 const reject=c=>inputDiagnostic(field,c);
 if(typeof value!=='string')return reject('TYPE');
 if(value.length===0)return reject('EMPTY');
 if(value.length>4096)return reject('TOO_LONG');
 if(/[\u0000\r\n]/.test(value))return reject('CONTROL');
 if(Buffer.byteLength(value,'utf8')>8192)return reject('FRAME_BYTES');
 if(field==='adminEmail'){
  const email=value.trim().toLowerCase();
  if(!email)return reject('EMPTY');
  if(email.length>320)return reject('TOO_LONG');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reject('FORMAT');
 }
 if(field==='adminPassword'&&value.length>128)return reject('TOO_LONG');
 if(field==='vaultPassphrase'&&value.length<24)return reject('TOO_SHORT');
 return null;
}
export async function collectPrivateInputs(ask,record,mark){
 const read=async field=>{
  await mark('private-input-'+field);
  try{return await ask(field);}catch(e){
   const condition=e?.message==='E_PRIVATE_INPUT_FRAME'?'TRANSPORT_FRAME':e?.message==='E_PRIVATE_INPUT_CLOSED'?'TRANSPORT_CLOSED':'TRANSPORT_READ';
   throw inputError(inputDiagnostic(field,condition));
  }
 };
 const checked=async field=>{
  let diagnostic;
  for(let n=0;n<3;n++){
   const value=await read(field);diagnostic=validatePrivateValue(field,value);
   if(!diagnostic)return field==='adminEmail'?value.trim().toLowerCase():value;
   await record('local-input-rejected',{...diagnostic,remaining:2-n});
  }
  throw inputError(diagnostic);
 };
 const dbPassword=await checked('dbPassword'),email=await checked('adminEmail'),password=await checked('adminPassword');
 let diagnostic;
 for(let n=0;n<3;n++){
  const vaultPass=await read('vaultPassphrase'),confirm=await read('vaultConfirm');
  diagnostic=validatePrivateValue('vaultPassphrase',vaultPass)??validatePrivateValue('vaultConfirm',confirm)
   ??(vaultPass===confirm?null:inputDiagnostic('vaultConfirm','MISMATCH'));
  if(!diagnostic)return {dbPassword,email,password,vaultPass};
  await record('local-input-rejected',{...diagnostic,remaining:2-n});
 }
 throw inputError(diagnostic);
}
