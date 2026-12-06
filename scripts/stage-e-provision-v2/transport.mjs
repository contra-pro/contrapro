const names=new Set(['dbPassword','adminEmail','adminPassword','adminOtp','founderEmail','founderPassword','vaultPassphrase','vaultConfirm']);
export function decodeFrame(line,name){
 try{if(Buffer.byteLength(line)>16384||!names.has(name))throw Error();const x=JSON.parse(line);if(x.name!==name||typeof x.base64!=='string'||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(x.base64))throw Error();
 const bytes=Buffer.from(x.base64,'base64');if(bytes.length>8192)throw Error();const value=new TextDecoder('utf-8',{fatal:true}).decode(bytes);bytes.fill(0);
 if(!value||value.length>4096||/[\u0000\r\n]/.test(value))throw Error();return value;
 }catch{throw Error('E_PRIVATE_INPUT_FRAME');}
}
export function privateInput(input=process.stdin,output=process.stdout){const iterator=input[Symbol.asyncIterator]();let pending=Buffer.alloc(0);
 return {async ask(name){if(!names.has(name))throw Error('E_PRIVATE_INPUT_NAME');output.write(JSON.stringify({kind:'prompt',name})+'\n');
  while(!pending.includes(10)){const next=await iterator.next();if(next.done)throw Error('E_PRIVATE_INPUT_CLOSED');pending=Buffer.concat([pending,Buffer.from(next.value)]);if(pending.length>16384)throw Error('E_PRIVATE_INPUT_FRAME');}
  const end=pending.indexOf(10),line=pending.subarray(0,end).toString('utf8');pending=pending.subarray(end+1);return decodeFrame(line.replace(/\r$/,''),name);
 },close(){pending.fill(0);input.destroy?.();}};
}
