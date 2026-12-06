import {decode as decodeV1} from '../stage-e-admin-password-v1/input.mjs';
const fields=new Set(['targetUuid','targetEmail','sqlPassword','adminKey','newPassword','confirmPassword','loginPassword','writeConfirmation']);
export function decode(line,name){
 // Empty is a well-framed LOCAL validation error; malformed frames remain fatal.
 if(Buffer.byteLength(line)<=16384&&fields.has(name)){
  try{const x=JSON.parse(line);if(x.name===name&&x.base64==='')return '';}catch{}
 }
 return decodeV1(line,name);
}
export function inputChannel(input=process.stdin,output=process.stdout){
 const it=input[Symbol.asyncIterator]();let pending=Buffer.alloc(0);
 return {async ask(name){
  if(!fields.has(name))throw Error('P_PRIVATE_FIELD_REJECTED');output.write(JSON.stringify({kind:'prompt',name})+'\n');
  while(!pending.includes(10)){const x=await it.next();if(x.done)throw Error('P_INPUT_CLOSED');pending=Buffer.concat([pending,Buffer.from(x.value)]);if(pending.length>16384)throw Error('P_PRIVATE_INPUT_REJECTED');}
  const end=pending.indexOf(10),line=pending.subarray(0,end).toString('utf8');pending=pending.subarray(end+1);return decode(line.replace(/\r$/,''),name);
 },close(){pending.fill(0);input.destroy?.();}};
}
