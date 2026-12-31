// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {detailTab,rememberDetailTab} from "../rentals/detail-tab";
import {AgencySigning} from "./workspace";
import {signingMessages} from "./messages";

it("keeps the selected section on reload, without leaking into another rental",()=>{
  const url=location.href, prior=history.state;
  try{
    history.replaceState({keep:1},"","/fr/app/rentals/a?x=1");
    for(const tab of ["documents","finance","actions","amendments","sheets","resume"]){
      rememberDetailTab(tab);
      expect(detailTab(location.hash)).toBe(tab);
      expect(location.search).toBe("?x=1");
      expect(history.state.keep).toBe(1);
    }
    expect(detailTab("#review")).toBe("actions");
    expect(detailTab("#unknown")).toBe("resume");
    rememberDetailTab("documents");
    history.replaceState(null,"","/fr/app/rentals/b");
    expect(detailTab(location.hash)).toBe("resume");
  }finally{history.replaceState(prior,"",url);}
});

it.each(["fr","ar"] as const)("advances after agency signature and invite without reload or replay in %s",async locale=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const div=document.createElement("div"),root=createRoot(div),copy=signingMessages(locale);
  document.body.append(div);
  const calls:string[]=[];
  let state="awaiting_agency",version=1;
  const row=()=>({id:"session",rentalId:"rental",version,state,locale,expiresAt:"2030-01-01T10:00:00Z",original:{id:"pdf",checksum:"a".repeat(64)}});
  vi.stubGlobal("fetch",vi.fn(async(_url:string,init:RequestInit)=>{
    const {action}=JSON.parse(String(init.body));
    calls.push(action);
    if(action==="agency-sign"){state="agency_signed";version++;}
    if(action==="invite"){state="awaiting_client";version++;}
    return Response.json({ok:true,value:action==="list"?[row()]:action==="invite"?{url:"/fixture",code:"synthetic"}:row()});
  }));
  try{
    await act(async()=>root.render(<AgencySigning rentalId="rental" artifacts={[]} locale={locale}/>));
    const name=div.querySelector<HTMLInputElement>('input[autocomplete="name"]')!;
    await act(async()=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(name,"Test Agent");
      name.dispatchEvent(new Event("input",{bubbles:true}));
    });
    for(const box of Array.from(div.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).slice(1)){
      await act(async()=>box.click());
    }
    await act(async()=>{div.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();});
    expect(div.querySelector("form")).toBeNull();
    const next=div.querySelector<HTMLButtonElement>("[data-sign-next]")!;
    expect(next.textContent).toBe(copy.invite);
    expect(document.activeElement).toBe(next);
    expect(calls).toEqual(["list","agency-sign","list"]);
    await act(async()=>next.click());
    expect(div.querySelector("form")).toBeNull();
    expect(div.textContent).toContain(copy.states.awaiting_client);
    expect(calls).toEqual(["list","agency-sign","list","invite","list"]);
    state="completed";version++;
    await act(async()=>{window.dispatchEvent(new Event("focus"));});
    expect(div.textContent).toContain(copy.states.completed);
    expect(calls.slice(5)).toEqual(["list"]);
  }finally{await act(async()=>root.unmount());div.remove();vi.unstubAllGlobals();}
});

it("reloads delivery controls when an invitation is prepared without queueing a message",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const div=document.createElement("div"),root=createRoot(div);
  document.body.append(div);
  const sent:string[]=[];
  let state="agency_signed";
  vi.stubGlobal("fetch",vi.fn(async(url:string,init:RequestInit)=>{
    const {action}=JSON.parse(String(init.body));
    if(url.endsWith("/delivery-action")){
      sent.push(action);
      return Response.json({ok:true,value:action==="context"?{state,hasFinal:false,clientEmail:"",clientPhone:""}:{jobs:[],events:[],downloads:[]}});
    }
    if(action==="invite")state="awaiting_client";
    return Response.json({ok:true,value:action==="invite"?{}:[{id:"one",rentalId:"local",version:2,state,expiresAt:"2030-01-01T00:00:00Z"}]});
  }));
  try{
    await act(async()=>root.render(<AgencySigning locale="fr" rentalId="local" artifacts={[]} deliveryEnabled/>));
    expect(div.textContent).not.toContain("Canal séparé du code");
    await act(async()=>div.querySelector<HTMLButtonElement>("[data-sign-next]")!.click());
    expect(div.textContent).toContain("Canal séparé du code");
    expect(sent).toEqual(["list","context","list","context"]);
    expect(div.querySelector("input[readonly]")).toBeNull();
  }finally{await act(async()=>root.unmount());div.remove();vi.unstubAllGlobals();}
});
