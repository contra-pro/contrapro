// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {DeliveryPanel} from "./workspace";
import {deliveryCopy} from "./copy";

it.each(["fr","ar"] as const)("copies only the code, handles denial and switches to the final link in %s",async locale=>{
  const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy(locale);
  const expiresAt=new Date(Date.now()+90000).toISOString();
  const code="00123456",link="https://example.invalid/contract",message="Test "+code;
  const writeText=vi.fn<(text:string)=>Promise<void>>(async()=>{});
  const observations:string[]=[];
  let final=false;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const descriptor=Object.getOwnPropertyDescriptor(navigator,"clipboard");
  Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText}});
  vi.stubGlobal("fetch",vi.fn(async(_url:string,init:RequestInit)=>{
    const {action,input}=JSON.parse(String(init.body));
    if(action==="manual")observations.push(input.observed);
    const job={id:final?"pdf":"code",sessionId:"s",purpose:final?"final-document":"verification-code",
      channel:final?"manual-whatsapp":"manual-out-of-band",state:"queued",expiresAt,manualStatus:"not-shared"};
    const value=action==="context"?{state:final?"completed":"awaiting_client",hasFinal:final,invitationExpiresAt:expiresAt}:
      action==="list"?{jobs:[job],events:[],downloads:[]}:
      {job,message:final?"PDF "+link:message,link:final?link:null,code:final?null:code,whatsappUrl:null};
    return Response.json({ok:true,value});
  }));
  const click=async(label:string)=>act(async()=>{
    Array.from(host.querySelectorAll("button")).find(b=>b.textContent===label)!.click();
  });
  const copyCode=locale==="ar"?"نسخ الرمز":"Copier le code";
  try{
    await act(async()=>root.render(<DeliveryPanel sessionId="s" locale={locale}/>));
    await click(c.prepare);
    expect(host.querySelector('strong[dir="ltr"]')?.textContent).toBe(code);
    await click(copyCode);
    expect(writeText).toHaveBeenCalledWith(code);
    expect(host.textContent).toContain(locale==="ar"?"تم نسخ الرمز":"Code copié");
    writeText.mockRejectedValueOnce(Error("denied"));
    await click(copyCode);
    expect(host.textContent).toContain(locale==="ar"?"تعذّر النسخ":"Copie impossible");
    expect(observations).toEqual([]);
    await click(c.copyMessage);
    expect(writeText).toHaveBeenLastCalledWith(message);
    expect(observations).toEqual(["copied-message"]);
    final=true;
    await click(c.refresh);
    expect(host.textContent).not.toContain(code);
    expect(host.querySelector("textarea")).toBeNull();
    expect(host.textContent).not.toContain(c.policy);
    await click(c.prepare);
    expect(host.textContent).not.toContain(copyCode);
    await click(c.copyLink);
    expect(writeText).toHaveBeenLastCalledWith(link);
    expect(observations).toEqual(["copied-message","copied-link"]);
  }finally{
    await act(async()=>root.unmount());
    if(descriptor)Object.defineProperty(navigator,"clipboard",descriptor);
    else Reflect.deleteProperty(navigator,"clipboard");
    vi.unstubAllGlobals();
  }
});
