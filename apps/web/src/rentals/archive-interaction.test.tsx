// @vitest-environment jsdom
import { act } from "react";import { createRoot,type Root } from "react-dom/client";import { afterEach,expect,it,vi } from "vitest";
const {send}=vi.hoisted(()=>({send:vi.fn()}));vi.mock("./workspace",()=>({sendRental:send}));
import { ContractArchive } from "./archive-workspace";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
const item={id:"11111111-1111-4111-8111-111111111111",reference:"CTR-SYNTHETIC",state:"confirme",version:1,createdAt:"2026-12-01T00:00:00Z",start:"2026-12-14T09:00:00Z",end:"2026-12-17T09:00:00Z",client:"Client fictif",vehicle:"TEST-001",archived:false,agencySigned:false,clientSigned:false,completed:false,payment:"unpaid"};
const stamp="2026-12-19T08:00:00.123456Z",page=(reference="CTR-SYNTHETIC",total=1)=>({items:[{...item,reference}],total,asOf:stamp});let root:Root|undefined;
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;document.body.innerHTML="";send.mockReset();});
async function mount(locale:"fr"|"ar"="fr"){const div=document.createElement("div");document.body.append(div);root=createRoot(div);await act(async()=>root!.render(<ContractArchive locale={locale}/>));return div;}
async function search(div:HTMLElement,query:string){await act(async()=>{const input=div.querySelector("input")!;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(input,query);input.dispatchEvent(new Event("input",{bubbles:true}));});await act(async()=>{div.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});}
it.each(["fr","ar"] as const)("recovers a failed initial read without an endless loading state or write (%s)",async locale=>{send.mockRejectedValueOnce(Error("uncertain")).mockResolvedValue(page());const div=await mount(locale);expect(div.querySelector('[role="status"]')).toBeNull();const reload=Array.from(div.querySelectorAll("button")).find(b=>b.textContent===(locale==="ar"?"إعادة تحميل النتائج":"Recharger les résultats"))!;await act(async()=>reload.click());expect(div.textContent).toContain("CTR-SYNTHETIC");expect(div.querySelector('[role="alert"]')).toBeNull();expect(send.mock.calls.every(c=>c[1].action==="archive")).toBe(true);});
it("does not replace filtered results with a late initial response",async()=>{let resolve!:(value:unknown)=>void;send.mockImplementationOnce(()=>new Promise(r=>{resolve=r;})).mockResolvedValue(page("FILTERED"));const div=await mount();await search(div,"Client fictif");expect(div.textContent).toContain("FILTERED");await act(async()=>resolve(page("LATE INITIAL")));expect(div.textContent).toContain("FILTERED");expect(div.textContent).not.toContain("LATE INITIAL");});
it("preserves applied filters and exact asOf when paging after the form changes",async()=>{send.mockResolvedValue(page("MATCH",21));const div=await mount();await search(div,"applied");await act(async()=>{const input=div.querySelector("input")!;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(input,"unsaved filter");input.dispatchEvent(new Event("input",{bubbles:true}));});const next=Array.from(div.querySelectorAll("button")).find(b=>b.textContent==="Suivant")!;await act(async()=>next.click());expect(send.mock.calls.at(-1)![1].input).toMatchObject({query:"applied",page:2,asOf:stamp});});
it("malformed successful readback is an actionable error, not an empty archive",async()=>{send.mockResolvedValue({items:[{}],total:1,asOf:stamp});const div=await mount();expect(div.querySelector('[role="alert"]')).not.toBeNull();expect(div.textContent).not.toContain("Aucun contrat correspondant.");expect(div.querySelector('[role="status"]')).toBeNull();});
it("retries the failed filtered search without showing stale contracts or writing",async()=>{
  send.mockResolvedValueOnce(page("OTHER")).mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce({...page(),items:[{...item,reference:null,state:"brouillon",vehicle:"R3-TEST"}]});
  const div=await mount();
  expect(div.textContent).toContain("OTHER");
  await search(div,"R3-TEST");
  expect(div.textContent).not.toContain("OTHER");
  expect(div.querySelector("a")).toBeNull();
  await act(async()=>div.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(send.mock.calls[2]![1]).toEqual(send.mock.calls[1]![1]);
  expect(send.mock.calls[2]![1]).toMatchObject({action:"archive",input:{query:"R3-TEST",page:1}});
  expect(send.mock.calls.every(call=>call[1].action==="archive")).toBe(true);
  expect(div.querySelector("li")?.textContent).toContain("R3-TEST");
  expect(div.querySelector('[role="alert"]')).toBeNull();
});
