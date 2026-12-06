// @vitest-environment jsdom
import { act } from "react";
import { createRoot,hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup,renderToString } from "react-dom/server";
import { afterEach,expect,it,vi } from "vitest";
import { PlatformEmailWorkspace } from "./platform-email-workspace";
import { platformEmailCopy } from "./platform-email-copy";
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
async function hydrateWorkspace(locale:"fr"|"ar"="fr",beforeHydration?:(host:HTMLDivElement)=>void){
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 const host=document.createElement("div"),recoverable=vi.fn(),element=<PlatformEmailWorkspace locale={locale} configured/>;
 host.innerHTML=renderToString(element);document.body.append(host);beforeHydration?.(host);
 let root:ReturnType<typeof hydrateRoot>;
 await act(async()=>{root=hydrateRoot(host,element,{onRecoverableError:recoverable});});
 return {host,recoverable,dispose:async()=>{await act(async()=>root.unmount());host.remove();}};
}
function fillLogin(host:HTMLElement){
 host.querySelector<HTMLInputElement>('[name="email"]')!.value="admin@example.invalid";
 host.querySelector<HTMLInputElement>('[name="password"]')!.value="synthetic-password";
}
function submitButton(host:HTMLElement){return host.querySelector<HTMLButtonElement>('form button[type="submit"]')!;}
function enterCode(host:HTMLElement,code:string){
 const input=host.querySelector<HTMLInputElement>('[name="otp"]')!;
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(input,code);
 input.dispatchEvent(new Event("input",{bubbles:true}));
}
it.each(["fr","ar"] as const)("%s: server-rendered forms keep credentials and codes out of URLs even before hydration",locale=>{
 for(const initial of [{status:"login" as const},{status:"code-sent" as const,expiresAt:Date.now()+300000,resendAt:0}]){
  const doc=new DOMParser().parseFromString(renderToString(<PlatformEmailWorkspace locale={locale} configured initial={initial}/>),"text/html"),form=doc.querySelector("form")!;
  expect(form.getAttribute("method")).toBe("post");expect(form.getAttribute("action")).toBe(`/${locale}/auth/security/action`);
 }
});
it.each(["fr","ar"] as const)("%s: hydrates the real component, preserves pre-hydration input and handles explicit GET/password POST/code POST",async locale=>{
 const now=Date.now(),network=vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify({ok:true,status:"login"})))
  .mockResolvedValueOnce(new Response(JSON.stringify({ok:true,status:"code-sent",expiresAt:now+300000,resendAt:now+60000})))
  .mockResolvedValueOnce(new Response(JSON.stringify({ok:true,status:"verified",verified:true,assurance:"password-email-otp",platformReady:true,expiresAt:now+600000})));
 const h=await hydrateWorkspace(locale,fillLogin);
 try{
  expect(h.recoverable).not.toHaveBeenCalled();expect(network).not.toHaveBeenCalled();
  expect(h.host.querySelector<HTMLInputElement>('[name="password"]')!.value).toBe("synthetic-password");
  await act(async()=>h.host.querySelector<HTMLButtonElement>(".auth-password-toggle")!.click());
  expect(h.host.querySelector('[name="password"]')?.getAttribute("type")).toBe("text");
  await act(async()=>[...h.host.querySelectorAll("button")].find(b=>b.textContent===platformEmailCopy(locale).reload)!.click());
  expect(network).toHaveBeenCalledTimes(1);expect(network.mock.calls[0]![1]).toMatchObject({method:"GET",credentials:"same-origin",redirect:"error"});expect(network.mock.calls[0]![1]?.body).toBeUndefined();
  await act(async()=>submitButton(h.host).click());
  expect(network).toHaveBeenCalledTimes(2);expect(network.mock.calls[1]![0]).toBe(`/${locale}/auth/security/action`);
  expect(network.mock.calls[1]![1]).toMatchObject({method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"}});
  expect(JSON.parse(network.mock.calls[1]![1]!.body as string)).toEqual({action:"login",email:"admin@example.invalid",password:"synthetic-password"});
  expect(h.host.querySelector('[name="password"]')).toBeNull();
  await act(async()=>enterCode(h.host,"01234567"));await act(async()=>submitButton(h.host).click());
  expect(network).toHaveBeenCalledTimes(3);expect(JSON.parse(network.mock.calls[2]![1]!.body as string)).toEqual({action:"verify",code:"01234567"});
  expect(h.host.querySelector(`a[href="/${locale}/platform"]`)).not.toBeNull();expect(h.recoverable).not.toHaveBeenCalled();
 }finally{await h.dispose();}
});
it.each([
 {name:"HTML 500",response:()=>new Response("<html>PRIVATE</html>",{status:500}),diagnostic:"network_or_response_failure",http:"HTTP 500"},
 {name:"invalid JSON",response:()=>new Response("not-json",{status:200}),diagnostic:"network_or_response_failure",http:"HTTP 200"},
 {name:"null JSON",response:()=>new Response("null",{status:200}),diagnostic:"invalid_response",http:"HTTP 200"},
 {name:"unproved verified",response:()=>new Response(JSON.stringify({ok:true,status:"verified",assurance:"password-email-otp",verified:false})),diagnostic:"invalid_response",http:"HTTP 200"},
 {name:"incorrect assurance",response:()=>new Response(JSON.stringify({ok:true,status:"verified",assurance:"aal2",verified:true})),diagnostic:"invalid_response",http:"HTTP 200"},
])("hydrated password POST: $name stays fail-closed, visible and never retries",async({response,diagnostic,http})=>{
 const network=vi.spyOn(globalThis,"fetch").mockImplementation(async()=>response()),h=await hydrateWorkspace("fr",fillLogin);
 try{await act(async()=>submitButton(h.host).click());expect(network).toHaveBeenCalledTimes(1);
  expect(h.host.textContent).toContain(platformEmailCopy("fr").errors.unknown);expect(h.host.textContent).toContain("Détail du diagnostic");expect(h.host.textContent).toContain("client-login");expect(h.host.textContent).toContain(diagnostic);expect(h.host.textContent).toContain(http);
  expect(h.host.textContent).not.toContain("PRIVATE");expect(h.host.querySelector('a[href="/fr/platform"]')).toBeNull();expect(h.host.querySelector('button[type="submit"]')).toBeNull();
 }finally{await h.dispose();}
});
it.each([
 {code:"credentials",status:401,operation:"auth-password",provider:"invalid_credentials"},
 {code:"rate-limited",status:429,operation:"auth-send",provider:"over_email_send_rate_limit"},
 {code:"unavailable",status:503,operation:"issuer-login",provider:"PGRST301"},
 {code:"unknown",status:409,operation:"challenge-state",provider:"request_timeout"},
])("hydrated POST surfaces $code and bounded diagnostics without provider contents",async({code,status,operation,provider})=>{
 const network=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({ok:false,code,diagnostic:{operation,httpStatus:status,code:provider,message:"PRIVATE",token:"PRIVATE"}}),{status})),h=await hydrateWorkspace("fr",fillLogin);
 try{await act(async()=>submitButton(h.host).click());expect(network).toHaveBeenCalledTimes(1);expect(h.host.textContent).toContain(platformEmailCopy("fr").errors[code as keyof ReturnType<typeof platformEmailCopy>["errors"]]);
  expect(h.host.textContent).toContain(operation);expect(h.host.textContent).toContain(provider);expect(h.host.textContent).not.toContain("PRIVATE");expect(h.host.querySelector('a[href="/fr/platform"]')).toBeNull();
 }finally{await h.dispose();}
});
it("hydrated form prevents duplicate requests while a password POST is pending",async()=>{
 let finish!:(response:Response)=>void;const network=vi.spyOn(globalThis,"fetch").mockImplementation(()=>new Promise<Response>(resolve=>{finish=resolve;})),h=await hydrateWorkspace("fr",fillLogin);
 try{const form=h.host.querySelector("form")!;await act(async()=>{form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
  expect(network).toHaveBeenCalledTimes(1);expect(submitButton(h.host).disabled).toBe(true);expect(h.host.querySelector<HTMLInputElement>('[name="password"]')!.value).toBe("");
  await act(async()=>finish(new Response(JSON.stringify({ok:false,code:"credentials"}),{status:401})));
  expect(submitButton(h.host).disabled).toBe(false);expect(network).toHaveBeenCalledTimes(1);
 }finally{await h.dispose();}
});
it("hydrated transport rejection produces a bounded client diagnostic with no automatic replay",async()=>{
 const network=vi.spyOn(globalThis,"fetch").mockRejectedValue(new TypeError("PRIVATE browser transport failure")),h=await hydrateWorkspace("fr",fillLogin);
 try{await act(async()=>submitButton(h.host).click());expect(network).toHaveBeenCalledTimes(1);expect(h.host.textContent).toContain("client-login");expect(h.host.textContent).toContain("network_or_response_failure");expect(h.host.textContent).not.toContain("PRIVATE");expect(submitButton(h.host)).toBeNull();
 }finally{await h.dispose();}
});
it.each(["fr","ar"]as const)("%s: email/password then code screen uses existing Auth controls and never TOTP/QR/upload",locale=>{
 const network=vi.spyOn(globalThis,"fetch");const html=renderToStaticMarkup(<PlatformEmailWorkspace locale={locale} configured/>);
 const doc=new DOMParser().parseFromString(html,"text/html");expect(doc.querySelector('[name=email]')?.getAttribute('autocomplete')).toBe('username');expect(doc.querySelector('[name=password]')?.getAttribute('autocomplete')).toBe('current-password');expect(html).not.toMatch(/Authenticator|TOTP|QR|type="file"/);expect(network).not.toHaveBeenCalled();
 const code=renderToStaticMarkup(<PlatformEmailWorkspace locale={locale} configured initial={{status:"code-sent",expiresAt:Date.now()+300000,resendAt:Date.now()+60000}}/>);
 expect(code).toContain('inputMode="numeric"');expect(code).toContain('dir="ltr"');expect(code).toContain('minLength="8"');expect(code).toContain('maxLength="8"');expect(code).toContain('pattern="[0-9]{8}"');expect(code).toContain('type="text"');expect(code).not.toContain('name="password"');
 expect(platformEmailCopy(locale).hint).toContain(locale==="fr"?"8 chiffres":"الثمانية");expect(platformEmailCopy(locale).hint).not.toMatch(/6 chiffres|الستة/);
});
it.each(["", "123456", "1234567", "123456789", "abcdefgh", "٠١٢٣٤٥٦٧", "０１２３４５６７", " 01234567", "01234567 ", "0123 567"])("rejects malformed eight-digit input locally without consuming an OTP request: %j",async value=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);const network=vi.spyOn(globalThis,"fetch"),host=document.createElement("div"),root=createRoot(host);
 try{await act(async()=>root.render(<PlatformEmailWorkspace locale="fr" configured initial={{status:"code-sent",expiresAt:Date.now()+300000,resendAt:Date.now()+60000}}/>));
  await act(async()=>enterCode(host,value));await act(async()=>host.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  expect(network).not.toHaveBeenCalled();expect(host.textContent).toContain(platformEmailCopy("fr").errors["invalid-request"]);expect(host.querySelector('[name="otp"]')).not.toBeNull();
 }finally{await act(async()=>root.unmount());}
});
it("no automatic send; explicit password submission sends once and clears the password field",async()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);const network=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({ok:true,status:"code-sent",expiresAt:Date.now()+300000,resendAt:Date.now()+60000})));
 const storage=vi.spyOn(Storage.prototype,"setItem"),host=document.createElement("div"),root=createRoot(host);
 try{await act(async()=>root.render(<PlatformEmailWorkspace locale="fr" configured/>));expect(network).not.toHaveBeenCalled();
  host.querySelector<HTMLInputElement>('[name="email"]')!.value="admin@example.invalid";host.querySelector<HTMLInputElement>('[name="password"]')!.value="synthetic-password";
  await act(async()=>host.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  expect(network).toHaveBeenCalledTimes(1);expect(JSON.parse(network.mock.calls[0]![1]!.body as string)).toMatchObject({action:"login"});expect(host.querySelector('[name="password"]')).toBeNull();expect(storage).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());}
});
it("network ambiguity disables sending and verifying, preserves only readback/revocation",async()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);vi.spyOn(globalThis,"fetch").mockRejectedValue(Error("PRIVATE"));const host=document.createElement("div"),root=createRoot(host);
 try{await act(async()=>root.render(<PlatformEmailWorkspace locale="fr" configured initial={{status:"code-sent",expiresAt:Date.now()+300000,resendAt:0}}/>));
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent===platformEmailCopy("fr").resend)!.click());
  expect(host.textContent).toContain(platformEmailCopy("fr").errors.unknown);expect(host.textContent).not.toContain("PRIVATE");expect(host.querySelector("[type=submit]")).toBeNull();
 }finally{await act(async()=>root.unmount());}
});
it("hides the platform link when the application proof expires without sending another OTP",async()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);const network=vi.spyOn(globalThis,"fetch"),host=document.createElement("div"),root=createRoot(host);
 try{await act(async()=>root.render(<PlatformEmailWorkspace locale="fr" configured initial={{status:"verified",platformReady:true,expiresAt:Date.now()-1000}}/>));
  expect(host.querySelector('a[href="/fr/platform"]')).toBeNull();expect(host.textContent).toContain(platformEmailCopy("fr").errors.expired);expect(network).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());}
});
it.each(["fr","ar"] as const)("%s: exposes only sanitized initial diagnostics and keeps an uncertain challenge locked",locale=>{
 const html=renderToStaticMarkup(<PlatformEmailWorkspace locale={locale} configured initialError="unknown" initialDiagnostic={{operation:"challenge-state",state:"sending"}}/>);
 expect(html).toContain("challenge-state");expect(html).toContain("sending");expect(html).not.toContain('type="submit"');expect(html).not.toContain('name="password"');
});
it("a failed read is not presented as a new ambiguous email and still cannot send or verify",async()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);const network=vi.spyOn(globalThis,"fetch").mockRejectedValue(Error("PRIVATE")),host=document.createElement("div"),root=createRoot(host);
 try{await act(async()=>root.render(<PlatformEmailWorkspace locale="fr" configured initialError="unknown"/>));
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent===platformEmailCopy("fr").reload)!.click());
  expect(host.textContent).toContain(platformEmailCopy("fr").errors.unavailable);expect(host.textContent).toContain("client-state");expect(host.textContent).not.toContain("PRIVATE");expect(host.querySelector("[type=submit]")).toBeNull();expect(network).toHaveBeenCalledTimes(1);expect(network.mock.calls[0]![1]?.method).toBe("GET");
 }finally{await act(async()=>root.unmount());}
});
it("readback shows bounded RPC diagnostics without trusting arbitrary provider content",async()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({ok:false,code:"unavailable",diagnostic:{operation:"issuer-peek",httpStatus:401,code:"PGRST301",message:"PRIVATE",key:"sb_secret_private"}}),{status:503}));
 const host=document.createElement("div"),root=createRoot(host);
 try{await act(async()=>root.render(<PlatformEmailWorkspace locale="fr" configured initialError="unknown"/>));await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent===platformEmailCopy("fr").reload)!.click());
  expect(host.textContent).toContain("issuer-peek");expect(host.textContent).toContain("HTTP 401");expect(host.textContent).toContain("PGRST301");expect(host.textContent).not.toMatch(/PRIVATE|sb_secret/);expect(host.querySelector("[type=submit]")).toBeNull();
 }finally{await act(async()=>root.unmount());}
});
it("successful explicit state read clears an uncertain screen without any password or OTP request",async()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);const network=vi.spyOn(globalThis,"fetch").mockResolvedValue(new Response(JSON.stringify({ok:true,status:"login"})));
 const host=document.createElement("div"),root=createRoot(host);
 try{await act(async()=>root.render(<PlatformEmailWorkspace locale="fr" configured initialError="unknown" initialDiagnostic={{operation:"challenge-state",state:"sending"}}/>));
  expect(host.querySelector('input[name="password"]')).toBeNull();expect(network).not.toHaveBeenCalled();
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent===platformEmailCopy("fr").reload)!.click());
  expect(network).toHaveBeenCalledTimes(1);expect(network.mock.calls[0]![0]).toBe("/fr/auth/security/action");expect(network.mock.calls[0]![1]).toMatchObject({method:"GET",credentials:"same-origin"});expect(network.mock.calls[0]![1]?.body).toBeUndefined();
  expect(host.querySelector('input[name="password"]')).not.toBeNull();expect(host.textContent).not.toContain(platformEmailCopy("fr").errors.unknown);expect(host.textContent).not.toContain("challenge-state");
 }finally{await act(async()=>root.unmount());}
});
