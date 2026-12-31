// @vitest-environment jsdom
import { act } from "react";import { createRoot,type Root } from "react-dom/client";import { afterEach,expect,it,vi } from "vitest";
const {send}=vi.hoisted(()=>({send:vi.fn()}));vi.mock("./workspace",()=>({sendRental:send}));
import { ContractArchive } from "./archive-workspace";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
const item={id:"11111111-1111-4111-8111-111111111111",reference:"CTR-SYNTHETIC",state:"confirme",version:1,createdAt:"2026-12-01T00:00:00Z",start:"2026-12-14T09:00:00Z",end:"2026-12-17T09:00:00Z",client:"Client fictif",vehicle:"TEST-001",archived:false,agencySigned:false,clientSigned:false,completed:false,payment:"unpaid"};
const stamp="2026-12-19T08:00:00.123456Z",page=(reference="CTR-SYNTHETIC",total=1)=>({items:[{...item,reference}],total,asOf:stamp});let root:Root|undefined;
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;document.body.innerHTML="";send.mockReset();});
async function mount(locale:"fr"|"ar"="fr"){const div=document.createElement("div");document.body.append(div);root=createRoot(div);await act(async()=>root!.render(<ContractArchive locale={locale}/>));return div;}
it.each(["fr","ar"] as const)("counts visible records only and applies archive filter in %s",async locale=>{
  send.mockResolvedValue({...page("CTR-A",24),items:[{...item,state:"termine",archived:true},{...item,id:"22222222-2222-4222-8222-222222222222",reference:"CTR-B"}]});
  const host=await mount(locale);
  expect(host.querySelector('[data-archived="yes"] b')?.textContent).toBe("1");
  expect(host.querySelector('[data-archived="no"] b')?.textContent).toBe("1");
  expect(host.querySelector('[role="status"]')?.textContent).toContain("24");
  expect(host.querySelectorAll("li button").length).toBe(1);
  const filter=host.querySelector("select")!;
  await act(async()=>{filter.value="no";filter.dispatchEvent(new Event("change",{bubbles:true}));});
  await act(async()=>{host.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
  expect(send.mock.calls.at(-1)![1]).toMatchObject({action:"archive",input:{archived:"no",page:1}});
  expect(send.mock.calls.every(call=>call[1].action==="archive")).toBe(true);
});
