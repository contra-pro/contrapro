// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {DeliveryDashboard} from "./workspace";
const send=vi.hoisted(()=>vi.fn());
vi.mock("./client",()=>({sendDelivery:send}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
it("ignores an old refresh after changing delivery filter and omits absent rental links",async()=>{
 const div=document.createElement("div");document.body.append(div);const root=createRoot(div);
 const data={items:[{id:"test",sessionId:"session",purpose:"invitation",channel:"email",state:"queued",rentalId:"contract-test"}],total:1};
 let finish!:(v:unknown)=>void;
 send.mockResolvedValueOnce(data).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve})).mockResolvedValueOnce({items:[{id:"team",purpose:"team-invitation",channel:"email",state:"failed"}],total:1});
 try{
 await act(async()=>root.render(<DeliveryDashboard locale="fr"/>));
 expect(div.textContent).toContain("contract-test");
 await act(async()=>div.querySelector("button")!.click());
 expect(div.querySelector("a")).toBeNull();
 const select=div.querySelector("select")!;
 await act(async()=>{select.value="failed";select.dispatchEvent(new Event("change",{bubbles:true}));});
 await act(async()=>finish(data));
 expect(div.querySelectorAll("li")).toHaveLength(1);
 expect(div.querySelector("li a, li button")).toBeNull();
 expect(div.textContent).not.toContain("contract-test");
 }finally{await act(async()=>root.unmount());div.remove();}
});
