// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {RentalOperationsPanel} from "./rental";
import {money} from "../i18n/presentation";

it.each(["fr","ar"] as const)("uses the outstanding rent and never collects on navigation in %s",async locale=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const host=document.createElement("div"),root=createRoot(document.createElement("div")),open=vi.fn();
  const data={revision:1,locations:null,signerId:null,payments:[],paidMinor:"10000",remainingMinor:"30000",depositHeldMinor:"50000",status:"partial",canPay:true,state:"termine",eligibleSigners:[]};
  try {
    const render=(canPay:boolean,remainingMinor:string)=>root.render(<RentalOperationsPanel key={String(canPay)+remainingMinor} locale={locale} rentalId="sample" initial={{...data,canPay,remainingMinor}} settlementHost={host} openFinance={open}/>);
    await act(async()=>render(true,"30000"));
    const action=host.querySelector("button")!;
    expect(action.textContent).toContain(money(locale,"30000"));
    expect(action.textContent).not.toContain(money(locale,"50000"));
    await act(async()=>action.click());
    expect(open).toHaveBeenCalledTimes(1);
    await act(async()=>render(false,"30000"));
    expect(host.querySelector("button")?.textContent).not.toContain(money(locale,"30000"));
    await act(async()=>render(true,"0"));
    expect(host.textContent).toContain(money(locale,"50000"));
    expect(host.textContent).not.toContain(money(locale,"30000"));
  } finally {await act(async()=>root.unmount());vi.unstubAllGlobals();}
});

it.each(["fr","ar"] as const)("keeps the paid Atlas ledger and allows corrections without showing a new movement in %s",async locale=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const container=document.createElement("div"),root=createRoot(container);
  const payment={id:"p",kind:"payment" as const,amountMinor:"90000",method:"cash" as const,date:"2026-12-27",reference:"TEST-ATLAS",reason:"",reverses:null};
  const data={revision:1,locations:null,signerId:null,payments:[payment],paidMinor:"90000",remainingMinor:"0",depositHeldMinor:"0",status:"paid",canPay:true,state:"en_cours",eligibleSigners:[]};
  const render=(key:string,changes:Partial<typeof data> & {depositPlannedMinor?:string})=>root.render(
    <RentalOperationsPanel key={key} locale={locale} rentalId="sample" initial={{...data,...changes}}/>);
  const movement=()=>container.querySelector('select[name="kind"]');
  try {
    await act(async()=>render("atlas",{depositPlannedMinor:"0"}));
    expect(movement()).toBeNull();
    expect(container.textContent).toContain(locale==="fr"?"Aucune caution prévue":"لا يلزم دفع ضمان");
    expect(container.textContent).toContain("TEST-ATLAS");
    await act(async()=>container.querySelector<HTMLButtonElement>("ol li button")!.click());
    expect(container.querySelector<HTMLInputElement>('input[name="reason"]')?.required).toBe(true);
    await act(async()=>render("planned",{depositPlannedMinor:"200000"}));
    expect(movement()).not.toBeNull();
    await act(async()=>render("held",{depositPlannedMinor:"0",depositHeldMinor:"10000"}));
    expect(movement()).not.toBeNull();
    await act(async()=>render("unknown",{}));
    expect(movement()).not.toBeNull();
    await act(async()=>render("partial",{status:"partial",remainingMinor:"100",depositPlannedMinor:"0"}));
    expect(movement()).not.toBeNull();
    await act(async()=>render("closed",{state:"termine",depositPlannedMinor:"0"}));
    expect(movement()).toBeNull();
    expect(container.textContent).toContain(locale==="fr"?"Règlement clôturé":"تمت تسوية الحساب");
  } finally {await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
