// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {ClientSigning} from "./workspace";
it.each(["fr","ar"] as const)("hides a verified code, requires consent and finalizes once in %s",async locale=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 const host=document.createElement("div"),root=createRoot(host);
 document.body.append(host);
 const calls:string[]=[];
 const session={id:"s1",version:1,state:"awaiting_client",locale,clientName:"",expiresAt:"2027-01-04T02:49:00Z",reviewChecksum:"a".repeat(64),originalChecksum:"b".repeat(64),assurance:"simple",finalChecksum:null};
 const verified={...session,clientName:"Nadia Testlocal",clientVerified:true};
 vi.stubGlobal("fetch",vi.fn(async(_url:string,options:RequestInit)=>{
   const {action}=JSON.parse(String(options.body));calls.push(action);
   const value=action==="get"?session:action==="verify"?{session:verified,challengeId:"verified"}:action==="client-sign"?{...verified,state:"client_signed"}:{...verified,state:"completed"};
   return new Response(JSON.stringify({ok:true,value}),{headers:{"Content-Type":"application/json"}});
 }));
 window.history.replaceState(null,"","/"+locale+"/sign#token="+"a".repeat(64));
 try{
   await act(async()=>root.render(<ClientSigning locale={locale}/>));
   const code=host.querySelector<HTMLInputElement>('input[type="password"]')!;
   await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(code,"12345678");code.dispatchEvent(new Event("input",{bubbles:true}));});
   await act(async()=>{code.form!.requestSubmit();});
   expect(host.querySelector('input[type="password"]')).toBeNull();
   expect(host.querySelector<HTMLInputElement>('input[autocomplete="name"]')?.value).toBe(verified.clientName);
   const submit=host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
   expect(submit.disabled).toBe(true);
   expect(calls).toEqual(["get","verify"]);
   for(const check of [...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].slice(1))await act(async()=>check.click());
   await act(async()=>{submit.click();submit.click();});
   expect(calls).toEqual(["get","verify","client-sign","finalize"]);
   expect(host.querySelector("form")).toBeNull();
   expect(host.textContent).toContain(locale==="ar"?"تنزيل المستند":"Télécharger le document");
 }finally{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();}
});
