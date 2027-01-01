// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,it,vi} from "vitest";
import {MorningBoard} from "./morning-board";
import {AgencyViews,AgencyWeek} from "./agency-views";
import {formatRentalMad} from "../rentals/form";

const at=Date.parse("2026-12-31T08:00:00Z");
const row={id:"r",client_id:"c",vehicle_id:"v",version:1,state:"confirme",contract_number:"CTR-2026-0003",starts_at:"2026-12-31T09:00:00Z",ends_at:"2027-01-02T09:00:00Z"} as const;
const off={status:"restricted"} as const;
const data={rentals:off,delivery:off,signing:off,sheets:off};
it.each(["fr","ar"] as const)("shows only available agency data in %s",locale=>{
 const props={locale,at,data,fleet:null,rentals:{items:[row],total:1}};
 const html=renderToStaticMarkup(<MorningBoard {...props} collections={{paid:3,partial:0,unpaid:0,receivedMinor:"180000",dueMinor:"0"}} contacts={{c:{name:"Client test",phone:"+212600000000"}}} carLabels={{v:"Logan"}}/>);
 expect(html).toContain("/"+locale+"/app/rentals/r#actions");
 expect(html).toContain("tel:+212600000000");
 expect(html).toContain("Client test");
 expect(html).toContain("Logan");
 expect(html).toContain(formatRentalMad(180000n));
 const missing=renderToStaticMarkup(<MorningBoard {...props} collections={null}/>);
 expect(missing).not.toContain("tel:");
 expect(missing).not.toContain("MAD");
 expect(missing).not.toContain("Client test");
});
it.each([false,true])("switches views and dates locally RTL=%s",async ar=>{
 const host=document.createElement("div"),root=createRoot(host);
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 vi.stubGlobal("fetch",vi.fn());
 window.history.replaceState(null,"","/");
 try{
  const home=<AgencyWeek ar={ar} days={[{date:"2027-01-02",label:"02",pickups:0,returns:1,content:<p>CTR-X</p>}]}/>;
  await act(async()=>{root.render(<AgencyViews ar={ar} alerts={0} home={home} activity="activity" finance="finance" operations="ops"/>);});
  const click=async(selector:string)=>{await act(async()=>{host.querySelector<HTMLButtonElement>(selector)!.click();});};
  expect(host.textContent).not.toContain("CTR-X");
  await click("button[aria-expanded]");
  expect(host.textContent).toContain("CTR-X");
  await click("nav button:last-child");
  expect(host.querySelector("nav + div")?.hasAttribute("hidden")).toBe(true);
  await click("nav button:first-child");
  expect(host.querySelector("nav + div")?.hasAttribute("hidden")).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());window.history.replaceState(null,"","/");vi.unstubAllGlobals();}
});

it.each([false,true])("opens an alert link and supports tab keys RTL=%s",async ar=>{
 const host=document.createElement("div");document.body.append(host);
 const root=createRoot(host);
 const previous=window.location.pathname+window.location.search+window.location.hash;
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 window.history.replaceState(null,"","/?test=1#suivi");
 try{
  await act(async()=>root.render(<AgencyViews ar={ar} alerts={20} alertsMore home="home" operations="ops" activity="activity" finance="finance"/>));
  const tabs=Array.from(host.querySelectorAll<HTMLButtonElement>('[role=tab]'));
  expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
  expect(tabs[1]?.textContent).toContain("20+");
  tabs[1]!.focus();
  await act(async()=>{tabs[1]!.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}));});
  const next=ar?0:2;
  expect(document.activeElement).toBe(tabs[next]);
  expect(tabs[next]?.getAttribute("aria-selected")).toBe("true");
  expect(window.location.search).toBe("?test=1");
  expect(window.location.hash).toBe(ar?"#vue-ensemble":"#activite");
  await act(async()=>{window.history.replaceState(null,"","/?test=1#suivi");window.dispatchEvent(new HashChangeEvent("hashchange"));});
  expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
 }finally{await act(async()=>root.unmount());host.remove();window.history.replaceState(null,"",previous);vi.unstubAllGlobals();}
});
