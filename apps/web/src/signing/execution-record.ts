import { StandardFonts, rgb, type PDFDocument, type PDFFont } from "pdf-lib";
import type { Session, SignatureRecord } from "./model";

// Keep identifiers and ISO timestamps on separate LTR lines, including in Arabic.
const fr = [
  "Annexe de signature simple", "Identifiant de la location", "Identifiant de signature",
  "Version du contrat", "Empreinte du PDF original", "Agence", "Client",
  "Nom saisi", "Nom saisi et signature dessinée", "Agence puis client",
  "Annexe distincte des pages du contrat.",
  "Représentations visuelles sans signature PDF par certificat."
] as const;
const ar = [
  "سجل التوقيع الإلكتروني البسيط", "معرف الكراء", "معرف التوقيع",
  "نسخة العقد", "بصمة الملف الأصلي", "الوكالة", "الزبون",
  "الاسم المكتوب", "الاسم المكتوب والتوقيع المرسوم", "الوكالة ثم الزبون",
  "هذا الملحق منفصل عن صفحات العقد.",
  "التوقيعات المعروضة تمثيل مرئي ولا تتضمن شهادة توقيع رقمية."
] as const;

export async function executionRecord(doc:PDFDocument, session:Session, font:PDFFont,
  agency:SignatureRecord, client:SignatureRecord) {
  const regular=await doc.embedFont(StandardFonts.Helvetica);
  const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  const mono=await doc.embedFont(StandardFonts.Courier);
  const glyphs=new Set(font.getCharacterSet());
  const rtl=session.locale==="ar" && ar.every(line=>[...line].every(ch=>glyphs.has(ch.codePointAt(0)!)));
  const labels=rtl?ar:fr;
  const page=doc.addPage([595,842]);
  const ink=rgb(.06,.13,.24), blue=rgb(.12,.31,.76), soft=rgb(.94,.96,1), muted=rgb(.26,.33,.43);
  function line(text:string,y:number,face:PDFFont,size:number,color=ink,right=rtl,margin=48){
    size=Math.min(size,(595-2*margin)*size/face.widthOfTextAtSize(text,size));
    const x=right?595-margin-face.widthOfTextAtSize(text,size):margin;
    page.drawText(text,{x,y,font:face,size,color});
  }
  function caption(value:string,y:number,size=11,color=muted){
    line(value,y,rtl?font:bold,size,color);
  }
  page.drawRectangle({x:0,y:834,width:595,height:8,color:blue});
  line("SmartRentSign",784,bold,17,blue,false);
  line("1 / 1",784,regular,10,muted,true);
  caption(labels[0],730,22,ink);
  caption(labels[10],702,11);
  for(const [i,label,value] of [
    [0,labels[1],session.rentalId],[1,labels[2],session.id],
    [2,labels[3],String(session.original.rentalVersion)]
  ] as const){
    caption(label,650-i*57);
    line(value,630-i*57,regular,11);
  }
  page.drawRectangle({x:36,y:433,width:523,height:63,color:soft});
  caption(labels[4],472,11,blue);
  line(session.original.checksum,450,mono,10);
  caption(labels[9],390,16,ink);
  for(const [i,label,sig] of [[0,labels[5],agency],[1,labels[6],client]] as const){
    const y=347-i*96;
    caption(label,y,13,blue);
    line(new Date(sig.at).toISOString(),y-22,regular,11);
    line("UTC",y-22,bold,9,muted,!rtl);
    caption(sig.drawing?labels[8]:labels[7],y-43);
    if(sig.drawing)line("drawn-v1",y-43,regular,9,muted,!rtl);
  }
  page.drawRectangle({x:48,y:121,width:499,height:1,color:soft});
  caption(labels[11],91,10);
  line("SHA-256",472,bold,9,muted,!rtl);
}
