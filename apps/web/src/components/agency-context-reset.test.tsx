// @vitest-environment jsdom
import {act,useState} from "react";
import {createRoot,type Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
vi.mock("./workspace-search",()=>({WorkspaceSearch:()=>null}));
vi.mock("./workspace-notifications",()=>({WorkspaceNotifications:()=>null}));
vi.mock("./language-switch",()=>({LanguageSwitch:()=>null}));
import {AreaShell} from "./area-shell";
let root:Root,host:HTMLDivElement;
function Draft(){const [value,set]=useState("");return <><input aria-label="synthetic draft" value={value} readOnly/><button onClick={()=>set("private draft A")}>Edit synthetic state</button></>;}
beforeEach(()=>{vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);host=document.createElement("div");document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
it.each(["agency-b:user-a","agency-a:user-b"])("verified scope change to %s clears descendant state and shows new agency",async next=>{
 const render=(scope:string,name:string)=>root.render(<AreaShell locale="fr" area="agency" agencyScope={scope} agencyName={name}><Draft/></AreaShell>);
 await act(async()=>render("agency-a:user-a","Agence A"));
 const input=host.querySelector("input")!;
 await act(async()=>host.querySelector<HTMLButtonElement>('button:not([class])')!.click());
 await act(async()=>render("agency-a:user-a","Agence A"));expect(host.querySelector("input")).toBe(input);expect(input.value).toBe("private draft A");
 await act(async()=>render(next,"Agence B"));expect(host.querySelector("input")).not.toBe(input);expect(host.querySelector("input")?.value).toBe("");
 expect(host.textContent).toContain("Agence B");expect(host.textContent).not.toContain("Agence A");
});
