import {describe,expect,it} from 'vitest';import {PDFDocument} from 'pdf-lib';import {unzipSync,strFromU8} from 'fflate';
import {fixtureConfiguration,syntheticPdf,syntheticDocx} from './fixtures.mjs';
import {configuration,requiredValues} from '../../apps/web/src/documents/model';
import {docx,pdf} from '../../apps/web/src/documents/uploads';
import {fillDocx,renderDocument} from '../../apps/web/src/documents/render';
describe('operational source fixtures only, never uploaded or converted',()=>{
 for(const locale of ['fr','ar'] as const){
  it(`${locale}: real PDF and DOCX pass current upload/configuration contracts`,async()=>{
   const config=configuration(fixtureConfiguration(locale));expect(config.signatures.map(z=>z.party)).toEqual(['agency','client']);
   const source=await syntheticPdf(locale);await pdf(source);expect((await PDFDocument.load(source)).getPageCount()).toBe(1);expect(source).toEqual(await syntheticPdf(locale));
   const word=syntheticDocx(locale);docx(word);expect(configuration(config).locale).toBe(locale);
   const body=strFromU8(unzipSync(word)['word/document.xml']!);expect(body).toContain('{{agency.name}}');if(locale==='ar')expect(body).toContain('<w:bidi/>');
  });
  it(`${locale}: whole-run DOCX placeholders fill; converter absence never claims success`,async()=>{
   const config=configuration(fixtureConfiguration(locale)),values=Object.fromEntries(config.mappings.map(m=>[m.field,'Synthetic 01']));requiredValues(config,values);
   const filled=fillDocx(syntheticDocx(locale),config,values);expect(strFromU8(unzipSync(filled)['word/document.xml']!)).not.toContain('{{');
   await expect(renderDocument({original:syntheticDocx(locale),format:'docx',config,values,font:new Uint8Array()})).rejects.toThrow('unsupported');
  });
 }
 it('rejects incomplete required input rather than generating a success artifact',()=>{expect(()=>requiredValues(configuration(fixtureConfiguration('fr')),{})).toThrow('missing-values');});
});
