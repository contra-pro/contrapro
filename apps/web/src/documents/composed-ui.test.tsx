// @vitest-environment jsdom
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach,expect,it,vi} from 'vitest';
import {DraftPreview} from './draft-workspace';
import {config} from './fixtures';
import {renderToStaticMarkup} from 'react-dom/server';
import {AgencySigning} from '../signing/workspace';
import {RentalDocuments} from './workspace';
import type {Artifact} from './model';
import {RentalOperationsPanel} from '../operations/rental';
import type {RentalOperations} from '../operations/model';
const {send}=vi.hoisted(()=>({send:vi.fn()}));vi.mock('./client',async original=>({...await original<typeof import('./client')>(),sendDocument:send}));
afterEach(()=>{vi.clearAllMocks();vi.unstubAllGlobals();});
it.each(['fr','ar'] as const)('allows the documented no-template mode only after authoritative readback in %s',async locale=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);send.mockImplementation(async(_l,action)=>action==='list'?[]:null);
 const onReady=vi.fn(),check=vi.fn(async()=>({rentalVersion:1,document:{mode:'none',ready:true,reason:'no-template',templateVersionId:null,templateArchived:false,previewRequestId:null},primaryLabel:'Synthetic',secondaryLabel:null,vehicleLabel:'Synthetic',vehicleStatus:'available',vehicleActive:true,completedSignatures:0,pendingSignatures:0} as const));
 const host=document.createElement('div'),root=createRoot(host);try{
  await act(async()=>root.render(<DraftPreview locale={locale} rentalId="96000000-0000-4000-8000-000000000001" onReady={onReady} checkConfirmation={check}/>));
  expect(check).toHaveBeenCalledTimes(1);expect(onReady).toHaveBeenLastCalledWith(true);expect(host.textContent).toContain(locale==='ar'?'لا يوجد نموذج':'Aucun modèle associé');
 }finally{await act(async()=>root.unmount());}
});
it('blocks a second configuration after an uncertain save until an explicit authoritative reload',async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);const id='96000000-0000-4000-8000-000000000002',onReady=vi.fn();let recorded=false,attempt:Record<string,unknown>|null=null;
  send.mockImplementation(async(_locale,action,input)=>{if(action==='list')return [{id,name:'Synthetic',archived:false,versions:[{id,revision:1,config}]}];if(action==='draft-input')return recorded&&attempt?{...attempt,revision:Number(attempt.expectedRevision)+1}:{templateVersionId:id,custom:{},issueDate:'2026-12-09',revision:1};if(action==='draft-configure'){attempt=input;throw Error('unavailable');}return null;});
 const check=async()=>({rentalVersion:1,document:{mode:'preview',ready:false,reason:'preview-required',templateVersionId:id,templateArchived:false,previewRequestId:null},primaryLabel:'Synthetic',secondaryLabel:null,vehicleLabel:'Synthetic',vehicleStatus:'available',vehicleActive:true,completedSignatures:null,pendingSignatures:null} as const);
 const host=document.createElement('div'),root=createRoot(host);try{
  await act(async()=>root.render(<DraftPreview locale="fr" rentalId={id} onReady={onReady} checkConfirmation={check}/>));
  const generate=()=>[...host.querySelectorAll('button')].find(x=>x.textContent==='Enregistrer et régénérer l’aperçu')!;
  await act(async()=>generate().click());await act(async()=>generate().click());expect(send.mock.calls.filter(x=>x[1]==='draft-configure')).toHaveLength(1);expect(generate().matches(':disabled')).toBe(true);expect(onReady).toHaveBeenLastCalledWith(false);
   await act(async()=>[...host.querySelectorAll('button')].find(x=>x.textContent==='Actualiser l’état')!.click());expect(generate().matches(':disabled')).toBe(true);
   recorded=true;await act(async()=>[...host.querySelectorAll('button')].find(x=>x.textContent==='Actualiser l’état')!.click());expect(generate().matches(':disabled')).toBe(false);expect(send.mock.calls.filter(x=>x[1]==='draft-configure')).toHaveLength(1);
 }finally{await act(async()=>root.unmount());}
});
it('never authorizes confirmation when the authoritative readiness read fails',async()=>{
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);send.mockImplementation(async(_l,action)=>action==='list'?[]:null);const onReady=vi.fn(),check=async()=>{throw Error('unavailable');},host=document.createElement('div'),root=createRoot(host);
 try{await act(async()=>root.render(<DraftPreview locale="ar" rentalId="96000000-0000-4000-8000-000000000003" onReady={onReady} checkConfirmation={check}/>));expect(onReady).not.toHaveBeenCalledWith(true);expect(host.querySelector('[role="alert"]')).not.toBeNull();}finally{await act(async()=>root.unmount());}
});
it('never proposes an old issued version for a new signature after an extension',()=>{
 const artifacts=[{id:'old',status:'issued',rentalVersion:2,createdAt:'2026-12-09T00:00:00.000001Z'},{id:'current',status:'issued',rentalVersion:3,createdAt:'2026-12-09T00:00:00.000002Z'}] as Artifact[];
 const html=renderToStaticMarkup(<AgencySigning locale="fr" rentalId="synthetic" artifacts={artifacts} rentalVersion={3}/>);expect(html).not.toContain('value="old"');expect(html).toContain('value="current"');
});
it('keeps cancelled rental history consultable without offering new document issuance',()=>{
 const html=renderToStaticMarkup(<RentalDocuments locale="fr" rentalId="synthetic" rentalVersion={3} canGenerate={false}/>);expect(html).toContain('<fieldset disabled=""');expect(html).toContain('Historique des documents');
});
it('does not propose positive rental or deposit collection after cancellation',()=>{
 const initial:RentalOperations={revision:1,locations:null,signerId:null,eligibleSigners:[],payments:[],totalMinor:'70000',depositPlannedMinor:'100000',paidMinor:'0',remainingMinor:'70000',depositHeldMinor:'0',status:'unpaid',canPay:true,state:'annule'};
 const html=renderToStaticMarkup(<RentalOperationsPanel locale="fr" rentalId="synthetic" initial={initial}/>);for(const kind of ['advance','payment','deposit-in'])expect(html).not.toContain(`<option value="${kind}">`);expect(html).toContain('<option value="deposit-out">');
});

