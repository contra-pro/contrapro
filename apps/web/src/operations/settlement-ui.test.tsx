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
