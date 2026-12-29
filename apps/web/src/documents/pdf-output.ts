import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {DocumentFault,type Configuration} from "./model";
import {casablancaDisplay} from "../rentals/casablanca-zone";
/** Readable dates on PDF overlays; stored values stay untouched. */
export function displayValue(value:string){
  const day=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if(day)return `${day[3]}/${day[2]}/${day[1]}`;
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(value))return value;
  const instant=Date.parse(value);
  if(!Number.isFinite(instant))return value;
  const local=casablancaDisplay(instant).toISOString();
  return `${local.slice(8,10)}/${local.slice(5,7)}/${local.slice(0,4)} ${local.slice(11,16)}`;
}
export function checkPlacement(document:PDFDocument,config:Configuration){
  const pages=document.getPages();
  for(const box of [...config.mappings,...config.signatures,...(config.logo?[config.logo]:[])]){
    const page=pages[box.page-1];
    if(!page||box.x+box.width>page.getWidth()||box.y+box.height>page.getHeight())throw new DocumentFault("invalid");
  }
}

export async function paintDocument(doc:PDFDocument,config:Configuration,input:{format:"pdf"|"docx";font:Uint8Array;values:Record<string,string>;preview?:boolean;standardAmendment?:boolean}){
  doc.registerFontkit(fontkit);
  let font; try { font = input.font.length ? await doc.embedFont(input.font, { subset: true }) : await doc.embedFont(StandardFonts.Helvetica); } catch { throw new DocumentFault("unsupported"); }
  const glyphs = new Set(font.getCharacterSet());
  const pages = doc.getPages();
  checkPlacement(doc,config);
  if (config.logo) {
    try { const image = await doc.embedPng(config.logo.data); const z = config.logo;
      pages[z.page - 1]!.drawImage(image, { x: z.x, y: pages[z.page - 1]!.getHeight() - z.y - z.height, width: z.width, height: z.height });
    } catch { throw new DocumentFault("unsupported"); }
  }
  // DOCX text stays in its original runs; PDF mappings are overlays, never reflowed silently.
  if (input.format === "pdf") for (const mapping of config.mappings) {
    const value = displayValue(input.values[mapping.field] ?? ""); if (!value) continue;
    if ([...value].some(c => !glyphs.has(c.codePointAt(0)!))) throw new DocumentFault("unsupported");
    const page=pages[mapping.page-1]!,size=mapping.fontSize;
    const pitch=Math.ceil(font.heightAtSize(size));
    let offset=0;
    for(const paragraph of value.split("\n")){
      let line="";
      const draw=()=>{
        if(offset+font.heightAtSize(size)>mapping.height)throw new DocumentFault("invalid");
        const width=font.widthOfTextAtSize(line,size);
        if(width>mapping.width)throw new DocumentFault("invalid");
        if(line)page.drawText(line,{x:mapping.rtl?mapping.x+mapping.width-width:mapping.x,
          y:page.getHeight()-mapping.y-size-offset,size,font});
        offset+=pitch;
      };
      if(font.widthOfTextAtSize(paragraph,size)<=mapping.width)line=paragraph;
      else for(const word of paragraph.split(" ")){
        const next=line?line+" "+word:word;
        if(font.widthOfTextAtSize(next,size)>mapping.width){
          if(!line)throw new DocumentFault("invalid");
          draw();line=word;
        }else line=next;
      }
      draw();
    }
  }
  // Agency wording is an explicit appendix, never an overlay of existing legal text.
  // Each complete line is measured before drawing; no clipping or silent omission.
  let appendix: ReturnType<PDFDocument["addPage"]> | undefined, y = 0;
  for (const clause of config.clauses ?? []) {
    if (!clause.enabled) continue;
    const text = `${clause.title}\n${clause[config.locale]}`;
    for (const paragraph of text.split("\n")) {
      let line = "";
      const draw = () => {
        if (!appendix || y < 48) { if (doc.getPageCount() >= 50) throw new DocumentFault("invalid"); appendix = doc.addPage([595,842]); y = 794; }
        const width = font.widthOfTextAtSize(line,11);
        appendix.drawText(line,{x:config.locale === "ar" ? 547-width : 48,y,size:11,font}); y -= 17; line = "";
      };
      for (const word of paragraph.split(/\s+/)) {
        if ([...word].some(c => !glyphs.has(c.codePointAt(0)!))) throw new DocumentFault("unsupported");
        if (font.widthOfTextAtSize(word,11)>499) throw new DocumentFault("invalid");
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next,11)>499) draw();
        line = line ? `${line} ${word}` : word;
      }
      draw();
    }
    y -= 17;
  }
  if(input.standardAmendment){
    const footer=await doc.embedFont(StandardFonts.Helvetica);
    const all=doc.getPages();
    all.forEach((page,i)=>page.drawText("Page "+(i+1)+" / "+all.length,{font:footer,x:515,y:22,size:8,color:rgb(.27,.31,.4)}));
  }
  if (input.preview) {
    const labelFont = await doc.embedFont(StandardFonts.Helvetica);
    for (const page of doc.getPages()) {
      // Add a notice strip rather than covering an agency's existing footer/text.
      const width=page.getWidth(),height=page.getHeight();
      page.setSize(width,height+24);page.setCropBox(0,0,width,height+24);page.translateContent(0,24);
      page.drawText("APERCU NON FINAL / UNSIGNED PREVIEW",{x:12,y:8,size:9,font:labelFont,color:rgb(0.7,0,0)});
    }
    doc.setTitle("APERCU NON FINAL - UNSIGNED PREVIEW");
  }
  // Stable metadata avoids introducing generation-time wall clock data into retries.
  doc.setCreationDate(new Date("2000-01-01T00:00:00Z")); doc.setModificationDate(new Date("2000-01-01T00:00:00Z"));
  return doc.save({ useObjectStreams: false });
}
