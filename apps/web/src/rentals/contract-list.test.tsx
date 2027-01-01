// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {RentalListScreen,sendRental} from "./workspace";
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

it.each(["fr","ar"] as const)("combines status and payment locally and uses read-only action links %s",async locale=>{
 const host=document.createElement("div"),root=createRoot(host);
 const first={id:"30000000-0000-4000-8000-000000000001",contract_number:"CTR-1",state:"en_cours",starts_at:"2026-12-01T09:00:00Z",ends_at:"2026-12-02T09:00:00Z",info:{customer:"Example",payment:"paid",amount:"10000"}};
 const send=vi.fn(async()=>({total:24,items:[first,{...first,id:"30000000-0000-4000-8000-000000000002",contract_number:"CTR-2",state:"termine",info:{payment:"partial"}},{...first,id:"30000000-0000-4000-8000-000000000003",contract_number:"CTR-3",state:"en_cours",info:{}}]}));
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 try{
  await act(async()=>root.render(<RentalListScreen locale={locale} send={send}/>));
  const state=host.querySelector<HTMLButtonElement>('button[data-state-filter="en_cours"]')!;
  expect(state.textContent).toContain("2");
  expect(host.querySelector('button[data-state-filter="all"]')?.textContent).toContain("3");
  await act(async()=>state.click());
  expect(host.querySelectorAll("tbody tr")).toHaveLength(2);
  const payment=host.querySelector<HTMLSelectElement>("select[data-payment-filter]")!;
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value")!.set!.call(payment,"paid");payment.dispatchEvent(new Event("change",{bubbles:true}));});
  expect(host.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(host.querySelector(`a[href="/${locale}/app/rentals/${first.id}#actions"]`)).not.toBeNull();
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value")!.set!.call(payment,"unpaid");payment.dispatchEvent(new Event("change",{bubbles:true}));});
  expect(host.querySelector("table")).toBeNull();
  await act(async()=>host.querySelector<HTMLButtonElement>('[role="status"] button')!.click());
  expect(host.querySelectorAll("tbody tr")).toHaveLength(3);
  expect(host.querySelector('button[data-state-filter="all"]')?.getAttribute("aria-pressed")).toBe("true");
  expect(send).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
it("retries an unavailable list explicitly without reloading or sending a mutation",async ()=>{
 const host=document.createElement("div"),root=createRoot(host);
 const send=vi.fn<typeof sendRental>().mockRejectedValueOnce(Error("unavailable")).mockResolvedValueOnce({items:[],total:0});
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 try{
  await act(async()=>root.render(<RentalListScreen locale="fr" send={send}/>));
  expect(host.querySelector('[role="alert"]')).not.toBeNull();
  expect(send).toHaveBeenCalledTimes(1);
  await act(async()=>host.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls.every(call=>JSON.stringify(call[1])===JSON.stringify({action:"list",page:1}))).toBe(true);
  expect(host.textContent).toContain("Aucun contrat.");
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
