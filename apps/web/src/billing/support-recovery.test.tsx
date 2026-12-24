// @vitest-environment jsdom
import { act } from "react";import { createRoot,type Root } from "react-dom/client";import { afterEach,expect,it,vi } from "vitest";
const {send}=vi.hoisted(()=>({send:vi.fn()}));vi.mock("./client",()=>({sendBilling:send}));import { BillingSupport } from "./history-workspace";import { billingCopy } from "./copy";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let root:Root|undefined;const payment={id:"11111111-1111-4111-8111-111111111111",invoice_reference:"SYNTHETIC",amount_minor:"10001",currency:"MAD",source:"manual",state:"pending",reference:"SYNTHETIC-REFERENCE"};
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;document.body.innerHTML="";send.mockReset();});
async function mount(locale:"fr"|"ar"="fr"){const div=document.createElement("div");document.body.append(div);root=createRoot(div);await act(async()=>root!.render(<BillingSupport locale={locale}/>));await act(async()=>{const select=div.querySelector("select")!;select.value="payments";select.dispatchEvent(new Event("change",{bubbles:true}));});await reason(div,"Preuve synthétique");return div;}
async function reason(div:HTMLElement,text:string){await act(async()=>{const input=div.querySelector("input")!;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(input,text);input.dispatchEvent(new Event("input",{bubbles:true}));});}
function button(div:HTMLElement,text:string){return Array.from(div.querySelectorAll("button")).find(b=>b.textContent===text)!;}
function history(action:string,input:{resource:string}){if(action==="support-page")return{items:input.resource==="payments"?[payment]:[],total:input.resource==="payments"?1:0};return undefined;}
it.each(["fr","ar"] as const)("retains the exact administrative command across read refresh and explicit retry (%s)",async locale=>{let writes=0;send.mockImplementation(async(_locale,action,input)=>{if(action==="support-page")return history(action,input);if(++writes===1)throw Error("unavailable");return {};});const div=await mount(locale),c=billingCopy(locale);await act(async()=>button(div,c.confirm).click());expect(button(div,c.reject).disabled).toBe(true);expect(div.querySelector("input")!.readOnly).toBe(true);await act(async()=>button(div,c.refresh).click());expect(button(div,c.retryOriginal)).toBeDefined();expect(send.mock.calls.filter(c=>c[1]!=="support-page")).toHaveLength(1);await act(async()=>button(div,c.retryOriginal).click());const requests=send.mock.calls.filter(c=>c[1]!=="support-page");expect(requests).toHaveLength(2);expect(requests[1]!.slice(1)).toEqual(requests[0]!.slice(1));expect(requests[1]![3]).toBe(true);expect(button(div,c.retryOriginal)).toBeUndefined();});
it("keeps one in-flight request even before React disables its controls",async()=>{let resolve!:()=>void;send.mockImplementation((_locale,action,input)=>action==="support-page"?Promise.resolve(history(action,input)):new Promise<void>(r=>{resolve=r;}));const div=await mount(),confirm=button(div,billingCopy("fr").confirm);await act(async()=>{confirm.click();confirm.click();});expect(send.mock.calls.filter(c=>c[1]==="confirm")).toHaveLength(1);await act(async()=>resolve());});
it("allows correcting an explicitly refused command instead of retaining false uncertainty",async()=>{send.mockImplementation(async(_locale,action,input)=>{if(action==="support-page")return history(action,input);throw Error("invalid");});const div=await mount(),c=billingCopy("fr");await act(async()=>button(div,c.confirm).click());expect(div.querySelector("input")!.readOnly).toBe(false);expect(button(div,c.retryOriginal)).toBeUndefined();await reason(div,"Preuve corrigée");await act(async()=>button(div,c.confirm).click());const requests=send.mock.calls.filter(c=>c[1]==="confirm");expect(requests).toHaveLength(2);expect(requests[1]![2].requestId).not.toBe(requests[0]![2].requestId);});
it("hides stale support actions after a failed refresh",async()=>{
 send.mockResolvedValue({items:[payment],total:1});
 const div=await mount();
 expect(div.textContent).toContain("SYNTHETIC");
 send.mockRejectedValueOnce(Error("unavailable"));
 await act(async()=>button(div,billingCopy("fr").refresh).click());
 expect(div.textContent).not.toContain("SYNTHETIC");
 expect(div.querySelector('[role="alert"]')).toBeTruthy();
 expect(div.querySelector('[role="status"]')).toBeNull();
});
