// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {AgencySigning} from "./workspace";
import {signingMessages} from "./messages";

it("hides invitation credentials after refreshing a completed session",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const row={id:"one",rentalId:"local",version:1,expiresAt:"2026-12-26T13:00:00Z"};
  const replies:unknown[]=[[{...row,state:"agency_signed"}],{url:"/fixture",code:"synthetic"},[{...row,state:"awaiting_client"}],[{...row,state:"completed"},{...row,id:"other",state:"awaiting_client"}]];
  vi.stubGlobal("fetch",vi.fn(async()=>Response.json({ok:true,value:replies.shift()})));
  const div=document.createElement("div"),root=createRoot(div),c=signingMessages("fr");
  const click=async(label:string)=>act(async()=>{Array.from(div.querySelectorAll("button")).find(b=>b.textContent===label)!.click();});
  try{
    await act(async()=>root.render(<AgencySigning rentalId="local" artifacts={[]} locale="fr"/>));
    await click(c.invite);
    const linkField=div.querySelector<HTMLInputElement>("input[readonly]");expect(linkField?.value).toBe("/fixture");expect(linkField?.type).toBe("password");await click("Afficher le lien");expect(linkField?.type).toBe("text");await click("Masquer le lien");expect(linkField?.type).toBe("password");
    await click(c.reload);
    expect(div.querySelector("textarea,input[readonly]")).toBeNull();
    expect(div.textContent).not.toContain("2026-12-26T");
  }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});

it.each(["fr","ar"] as const)("distinguishes signing failures and recovers by reading only in %s",async locale=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const fetcher=vi.fn()
    .mockResolvedValueOnce(Response.json({code:"unavailable"},{status:503}))
    .mockResolvedValueOnce(Response.json({code:"forbidden"},{status:403}))
    .mockResolvedValueOnce(Response.json({ok:true,value:[{rentalId:"other"}]}))
    .mockResolvedValueOnce(Response.json({ok:true,value:[]}));
  vi.stubGlobal("fetch",fetcher);
  const div=document.createElement("div"),root=createRoot(div),c=signingMessages(locale);
  try{
    await act(async()=>root.render(<AgencySigning rentalId="local" artifacts={[]} locale={locale}/>));
    for(const message of [c.errors.unavailable,c.errors.forbidden,c.errors.unavailable]){
      expect(div.querySelector('[role="alert"]')?.textContent).toBe(message);
      expect(div.querySelector("fieldset")?.disabled).toBe(true);
      await act(async()=>{Array.from(div.querySelectorAll("button")).find(b=>b.textContent===c.reload)!.click();});
    }
    expect(div.textContent).toContain(c.empty);
    expect(div.querySelector('[role="alert"]')).toBeNull();
    expect(fetcher.mock.calls.map(([,init])=>JSON.parse(init.body).action)).toEqual(Array(4).fill("list"));
  }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
