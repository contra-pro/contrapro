// Real synthetic source assets only. No upload, DOCX converter or provider is invoked.
import {PDFDocument,StandardFonts} from 'pdf-lib';import {zipSync,strToU8} from 'fflate';
export function fixtureConfiguration(locale){
 const fields=['agency.name','contract.number','primaryDriver.fullName','vehicle.registrationNumber','rental.start','rental.end','rental.pickup','rental.returnLocation','rental.dailyRateMinor','rental.depositMinor','rental.totalMinor','custom.test_reference'];
 return {locale,custom:['test_reference'],signatures:[{party:'agency',page:1,x:36,y:650,width:240,height:90},{party:'client',page:1,x:315,y:650,width:240,height:90}],
  mappings:fields.map((field,i)=>({field,required:field!=='contract.number',page:1,x:36,y:75+i*38,width:515,height:25,fontSize:11,rtl:locale==='ar'}))};
}
export async function syntheticPdf(locale){const d=await PDFDocument.create();d.setCreationDate(new Date('2000-01-01T00:00:00Z'));d.setModificationDate(new Date('2000-01-01T00:00:00Z'));d.setTitle(`ContratPro SYNTHETIC ${locale} - NOT A LEGAL CONTRACT`);const p=d.addPage([595,842]),font=await d.embedFont(StandardFonts.Helvetica);
 p.drawText(`ContratPro ${locale.toUpperCase()} - SYNTHETIC ACCEPTANCE ONLY`,{x:36,y:810,size:11,font});
 p.drawText('Unfilled fixture. Arabic text is supplied by the validated rendering font.',{x:36,y:792,size:9,font});
 for(const z of fixtureConfiguration(locale).signatures)p.drawRectangle({x:z.x,y:842-z.y-z.height,width:z.width,height:z.height,borderWidth:1});
 return new Uint8Array(await d.save({useObjectStreams:false}));}
const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function syntheticDocx(locale){const ar=locale==='ar',config=fixtureConfiguration(locale);
 const lines=[ar?'عقد كراء تجريبي — للاختبار فقط':'Contrat de location — TEST SYNTHÉTIQUE',...config.mappings.map(m=>`{{${m.field}}}`),ar?'توقيع الوكالة ثم العميل':'Signature agence puis client'];
 const p=text=>`<w:p>${ar?'<w:pPr><w:bidi/></w:pPr>':''}<w:r><w:rPr><w:rFonts w:ascii="Noto Sans Arabic" w:hAnsi="Noto Sans Arabic" w:cs="Noto Sans Arabic"/><w:sz w:val="20"/>${ar?'<w:rtl/>':''}</w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r></w:p>`;
 return zipSync({
  '[Content_Types].xml':strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
  '_rels/.rels':strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
  'word/document.xml':strToU8(`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map(p).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>`),
 },{mtime:new Date('2000-01-01T00:00:00Z')});
}
