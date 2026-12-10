// Local React/Vite fixture + isolated headless Edge Chromium/CDP. HTTP is simulated.
// Never contacts Dev, a provider or an existing browser profile. No .env loading.
import {createServer} from 'vite';
import WebSocket from 'ws';
import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const amendmentMode=process.argv.includes('--amendments');
const root=resolve('.'),home=join(root,'.tmp/private-journal-browser',Date.now()+'-'+process.pid);mkdirSync(home,{recursive:true});
const sourcePaths=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(p=>p&&(p.startsWith('apps/web/src/')||p.startsWith('packages/')||p.startsWith('supabase/')||['apps/web/next-env.d.ts','apps/web/tsconfig.json','docs/stage-e-resource-activation-profile.json'].includes(p))).sort();
const sourceHashes=()=>Object.fromEntries(sourcePaths.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]));
const testedSources=sourceHashes(),manifest=JSON.stringify(testedSources,null,2)+'\n';writeFileSync(join(home,'source-sha256.json'),manifest);
const manifestSha256=createHash('sha256').update(manifest).digest('hex');
const chrome=join(process.env['ProgramFiles(x86)']??'C:/Program Files (x86)','Microsoft/Edge/Application/msedge.exe');assert.ok(existsSync(chrome),'Local Chromium browser unavailable');
writeFileSync(join(home,'index.html'),'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>E4 synthetic local UI</title><main id="root" style="padding:16px;max-width:1200px;margin:auto"></main><script type="module" src="./main.tsx"></script></html>');
writeFileSync(join(home,'main.tsx'),String.raw`
import React from 'react';import {createRoot} from 'react-dom/client';
import {RentalDetailScreen} from '../../../apps/web/src/rentals/workspace';
import {JournalRecovery} from '../../../apps/web/src/rentals/journal-recovery';
import {RentalAmendments} from '../../../apps/web/src/rentals/amendment-workspace';
import '../../../apps/web/src/app/globals.css';import '../../../apps/web/src/app/production-design.css';import '../../../apps/web/src/app/operational-design.css';
const locale=new URL(location.href).searchParams.get('locale')==='ar'?'ar':'fr';document.documentElement.lang=locale;document.documentElement.dir=locale==='ar'?'rtl':'ltr';
const id='99000000-0000-4000-8000-000000000001',other='99000000-0000-4000-8000-000000000002',raw=window.fetch.bind(window);
const amendmentMode=${amendmentMode};let amendmentState='finalized';window.amendmentExecutions=0;
const amendment=()=>({id:'99000000-0000-4000-8000-000000000007',rentalId:id,reference:'AV-SYNTHETIC-1',state:amendmentState,pinned:true,baseVersion:1,oldEnd:'2026-12-10T21:00:00Z',newEnd:'2026-12-11T21:00:00Z',oldTotalMinor:'70000',newTotalMinor:'105000',differenceMinor:'35000',deadline:'2026-12-10T12:00:00Z',sessionId:other,artifactId:other,appliedVersion:amendmentState==='applied'?2:null,rootSessionId:other,predecessorId:null,resolutionCode:null});
const secondary='99000000-0000-4000-8000-000000000005',rental={id,agency_id:other,secondaryClientId:secondary,client_id:other,vehicle_id:id,version:1,state:'brouillon',contract_number:null,starts_at:'2026-12-09T09:00:00Z',ends_at:'2026-12-10T21:00:00Z',daily_rate_minor:'35000',deposit_minor:'100000',total_minor:'70000',billable_days:2,physicalUnavailable:false,overdueConflict:false};
window.fetch=async(input,init)=>{
 if(String(input).endsWith('journal-action'))return raw('/__journal_fixture',init);
 if(!String(input).endsWith('-action'))return raw(input,init);const b=JSON.parse(String(init?.body));let value;
 if(b.action==='amendments')value=[amendment()];
 else if(b.action==='amendment'&&b.input?.action==='apply'){window.amendmentExecutions++;if(window.amendmentExecutions>1)throw Error('DUPLICATE_SYNTHETIC_APPLICATION');amendmentState='applied';value=amendment();}
 else if(b.action==='detail')value=rental;
 else if(b.action==='workflow')value={rentalVersion:1,document:{mode:'none',ready:true,reason:'no-template',templateVersionId:null,templateArchived:false,previewRequestId:null},primaryLabel:locale==='ar'?'سائق تجريبي رئيسي':'Conducteur principal synthétique',secondaryLabel:locale==='ar'?'سائق تجريبي ثان':'Conducteur secondaire synthétique',vehicleLabel:'E4-SYNTH · Renault Clio',vehicleStatus:'available',vehicleActive:true,completedSignatures:null,pendingSignatures:null};
 else if(b.action==='choices')value={items:[{id:other,label:'Synthetic primary driver'},{id:secondary,label:'Synthetic secondary driver'}],total:2};
 else if(b.action==='inspections')value={items:[],vehicle:{version:1,mileage:10000,state:'active',rentalStatus:'available'},legacyDepartureMissing:false,physicallyOut:false};
 else if(b.action==='rental')value={revision:3,locations:{pickup:'Synthetic pickup',returnLocation:'Synthetic return'},signerId:null,eligibleSigners:[],canPay:true,state:'brouillon',totalMinor:'70000',depositPlannedMinor:'100000',paidMinor:'10000',remainingMinor:'60000',depositHeldMinor:'100000',status:'partial',payments:[{id:'99000000-0000-4000-8000-000000000003',kind:'advance',amountMinor:'10000',method:'cash',date:'2026-12-09',reference:'Synthetic',reason:'',reverses:null},{id:'99000000-0000-4000-8000-000000000004',kind:'deposit-in',amountMinor:'100000',method:'cash',date:'2026-12-09',reference:'Synthetic',reason:'',reverses:null}]};
 else if(b.action==='list')value=[];
 else if(['draft-input','preview-state','selection'].includes(b.action))value=null;
 else throw Error('UNEXPECTED_SYNTHETIC_UI_COMMAND');
 return Response.json({ok:true,value});
};
createRoot(document.getElementById('root')!).render(<><JournalRecovery locale={locale}/><RentalDetailScreen locale={locale} id={id} workflowEnabled commandsEnabled a1Enabled a2Enabled documentsEnabled inspectionsEnabled/>{amendmentMode&&<RentalAmendments locale={locale} rentalId={id} version={1}/>}</>);
`);
let server,child,ws,closeBrowser,call,evaluate,ownedExit;const sessionId=undefined;let fixtureState='prepared',fixtureExecutions=0;const events=[],pending=new Map(),diagnostics=[];let sequence=0;
const record=(kind,value)=>{diagnostics.push({at:new Date().toISOString(),kind,value});writeFileSync(join(home,'diagnostics.json'),JSON.stringify(diagnostics,null,2));};
try{
 const fixturePlugin={name:'private-journal-synthetic-transport',configureServer(vite){vite.middlewares.use('/__journal_fixture',async(req,res)=>{try{let body='';for await(const chunk of req){body+=chunk;if(body.length>4096)throw Error('bounded body');}const b=JSON.parse(body);let value;if(b.action==='reset'){fixtureState='prepared';fixtureExecutions=0;value={};}else if(b.action==='list')value={items:[{id:'99000000-0000-4000-8000-000000000006',kind:'payment',state:fixtureState,revision:fixtureState==='prepared'?1:2,canExecute:true}]};else if(b.action==='execute'&&b.input?.id==='99000000-0000-4000-8000-000000000006'){if(fixtureState==='prepared'){fixtureState='confirmed';fixtureExecutions++;}value={id:b.input.id,state:fixtureState,revision:2,result:{revision:2}};}else throw Error('unexpected synthetic transport');res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,value}));}catch{res.statusCode=400;res.end('{}');}});}};
 server=await createServer({root:home,plugins:[fixturePlugin],configFile:false,envDir:false,define:{'process.env':JSON.stringify({NODE_ENV:'development'})},cacheDir:join(home,'vite-cache'),logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{allow:[root]}},oxc:{jsx:{runtime:'automatic'}}});await server.listen();const port=server.httpServer.address().port;
 const connectBrowser=async(suffix='')=>{
 const profile=join(home,'profile'+suffix);child=spawn(chrome,['--headless=new','--window-size=1440,1000','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--remote-debugging-port=0','--user-data-dir='+profile,'http://127.0.0.1:'+port+'/index.html?locale=fr'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
 const ownedChild=child;ownedExit=new Promise(yes=>ownedChild.once('exit',yes));
 child.stderr.on('data',data=>record('stderr',String(data)));
 record('launch',{pid:child.pid,executable:chrome,args:child.spawnargs.slice(1),node:process.version,ws:createRequire(import.meta.url)('ws/package.json').version,sourceManifestSha256:manifestSha256});
 child.on('exit',(code,signal)=>{record('browser-exit',{code,signal});for(const p of pending.values()){clearTimeout(p.timer);p.no(Error('Browser exited before CDP reply'));}pending.clear();});
 const active=join(profile,'DevToolsActivePort'),deadline=Date.now()+15000;while(!existsSync(active)&&Date.now()<deadline)await new Promise(r=>setTimeout(r,50));assert.ok(existsSync(active),'Isolated Chrome startup timeout');
 const lines=readFileSync(active,'utf8').split(/\r?\n/);
 record('version',await (await fetch('http://127.0.0.1:'+lines[0]+'/json/version',{signal:AbortSignal.timeout(3000)})).json());
 const targets=await (await fetch('http://127.0.0.1:'+lines[0]+'/json/list',{signal:AbortSignal.timeout(3000)})).json();const target=targets.find(x=>x.type==='page');assert.ok(target?.webSocketDebuggerUrl);
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((yes,no)=>{ws.addEventListener('open',yes,{once:true});ws.addEventListener('error',no,{once:true});});
 ws.addEventListener('message',event=>{const m=JSON.parse(String(event.data));if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);record('cdp-reply',{id:m.id,error:m.error??null});m.error?p.no(Error(JSON.stringify(m.error))):p.yes(m.result);}}else events.push(m);});
 call=(method,params={},sessionId)=>new Promise((yes,no)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);no(Error('CDP timeout '+method));},method==='Page.navigate'?60000:30000);pending.set(id,{yes,no,timer});record('cdp-send',{id,method});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
 closeBrowser=async()=>{
  if(ownedChild.exitCode!==null)return;
  const start=Date.now();await call('Browser.close').catch(error=>record('close-command-error',String(error)));
  let timer;try{await Promise.race([ownedExit,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('Owned browser did not exit within 10s')),10000);})]);}
  finally{clearTimeout(timer);record('owned-close-duration',{milliseconds:Date.now()-start,exitCode:ownedChild.exitCode});}
 };
 // Direct isolated page endpoint.
 await call('Network.enable',{},sessionId);await call('Network.setBlockedURLs',{urls:['https://*']},sessionId);
 await call('Runtime.enable',{},sessionId);await call('Page.enable',{},sessionId);await call('Accessibility.enable',{},sessionId);
 evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
 };await connectBrowser();
 const results=[];
 for(const locale of ['fr','ar'])for(const width of [320,1440]){
  events.length=0;await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width===320},sessionId);
  const url='http://127.0.0.1:'+port+'/index.html?locale='+locale;
  await fetch('http://127.0.0.1:'+port+'/__journal_fixture',{method:'POST',body:JSON.stringify({action:'reset'})});
  console.log('PRIVATE_JOURNAL_BROWSER_VIEW '+locale+' '+width);await call('Page.navigate',{url},sessionId);const until=Date.now()+30000;let ready=false;while(Date.now()<until){ready=await evaluate('!!document.querySelector("#rental-workflow") && document.body?.textContent?.includes('+JSON.stringify(locale==='fr'?'Aucun modèle associé':'لا يوجد نموذج')+')');if(ready)break;await new Promise(r=>setTimeout(r,100));}assert.ok(ready,'Synthetic UI failed to load');
  await evaluate('document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,100)))');
  const recoveryUntil=Date.now()+10000;while(Date.now()<recoveryUntil&&!await evaluate('!![...document.querySelectorAll("section button")].find(b=>b.textContent.includes("Reprendre la commande originale")||b.textContent.includes("استئناف الأمر الأصلي"))'))await new Promise(r=>setTimeout(r,50));
  assert.equal(fixtureExecutions,0,'Discovery must not execute');
  const resume=await evaluate('(()=>{const b=[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Reprendre la commande originale")||b.textContent.includes("استئناف الأمر الأصلي"));if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');assert.ok(resume,'Recovery action missing');
  await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...resume},sessionId);await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...resume},sessionId);
  const finishedUntil=Date.now()+10000;while(Date.now()<finishedUntil&&fixtureExecutions!==1)await new Promise(r=>setTimeout(r,50));assert.equal(fixtureExecutions,1,'Exactly one simulated execution');
  await call('Page.reload',{},sessionId);const reloadUntil=Date.now()+10000;let reloaded=false;while(Date.now()<reloadUntil){reloaded=await evaluate('document.body?.textContent?.includes("Exécution confirmée")||document.body?.textContent?.includes("تم تأكيد التنفيذ")');if(reloaded)break;await new Promise(r=>setTimeout(r,50));}assert.ok(reloaded,'Committed result rediscovered after page memory loss');assert.equal(fixtureExecutions,1);

  const composition=await evaluate(`({primary:document.body?.textContent?.includes(${JSON.stringify('Conducteur principal synthétique')})||document.body?.textContent?.includes(${JSON.stringify('سائق تجريبي رئيسي')}),secondary:document.body?.textContent?.includes(${JSON.stringify('Conducteur secondaire synthétique')})||document.body?.textContent?.includes(${JSON.stringify('سائق تجريبي ثان')}),vehicle:document.body?.textContent?.includes('E4-SYNTH'),days:[...document.querySelectorAll('#rental-summary dd')].some(e=>e.textContent==='2'),finance:document.querySelector('input[name=pickup]')?.value==='Synthetic pickup'&&document.querySelector('input[name=returnLocation]')?.value==='Synthetic return'&&document.querySelector('input[name=pickup]')?.closest('section')?.querySelectorAll('ol > li').length===2,confirmationGuarded:document.querySelector('#rental-workflow + section button')?.disabled===true})`);
  if(!Object.values(composition).every(Boolean))record('composition-dom',await evaluate(`({inputs:[...document.querySelectorAll('input')].map(e=>({name:e.name,value:e.value})),ledger:document.querySelectorAll('ol li').length,text:document.body.textContent})`));
  assert.ok(Object.values(composition).every(Boolean),'Composed fixture readback '+JSON.stringify(composition));
  if(amendmentMode){
   const untilAmendment=Date.now()+10000;while(Date.now()<untilAmendment&&!await evaluate('document.body.textContent.includes("AV-SYNTHETIC-1")'))await new Promise(r=>setTimeout(r,50));
   assert.equal(await evaluate('window.amendmentExecutions'),0,'No automatic amendment application');
   const before=await evaluate('(()=>{const s=[...document.querySelectorAll("section")].find(e=>e.getAttribute("aria-label")==="Avenants contractuels"||e.getAttribute("aria-label")==="الملاحق التعاقدية");const b=s&&[...s.querySelectorAll("button")].find(e=>e.textContent==="Appliquer l’avenant"||e.textContent==="تطبيق الملحق");if(!b)return null;b.scrollIntoView({block:"center"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,text:s.textContent};})()');
   assert.ok(before&&before.text.includes('1050.00')&&before.text.includes('350.00'),'Authoritative proposed amount and difference displayed');
   await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x:before.x,y:before.y},sessionId);await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:before.x,y:before.y},sessionId);
   const appliedUntil=Date.now()+10000;while(Date.now()<appliedUntil&&!await evaluate('document.body.textContent.includes("Avenant appliqué")||document.body.textContent.includes("تم تطبيق الملحق")'))await new Promise(r=>setTimeout(r,50));
   assert.equal(await evaluate('window.amendmentExecutions'),1);assert.ok(await evaluate('document.body.textContent.includes("Avenant appliqué")||document.body.textContent.includes("تم تطبيق الملحق")'));
  }
  const layout=await evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth,dir:document.documentElement.dir,unnamed:[...document.querySelectorAll("input,select,textarea")].filter(e=>e.getClientRects().length&&!e.closest("label")&&!document.querySelector(`label[for="${e.id}"]`)&&!e.getAttribute("aria-label")).length})');
  assert.equal(layout.dir,locale==='ar'?'rtl':'ltr');assert.ok(layout.scroll<=layout.width+1,'Horizontal overflow '+JSON.stringify(layout));assert.equal(layout.unnamed,0);
  const ax=await call('Accessibility.getFullAXTree',{},sessionId);assert.equal(ax.nodes.filter(n=>!n.ignored&&n.role?.value==='button'&&!n.name?.value).length,0,'Unnamed accessible button');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9},sessionId);await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9},sessionId);assert.notEqual(await evaluate('document.activeElement.tagName'),'BODY');
  const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},sessionId);writeFileSync(join(home,locale+'-'+width+'.png'),Buffer.from(shot.data,'base64'));
  const errors=events.filter(m=>m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type));assert.equal(errors.length,0,'Browser runtime errors');results.push({locale,width,overflow:false,namedControls:true,keyboardFocus:true,composition});
 }
 // Preserve a prepared server-side fixture across complete browser shutdown.
 await fetch('http://127.0.0.1:'+port+'/__journal_fixture',{method:'POST',body:JSON.stringify({action:'reset'})});
 await closeBrowser();ws.close();const previous=child;assert.notEqual(previous.exitCode,null,'Owned browser failed to close');
 await connectBrowser('-fresh-recovery');const recoveryDeadline=Date.now()+15000;let discovered=false;while(Date.now()<recoveryDeadline){discovered=await evaluate('document.body?.textContent?.includes("Préparée, résultat à vérifier")');if(discovered)break;await new Promise(r=>setTimeout(r,50));}assert.ok(discovered,'Fresh browser did not discover server-side original command');assert.equal(fixtureExecutions,0);
 record('complete-browser-closure-recovery',{newProcess:child.pid!==previous.pid,newProfile:true,serverDiscovery:true,automaticExecutions:fixtureExecutions});
 assert.deepEqual(sourceHashes(),testedSources,'Source changed during browser qualification');
 writeFileSync(join(home,'result.json'),JSON.stringify({status:'PRIVATE_JOURNAL_BROWSER_SYNTHETIC_PASSED',amendmentMode,views:results,realReact:true,simulatedHTTP:true,managedAcceptance:false,sourceManifestSha256:manifestSha256},null,2));console.log('PRIVATE_JOURNAL_BROWSER_SYNTHETIC_PASSED views=4 realReact=true simulatedHTTP=true amendments='+amendmentMode+' artifacts='+home.replace(root+'\\',''));
}catch(error){writeFileSync(join(home,'error.json'),JSON.stringify({error:String(error),runtime:events.filter(m=>m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled').map(m=>m.params)},null,2));throw error;
}finally{let closeError;try{if(closeBrowser)await closeBrowser();}catch(error){closeError=error;record('close-failure',String(error));}if(ws)ws.close();for(const p of pending.values()){clearTimeout(p.timer);p.no(Error('Browser test closed'));}if(child&&!child.killed&&child.exitCode===null)child.kill();record('cleanup',{browserExit:child?.exitCode,browserKilled:child?.killed});if(server){server.httpServer?.closeAllConnections();await server.close();}if(closeError)throw closeError;}
