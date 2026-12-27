// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {DeliveryPanel} from "./workspace";
import {deliveryCopy} from "./copy";

it.each(["fr","ar"] as const)("removes prepared WhatsApp text after signing in %s",async locale=>{
  const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy(locale);
  const job={id:"test",sessionId:"session",purpose:"invitation",channel:"manual-whatsapp",
    state:"manual",expiresAt:"2026-12-25T14:00:00Z",manualStatus:"not-shared"};
  let state="awaiting_client";
  const actions:string[]=[];
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  vi.stubGlobal("fetch",vi.fn(async(_url,init)=>{
    const {action}=JSON.parse(init.body);
    actions.push(action);
    const value=action==="context"?{state}:action==="list"?{jobs:[job],events:[],downloads:[]}:
      {job,message:"test-only",link:null,code:null,whatsappUrl:null};
    return Response.json({ok:true,value});
  }));
  const click=async(label:string)=>act(async()=>{
    Array.from(host.querySelectorAll("button")).find(b=>b.textContent===label)!.click();
  });
  try{
    await act(async()=>root.render(<DeliveryPanel locale={locale} sessionId="session"/>));
    await click(c.prepare);
    expect(host.querySelector("textarea")?.value).toBe("test-only");
    state="completed";
    await click(c.refresh);
    expect(host.querySelector("textarea")).toBeNull();
    expect(host.textContent).not.toContain("2026-12-25T");
    expect(actions).toEqual(["list","context","material","list","context"]);
  }finally{
    await act(async()=>root.unmount());
    vi.unstubAllGlobals();
  }
});
