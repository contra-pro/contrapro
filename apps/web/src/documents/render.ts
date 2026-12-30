import {standardContractBase64,standardContractConfig} from "./standard-contract";
import {standardAmendmentBase64,useStandardAmendment} from "./standard-amendment";
import type {PDFDocument} from "pdf-lib";
import {paintDocument} from "./pdf-output";
import { strFromU8, strToU8, zipSync } from "fflate";
import { configuration, DocumentFault, requiredValues, type Configuration } from "./model";
import { docx, pdf } from "./uploads";
import { casablancaDisplay } from "../rentals/casablanca-zone";

function wordValue(key:string, value:string) {
  if (key==="contract.issueDate" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split("-").reverse().join("/");
  if (!["rental.start","rental.end","amendment.oldEnd","amendment.newEnd"].includes(key) ||
      !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:\d\d)$/.test(value)) return value;
  const instant=Date.parse(value);
  if (!Number.isFinite(instant)) throw new DocumentFault("invalid");
  const civil=casablancaDisplay(instant).toISOString();
  return civil.slice(0,10).split("-").reverse().join("/")+" "+civil.slice(11,civil.slice(17,19)==="00"?16:19);
}

export interface DocxConverter {
  /** Isolated, network-denied worker; reject macros; enforce CPU/memory/time/output limits. */
  convert(bytes: Uint8Array): Promise<Uint8Array>;
}
const escapeXml = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
export function fillDocx(original: Uint8Array, config: Configuration, values: Record<string, string>) {
  const entries = docx(original), allowed = new Set(config.mappings.map(m => m.field)), seen = new Set<string>();
  for (const [name, bytes] of Object.entries(entries)) if (/^word\/(document|header\d+|footer\d+)\.xml$/.test(name)) {
    let xml = strFromU8(bytes);
    // Placeholders must be wholly within one text run. Split/unknown tokens fail closed.
    xml = xml.replace(/<w:t(\s[^>]*)?>([^<]*)<\/w:t>/g, (all: string, attrs: string | undefined, text: string) => {
      const replaced = text.replace(/\{\{([a-zA-Z][a-zA-Z0-9_.]*)\}\}/g, (_: string, key: string) => {
        if (!allowed.has(key)) throw new DocumentFault("invalid"); seen.add(key); return escapeXml(wordValue(key,values[key] ?? ""));
      });
      if (replaced.includes("{{") || replaced.includes("}}")) throw new DocumentFault("unsupported");
      return `<w:t${attrs ?? ' xml:space="preserve"'}>${replaced}</w:t>`;
    });
    if (xml.includes("{{") || xml.includes("}}")) throw new DocumentFault("unsupported");
    // Word may split even the two opening/closing braces into separate runs.
    let last="";
    for(const run of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)){
      const text=run[1]!.replace(/&#(?:0*123|x0*7b);/gi,"{").replace(/&#(?:0*125|x0*7d);/gi,"}");
      if(!text)continue;
      if(/\{\{|\}\}/.test(last+text))throw new DocumentFault("unsupported");
      last=text.slice(-1);
    }
    entries[name] = strToU8(xml);
  }
  if (config.mappings.some(m => m.required && !seen.has(m.field))) throw new DocumentFault("invalid");
  return zipSync(entries);
}
export async function renderDocument(input: { original: Uint8Array; format: "pdf" | "docx"; config: Configuration; values: Record<string, string>; font: Uint8Array;
  converter?: DocxConverter; preview?: boolean }): Promise<Uint8Array> {
  const config = configuration(input.config);
  // Drafts have no allocated official reference. Leave it empty until confirmation.
  if (input.preview) config.mappings = config.mappings.map(m=>m.field==="contract.number"?{...m,required:false}:m);
  requiredValues(config, input.values);
  // Presentation only. Do not fill draft numbers or change agency-defined fields.
  if(input.format==="pdf" && config.locale==="fr" && !config.logo &&
    input.original.byteLength===Buffer.byteLength(standardContractBase64,"base64") &&
    Buffer.from(input.original).toString("base64")===standardContractBase64){
    const values={...input.values};
    for(const m of config.mappings){
      if(m.required || m.field==="contract.number" || values[m.field]?.trim()) continue;
      const known=standardContractConfig.mappings.some(k=>k.field===m.field && k.page===m.page &&
        k.x===m.x && k.y===m.y && k.width===m.width && k.height===m.height && k.fontSize===m.fontSize && k.rtl===m.rtl);
      if(known) values[m.field]="-";
    }
    input={...input,values};
  }
  let doc: PDFDocument;
  if (input.format === "docx") {
    const filled = fillDocx(input.original, config, input.values);
    if (!input.converter) throw new DocumentFault("unsupported");
    try { doc = await pdf(await input.converter.convert(filled)); } catch { throw new DocumentFault("conversion-failed"); }
  } else if(useStandardAmendment(input.original,config,input.values)){
    doc=await pdf(Buffer.from(standardAmendmentBase64,"base64"));
    const fields:[string,number,number,number][]=[
      ["rootReference",155,617,387],["oldEnd",46,658,244],["newEnd",310,658,234],
      ["oldTotalMinor",46,698,161],["differenceMinor",222,698,161],["newTotalMinor",398,698,154]
    ];
    const values={...input.values};
    for(const [key,x,y,width] of fields){
      const field="amendment."+key;
      if(!values[field])throw new DocumentFault("missing-values");
      if(key.endsWith("Minor"))values[field]=values[field]+" MAD";
      config.mappings.push({field,required:true,page:1,x,y,width,height:25,fontSize:9,rtl:false});
    }
    return paintDocument(doc,config,{...input,values,standardAmendment:true});
  } else doc = await pdf(input.original);
  return paintDocument(doc,config,input);
}
