// @vitest-environment jsdom
import {act} from "react";
import {createRoot,type Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {ShellFrame} from "./shell-frame";
let root:Root,host:HTMLDivElement;
beforeEach(()=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 host=document.createElement("div");document.body.append(host);root=createRoot(host);
});
afterEach(async()=>{
 await act(async()=>root.unmount());host.remove();localStorage.clear();vi.unstubAllGlobals();
});
const button=(selector:string)=>host.querySelector<HTMLButtonElement>(selector)!;
for(const locale of ["fr","ar"] as const){
 const frame=<ShellFrame locale={locale} area="agency" agencyUI header={<span/>}
   navigation={<details><summary>Settings</summary></details>}><p>Page</p></ShellFrame>;
 it("stores layout and theme preferences "+locale,async()=>{
  await act(async()=>root.render(frame));
  await act(async()=>button("header button[aria-controls]:not(.shell-mobile-toggle)").click());
  expect(localStorage.getItem("contratpro.sidebar")).toBe("collapsed");
  await act(async()=>button("aside summary").click());
  expect(localStorage.getItem("contratpro.sidebar")).toBe("expanded");
  await act(async()=>button(".shell-theme-toggle").click());
  expect(host.querySelector(".shell")?.getAttribute("data-theme")).toBe("dark");
 });
 it("restores focus and scroll after Escape "+locale,async()=>{
  localStorage.setItem("contratpro.sidebar","collapsed");
  const overflow=document.body.style.overflow;
  await act(async()=>root.render(frame));
  const trigger=button(".shell-mobile-toggle");
  await act(async()=>trigger.click());
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(host.querySelector(".shell")?.getAttribute("data-expanded")).toBe("true");
  expect(host.querySelector("aside")?.contains(document.activeElement)).toBe(true);
  await act(async()=>{document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}));});
  expect(document.activeElement).toBe(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.body.style.overflow).toBe(overflow);
  expect(localStorage.getItem("contratpro.sidebar")).toBe("collapsed");
 });
}

import {SidebarProfile,displayName,RoleLabel} from "./sidebar-profile";
import {WorkspaceSearch} from "./workspace-search";
import {AgencyNavigation} from "./agency-navigation";
it("does not invent an identity for missing or invalid names",()=>{
 expect(displayName({firstName:"A"})).toBeNull();
 expect(displayName({firstName:"  ",lastName:"A"})).toBeNull();
 expect(displayName({firstName:"Test",lastName:"User"})).toEqual({name:"Test User",initials:"TU"});
 expect(displayName({firstName:"سلمى",lastName:"أطلس"})?.initials).toBe("سأ");
});
for(const locale of ["fr","ar"] as const){
 it(locale+" keeps only permitted settings and supports Escape",async()=>{
   vi.stubGlobal("fetch",vi.fn(async()=>({ok:true,json:async()=>({ok:true,capabilities:{team:true,templates:false}})})));
   await act(async()=>root.render(<AgencyNavigation locale={locale}/>));
   const summary=host.querySelector("summary")!;
   await act(async()=>summary.click());
   expect(host.querySelector("details")?.open).toBe(true);
   expect(host.querySelector('a[href$="/team"]')).not.toBeNull();
   expect(host.querySelector('a[href$="/templates"]')).toBeNull();
   await act(async()=>{summary.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));});
   expect(host.querySelector("details")?.open).toBe(false);
 });
 it(locale+" reads the profile without saving or displaying contact information",async()=>{
   const read=vi.fn(async()=>({ok:true,json:async()=>({ok:true,value:{profile:{firstName:"Test",lastName:"User"},email:"private@example.org"}})}));
   vi.stubGlobal("fetch",read);
   await act(async()=>root.render(<RoleLabel.Provider value="Manager"><SidebarProfile locale={locale} scope="test"/></RoleLabel.Provider>));
   expect(read).toHaveBeenCalledExactlyOnceWith("/"+locale+"/app/onboarding-action",expect.objectContaining({body:JSON.stringify({action:"account-get"})}));
   expect(host.textContent).toContain("TU");
   expect(host.textContent).toContain("Manager");
   expect(host.textContent).not.toContain("@");
 });
 it(locale+" opens quick search, moves focus and dismisses it",async()=>{
   vi.stubGlobal("fetch",vi.fn(async()=>({ok:true,json:async()=>({ok:true,capabilities:{rentals:true,team:false},features:{archive:false}})})));
   await act(async()=>root.render(<WorkspaceSearch locale={locale}/>));
   await act(async()=>{
     document.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true}));
     await new Promise(resolve=>setTimeout(resolve,25));
   });
   const input=host.querySelector("input")!;
   expect(host.querySelector("dialog")?.open).toBe(true);
   expect(host.querySelectorAll("a")).toHaveLength(1);
   await act(async()=>{input.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true}));});
   expect(document.activeElement).toBe(host.querySelector("a"));
   await act(async()=>{document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}));});
   expect(host.querySelector("details")?.open).toBe(false);
   expect(document.activeElement).toBe(host.querySelector("summary"));
 });
}

import {WorkspaceNotifications} from "./workspace-notifications";
for(const locale of ["fr","ar"] as const){
 it(locale+" omits inactive Sheets but keeps actual failures visible",async()=>{
   let status="unavailable";
   const data=()=>({rentals:{status:"unavailable"},signing:{status:"restricted"},delivery:{status:"unavailable"},sheets:{status}});
   vi.stubGlobal("fetch",vi.fn(async()=>({ok:true,json:async()=>({ok:true,data:data()})})));
   await act(async()=>root.render(<WorkspaceNotifications locale={locale}/>));
   const toggle=()=>act(async()=>button("button[aria-controls='workspace-alerts']").click());
   await toggle();
   expect(host.querySelector("[data-notices]")?.childElementCount).toBe(0);
   expect(host.querySelector("[data-quiet]")?.textContent).toContain(locale==="ar"?"لا توجد":"Aucune");
   await toggle();
   status="error";
   await toggle();
   expect(host.querySelector("[data-notices]")?.textContent).toContain("Google Sheets");
   expect(host.querySelector("[data-notices]")?.textContent).toContain(locale==="ar"?"تعذر":"Chargement impossible");
 });
}

it("displays the server-confirmed role next to the personal name",async()=>{
 const read=vi.fn(async()=>({ok:true,json:async()=>({ok:true,value:{profile:{firstName:"Test",lastName:"User"}}})}));
 vi.stubGlobal("fetch",read);
 await act(async()=>root.render(<SidebarProfile locale="fr" scope="a:u" roleSlot={<bdi>Propriétaire</bdi>}/>));
 expect(host.textContent).toContain("Test User");
 expect(host.textContent).toContain("Propriétaire");
 expect(read).toHaveBeenCalledTimes(1);
});
