import {afterEach,expect,it,vi} from "vitest";
import {sendDelivery} from "../delivery/client";
import {sendBilling} from "../billing/client";
import {sendSheets} from "../sheets/client";
import {sendDocument} from "./client";
import {pdfDownload} from "./response";
afterEach(()=>vi.unstubAllGlobals());
it.each([sendDelivery,sendBilling,sendSheets,sendDocument])("refuses missing acknowledgement and redirects for %s",async send=>{
 const request=vi.fn(async()=>Response.json({ok:true}));
 vi.stubGlobal("fetch",request);
 await expect(send("fr","dashboard",{})).rejects.toThrow();
 expect(request).toHaveBeenCalledWith(expect.stringMatching(/^\/fr\/app\//),expect.objectContaining({redirect:"error"}));
});
it("distinguishes a PDF from an HTML error or JSON response",async()=>{
 const data=(body:string,type:string)=>new Response(body,{headers:{"content-type":type}});
 await expect(pdfDownload(data("error","application/pdf"))).rejects.toThrow();
 await expect(pdfDownload(data("%PDF-","text/html"))).rejects.toThrow();
 expect((await pdfDownload(data("%PDF-1.7","application/pdf"))).size).toBe(8);
});
