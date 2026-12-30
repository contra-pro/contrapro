import { expect,it } from "vitest";
import { PDFDocument,PDFRawStream,decodePDFRawStream } from "pdf-lib";
import { existsSync,readFileSync } from "node:fs";
import { SigningEngine } from "./service";
import { digest,invitation,verifyEvidence } from "./crypto";
import { consent,type Session,type SignatureRecord,type SigningRepository } from "./model";
import { signatureFontHash,signaturePdf } from "./pdf";
const aid="11111111-1111-4111-8111-111111111111",sid="22222222-2222-4222-8222-222222222222",rid="33333333-3333-4333-8333-333333333333",req="44444444-4444-4444-8444-444444444444",secret="a".repeat(64);
it.each(["agency","folder","checksum"])("rejects an inconsistent %s before reading signing bytes",async mismatch=>{
  const {engine,session,objects}=await setup();
  const ref=session.intermediate!;
  const bytes=objects.get(ref.key)!;
  ref.key=mismatch==="agency"?ref.key.replace(aid,sid):mismatch==="folder"?ref.key.replace("/issued/","/originals/"):ref.key.replace(ref.checksum,"a".repeat(64));
  objects.set(ref.key,bytes);
  await expect(engine.document(aid,sid)).rejects.toThrow("forbidden");
});
async function setup(state:Session["state"]="client_signed"){
  const doc=await PDFDocument.create();doc.addPage([595,842]);const original=await doc.save({useObjectStreams:false}),hash=digest(original),key=`${aid}/issued/${rid}/${hash}.pdf`;
  const cap={typedName:"Agency Person",reviewed:true as const,identityConfirmed:true as const,consent:true as const,consentVersion:consent.fr.version,reviewedChecksum:hash,executionRecordVersion:"b1-v1" as const};
  const signature:SignatureRecord={...cap,method:"typed",assurance:"simple",artifactChecksum:digest(JSON.stringify(cap)),fontHash:signatureFontHash(new Uint8Array()),at:"2026-11-24T00:00:00Z",actor:aid,authority:aid,verification:"authenticated-account-and-contracts.sign"};
  const session:Session={id:sid,agencyId:aid,rentalId:rid,artifactId:rid,version:4,state,locale:"fr",assurance:"simple",providerId:null,clientId:rid,clientName:"Client Person",expiresAt:"2026-11-25T00:00:00Z",
    original:{id:rid,agencyId:aid,rentalId:rid,rentalVersion:2,templateVersionId:rid,key,checksum:hash,sourceChecksum:hash,status:"issued",requestId:req,createdAt:"2026-11-24",signing:{order:["agency","client"],evidence:null,zones:[{party:"agency",page:1,x:20,y:700,width:230,height:30},{party:"client",page:1,x:300,y:700,width:230,height:30}]}},agencySignature:state==="awaiting_agency"?null:signature,clientSignature:state==="awaiting_agency"?null:{...signature,typedName:"Client Person"},intermediate:state==="awaiting_agency"?null:{key,checksum:hash},final:null};
  const calls:{action:string;input:Record<string,unknown>}[]=[],objects=new Map([[key,original]]);let uploadFailure=false,uncertain=false,finalStage:{key:string;checksum:string}|null=null;
  const repo:SigningRepository={async call<T>(_agency:string|null,action:string,input:object):Promise<T>{const p=input as Record<string,unknown>;calls.push({action,input:p});
    if(action==="stage-final")finalStage={key:String(p.key),checksum:String(p.checksum)};
    if(action==="finalize-prepare"){if(session.state!=="finalization_pending"){session.state="finalization_pending";session.version++;}}
    if(action==="finalize-failed"){session.state="reconciliation_required";session.version++;}
    if(action==="complete"){session.state="completed";session.version++;session.final=finalStage;if(uncertain){uncertain=false;throw Error("lost response");}}
    if(action==="agency-sign"){session.state="agency_signed";session.agencySignature=signature;session.version++;}
    return structuredClone(session) as T;
  }};
  const store={async get(k:string){if(!objects.has(k))throw Error("missing");return objects.get(k)!;},async put(k:string,b:Uint8Array){if(uploadFailure)throw Error("storage unavailable");objects.set(k,b);},async remove(){throw Error("forbidden");}};
  return{engine:new SigningEngine(repo,store,secret),session,cap,objects,calls,failUpload:(v:boolean)=>{uploadFailure=v;},loseCompletion:()=>{uncertain=true;}};
}
it("persists the agency appearance before committing its signature",async()=>{const h=await setup("awaiting_agency");await h.engine.agencySign(aid,{sessionId:sid,version:4,requestId:req,capture:h.cap});expect(h.calls.map(c=>c.action)).toEqual(["get","stage-agency","agency-sign"]);expect(h.objects.size).toBe(2);expect(h.session.original.checksum).toBe(digest(h.objects.get(h.session.original.key)!));});
it("does not commit an agency signature after a storage failure",async()=>{const h=await setup("awaiting_agency");h.failUpload(true);await expect(h.engine.agencySign(aid,{sessionId:sid,version:4,requestId:req,capture:h.cap})).rejects.toThrow();expect(h.calls.some(c=>c.action==="agency-sign")).toBe(false);});
it("renders and preserves the original while finalizing a typed-signature PDF",async()=>{const h=await setup();const result=await h.engine.finalize(aid,sid);expect(result.state).toBe("completed");expect(h.objects.size).toBe(2);const bytes=h.objects.get(result.final!.key)!;expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);expect(digest(bytes)).toBe(result.final!.checksum);expect(result.final!.checksum).not.toBe(result.original.checksum);expect(digest(h.objects.get(result.original.key)!)).toBe(result.original.checksum);await h.engine.finalize(aid,sid);expect(h.calls.filter(c=>c.action==="complete")).toHaveLength(1);});
it("recovers partial finalization without capturing another signature",async()=>{const h=await setup();h.failUpload(true);await expect(h.engine.finalize(aid,sid)).rejects.toThrow("reconciliation-required");expect(h.session.state).toBe("reconciliation_required");h.failUpload(false);expect((await h.engine.finalize(aid,sid)).state).toBe("completed");expect(h.calls.some(c=>c.action==="client-sign"||c.action==="agency-sign")).toBe(false);});
it("reads after an uncertain completion and never reverses a completed session",async()=>{const h=await setup();h.loseCompletion();expect((await h.engine.finalize(aid,sid)).state).toBe("completed");expect(h.calls.some(c=>c.action==="finalize-failed")).toBe(false);});
it("rejects modified source bytes and font substitution",async()=>{const h=await setup();h.objects.set(h.session.original.key,new Uint8Array([1]));await expect(h.engine.finalize(aid,sid)).rejects.toThrow("modified-document");const other=await setup();other.session.clientSignature!.fontHash="f".repeat(64);await expect(other.engine.finalize(aid,sid)).rejects.toThrow("reconciliation-required");});
it("prevents higher-assurance fallback before any durable request",async()=>{const h=await setup();await expect(h.engine.create(aid,{artifactId:rid,requestId:req,locale:"fr",assurance:"external-advanced",providerId:null})).rejects.toThrow("unsupported-assurance");expect(h.calls).toHaveLength(0);});
it("derives scoped high-entropy invitation material without persisting raw secrets",async()=>{const h=await setup("agency_signed");const a=invitation(secret,aid,sid,req),b=invitation(secret,aid,rid,req);expect(a).toEqual(invitation(secret,aid,sid,req));expect(a.token).not.toBe(b.token);expect(a.token).toHaveLength(64);await h.engine.invite(aid,{sessionId:sid,version:4,requestId:req,renew:false},"http://localhost:3000","fr");const stored=JSON.stringify(h.calls);expect(stored).not.toContain(a.token);expect(stored).not.toContain(`"${a.code}"`);expect(stored).toContain(a.tokenHash);});
it("detects reordered or modified evidence without claiming certified timestamps",()=>{const event='{"kind":"created"}',previousHash="0".repeat(64),hash=digest(`${previousHash}|1|${event}`),rows=[{sequence:1,previousHash,hash,event}];expect(verifyEvidence(rows)).toBe(hash);expect(()=>verifyEvidence([{...rows[0]!,event:"modified"}])).toThrow("modified-document");expect(()=>verifyEvidence([{...rows[0]!,sequence:2}])).toThrow();});
const fontPath=process.env.CONTRATPRO_DOCUMENT_FONT_PATH??"C:/Windows/Fonts/arial.ttf";
it("retains the legacy renderer for old pending captures so an existing final stage stays reproducible",async()=>{const h=await setup();if(h.session.agencySignature?.method==='typed')delete h.session.agencySignature.executionRecordVersion;if(h.session.clientSignature?.method==='typed')delete h.session.clientSignature.executionRecordVersion;const s=await h.engine.finalize(aid,sid);expect((await PDFDocument.load(h.objects.get(s.final!.key)!)).getPageCount()).toBe(1);});
it("renders bound vector appearances and stable execution dates without replacing source bytes",async()=>{const h=await setup(),drawing={version:"drawn-v1" as const,strokes:[[[0,100],[1000,900]]]};const one=await signaturePdf(h.objects.get(h.session.original.key)!,h.session,{agency:"Agency Person",client:"Client Person"},new Uint8Array(),{agency:drawing,client:drawing,final:true});const two=await signaturePdf(h.objects.get(h.session.original.key)!,h.session,{agency:"Agency Person",client:"Client Person"},new Uint8Array(),{agency:drawing,client:drawing,final:true});expect(digest(one)).toBe(digest(two));const doc=await PDFDocument.load(one);expect(doc.getPageCount()).toBe(2);const text=doc.context.enumerateIndirectObjects().flatMap(([,o])=>o instanceof PDFRawStream?[Buffer.from(decodePDFRawStream(o).decode()).toString('latin1')]:[]).join('');expect(text.toLowerCase()).toContain(Buffer.from(h.session.rentalId).toString('hex'));expect(text.toLowerCase()).toContain(Buffer.from('2026-11-24T00:00:00.000Z').toString('hex'));});
it.skipIf(!existsSync(fontPath))("generates real Arabic typed-signature appearances with a configured font",async()=>{const h=await setup();h.session.locale="ar";const result=await signaturePdf(h.objects.get(h.session.original.key)!,h.session,{agency:"وكالة الكراء",client:"اسم العميل"},new Uint8Array(readFileSync(fontPath)));expect((await PDFDocument.load(result)).getPageCount()).toBe(1);expect(digest(result)).not.toBe(h.session.original.checksum);});

