// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {FinalContractAccess} from "./workspace";

it.each(["fr","ar"] as const)("downloads once, retries locally and rejects stale or expired grants (%s)",async locale=>{
  const host=document.createElement("div"),root=createRoot(host),original=location.href;
  const click=vi.spyOn(HTMLAnchorElement.prototype,"click").mockImplementation(()=>{});
  const create=vi.fn(()=>"blob:contract"), revoke=vi.fn();
  const RealURL=URL;
  vi.stubGlobal("URL",class extends RealURL{
    static createObjectURL=(_file:Blob|MediaSource)=>create();
    static revokeObjectURL=(url:string)=>revoke(url);
  });
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const pdf=()=>({ok:true,redirected:false,headers:new Headers({"content-type":"application/pdf"}),
    blob:async()=>new Blob(["%PDF-1.7"],{type:"application/pdf"})});
  let release!:()=>void;
  const late=new Promise<ReturnType<typeof pdf>>(resolve=>{release=()=>resolve(pdf());});
  const request=vi.fn(async(_url:string,init:RequestInit)=>{
    const token=JSON.parse(String(init.body)).input.token;
    if(token.startsWith("b"))return late;
    if(token.startsWith("c"))return {ok:false,status:422,json:async()=>({code:"expired"})};
    if(token.startsWith("d"))return {...pdf(),blob:async()=>new Blob(["not a PDF"])};
    return pdf();
  });
  vi.stubGlobal("fetch",request);
  const change=(letter:string)=>act(async()=>{
    history.replaceState(null,"",location.pathname+"#access="+letter.repeat(64));
    window.dispatchEvent(new Event("hashchange"));
  });
  const press=()=>act(async()=>host.querySelector("button")!.click());
  try{
    history.replaceState(null,"",location.pathname+"#access="+"a".repeat(64));
    await act(async()=>root.render(<FinalContractAccess locale={locale}/>));
    expect(request).not.toHaveBeenCalled();
    expect(location.hash).toBe("");
    expect(host.querySelector("main")?.dir).toBe(locale==="ar"?"rtl":"ltr");
    await act(async()=>{
      const button=host.querySelector("button")!;
      button.click();button.click();
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(`/${locale}/contract/action`,expect.objectContaining({
      method:"POST",credentials:"omit",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer"
    }));
    expect(click).toHaveBeenCalledTimes(1);
    expect(host.querySelector("button")).toBeNull();
    expect(host.querySelector("a")?.download).toBe("contrat-signe.pdf");
    host.querySelector("a")!.click();
    expect(request).toHaveBeenCalledTimes(1);
    await change("b");
    expect(revoke).toHaveBeenCalledWith("blob:contract");
    await press();
    expect(host.querySelector("button")?.disabled).toBe(true);
    await change("c");
    await act(async()=>{release();await late;});
    await press();
    expect(host.querySelector("button,a")).toBeNull();
    expect(host.textContent).toContain(locale==="ar"?"اطلب رابطًا جديدًا":"Demandez un nouveau lien");
    await change("d");
    await press();
    expect(host.querySelector("a")).toBeNull();
    expect(host.querySelector("button")?.disabled).toBe(false);
    expect(create).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(2);
  }finally{
    await act(async()=>root.unmount());
    history.replaceState(null,"",original);
    click.mockRestore();vi.unstubAllGlobals();
  }
});
