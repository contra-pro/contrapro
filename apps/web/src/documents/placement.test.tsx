// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {Placement} from "./placement";
import {config} from "./fixtures";
import type {Configuration} from "./model";

const value:Configuration={...config,signatures:[{party:"client",x:20,y:37,width:100,height:30,page:1}]};
for(const locale of ["fr","ar"] as const){
  it(locale+" moves from the physical left, clamps the box and preserves the other fields",async()=>{
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
    const el=document.createElement("div"),root=createRoot(el),change=vi.fn();
    try{
      await act(async()=>root.render(<Placement value={value} file={null} format="pdf" locale={locale} change={change}/>));
      const select=el.querySelector("select")!;
      await act(async()=>{select.value="s0";select.dispatchEvent(new Event("change",{bubbles:true}));});
      const svg=el.querySelector("svg")!;
      svg.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",shiftKey:true,bubbles:true}));
      expect(change.mock.calls[0]![0]).toEqual({...value,signatures:[{...value.signatures[0],x:30}]});
      vi.spyOn(svg,"getBoundingClientRect").mockReturnValue(new DOMRect(0,0,200,300));
      svg.dispatchEvent(new MouseEvent("click",{clientX:199,clientY:299,bubbles:true}));
      expect(change.mock.calls[1]![0].signatures[0]).toMatchObject({x:495,y:812,party:"client"});
      await act(async()=>root.render(<Placement value={value} file={null} format="docx" locale={locale} change={change}/>));
      expect(el.querySelector("code")?.textContent).toBe("{{agency.name}}");
      expect(el.querySelectorAll("option")).toHaveLength(1);
    }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
  });
}
