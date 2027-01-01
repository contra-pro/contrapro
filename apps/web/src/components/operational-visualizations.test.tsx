// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,it,vi} from "vitest";
import {OperationalVisualizations} from "./operational-visualizations";
import {priorityCount} from "./daily-priorities";
import type {Overview} from "./operational-model";
const at=Date.parse("2027-01-01T08:00:00Z");
const off={status:"restricted"} as const;
const data:Overview={rentals:{status:"ready",groups:{active:[],drafts:[],activity:[],returns:[],pickups:[]}},signing:off,delivery:off,sheets:off};
it("counts bounded follow-up entries, excluding activity and active rentals",()=>{
 const row={id:"r",state:"confirme",reference:null};
 const result:Overview={...data,rentals:{status:"ready",groups:{active:[row],activity:[row],pickups:Array(20).fill(row),returns:[row],drafts:[]}},signing:{status:"error"}};
 expect(priorityCount(result)).toEqual({count:21,more:true});
 expect(priorityCount(data)).toEqual({count:0,more:false});
});
it.each(["fr","ar"] as const)("distinguishes zero and unavailable %s",locale=>{
 const empty=renderToStaticMarkup(<OperationalVisualizations locale={locale} rows={[]} data={data} at={at}/>);
 const missing=renderToStaticMarkup(<OperationalVisualizations locale={locale} rows={null} data={data} at={at}/>);
 expect(empty).toContain('data-period-days="7"');
 expect(missing).not.toContain('data-period-days=');
 expect(empty).toContain(locale==="fr"?"Aucun mouvement prévu":"لا توجد حركات مبرمجة");
 expect(missing).toContain(locale==="fr"?"Les contrats ne sont pas disponibles":"العقود غير متاحة");
});
it.each(["fr","ar"] as const)("switches period locally %s",async locale=>{
 const host=document.createElement("div"),root=createRoot(host);
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);vi.stubGlobal("fetch",vi.fn());
 try{
  await act(async()=>root.render(<OperationalVisualizations locale={locale} rows={[]} data={data} at={at}/>));
  expect(host.querySelector('[data-period-days]')?.getAttribute('data-period-days')).toBe('7');
  await act(async()=>host.querySelectorAll<HTMLButtonElement>('button')[1]!.click());
  expect(host.querySelector('[data-period-days]')?.getAttribute('data-period-days')).toBe('30');
  expect(host.querySelectorAll<HTMLInputElement>('input[type=date]')[0]?.value).toBe("2026-12-03");
  expect(fetch).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});

it.each(["fr","ar"] as const)("fits seven activity labels and preserves the long-period chart %s",async locale=>{
 const host=document.createElement("div"),root=createRoot(host);
 const row={id:"r",state:"termine",reference:"CTR-1",at:new Date(at).toISOString()};
 const withActivity:Overview={...data,rentals:{status:"ready",groups:{activity:[row]}}};
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 try{
  await act(async()=>root.render(<OperationalVisualizations locale={locale} rows={[]} data={withActivity} at={at}/>));
  const timeline=()=>host.querySelector<HTMLOListElement>(".op-timeline")!;
  expect(timeline().children).toHaveLength(7);
  expect(timeline().style.minWidth).toBe("224px");
  await act(async()=>host.querySelectorAll<HTMLButtonElement>("button")[1]!.click());
  expect(timeline().children).toHaveLength(30);
  expect(timeline().style.minWidth).toBe("1260px");
 }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
