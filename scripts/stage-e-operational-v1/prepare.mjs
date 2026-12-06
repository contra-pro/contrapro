// Local preparation only. Deliberately NO generate-secrets/provision/rpc/worker/build/start command.
import {readFile,writeFile,mkdir,lstat} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash,randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
import fontkit from '@pdf-lib/fontkit';import {validateCampaign} from './operations.mjs';import {syntheticPdf,syntheticDocx,fixtureConfiguration} from './fixtures.mjs';
const root=resolve(import.meta.dirname,'../..'),action=process.argv[2],hash=b=>createHash('sha256').update(b).digest('hex');
assert.ok(['check','fixtures','font'].includes(action),'offline preparation actions only');
const campaign=JSON.parse(await readFile(new URL('./campaign.json',import.meta.url)));validateCampaign(campaign);
if(action==='check')console.log(JSON.stringify({status:'OFFLINE_OPERATIONAL_PLAN_VALIDATED_NO_EXECUTION',projectRef:campaign.projectRef,trialDays:campaign.technicalPlan.trial_days,finiteMetrics:Object.keys(campaign.technicalPlan.limits).length,executionAuthorized:false}));
if(action==='fixtures'){
 const verification=resolve(root,'.verification');assert.ok(!(await lstat(verification)).isSymbolicLink());
 const out=resolve(verification,`e-operational-${randomUUID()}`);await mkdir(out,{recursive:false});const files=[];
 for(const locale of ['fr','ar'])for(const [name,bytes]of [[`template-${locale}.pdf`,await syntheticPdf(locale)],[`template-${locale}.docx`,syntheticDocx(locale)],[`config-${locale}.json`,Buffer.from(JSON.stringify(fixtureConfiguration(locale),null,2)+'\n')]]){
  await writeFile(resolve(out,name),bytes,{flag:'wx'});files.push({name,bytes:bytes.length,sha256:hash(bytes)});
 }
 await writeFile(resolve(out,'manifest.json'),JSON.stringify({status:'SYNTHETIC_SOURCE_ASSETS_ONLY_NOT_CONVERTED_NOT_UPLOADED',files},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({status:'SYNTHETIC_FIXTURES_PREPARED_LOCALLY',directory:out,files:files.length,fontEmbeddedInSource:false,docxConverted:false,uploaded:false}));
}
if(action==='font'){
 const file='C:/Windows/Fonts/arial.ttf',bytes=await readFile(file),face=fontkit.create(bytes);
 const samples={fr:'ÀÂÆÇÉÈÊËÎÏÔŒÙÛÜŸàâæçéèêëîïôœùûüÿ ContratPro 0123456789 MAD',ar:'العربية وكالة عقد كراء سيارة العميل السائق توقيع ٠١٢٣٤٥٦٧٨٩'};
 const result=Object.fromEntries(Object.entries(samples).map(([lang,text])=>[lang,[...new Set([...text])].filter(c=>!face.hasGlyphForCodePoint(c.codePointAt(0))).map(c=>`U+${c.codePointAt(0).toString(16).toUpperCase()}`)]));
 console.log(JSON.stringify({status:'LOCAL_FONT_GLYPH_AUDIT_ONLY',font:'existing Windows Arial',sha256:hash(bytes),missingCodepoints:result,licenseApproved:false,visualShapingAccepted:false,fontCopied:false,activeRuntimeChanged:false}));
}
