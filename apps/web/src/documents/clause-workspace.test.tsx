// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
const {send}=vi.hoisted(()=>({send:vi.fn()}));
vi.mock("./client",()=>({sendDocument:send}));
import { ClauseManager } from "./clause-workspace";
import type { ClauseVersion } from "./clauses";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let root:Root|undefined;
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;document.body.innerHTML="";send.mockReset();});
async function mount(locale:"fr"|"ar"="fr"){
 const div=document.createElement("div");document.body.append(div);root=createRoot(div);await act(async()=>root!.render(<ClauseManager locale={locale}/>));return div;
}
async function fill(div:HTMLElement){await act(async()=>{
 for(const [selector,value]of [["form input:not([type=checkbox])","  Clause test  "],["textarea[lang=fr]","Texte français"],["textarea[lang=ar]","نص تجريبي"]]){
  const e=div.querySelector(selector!) as HTMLInputElement|HTMLTextAreaElement;
  const prototype=e.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype,"value")!.set!.call(e,value);e.dispatchEvent(new Event("input",{bubbles:true}));
 }
});}
async function submit(div:HTMLElement,twice=false){await act(async()=>{div.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));if(twice)div.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});}
const writes=()=>send.mock.calls.filter(c=>c[1]==="clause-save");
const verify=(div:HTMLElement)=>Array.from(div.querySelectorAll("button")).find(b=>b.textContent==="Vérifier la sauvegarde"||b.textContent==="التحقق من الحفظ")!;
function persisted():ClauseVersion{const input=writes()[0]![2];return{id:"11111111-1111-4111-8111-111111111111",agencyId:"22222222-2222-4222-8222-222222222222",clauseId:input.id,revision:input.expectedRevision+1,title:input.title.trim(),fr:input.fr,ar:input.ar,enabled:input.enabled};}

it.each(["fr","ar"] as const)("has no misleading replay action on initial successful load (%s)",async locale=>{
 send.mockResolvedValue([]);const div=await mount(locale);expect(send.mock.calls.map(c=>c[1])).toEqual(["clauses"]);expect(div.textContent).not.toContain(locale==="ar"?"إعادة المحاولة بنفس المعلمات":"Réessayer avec les mêmes paramètres");expect(verify(div)).toBeUndefined();
});
it("retries a failed initial read without issuing any mutation",async()=>{
 send.mockRejectedValueOnce(Error("unavailable")).mockResolvedValue([]);const div=await mount();const button=Array.from(div.querySelectorAll("button")).find(b=>b.textContent==="Recharger les clauses")!;
 expect(button).toBeDefined();await act(async()=>button.click());expect(send.mock.calls.map(c=>c[1])).toEqual(["clauses","clauses"]);expect(div.querySelector('[role="alert"]')).toBeNull();
});
it.each(["fr","ar"] as const)("locks uncertain save and reconciles exact persisted revision by reading only (%s)",async locale=>{
 let history:ClauseVersion[]=[];send.mockImplementation(async(_locale,action)=>{if(action==="clauses")return history;throw Error("unavailable");});const div=await mount(locale);await fill(div);await submit(div,true);
 expect(writes()).toHaveLength(1);expect(writes()[0]![2]).toMatchObject({title:"  Clause test  ",fr:"Texte français",ar:"نص تجريبي",expectedRevision:0});expect(div.querySelector("fieldset")!.disabled).toBe(true);
 await submit(div);expect(writes()).toHaveLength(1);history=[persisted()];await act(async()=>verify(div).click());expect(writes()).toHaveLength(1);expect(div.querySelector("fieldset")!.disabled).toBe(false);expect((div.querySelector("form input") as HTMLInputElement).value).toBe("");expect(verify(div)).toBeUndefined();expect(div.querySelector('[role="status"]')!.textContent).toBe(locale==="ar"?"تم الحفظ.":"Enregistré.");
});
it.each(["absent","different-content","duplicate-revision","malformed"] as const)("does not infer save success from %s readback",async mismatch=>{
 let history:unknown=[];send.mockImplementation(async(_locale,action)=>{if(action==="clauses")return history;throw Error("unavailable");});const div=await mount();await fill(div);await submit(div);const v=persisted();history=mismatch==="absent"?[]:mismatch==="different-content"?[{...v,fr:"Autre texte"}]:mismatch==="duplicate-revision"?[v,{...v,id:"33333333-3333-4333-8333-333333333333"}]:[{}];await act(async()=>verify(div).click());expect(writes()).toHaveLength(1);expect(div.querySelector("fieldset")!.disabled).toBe(true);expect(verify(div)).toBeDefined();expect((div.querySelector("form input") as HTMLInputElement).value).toBe("  Clause test  ");
});
it("does not replay a successful write when its following history reload fails",async()=>{
 let reads=0;send.mockImplementation(async(_locale,action)=>{if(action==="clauses"){reads++;if(reads===2)throw Error("unavailable");return [];}return persisted();});const div=await mount();await fill(div);await submit(div,true);expect(writes()).toHaveLength(1);const button=Array.from(div.querySelectorAll("button")).find(b=>b.textContent==="Recharger les clauses")!;await act(async()=>button.click());expect(writes()).toHaveLength(1);expect(div.querySelector("fieldset")!.disabled).toBe(false);
});
it.each(["malformed","wrong-clause","wrong-revision"] as const)("retains uncertainty after a successful transport with %s acknowledgement",async mismatch=>{
 send.mockImplementation(async(_locale,action)=>{if(action==="clauses")return [];const v=persisted();return mismatch==="malformed"?{}:mismatch==="wrong-clause"?{...v,clauseId:"33333333-3333-4333-8333-333333333333"}:{...v,revision:v.revision+1};});const div=await mount();await fill(div);await submit(div);expect(writes()).toHaveLength(1);expect(div.querySelector("fieldset")!.disabled).toBe(true);expect(verify(div)).toBeDefined();
});
it("keeps the form editable after a definite validation refusal",async()=>{
 send.mockImplementation(async(_locale,action)=>{if(action==="clauses")return [];throw Error("invalid");});const div=await mount();await fill(div);await submit(div);expect(writes()).toHaveLength(1);expect(div.querySelector("fieldset")!.disabled).toBe(false);expect(verify(div)).toBeUndefined();expect(div.querySelector('[role="alert"]')).not.toBeNull();
});
