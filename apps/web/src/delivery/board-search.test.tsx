// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {deliveryCopy} from "./copy";
import {DeliveryDashboard} from "./workspace";
const send=vi.hoisted(()=>vi.fn());
vi.mock("./client",()=>({sendDelivery:send}));
it.each(["fr","ar"] as const)("searches visible rows locally and marks expiry in %s",async locale=>{
 const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy(locale);
 const base={purpose:"final-document",channel:"manual-whatsapp",state:"queued",manualStatus:"copied-link",expiresAt:"2020-01-01T00:00:00Z"};
 const items=[{...base,id:"a",contractNumber:"CTR-2026-0003",customerName:locale==="fr"?"Amélie Test":"سَلْمى"},
 {...base,id:"b",state:"cancelled",contractNumber:"CTR-2026-0004"}];
 send.mockReset().mockResolvedValue({items,total:2});
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 try{
   await act(async()=>root.render(<DeliveryDashboard locale={locale}/>));
   expect(host.textContent).toContain(c.states.cancelled);
   const input=host.querySelector("input")!;
   const search=async(value:string)=>{await act(async()=>{
     Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(input,value);
     input.dispatchEvent(new Event("input",{bubbles:true}));
   });};
   await search(locale==="fr"?"amelie":"سلمى");
   expect(host.querySelectorAll("li")).toHaveLength(1);
   expect(host.querySelector("li")?.textContent).toContain(locale==="fr"?"Expiré":"منتهي الصلاحية");
   expect(host.querySelector("li")?.textContent).not.toContain(c.manual["copied-link"]);
   await search("ctr-2026-0004");
   expect(host.querySelectorAll("li")).toHaveLength(1);
   expect(host.querySelector("li")?.textContent).toContain(c.states.cancelled);
   await search("");
   expect(host.querySelectorAll("li")).toHaveLength(2);
   expect(send).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
