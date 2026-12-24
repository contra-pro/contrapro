// @vitest-environment jsdom
import {act} from "react";
import {createRoot,type Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {useOperations} from "./client";
import type {RentalOperations} from "./model";
import {RentalOperationsPanel} from './rental';
import {operationsCopy} from './copy';
const id="94000000-0000-4000-8000-000000000001";
const payment={kind:"advance",amountMinor:"3000",method:"cash",date:"2026-12-09",reference:"Synthetic",reason:"",reverses:null};
const initial:RentalOperations={revision:0,locations:null,signerId:null,payments:[],paidMinor:"0",remainingMinor:"70000",depositHeldMinor:"0",status:"unpaid",canPay:true,state:"confirme",eligibleSigners:[]};
let host:HTMLDivElement,root:Root;
beforeEach(()=>{vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);host=document.createElement("div");document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
async function click(text:string){await act(async()=>{const button=[...host.querySelectorAll("button")].find(x=>x.textContent===text);expect(button).toBeDefined();button!.click();});}
function Panel(){const op=useOperations<RentalOperations>("fr","rental",{rentalId:id},initial);return <>{op.feedback}<button disabled={op.locked} onClick={()=>void op.perform("payment",{rentalId:id,revision:op.data!.revision,payment})}>Record</button><button disabled={op.busy} onClick={op.refresh}>Refresh</button></>;}
it("keeps a pending payment locked across a balance refresh and reads the original command",async()=>{
 const calls:{action:string;input:unknown}[]=[];
 vi.stubGlobal("fetch",vi.fn(async(_url,init?:RequestInit)=>{
  const b=JSON.parse(String(init?.body));calls.push(b);
  if(b.action==="payment")return Response.json({ok:false,code:"command-pending"},{status:409});
  return Response.json({ok:true,value:b.action==="rental"?{...initial,totalMinor:"70000"}:{status:"pending"}});
 }));
 await act(async()=>root.render(<Panel/>));await click("Record");await click("Refresh");await click("Record");
 await click("Vérifier la commande");
 expect(calls.filter(c=>c.action==="payment")).toHaveLength(1);
 expect(calls.at(-1)).toMatchObject({action:"rental-command-result",input:{command:"payment",input:calls[0]!.input}});
});
it("reconciles a committed payment with a read-only receipt lookup after a lost response",async()=>{
  let command:Record<string,unknown>={};const calls:Record<string,unknown>[]=[];
  vi.stubGlobal("fetch",vi.fn(async(_url,init?:RequestInit)=>{const b=JSON.parse(String(init?.body));calls.push(b);
    if(b.action==="payment"){command=b.input;throw Error("lost after commit");}
    if(b.action==="rental-command-result")return Response.json({ok:true,value:{status:"confirmed",result:{id,revision:1}}});
    return Response.json({ok:true,value:{...initial,totalMinor:"70000",revision:1,payments:[{...payment,id:command.requestId}],paidMinor:"3000",remainingMinor:"67000",status:"partial"}});
  }));
  await act(async()=>root.render(<Panel/>));await click("Record");await click("Vérifier la commande");
  expect(calls.filter(x=>x.action==="payment")).toHaveLength(1);expect(calls.find(x=>x.action==="rental-command-result")).toMatchObject({input:{command:"payment",input:command}});
  expect(host.textContent).toContain("Opération enregistrée");expect([...host.querySelectorAll("button")].find(x=>x.textContent==="Record")!.disabled).toBe(false);
});
it("keeps a confirmed write definite but blocks a second command when authoritative refresh fails",async()=>{
  vi.stubGlobal("fetch",vi.fn(async(_url,init?:RequestInit)=>JSON.parse(String(init?.body)).action==="payment"?Response.json({ok:true,value:{id,revision:1}}):Promise.reject(Error("read lost"))));
  await act(async()=>root.render(<Panel/>));await click("Record");
  expect(host.textContent).toContain("enregistrée");expect(host.textContent).not.toContain("Réessayer la même demande");
  expect([...host.querySelectorAll("button")].find(x=>x.textContent==="Record")!.disabled).toBe(true);
});
it("does not report success for a malformed payment receipt",async()=>{
  vi.stubGlobal("fetch",vi.fn(async()=>Response.json({ok:true,value:{id,revision:99}})));
  await act(async()=>root.render(<Panel/>));await click("Record");expect(host.textContent).not.toContain("Opération enregistrée");
  expect([...host.querySelectorAll("button")].find(x=>x.textContent==="Record")!.disabled).toBe(true);
});
it.each(['fr','ar'] as const)('shows distinct financial totals and ledger with localized labels in %s',async locale=>{
 const d={...initial,totalMinor:'70000',depositPlannedMinor:'100000',paidMinor:'3000',remainingMinor:'67000',depositHeldMinor:'100000',status:'partial',payments:[{...payment,id:'94000000-0000-4000-8000-000000000002'}]} as RentalOperations;
 await act(async()=>root.render(<RentalOperationsPanel locale={locale} rentalId={id} initial={d}/>));
 const copy=operationsCopy(locale),terms=[...host.querySelectorAll('dt')].map(x=>x.textContent);
 expect(terms).toEqual([copy.price,copy.paid,copy.remaining,copy.held,copy.plannedDeposit]);
 expect(host.querySelector('section')!.dir).toBe(locale==='ar'?'rtl':'ltr');expect(host.querySelector('ol')!.textContent).toContain(copy.advance);
 expect(host.querySelector('[role="status"]')!.getAttribute('aria-live')).toBe('polite');
});
it('receipt absence and manual refresh preserve the uncertain command without new writes',async()=>{
 const calls:Record<string,unknown>[]=[];
 vi.stubGlobal('fetch',vi.fn(async(_url,init?:RequestInit)=>{const b=JSON.parse(String(init?.body));calls.push(b);if(b.action==='payment')throw Error('Lost');if(b.action==='rental-command-result')return Response.json({ok:true,value:{status:'not-recorded'}});return Response.json({ok:true,value:{...initial,totalMinor:'70000'}});}));
 await act(async()=>root.render(<Panel/>));await click('Record');await click(operationsCopy('fr').reconcile);await click('Refresh');
 expect(calls.filter(x=>x.action==='payment')).toHaveLength(1);expect([...host.querySelectorAll('button')].find(x=>x.textContent==='Record')!.disabled).toBe(true);expect(host.textContent).toContain(operationsCopy('fr').unresolved);
});
