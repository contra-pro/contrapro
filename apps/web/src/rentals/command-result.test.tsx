// @vitest-environment jsdom
import {act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {RentalCommandResult} from './command-result';
import {operationsCopy} from '../operations/copy';
import {RentalDetailScreen} from './workspace';
import {rentalMessages} from './messages';
import {casablancaWall} from './casablanca';
let host:HTMLDivElement,root:Root;
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
const command={action:'extend',id:'90000000-0000-4000-8000-000000000001',version:2,requestId:'90000000-0000-4000-8000-000000000002',end:'2026-12-15T00:00:00Z'};
const button=(label:string)=>[...host.querySelectorAll('button')].find(x=>x.textContent===label)!;
it.each(['fr','ar'] as const)('reconciles read-only then strictly replays the original command in %s',async locale=>{
 const saved=vi.fn(),send=vi.fn().mockResolvedValueOnce({status:'not-recorded'}).mockResolvedValueOnce({id:command.id,version:3});
 await act(async()=>root.render(<RentalCommandResult locale={locale} command={command} send={send} onConfirmed={saved}/>));
 await act(async()=>button(operationsCopy(locale).reconcile).click());expect(host.textContent).toContain(operationsCopy(locale).notRecorded);
 expect(send).toHaveBeenNthCalledWith(1,locale,{action:'reconcile',command});expect(saved).not.toHaveBeenCalled();
 await act(async()=>button(operationsCopy(locale).retry).click());expect(saved).toHaveBeenCalledTimes(1);expect(send).toHaveBeenNthCalledWith(2,locale,command);
});
it('blocks duplicate clicks while pending and rejects malformed confirmations',async()=>{
 let resolve!:(value:unknown)=>void;const send=vi.fn(()=>new Promise(yes=>{resolve=yes;})),saved=vi.fn();
 await act(async()=>root.render(<RentalCommandResult locale="fr" command={command} send={send} onConfirmed={saved}/>));
 await act(async()=>{button(operationsCopy('fr').reconcile).click();button(operationsCopy('fr').reconcile).click();});expect(send).toHaveBeenCalledTimes(1);
 await act(async()=>resolve({status:'confirmed',result:{id:command.id,version:2}}));expect(button(operationsCopy('fr').reconcile).disabled).toBe(false);expect(saved).not.toHaveBeenCalled();
});
it.each(['fr','ar'] as const)('reconciles an unknown fetch failure from the real extension form in %s without a second mutation',async locale=>{
 const copy=rentalMessages(locale),calls:Record<string,unknown>[]=[],rental={id:command.id,agency_id:command.requestId,secondaryClientId:null,client_id:command.requestId,vehicle_id:command.id,version:2,state:'en_cours',contract_number:'CTR-2026-0001',starts_at:'2026-12-01T09:00:00Z',ends_at:'2026-12-02T09:00:00Z',daily_rate_minor:'35000',deposit_minor:'100000',total_minor:'35000',billable_days:1,physicalUnavailable:false,overdueConflict:false};let confirmed=false;
 vi.stubGlobal('fetch',vi.fn(async(_url,init?:RequestInit)=>{
  const b=JSON.parse(String(init?.body));calls.push(b);if(b.action==='detail')return Response.json({ok:true,value:confirmed?{...rental,version:3,ends_at:command.end}:rental});
  if(b.action==='extend')throw TypeError('Failed to fetch');
  if(b.action==='reconcile'){confirmed=true;return Response.json({ok:true,value:{status:'confirmed',result:{id:command.id,version:3}}});}throw Error('Unexpected request');
 }));
 await act(async()=>root.render(<RentalDetailScreen locale={locale} id={command.id} commandsEnabled/>));
 await act(async()=>host.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click());
 await act(async()=>{const input=host.querySelector<HTMLInputElement>('input[type="datetime-local"]')!;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,casablancaWall(command.end));input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});
 await act(async()=>button(copy.extend).click());expect(host.textContent).toContain(copy.uncertain);expect(button(copy.extend).disabled).toBe(true);
 await act(async()=>button(operationsCopy(locale).reconcile).click());expect(host.textContent).toContain(copy.saved);expect(host.textContent).not.toContain(copy.uncertain);
 expect(calls.filter(x=>x.action==='extend')).toHaveLength(1);expect(calls.find(x=>x.action==='reconcile')).toEqual({action:'reconcile',command:calls.find(x=>x.action==='extend')});
});
