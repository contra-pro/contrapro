import {expect,it} from "vitest";
import {PDFArray,PDFDocument,decodePDFRawStream,PDFRawStream} from "pdf-lib";
import {renderDocument} from "./render";
import {config} from "./fixtures";

it("wraps words within the selected second page at the requested origin and rejects clipping",async()=>{
 const doc=await PDFDocument.create();
 doc.addPage([595,842]);doc.addPage([360,420]);
 const original=await doc.save();
 const render=(height:number,text:string)=>renderDocument({original,format:"pdf",font:new Uint8Array(),
    config:{...config,mappings:[{...config.mappings[0]!,page:2,x:88.5,y:108.25,width:65,height}]},
    values:{"agency.name":text}});
 const output=await PDFDocument.load(await render(60,"Agence démo Casablanca"));
 const content=output.getPage(1).node.Contents();
 if(!(content instanceof PDFArray))throw Error("Expected an overlay stream");
 const stream=content.lookup(0,PDFRawStream);
 const ops=Buffer.from(decodePDFRawStream(stream).decode()).toString();
 expect(ops).toContain("88.5 299.75 Tm");
 expect(ops.match(/ Tm/g)).toHaveLength(3);
 await expect(render(14,"Agence démo Casablanca")).rejects.toThrow("invalid");
 await expect(render(100,"abcdef".repeat(40))).rejects.toThrow("invalid");
});
