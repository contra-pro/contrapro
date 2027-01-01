// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { RentalInspectionPanel } from "./inspection-workspace";
import { inspectionCopy } from "./inspection-copy";
import { rentalMessages } from "./messages";
import type { RentalView } from "./data";
const id="93000000-0000-4000-8000-000000000001";
const rental:RentalView={id,agency_id:id,secondaryClientId:null,client_id:id,vehicle_id:id,version:2,state:"confirme",contract_number:"CTR-2026-0001",starts_at:"2026-12-08T09:00:00Z",ends_at:"2026-12-09T09:00:00Z",daily_rate_minor:"10000",deposit_minor:"10000",total_minor:"10000",billable_days:1,physicalUnavailable:false,overdueConflict:false};
let host:HTMLDivElement,root:Root;
beforeEach(()=>{vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);vi.stubGlobal("fetch",vi.fn(()=>{throw Error("No remote transport");}));HTMLDialogElement.prototype.showModal=function(){this.open=true;};HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new Event("close"));};host=document.createElement("div");document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
async function change(control:HTMLInputElement|HTMLSelectElement,value:string){await act(async()=>{Object.getOwnPropertyDescriptor(control.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype,"value")!.set!.call(control,value);control.dispatchEvent(new Event("input",{bubbles:true}));control.dispatchEvent(new Event("change",{bubbles:true}));});}
async function click(text:string){await act(async()=>{const button=[...host.querySelectorAll("button")].find(b=>b.textContent===text);expect(button).toBeDefined();button!.click();});}
const history={items:[],vehicle:{version:1,mileage:10000,state:"active",rentalStatus:"available"},legacyDepartureMissing:false,physicallyOut:false};
it.each(["fr","ar"] as const)("collects, reviews and submits exactly once in %s; conflict is explicit and focusable",async locale=>{
  const copy=inspectionCopy(locale),send=vi.fn(async(_locale,body:object)=>{if((body as {action:string}).action==="inspections")return history;throw Error("conflict");});
  await act(async()=>root.render(<RentalInspectionPanel locale={locale} rental={rental} send={send} onSaved={()=>{}}/>));
  await act(async()=>host.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  expect(send).toHaveBeenCalledTimes(1);expect(host.textContent).toContain(copy.errors["inspection-required"]);
  await act(async()=>{host.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")[4]!.click();});
  const selects=host.querySelectorAll("select");for(const[index,value]of ["good","good","no"].entries())await change(selects[index]!,value);
  await act(async()=>host.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click());
  await act(async()=>host.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  expect(host.textContent).toContain(copy.summary);expect(send).toHaveBeenCalledTimes(1);
  await click(copy.confirm);const dialog=host.querySelector("dialog[open]");expect(dialog).not.toBeNull();
  await act(async()=>[...dialog!.querySelectorAll("button")].find(b=>b.textContent===copy.confirm)!.click());
  expect(send.mock.calls.filter(([,b])=>(b as {action:string}).action==="inspect")).toHaveLength(1);
  expect(host.textContent).toContain(rentalMessages(locale).conflict);expect(document.activeElement?.getAttribute("role")).toBe("status");
  expect(host.querySelector(`[dir=${locale==="ar"?"rtl":"ltr"}]`)).not.toBeNull();expect(fetch).not.toHaveBeenCalled();
  for(const control of host.querySelectorAll<HTMLInputElement|HTMLSelectElement>("input,select"))expect(control.closest("label")||host.querySelector(`label[for='${control.id}']`)).not.toBeNull();
});
it("requires acknowledgement and notes for a historical return without a departure",async()=>{
  const send=vi.fn(async()=>({...history,legacyDepartureMissing:true}));
  await act(async()=>root.render(<RentalInspectionPanel locale="fr" rental={{...rental,state:"en_cours"}} send={send} onSaved={()=>{}}/>));
  expect(host.textContent).toContain(inspectionCopy("fr").legacy);expect(host.textContent).toContain(inspectionCopy("fr").financial);
  expect(send).toHaveBeenCalledTimes(1);
});
it.each(["fr","ar"] as const)("blocks departure when vehicle is out but keeps return available %s",async locale=>{
  const send=vi.fn(async()=>({...history,physicallyOut:true}));
  const view=(state:RentalView["state"])=><RentalInspectionPanel key={state} locale={locale} rental={{...rental,state}} send={send} onSaved={()=>{}}/>;
  await act(async()=>root.render(view("confirme")));
  expect(host.querySelector("form")).toBeNull();
  expect(host.querySelector('[role="alert"]')?.textContent).toContain(inspectionCopy(locale).errors["vehicle-operationally-unavailable"]);
  await act(async()=>root.render(view("en_cours")));
  expect(host.querySelector("form")).not.toBeNull();
});

it.each(["fr","ar"] as const)("compares fuel with recorded departure only in %s",async locale=>{
  const payload={mileage:10000,fuelLevel:4,exterior:"good",interior:"good",damagePresent:false,damage:"",notes:"",occurredAt:rental.starts_at,roadworthy:true,legacyAcknowledged:false};
  const send=vi.fn(async()=>({...history,physicallyOut:true,items:[{stage:"departure",actorMembershipId:id,recordedAt:rental.starts_at,rentalVersion:2,legacyDepartureMissing:false,payload}]}));
  await act(async()=>root.render(<RentalInspectionPanel locale={locale} rental={{...rental,state:"en_cours"}} send={send} onSaved={()=>{}}/>));
  const warning=locale==="fr"?"Niveau de carburant en baisse":"انخفض مستوى الوقود";
  expect(host.textContent).not.toContain(warning);
  const choices=host.querySelectorAll<HTMLButtonElement>("button[aria-pressed]");
  expect(choices.length).toBe(5);
  expect(host.querySelector('button[aria-pressed="true"]')).toBeNull();
  await act(async()=>{choices[0]!.click();});
  expect(choices[0]!.getAttribute("aria-pressed")).toBe("true");
  await act(async()=>{choices[1]!.click();});
  expect(choices[0]!.getAttribute("aria-pressed")).toBe("false");
  expect(choices[1]!.getAttribute("aria-pressed")).toBe("true");
  expect(host.textContent).toContain(warning);
  expect(host.textContent).toContain("1/4");
  expect(host.textContent).not.toContain(id);
  expect(host.textContent).not.toContain("UTC");
  await act(async()=>{choices[4]!.click();});
  expect(choices[4]!.getAttribute("aria-pressed")).toBe("true");
  expect(host.textContent).not.toContain(warning);
  expect(send).toHaveBeenCalledTimes(1);
});

it.each(["fr","ar"] as const)("shows saved departure without opening return in %s",async locale=>{
  const payload={mileage:10000,fuelLevel:0,exterior:"good",interior:"good",damagePresent:false,damage:"",notes:"",occurredAt:rental.starts_at,roadworthy:true,legacyAcknowledged:false};
  const send=vi.fn<(locale:unknown,body:object)=>Promise<unknown>>(async()=>({...history,physicallyOut:true,items:[{stage:"departure",actorMembershipId:id,recordedAt:rental.starts_at,rentalVersion:2,legacyDepartureMissing:false,payload}]}));
  await act(async()=>root.render(<RentalInspectionPanel receiptOnly locale={locale} rental={{...rental,state:"en_cours"}} send={send} onSaved={()=>{}}/>));
  expect(host.textContent).toContain("10000 km");
  expect(host.textContent).toContain("0/4");
  expect(host.querySelector("form")).toBeNull();
  expect(send).toHaveBeenCalledWith(locale,{action:"inspections",id:rental.id});
  expect(send).toHaveBeenCalledTimes(1);
});
