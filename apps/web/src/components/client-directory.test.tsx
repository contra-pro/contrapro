// @vitest-environment jsdom
import {act} from "react";
import {createRoot,type Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {defaultClientQuery,type ClientListItem,type ClientPage} from "../../../../packages/application/src/clients";
import {clientMessages} from "../i18n/clients";
import {ClientList} from "./client-list";
import {readClientListPage} from "./client-list-display";

const a:ClientListItem={id:"10000000-0000-4000-8000-000000000001",firstName:"Amina",lastName:"Zeta",phone:"+212600000000",email:"",city:"Rabat",identityType:"passport"};
const b:ClientListItem={...a,id:"10000000-0000-4000-8000-000000000002",firstName:"Amine",lastName:"Atlas",city:"Casablanca",identityType:"cin"};
const initial:ClientPage={items:[a,b],total:2,query:defaultClientQuery};
const scope="20000000-0000-4000-8000-000000000001:10000000-0000-4000-8000-000000000003";
const send=vi.fn<typeof fetch>();
let host:HTMLDivElement,root:Root;
beforeEach(()=>{
 host=document.createElement("div");document.body.append(host);root=createRoot(host);
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);vi.stubGlobal("fetch",send);send.mockReset();
});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
function click(label:string){[...host.querySelectorAll("button")].find(b=>b.textContent===label)!.click();}
function submit(){host.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));}
function rows(){return [...host.querySelectorAll("tbody th a")].map(a=>a.getAttribute("href"));}
it.each(["fr","ar"] as const)("%s sorts only the visible page and checks permits only on explicit request",async locale=>{
 await act(async()=>root.render(<ClientList locale={locale} initial={initial} canCreate={false} agencyScope={scope}/>));
 expect(host.querySelector("section")?.dir).toBe(locale==="ar"?"rtl":"ltr");
 expect(rows()).toEqual([a,b].map(r=>`/${locale}/app/clients/${r.id}`));
 expect(host.querySelector(`a[href="/${locale}/app/clients/new"]`)).toBeNull();
 expect(host.querySelector("[data-document=passport]")?.textContent).toBe(clientMessages(locale).passport);
 expect(send).not.toHaveBeenCalled();
 await act(async()=>{
  const select=host.querySelector<HTMLSelectElement>("#client-sort")!;
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value")!.set!.call(select,"name-asc");select.dispatchEvent(new Event("change",{bubbles:true}));
 });
 expect(rows()).toEqual([b,a].map(r=>`/${locale}/app/clients/${r.id}`));
 await act(async()=>click(clientMessages(locale).reset));
 expect(rows()).toEqual([a,b].map(r=>`/${locale}/app/clients/${r.id}`));
 expect(send).not.toHaveBeenCalled();
 send.mockResolvedValue(Response.json({total:2,page:1,checked:2,missing:0,failed:0,undated:[],alerts:[]}));
 await act(async()=>click(locale==="ar"?"مراجعة آجال رخص السياقة":"Vérifier les échéances des permis"));
 expect(send).toHaveBeenCalledTimes(1);
 expect(send.mock.calls[0]?.[0]).toBe("/api/licence-deadlines?page=1");
 expect(send.mock.calls[0]?.[1]?.headers).toEqual({"x-agency-scope":scope});
 expect(send.mock.calls[0]?.[1]?.method).toBeUndefined();
 expect(host.textContent).toContain(locale==="ar"?"لا توجد تنبيهات ضمن الصفحة المفحوصة.":"Aucune alerte sur la page vérifiée.");
});
it("retries the exact failed read rather than applying unsubmitted edits",async()=>{
 await act(async()=>root.render(<ClientList locale="fr" initial={initial} canCreate/>));
 send.mockResolvedValueOnce(Response.json({ok:false},{status:503}));
 const search=host.querySelector<HTMLInputElement>("#client-search")!;
 search.value="Atlas";
 await act(async()=>{submit();submit();});
 expect(send).toHaveBeenCalledTimes(1);
 const query={...defaultClientQuery,search:"Atlas"};
 expect(JSON.parse(send.mock.calls[0]?.[1]?.body as string)).toEqual({action:"list",query});
 expect(host.querySelector("tbody")).toBeNull();
 search.value="Unsubmitted";
 send.mockResolvedValueOnce(Response.json({ok:true,page:{items:[b],total:1,query}}));
 await act(async()=>click("Réessayer le chargement"));
 expect(send.mock.calls[1]?.[1]?.body).toBe(send.mock.calls[0]?.[1]?.body);
 expect(rows()).toEqual([`/fr/app/clients/${b.id}`]);
 expect(host.textContent).toContain("Recherche appliquée");
});
it("rejects duplicate, sensitive or mismatched list responses",()=>{
 expect(readClientListPage(initial,defaultClientQuery)).toEqual(initial);
 expect(readClientListPage({...initial,items:[a,a]},defaultClientQuery)).toBeNull();
 expect(readClientListPage({...initial,items:[{...a,licenceNumber:"PRIVATE"},b]},defaultClientQuery)).toBeNull();
 expect(readClientListPage({...initial,query:{...defaultClientQuery,search:"other"}},defaultClientQuery)).toBeNull();
});
it("does not present incomplete licence checks as all clear",async()=>{
 await act(async()=>root.render(<ClientList locale="fr" initial={initial} canCreate={false} agencyScope={scope}/>));
 send.mockResolvedValue(Response.json({total:2,page:1,checked:1,missing:0,failed:0,undated:[],alerts:[]}));
 await act(async()=>click("Vérifier les échéances des permis"));
 expect(host.textContent).toContain("Vérification des permis indisponible.");
 expect(host.textContent).not.toContain("Aucune alerte sur la page vérifiée.");
});
