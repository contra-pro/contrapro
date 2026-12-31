// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {RentalListScreen} from "./workspace";
import {rentalMessages} from "./messages";

it.each(["fr","ar"] as const)("filters the displayed page and clears locally in %s",async locale=>{
 const host=document.createElement("div"),root=createRoot(host);
 const send=vi.fn(async()=>({total:1,items:[{id:"30000000-0000-4000-8000-000000000001",contract_number:"CTR-TEST",state:"termine",
   starts_at:"2026-12-01T09:00:00Z",ends_at:"2026-12-02T09:00:00Z",info:{customer:"Example",payment:"paid",amount:"10000"}}]}));
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 try{
  await act(async()=>{root.render(<RentalListScreen locale={locale} send={send}/>);});
  expect(host.querySelector('[data-payment="paid"]')).not.toBeNull();
  expect(host.textContent).not.toContain(rentalMessages(locale).next);
  const search=host.querySelector<HTMLInputElement>('input[type="search"]')!;
  await act(async()=>{
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(search,"unknown");
   search.dispatchEvent(new Event("input",{bubbles:true}));
  });
  expect(host.querySelector("table")).toBeNull();
  await act(async()=>{host.querySelector<HTMLButtonElement>('[role="status"] button')!.click();});
  expect(search.value).toBe("");
  expect(host.textContent).toContain("CTR-TEST");
  expect(send).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
