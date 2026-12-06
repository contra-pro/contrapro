// @vitest-environment jsdom
import {act} from "react";
import {createRoot,type Root} from "react-dom/client";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {AgencyNavigation} from "./agency-navigation";
let host:HTMLDivElement,root:Root;
beforeEach(()=>{vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);host=document.createElement("div");document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
it.each([
 {rentals:true,features:{archive:true},visible:true},
 {rentals:true,features:{archive:false},visible:false},
 {rentals:true,features:undefined,visible:false},
 {rentals:true,features:{archive:"true"},visible:false},
 {rentals:false,features:{archive:true},visible:false},
])("only shows Archives for a strict verified sub-capability: %j",async({rentals,features,visible})=>{
 vi.stubGlobal("fetch",vi.fn(async()=>({ok:true,json:async()=>({ok:true,capabilities:{rentals},features})})));
 await act(async()=>root.render(<AgencyNavigation locale="fr"/>));
 expect(!!host.querySelector('a[href="/fr/app/archive"]')).toBe(visible);
 expect(!!host.querySelector('a[href="/fr/app/rentals"]')).toBe(rentals);
});
it("fails closed on navigation transport failure",async()=>{
 vi.stubGlobal("fetch",vi.fn(async()=>{throw Error("synthetic unavailable");}));await act(async()=>root.render(<AgencyNavigation locale="ar"/>));expect(host.querySelector('a[href="/ar/app/archive"]')).toBeNull();
});
