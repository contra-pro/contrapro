// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import {act,StrictMode} from "react";import {createRoot} from "react-dom/client";import { expect,it,vi } from "vitest";
import { DeliveryDashboard,DeliveryPanel,FinalContractAccess } from "./workspace";
it.each(["fr","ar"] as const)("renders accessible localized delivery controls in %s",locale=>{const html=renderToStaticMarkup(<DeliveryDashboard locale={locale}/>);expect(html).toContain(locale==="ar"?'dir="rtl"':'dir="ltr"');expect(html).toContain("<label>");expect(html).toContain('role="status"');const panel=renderToStaticMarkup(<DeliveryPanel locale={locale} sessionId="session"/>);expect(panel).not.toContain("https://wa.me");expect(panel).not.toContain("#token=");expect(renderToStaticMarkup(<FinalContractAccess locale={locale}/>)).not.toContain("supabase");});
it("isolates final PDFs across successive access links and invalid fragments",async()=>{
  const host=document.createElement("div"),root=createRoot(host);
  const first=new Blob(["%PDF-A"],{type:"application/pdf"});
  const second=new Blob(["%PDF-B"],{type:"application/pdf"});
  const documents=new Map([["a".repeat(64),first],["b".repeat(64),second]]);
  const fetchMock=vi.fn(async(_url:string,init:RequestInit)=>{
    const pdf=documents.get(JSON.parse(String(init.body)).input.token);
    if(!pdf)throw Error("unexpected fixture");
    return {ok:true,redirected:false,headers:new Headers({"content-type":"application/pdf"}),blob:async()=>pdf};
  });
  const revoke=vi.fn(),original=URL;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  vi.stubGlobal("fetch",fetchMock);
  vi.stubGlobal("URL",class extends original{static createObjectURL=(file:Blob|MediaSource)=>file===first?"blob:first":file===second?"blob:second":"";static revokeObjectURL=revoke;});
  const path=location.pathname;
  const switchLink=async(value:string)=>act(async()=>{
    history.replaceState(null,"",path+"#access="+value);
    window.dispatchEvent(new Event("hashchange"));
  });
  try{
    history.replaceState(null,"",path+"#access="+"a".repeat(64));
    await act(async()=>root.render(<StrictMode><FinalContractAccess locale="fr"/></StrictMode>));
    expect(location.hash).toBe("");
    await act(async()=>host.querySelector("button")!.click());
    expect(host.querySelector("a")?.getAttribute("href")).toBe("blob:first");
    await switchLink("b".repeat(64));
    expect(revoke).toHaveBeenCalledWith("blob:first");
    expect(host.querySelector("a")).toBeNull();
    expect(host.querySelector("button")).toBeTruthy();
    await act(async()=>host.querySelector("button")!.click());
    expect(host.querySelector("a")?.getAttribute("href")).toBe("blob:second");
    await switchLink("invalid");
    expect(revoke).toHaveBeenCalledWith("blob:second");
    expect(host.querySelector("button,a")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  }finally{await act(async()=>root.unmount());history.replaceState(null,"",path);vi.unstubAllGlobals();}
});
