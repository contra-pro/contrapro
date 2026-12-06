// Credential-equivalent transport, NOT encryption. Never persist/hash/log it.
export function decodeSecret(encoded){
 if(typeof encoded!=='string'||!encoded.length)throw Object.assign(Error('Secret not received'),{code:'SECRET_TRANSPORT_MISSING'});
 if(encoded.length>262144||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))throw Object.assign(Error('Invalid transport frame'),{code:'SECRET_TRANSPORT_FORMAT'});
 const bytes=Buffer.from(encoded,'base64');try{
  if(bytes.toString('base64')!==encoded)throw Object.assign(Error('Noncanonical frame'),{code:'SECRET_TRANSPORT_FORMAT'});
  let value;try{value=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}catch{throw Object.assign(Error('Invalid Unicode transport'),{code:'SECRET_TRANSPORT_UTF8'});}
  if(!Buffer.from(value,'utf8').equals(bytes)||value.includes('\0'))throw Object.assign(Error('Unsupported transport input'),{code:'SECRET_TRANSPORT_UNSUPPORTED'});
  if(value.length<24)throw Object.assign(Error('Original minimum not met'),{code:'SECRET_INPUT_MINIMUM'});
  return value; // No trim, normalization, case folding or BOM removal.
 }finally{bytes.fill(0);}
}