it("prints the original digest and SmartRentSign on a separate final record",async()=>{
  const h=await setup();
  const original=h.objects.get(h.session.original.key)!;
  const out=await signaturePdf(original,h.session,{agency:"Agence",client:"Client"},new Uint8Array(),{final:true});
  const doc=await PDFDocument.load(out);
  expect(doc.getPageCount()).toBe(2);
  const raw=doc.context.enumerateIndirectObjects().flatMap(([,o])=>o instanceof PDFRawStream?
    [Buffer.from(decodePDFRawStream(o).decode()).toString("latin1")]:[]).join("").toLowerCase();
  for(const key of ["SmartRentSign","Annexe de signature simple",h.session.original.checksum,h.session.id]){
    expect(raw).toContain(Buffer.from(key).toString("hex"));
  }
  expect(digest(original)).toBe(h.session.original.checksum);
});
it.skipIf(!existsSync(fontPath))("renders an Arabic final record with a configured Arabic font",async()=>{
  const h=await setup();
  h.session.locale="ar";
  const bytes=await signaturePdf(h.objects.get(h.session.original.key)!,h.session,
    {agency:"الوكالة",client:"الزبون"},new Uint8Array(readFileSync(fontPath)),{final:true});
  const doc=await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);
  const raw=doc.context.enumerateIndirectObjects().flatMap(([,o])=>o instanceof PDFRawStream?
    [Buffer.from(decodePDFRawStream(o).decode()).toString("latin1")]:[]).join("").toLowerCase();
  expect(raw).not.toContain(Buffer.from("Annexe de signature simple").toString("hex"));
  expect(raw).toContain(Buffer.from(h.session.original.checksum).toString("hex"));
});
