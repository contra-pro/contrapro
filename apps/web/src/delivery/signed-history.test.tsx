// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {DeliveryPanel} from "./workspace";
import {deliveryCopy} from "./copy";
const send=vi.hoisted(()=>vi.fn());
vi.mock("./client",()=>({sendDelivery:send}));
it.each(["fr","ar"] as const)("keeps active PDF controls visible and history read-only in %s",async locale=>{
  const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy(locale);
  const expiresAt=new Date(Date.now()+3600000).toISOString();
  const active={id:"live",purpose:"final-document",state:"queued",sessionId:"s",expiresAt,manualStatus:"copied-link",channel:"manual-whatsapp"};
  const history={jobs:[active,...["invitation","verification-code","final-document"].map((purpose,i)=>({...active,id:String(i),state:"cancelled",purpose}))],
    events:[],downloads:[{id:"old",expiresAt,revoked:true},{id:"live",expiresAt,revoked:false}]};
  send.mockReset().mockImplementation(async(_,action)=>action==="list"?history:{state:"completed",hasFinal:true});
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  try{
    await act(async()=>root.render(<DeliveryPanel locale={locale} sessionId="s"/>));
    const archive=Array.from(host.querySelectorAll("details")).find(d=>d.querySelector("li"))!;
    expect(archive.open).toBe(false);
    expect(archive.querySelectorAll("li")).toHaveLength(3);
    expect(archive.textContent).toContain(c.obsolete);
    expect(archive.querySelector("button")).toBeNull();
    for(const title of [c.prepare,c.revoke]){
      const button=Array.from(host.querySelectorAll("button")).find(b=>b.textContent===title)!;
      expect(button.closest("details")).toBeNull();
    }
    expect(host.querySelector("fieldset")?.closest("details")?.open).toBe(false);
    await act(async()=>{archive.querySelector("summary")!.click();});
    expect(archive.open).toBe(true);
    expect(send.mock.calls.map(call=>call[1])).toEqual(["list","context"]);
  }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
