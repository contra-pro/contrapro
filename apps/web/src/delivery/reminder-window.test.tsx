// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {DeliveryPanel} from "./workspace";
import {manualAvailable} from "./manual-access";
import {deliveryCopy} from "./copy";

const start=Date.parse("2026-12-31T01:00:00Z"),due=start+360*60000,end=due+60000;
const job={id:"r",sessionId:"s",purpose:"reminder",channel:"manual-whatsapp",state:"queued",
  manualStatus:"not-shared",notBefore:new Date(due).toISOString(),expiresAt:new Date(end).toISOString()} as const;
const ctx={state:"awaiting_client",hasFinal:false,invitationExpiresAt:job.expiresAt};

it("enforces the manual reminder window and rejects closed or malformed reminders",()=>{
  expect(manualAvailable(job,"s",ctx,due-1)).toBe(false);
  expect(manualAvailable(job,"s",ctx,due)).toBe(true);
  expect(manualAvailable(job,"s",ctx,end)).toBe(false);
  expect(manualAvailable({...job,notBefore:""},"s",ctx,due)).toBe(false);
  expect(manualAvailable({...job,state:"cancelled"},"s",ctx,due)).toBe(false);
  expect(manualAvailable(job,"s",{...ctx,state:"completed"},due)).toBe(false);
  expect(manualAvailable(job,"s",{...ctx,invitationExpiresAt:new Date(due).toISOString()},due)).toBe(false);
});

it.each(["fr","ar"] as const)("enables manual sharing only when due without sending or polling in %s",async locale=>{
  const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy(locale);
  const requests:string[]=[];
  vi.useFakeTimers();
  vi.setSystemTime(start);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  vi.stubGlobal("fetch",vi.fn(async(_url:string,init:RequestInit)=>{
    const {action}=JSON.parse(String(init.body));
    requests.push(action);
    return Response.json({ok:true,value:action==="context"?ctx:{jobs:[job],events:[],downloads:[]}});
  }));
  const available=()=>Array.from(host.querySelectorAll("button")).some(b=>b.textContent===c.prepare);
  try{
    await act(async()=>root.render(<DeliveryPanel locale={locale} sessionId="s"/>));
    expect(host.textContent).toContain(locale==="ar"?"يمكن مشاركة التذكير":"Partage manuel disponible");
    expect(available()).toBe(false);
    await act(async()=>{vi.advanceTimersByTime(due-start-1);});
    expect(available()).toBe(false);
    await act(async()=>{vi.advanceTimersByTime(2);});
    expect(available()).toBe(true);
    await act(async()=>{vi.advanceTimersByTime(end-due);});
    expect(available()).toBe(false);
    expect(requests).toEqual(["list","context"]);
  }finally{
    await act(async()=>root.unmount());
    vi.useRealTimers();vi.unstubAllGlobals();
  }
});
