import {decodeFrame} from '../stage-e-provision-v2/transport.mjs';
const names=new Set(['dbPassword','adminEmail','adminPassword','adminOtp']);
export function decode(line,name){
 if(name==='adminOtp'&&Buffer.byteLength(line)<=16384){try{const x=JSON.parse(line);if(x.name===name&&x.base64==='')return '';}catch{}}
 return decodeFrame(line,name);
}
export function inputChannel(input=process.stdin,output=process.stdout){
 const it=input[Symbol.asyncIterator]();let pending=Buffer.alloc(0);
 return {async ask(name){
  if(!names.has(name))throw Error('MFA_PRIVATE_FIELD_REJECTED');output.write(JSON.stringify({kind:'prompt',name})+'\n');
  while(!pending.includes(10)){const p=await it.next();if(p.done)throw Error('MFA_INPUT_CLOSED');pending=Buffer.concat([pending,Buffer.from(p.value)]);if(pending.length>16384)throw Error('MFA_PRIVATE_INPUT_BOUND');}
  const end=pending.indexOf(10),line=pending.subarray(0,end).toString('utf8');pending=pending.subarray(end+1);return decode(line.replace(/\r$/,''),name);
 },close(){pending.fill(0);input.destroy?.();}};
}
