import {it,expect} from "vitest";
import {PDFDocument,PDFName,degrees} from "pdf-lib";
import {config} from "./fixtures";
import {validateUpload} from "./uploads";
import {dimensions,singlePage,adjust} from "./placement";

it("reads distinct local page dimensions and rejects missing pages, overflowing fields and signatures before admission",async()=>{
  const pdf=await PDFDocument.create();
  pdf.addPage([200,50]);pdf.addPage([400,600]);
  const bytes=await pdf.save();
  expect(await dimensions(new File([Uint8Array.from(bytes)],"test.pdf"))).toEqual([{width:200,height:50},{width:400,height:600}]);
  const verify=(page:number,x:number,y:number)=>validateUpload(bytes,"test.pdf","application/pdf",{...config,
    signatures:[{party:"agency",page,x,y,width:100,height:40}]});
  await expect(verify(2,300,560)).resolves.toBe("pdf");
  await expect(verify(3,0,0)).rejects.toThrow("invalid");
  await expect(verify(2,301,560)).rejects.toThrow("invalid");
  await expect(verify(2,300,561)).rejects.toThrow("invalid");
  await expect(validateUpload(bytes,"test.pdf","application/pdf",{...config,mappings:[{...config.mappings[0]!,x:21}]})).rejects.toThrow("invalid");
});

it("isolates the selected background without annotations or changes to the source",async()=>{
  const pdf=await PDFDocument.create();
  pdf.addPage([595,842]);
  const page=pdf.addPage([650,490]);
  page.drawText("FR 02");
  const annots=PDFName.of("Annots");
  page.node.set(annots,pdf.context.obj([]));
  const copy=await PDFDocument.load(await singlePage(pdf,1));
  expect(copy.getPageCount()).toBe(1);
  expect(copy.getPage(0).getSize()).toEqual({width:650,height:490});
  expect(copy.getPage(0).node.Contents()).toBeDefined();
  expect(copy.getPage(0).node.has(annots)).toBe(false);
  expect(page.node.has(annots)).toBe(true);
});

it("refuses rotated, shifted and cropped pages instead of silently moving the overlay",async()=>{
  for(const kind of ["rotate","shift","crop"]){
    const pdf=await PDFDocument.create();
    const page=pdf.addPage([595,842]);
    if(kind==="rotate")page.setRotation(degrees(90));
    if(kind==="shift")page.setMediaBox(10,10,595,842);
    if(kind==="crop")page.setCropBox(0,0,500,800);
    await expect(dimensions(new File([Uint8Array.from(await pdf.save())],"page.pdf"))).rejects.toThrow();
  }
});

it("bounds a moved or resized zone to fractional page edges",()=>{
  const size={width:595.25,height:841.75};
  const box={page:2,x:12,y:30,width:120,height:48};
  expect(adjust(box,size,700,900,false)).toEqual({...box,x:475.25,y:793.75});
  expect(adjust(box,size,700,900,true)).toEqual({...box,width:583.25,height:811.75});
});
