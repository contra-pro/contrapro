// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {DeliveryPanel} from "./workspace";
import {deliveryCopy} from "./copy";

it.each(["fr","ar"] as const)("removes prepared WhatsApp text after signing in %s",async locale=>{
  const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy(locale);
  const job={id:"test",sessionId:"session",purpose:"invitation",channel:"manual-whatsapp",
    state:"manual",expiresAt:new Date(Date.now()+60000).toISOString(),manualStatus:"not-shared"};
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
    expect(host.textContent).not.toContain(job.expiresAt);
    expect(actions).toEqual(["list","context","material","list","context"]);
  }finally{
    await act(async()=>root.unmount());
    vi.unstubAllGlobals();
  }
});

it.each(["expiry","cancel","failure","switch"] as const)("clears a prepared manual link on %s",async mode=>{
  const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy("fr");
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const job={id:"j",sessionId:"s",purpose:"invitation",channel:"manual-whatsapp",
    state:"queued",expiresAt:new Date(Date.now()+60000).toISOString(),manualStatus:"not-shared"};
  let fail=false;
  const actions:string[]=[];
  vi.stubGlobal("fetch",vi.fn(async(_url,init)=>{
    const {action}=JSON.parse(init.body);
    actions.push(action);
    if(fail)throw Error("unavailable");
    const value=action==="context"?{state:"awaiting_client",hasFinal:false,invitationExpiresAt:new Date(Date.now()+10000).toISOString()}:
      action==="list"?{jobs:[job],events:[],downloads:[]}:
      {job,message:"sample",link:"https://example.invalid/",code:null,whatsappUrl:"https://wa.me/123"};
    return Response.json({ok:true,value});
  }));
  const click=async(label:string)=>act(async()=>{
    Array.from(host.querySelectorAll("button")).find(b=>b.textContent===label)!.click();
  });
  try{
    await act(async()=>root.render(<DeliveryPanel locale="fr" sessionId="s"/>));
    await click(c.prepare);
    expect(host.querySelector("textarea")?.value).toBe("sample");
    expect(host.querySelector("a")).not.toBeNull();
    if(mode==="expiry")await act(async()=>{vi.advanceTimersByTime(10001);});
    else if(mode==="switch")await act(async()=>root.render(<DeliveryPanel locale="fr" sessionId="other"/>));
    else{
      fail=mode==="failure";
      if(mode==="cancel")job.state="cancelled";
      await click(c.refresh);
    }
    expect(host.querySelector("textarea")).toBeNull();
    expect(host.querySelector("a")).toBeNull();
    expect(actions.every(a=>["list","context","material"].includes(a))).toBe(true);
  }finally{
    await act(async()=>root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
