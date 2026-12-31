// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {HandoverGuide} from "./handover-guide";
import {RentalOperationsPanel} from "../operations/rental";
import {formatRentalMad} from "./form";

it.each(["fr","ar"] as const)("distinguishes unverified and signed versions without writing on navigation in %s",async locale=>{
 const host=document.createElement("div"),root=createRoot(host),navigate=vi.fn();
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 try{
  const show=async(signed:boolean,inspecting=false,unavailable=false)=>{await act(async()=>{root.render(<HandoverGuide locale={locale} planned="10:00" signed={signed} inspecting={inspecting} unavailable={unavailable} canReview navigate={navigate}/>);});};
  await show(false);
  expect(host.textContent).toContain(locale==="ar"?"التحقق من التوقيع":"Vérifier la signature");
  expect(host.textContent).not.toContain("Faire signer");
  await show(true);
  expect(host.querySelectorAll("button")).toHaveLength(1);
  host.querySelector("button")!.click();
  expect(navigate.mock.calls).toEqual([["actions"]]);
  await show(true,true);
  expect(host.textContent).toContain("10:00");
  expect(host.querySelector("button")).toBeNull();
  await show(true,false,true);
  expect(host.querySelector("button")).toBeNull();
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
it.each(["fr","ar"] as const)("separates received rent, outstanding rent and held deposit in %s",async locale=>{
 const view=document.createElement("div"),host=document.createElement("div"),root=createRoot(view),open=vi.fn();
 const data={revision:1,locations:null,signerId:null,payments:[],paidMinor:"10000",remainingMinor:"50000",depositHeldMinor:"30000",depositPlannedMinor:"100000",status:"partial",canPay:true,state:"confirme",eligibleSigners:[]};
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 try{
  await act(async()=>{root.render(<RentalOperationsPanel locale={locale} rentalId="sample" initial={data} balanceHost={host} openFinance={open}/>);});
  expect(Array.from(host.querySelectorAll("dd"),n=>n.textContent)).toEqual([10000n,50000n,30000n].map(n=>formatRentalMad(n)));
  expect(host.querySelector("form")).toBeNull();
  expect(view.querySelector("progress")?.value).toBe(16);
  expect(host.querySelector('[data-money="due"] dd')?.textContent).toBe(formatRentalMad(50000n));
  host.querySelector("button")!.click();
  expect(open).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