it("reloads history after issuance before offering the new PDF for signing without reissuing",async()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 vi.stubGlobal("fetch",vi.fn(async()=>({ok:true,json:async()=>({ok:true,value:[]})})));
 const id="96000000-0000-4000-8000-000000000002";
 const old={id:"old",status:"issued",rentalVersion:3,createdAt:"2026-12-09T00:00:00.000001Z"};
 const current={...old,id:"current",createdAt:"2026-12-09T00:00:00.000002Z"};
 let reads=0;
 send.mockImplementation(async(_locale,action)=>{
   if(action==="list")return [{id,name:"Synthetic",archived:false,versions:[{id,revision:1,config}]}];
   if(action==="history"){
     if(++reads===2)throw Error("unavailable");
     return reads===1?[old]:[current,old];
   }
   return action==="generate"?current:null;
 });
 const host=document.createElement("div"),root=createRoot(host);
 try{
   await act(async()=>root.render(<RentalDocuments locale="fr" rentalId="synthetic" rentalVersion={3} signingEnabled/>));
   const generation=host.querySelector("fieldset")!;
   expect(host.querySelector('option[value="old"]')).toBeTruthy();
   await act(async()=>generation.querySelectorAll("button")[1]!.click());
   expect(generation.disabled).toBe(true);
   expect(host.querySelector('option[value="old"]')?.closest("fieldset")?.disabled).toBe(true);
   await act(async()=>host.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
   expect(host.querySelector('option[value="current"]')?.closest("fieldset")?.disabled).toBe(false);
   expect(host.querySelector('option[value="old"]')).toBeNull();
   expect(send.mock.calls.filter(call=>call[1]==="generate")).toHaveLength(1);
   expect(reads).toBe(3);
 }finally{await act(async()=>root.unmount());}
});

it.each(["fr","ar"] as const)("keeps a signed PDF accessible after departure without promoting an earlier revision in %s",async locale=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 const artifact={id:"issued",rentalId:"local",rentalVersion:2,status:"issued",createdAt:"2026-12-28T02:48:00Z"};
 send.mockImplementation(async(_locale,action)=>action==="history"?[artifact]:action==="list"?[]:null);
 vi.stubGlobal("fetch",vi.fn(async()=>Response.json({ok:true,value:[{id:"one",artifactId:"issued",state:"completed",rentalId:"local",version:1}]})));
 const host=document.createElement("div"),root=createRoot(host),done=vi.fn();
 try{
   await act(async()=>root.render(<RentalDocuments afterDeparture rentalId="local" rentalVersion={3} locale={locale} signingEnabled onDone={done}/>));
   const history=host.querySelector("details:has(ul)") as HTMLDetailsElement;
   expect(history.open).toBe(false);
   expect(history.querySelector('[data-guide="next"]')).toBeNull();
   const article=host.querySelector("article")!;
   expect(article.textContent).toContain(locale==="ar"?"عرض العقد الموقّع":"Voir le PDF signé");
   expect(article.compareDocumentPosition(history)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
   expect(done).not.toHaveBeenCalledWith("local:3");
   expect(send.mock.calls.some(call=>call[1]==="generate")).toBe(false);
 }finally{await act(async()=>root.unmount());}
});
