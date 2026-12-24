// @vitest-environment jsdom
import {act} from "react";
import {createRoot,type Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {WorkspaceSearch} from "./workspace-search";
import {DashboardActions} from "./dashboard-actions";
import {operationalRows} from "./dashboard-projection";
import {DailyPriorities} from "./daily-priorities";
import type {Overview} from "./operational-model";

let host:HTMLDivElement,root:Root;
beforeEach(()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  host=document.createElement("div");
  document.body.append(host);
  root=createRoot(host);
});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});

const id="11111111-1111-4111-8111-111111111111";
const task={id,reference:"CTR-2026-0042",state:"awaiting_client",at:"2026-12-19T12:00:00Z"};
const data:Overview={
  signing:{status:"ready",groups:{signing:[task,{...task,id:"22222222-2222-4222-8222-222222222222",state:"client_signed"}]}},
  rentals:{status:"ready",groups:{active:[{...task,state:"en_cours"}],drafts:[],returns:[],pickups:[],activity:[]}},
  sheets:{status:"restricted"},delivery:{status:"error"}
};

for(const locale of ["fr","ar"] as const){
  it(locale+" opens only the matching contracts and hides restricted operations",async()=>{
    await act(async()=>root.render(<><DashboardActions locale={locale} groups={operationalRows(data)} titles={["A","B","C","D","E","F"]}/>
      <DailyPriorities locale={locale} data={data} at={Date.parse(task.at)}/></>));
    const controls=host.querySelectorAll("button");
    expect(controls).toHaveLength(6);
    expect(host.querySelector('a[href$="/sheets"],a[href$="/deliveries"]')).toBeNull();
    const targets=()=>Array.from(host.querySelectorAll("#agency-tasks a"),a=>a.getAttribute("href"));
    await act(async()=>controls[3]!.click());
    expect(targets()).toEqual([`/${locale}/app/rentals/${id}`]);
    await act(async()=>controls[5]!.click());
    expect(targets()).toEqual([`/${locale}/app/rentals/22222222-2222-4222-8222-222222222222`]);
    await act(async()=>controls[5]!.click());
    expect(targets()).toEqual([]);
  });
  it.each([[true,true],[false,true],[true,false]])(locale+" scopes search by rental and archive access %s %s",async(rentals,archive)=>{
    const fetcher=vi.fn(async()=>({ok:true,json:async()=>({ok:true,capabilities:{rentals,templates:true,sheets:false},features:{archive}})}));
    vi.stubGlobal("fetch",fetcher);
    await act(async()=>root.render(<WorkspaceSearch locale={locale}/>));
    await act(async()=>{
      document.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true}));
      await new Promise(resolve=>setTimeout(resolve,15));
    });
    expect(document.activeElement).toBe(host.querySelector("input"));
    expect(!!host.querySelector('a[href$="/archive"]')).toBe(rentals&&archive);
    expect(host.querySelector('a[href$="/sheets"]')).toBeNull();
    expect(host.querySelector('a[href$="/templates"]')?.getAttribute("href")).toBe(`/${locale}/app/templates`);
    await act(async()=>{document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}));});
    expect(document.activeElement).toBe(host.querySelector("summary"));
  });
}
