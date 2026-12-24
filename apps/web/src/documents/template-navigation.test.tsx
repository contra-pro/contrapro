// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {TemplateLibrary} from "./workspace";
import {sendDocument} from "./client";
import {config} from "./fixtures";

vi.mock("./client",()=>({sendDocument:vi.fn()}));

for(const locale of ["fr","ar"] as const){
  it(locale+" separates an empty library from the file chooser",async()=>{
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
    const el=document.createElement("div"),root=createRoot(el);
    vi.mocked(sendDocument).mockReset().mockResolvedValue([]);
    try{
      await act(async()=>root.render(<TemplateLibrary locale={locale}/>));
      expect(el.querySelector("#template-library")?.textContent).toContain(locale==="fr"?"Aucun modèle":"لا توجد نماذج");
      expect(el.querySelector("form")?.hidden).toBe(true);
      await act(async()=>el.querySelector<HTMLButtonElement>("[data-import]")!.click());
      expect(el.querySelector("form")?.hidden).toBe(false);
      expect(el.querySelector("#template-library")).toBeNull();
      expect(el.querySelector("[data-save]")).toBeNull();
      expect(sendDocument).toHaveBeenCalledTimes(1);
    }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
  });
}
it("keeps existing placements and separates new agency and client zones before confirmation",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  vi.mocked(sendDocument).mockReset().mockResolvedValue([{name:"Test",id:"one",versions:[{id:"two",revision:2,config,format:"pdf"}]}]);
  const el=document.createElement("div"),root=createRoot(el);
  const click=(selector:string)=>act(async()=>el.querySelector<HTMLButtonElement>(selector)!.click());
  try{
    await act(async()=>root.render(<TemplateLibrary locale="fr"/>));
    await click("#template-library fieldset button");
    await act(async()=>{el.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
    await click("[data-party=agency]");
    await click("[data-party=client]");
    const rect=(id:string)=>el.querySelector('[data-box="'+id+'"]')!;
    expect(rect("m0").getAttribute("x")).toBe("20");
    expect(Number(rect("s1").getAttribute("x"))).toBeGreaterThan(Number(rect("s0").getAttribute("x"))+Number(rect("s0").getAttribute("width")));
    await click("[data-review]");
    expect(el.querySelector<HTMLButtonElement>("[data-save]")?.disabled).toBe(true);
    expect(sendDocument).toHaveBeenCalledTimes(1);
  }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
