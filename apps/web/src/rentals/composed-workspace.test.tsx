// @vitest-environment jsdom
import {act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {RentalDetailScreen} from './workspace';
import {rentalMessages} from './messages';
import {workflowCopy} from './workflow';
const id='98000000-0000-4000-8000-000000000001',client='98000000-0000-4000-8000-000000000002';
const rental={id,agency_id:client,secondaryClientId:null,client_id:client,vehicle_id:id,version:1,state:'brouillon',contract_number:null,starts_at:'2026-12-01T09:00:00Z',ends_at:'2026-12-02T21:00:00Z',daily_rate_minor:'35000',deposit_minor:'100000',total_minor:'70000',billable_days:2,physicalUnavailable:false,overdueConflict:false};
let root:Root,host:HTMLDivElement;
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);host=document.createElement('div');document.body.append(host);root=createRoot(host);HTMLDialogElement.prototype.showModal=function(){this.open=true;};HTMLDialogElement.prototype.close=function(){this.open=false;};});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
const button=(label:string)=>[...host.querySelectorAll('button')].find(x=>x.textContent===label)!;
it.each(['fr','ar'] as const)('composes real detail, draft preview and no-model confirmation in %s with simulated HTTP',async locale=>{
 const calls:Record<string,unknown>[]=[],workflow={rentalVersion:1,document:{mode:'none',ready:true,reason:'no-template',templateVersionId:null,templateArchived:false,previewRequestId:null},primaryLabel:'Synthetic principal',secondaryLabel:null,vehicleLabel:'Synthetic vehicle',vehicleStatus:'available',vehicleActive:true,completedSignatures:null,pendingSignatures:null};
 vi.stubGlobal('fetch',vi.fn(async(url,init?:RequestInit)=>{const b=JSON.parse(String(init?.body));calls.push(b);
  if(String(url).endsWith('document-action'))return Response.json({ok:true,value:b.action==='list'?[]:null});
  if(b.action==='detail')return Response.json({ok:true,value:rental});if(b.action==='workflow')return Response.json({ok:true,value:workflow});if(b.action==='choices')return Response.json({ok:true,value:{items:[],total:0}});
  if(b.action==='confirm')return Response.json({ok:false,code:'document-template-unavailable'},{status:422});throw Error('Unexpected request');
 }));
 await act(async()=>root.render(<RentalDetailScreen locale={locale} id={id} workflowEnabled documentsEnabled a2Enabled/>));
 expect(host.querySelectorAll("#rental-documents")).toHaveLength(1);
 expect(host.querySelector("#rental-documents")?.textContent).toContain(workflowCopy(locale).noTemplate);
 expect(host.querySelector('a[href="#rental-sheets"]')).toBeNull();
 expect(host.querySelector('a[href="#rental-finance"]')).toBeNull();
 expect(host.textContent).toContain(workflowCopy(locale).noTemplate);expect(host.textContent).toContain('Synthetic principal');expect(host.textContent).not.toContain(locale==='fr'?'seront raccordés':'سيتم ربط');
 await act(async()=>host.querySelector<HTMLInputElement>('#rental-workflow + section input[type="checkbox"]')!.click());expect(button(rentalMessages(locale).confirm).disabled).toBe(false);
 await act(async()=>button(rentalMessages(locale).confirm).click());await act(async()=>button(locale==='ar'?'تأكيد العملية':'Confirmer l’opération').click());
 expect(host.textContent).toContain(workflowCopy(locale).errors['document-template-unavailable']);expect(host.textContent).not.toContain(rentalMessages(locale).uncertain);
 expect(calls.filter(x=>x.action==='confirm')).toHaveLength(1);expect(host.querySelector(`[dir="${locale==='ar'?'rtl':'ltr'}"]`)).not.toBeNull();
});
it('fails closed after a workflow read error without pretending the contract is unsigned',async()=>{
 vi.stubGlobal('fetch',vi.fn(async(_url,init?:RequestInit)=>{const b=JSON.parse(String(init?.body));return b.action==='detail'?Response.json({ok:true,value:rental}):b.action==='choices'?Response.json({ok:true,value:{items:[],total:0}}):Response.json({ok:false,code:'unavailable'},{status:503});}));
 await act(async()=>root.render(<RentalDetailScreen locale="fr" id={id} workflowEnabled/>));
 expect(button(rentalMessages('fr').confirm).disabled).toBe(true);expect(host.textContent).toContain(workflowCopy('fr').unknown);expect(host.textContent).not.toContain('Non signé ·');
});
it.each(['maintenance','unavailable','unknown'])('does not offer confirmation for a known %s vehicle',async status=>{
 const send=vi.fn(async(_locale:unknown,body:object)=>{const b=body as {action:string};return b.action==='detail'?rental:b.action==='choices'?{items:[],total:0}:{rentalVersion:1,document:{mode:'none',ready:true,reason:'no-template',templateVersionId:null,templateArchived:false,previewRequestId:null},primaryLabel:'Synthetic',secondaryLabel:null,vehicleLabel:'Synthetic',vehicleStatus:status,vehicleActive:true,completedSignatures:null,pendingSignatures:null};});
 await act(async()=>root.render(<RentalDetailScreen locale="fr" id={id} workflowEnabled send={send}/>));
 await act(async()=>host.querySelector<HTMLInputElement>('#rental-workflow + section input[type="checkbox"]')!.click());
 expect(button(rentalMessages('fr').confirm).disabled).toBe(true);
});
