// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {AgencyAccessView} from "../components/agency-access-view";
import {agencyAccessMessages} from "../i18n/agency-access";

const refresh=vi.fn();
let emit:(event:string)=>void;
vi.mock("next/navigation",()=>({useRouter:()=>({refresh})}));
vi.mock("./browser",()=>({browserAuthClient:()=>({auth:{
  onAuthStateChange(listener:typeof emit){
    emit=listener;
    return {data:{subscription:{unsubscribe:vi.fn()}}};
  }
}})}));
vi.mock("../components/area-shell",()=>({AreaShell:({children}:{children:React.ReactNode})=>children}));

it("removes agency content on SIGNED_OUT while server refresh is pending",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const host=document.createElement("div"),root=createRoot(host);
  try{
    await act(async()=>root.render(<AgencyAccessView locale="fr" access={{
      status:"authorized",userId:"user",agencyId:"agency",membershipId:"member",agencyName:"Agence exemple"
    }}><p>Dossier fictif</p></AgencyAccessView>));
    expect(host.textContent).toContain("Dossier fictif");
    await act(async()=>emit("SIGNED_OUT"));
    expect(refresh).toHaveBeenCalledOnce();
    expect(host.textContent).not.toContain("Dossier fictif");
    expect(host.textContent).not.toContain("Agence exemple");
    expect(host.textContent).toContain(agencyAccessMessages("fr").states["signed-out"].title);
    expect(host.querySelector('a[href="/fr/sign-in"]')).toBeTruthy();
  }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
