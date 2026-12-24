import {it,expect,vi,afterEach} from "vitest";
import {readFileSync} from "node:fs";
import {PDFDocument} from "pdf-lib";
import {browserPreview} from "./browser-preview";
import {config} from "./fixtures";
afterEach(()=>vi.unstubAllGlobals());
it.each(["fr","ar"] as const)("paints a local unsigned %s preview with the pinned font and a clause",async locale=>{
 const original=await PDFDocument.create();original.addPage();
 const bytes=await original.save();
 const fetch=vi.fn(async()=>new Response(readFileSync("public/fonts/noto-arabic-63111b5b.ttf")));
 vi.stubGlobal("fetch",fetch);
 const preview=await PDFDocument.load(await browserPreview(bytes,{...config,locale,clauses:[{agencyId:"11111111-1111-4111-8111-111111111111",id:"11111111-1111-4111-8111-111111111111",clauseId:"11111111-1111-4111-8111-111111111111",revision:1,enabled:true,title:"Test",fr:"Restitution",ar:"الإرجاع"}]}));
 expect(preview.getTitle()).toContain("UNSIGNED");expect(preview.getPageCount()).toBe(2);
 expect(fetch).toHaveBeenCalledExactlyOnceWith("/fonts/noto-arabic-63111b5b.ttf",{credentials:"omit",mode:"same-origin",redirect:"error"});
});
it("rejects substituted font data",async()=>{
 const doc=await PDFDocument.create();doc.addPage();
 vi.stubGlobal("fetch",async()=>new Response(new Uint8Array(844676)));
 await expect(browserPreview(await doc.save(),config)).rejects.toThrow("unavailable");
});
