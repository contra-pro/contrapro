import {spawn} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createServer} from 'node:http';
import WebSocket from 'ws';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),home=resolve('.tmp/e44-cdp',Date.now()+'-'+process.pid);mkdirSync(home,{recursive:true});
const trace=[],log=(kind,value)=>{trace.push({at:new Date().toISOString(),kind,value});writeFileSync(join(home,'trace.json'),JSON.stringify(trace,null,2));console.log(kind,JSON.stringify(value));};
const server=createServer((q,r)=>r.end('<!doctype html><title>CDP local</title><h1>Local synthetic page</h1>'));await new Promise(r=>server.listen(0,'127.0.0.1',r));
const executable='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',profile=join(home,'profile');
const args=['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'];
log('environment',{node:process.version,ws:require('ws/package.json').version,executable,args,home});
const child=spawn(executable,args,{windowsHide:true,stdio:['ignore','pipe','pipe']});child.stdout.on('data',x=>log('stdout',String(x)));child.stderr.on('data',x=>log('stderr',String(x)));child.on('exit',(code,signal)=>log('exit',{code,signal}));
let ws;const pending=new Map();let sequence=0;
try{
 const active=join(profile,'DevToolsActivePort'),until=Date.now()+15000;while(!existsSync(active)&&Date.now()<until)await new Promise(r=>setTimeout(r,50));if(!existsSync(active))throw Error('START_TIMEOUT');
 const [port,path]=readFileSync(active,'utf8').trim().split(/\r?\n/);log('http-version',await(await fetch('http://127.0.0.1:'+port+'/json/version',{signal:AbortSignal.timeout(3000)})).json());
 ws=new WebSocket('ws://127.0.0.1:'+port+path,{perMessageDeflate:false});await new Promise((yes,no)=>{ws.once('open',yes);ws.once('error',no);setTimeout(()=>no(Error('WS_OPEN_TIMEOUT')),3000).unref();});log('ws-open',{state:ws.readyState});
 ws.on('message',data=>{const m=JSON.parse(String(data));log('received',m);if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);m.error?p.no(Error(JSON.stringify(m.error))):p.yes(m.result);}}});
 const call=(method,params={},sessionId)=>new Promise((yes,no)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);no(Error('TIMEOUT '+method));},5000);pending.set(id,{yes,no,timer});const m={id,method,params,...(sessionId?{sessionId}:{})};log('sent',m);ws.send(JSON.stringify(m));});
 await call('Browser.getVersion');const {targetId}=await call('Target.createTarget',{url:'about:blank'});const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
 await call('Network.enable',{},sessionId);await call('Page.enable',{},sessionId);await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port},sessionId);await call('Runtime.evaluate',{expression:'document.title',returnByValue:true},sessionId);
 const title=await call('Runtime.evaluate',{expression:'document.title',returnByValue:true},sessionId);if(title.result.value!=='CDP local')throw Error('LOCAL_TITLE_MISMATCH');
 await call('Target.closeTarget',{targetId});await call('Browser.close');log('PASS',true);
}catch(e){log('FAIL',String(e));process.exitCode=1;}finally{ws?.terminate();for(const p of pending.values())clearTimeout(p.timer);if(child.exitCode===null){await new Promise(r=>setTimeout(r,500));if(child.exitCode===null)child.kill();}server.closeAllConnections();await new Promise(r=>server.close(r));log('cleanup',{exitCode:child.exitCode,killed:child.killed});}
