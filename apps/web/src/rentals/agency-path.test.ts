import { randomUUID } from "node:crypto";
import { strFromU8, strToU8, zipSync } from "fflate";
import { docx } from "../documents/uploads";
import { PDFDocument } from "pdf-lib";
import { expect,it,vi } from "vitest";
import { emptyClient, validateClient } from "../../../../packages/application/src/clients";
import { validateVehicleInput } from "../../../../packages/application/src/vehicles";
import { createRental } from "../../../../packages/application/src/rentals/create";
import { emptyRentalForm, rentalUiOutcome, reviewRentalForm } from "./form";
import { rentalCommandArguments } from "./command-arguments";
import { vehicleCanReserve, type Workflow } from "./workflow";
import { readArchivePage } from "./archive-model";
import { config } from "../documents/fixtures";
import { renderDocument } from "../documents/render";
import { SigningEngine } from "../signing/service";
import { consent, type Session, type SigningRepository, type Capture, type Revision } from "../signing/model";
import { digest } from "../signing/crypto";
import { signatureFontHash } from "../signing/pdf";
import { message, whatsapp } from "../delivery/messages";
import { defaults, money, type Claim, type Repository } from "../sheets/model";
import { SheetsWorker } from "../sheets/worker";
import { balances, paymentInput, readRentalOperations } from "../operations/model";

vi.mock("server-only",()=>({}));
const agencyId=randomUUID(),clientId=randomUUID(),vehicleId=randomUUID(),id=randomUUID();
const at="2026-12-01T08:00:00Z",reference="SIM-001";
const claim:Claim={agencyId,contractId:id,sequence:1,lease:"synthetic",known:false,reconcile:false,syncAt:at,
  destination:{spreadsheetId:"synthetic_sheet",sheetId:1,revision:1,columns:[...defaults]},
  snapshot:{agencyId,contractId:id,sequence:1,rentalVersion:3,signatureVersion:1,values:{reference}}};
function sheetPort(job:Claim){
  const call=vi.fn(async (_agency,action)=>action==="next"?{agencyId}:action==="claim"?job:true);
  const access=vi.fn(async()=>"inert"),write=vi.fn(async()=>1);
  return {call,access,write,worker:new SheetsWorker({call:call as Repository["call"]},{access},{write,inspect:vi.fn()})};
}
it.each([{agencyId:randomUUID()},{contractId:randomUUID()},{sequence:2}])("blocks an unrelated Sheets snapshot %j",async change=>{
  const port=sheetPort({...claim,snapshot:{...claim.snapshot,...change}});
  await expect(port.worker.tick()).rejects.toThrow("conflict");
  expect(port.call).toHaveBeenCalledTimes(2);
  expect(port.access).not.toHaveBeenCalled();
  expect(port.write).not.toHaveBeenCalled();
});
it("classifies a truncated creation response as uncertain",async()=>{
  expect(await rentalUiOutcome(new Response("{"))).toBe("uncertain");
});

// Persistence, challenges, ledger and transport are synthetic. Signing and PDF bytes are real local code.
it.each(["fr","ar"] as const)("%s composes a rental, amended price, two signatures, archive and offline delivery",async(locale)=>{
  const c=validateClient({...emptyClient,firstName:"Lina",lastName:"Test",phone:"+212600000001",email:"test@example.invalid",
    licenceNumber:"TEST001",licenceIssueDate:"2024-01-01",licenceExpiryDate:"2030-01-01"},"2026-12-01");
  const v=validateVehicleInput({registration:"TEST-01",make:"Demo",model:"City",year:"2024",mileage:"10000",rentalStatus:"available"},2026);
  if(!c.ok||!v.ok)throw Error("invalid fixture");
  const client=c.value.firstName+" "+c.value.lastName,vehicle=v.value.registration;
  const availability:Workflow={vehicleActive:true,vehicleStatus:v.value.rentalStatus,vehicleLabel:vehicle,primaryLabel:client,
    secondaryLabel:null,rentalVersion:1,completedSignatures:0,pendingSignatures:0,
    document:{mode:"none",ready:true,reason:"no-template",templateArchived:false,templateVersionId:null,previewRequestId:null}};
  expect(vehicleCanReserve(availability)).toBe(true);
  expect(vehicleCanReserve({...availability,vehicleStatus:"maintenance"})).toBe(false);
  const review=(endDate:string)=>reviewRentalForm({...emptyRentalForm,clientId,vehicleId,startDate:"2026-12-02",endDate,
    dailyRate:"123,45",deposit:"500"},[{id:clientId,label:client}],[{id:vehicleId,label:vehicle}]);
  const draft=review("2026-12-03"),edit=review("2026-12-05");
  if(!draft.ok||!edit.ok)throw Error("invalid interval");
  const created=await createRental(draft.body,{agencyId,creationKey:randomUUID()},{async create(args){
    expect(args.p_agency_id).toBe(agencyId);
    return {kind:"success",data:{id,version:1,state:"brouillon",number:null}};
  }});
  if(!created.ok)throw Error("creation");
  const update=rentalCommandArguments(agencyId,{action:"update",id:created.value.id,version:created.value.version,requestId:randomUUID(),data:edit.body});
  expect(update.p_data).toMatchObject({clientId,vehicleId,dailyRateMinor:12345,depositMinor:50000});
  expect(draft.price.rentalTotalMinor).toBe(12345n);
  expect(edit.price.rentalTotalMinor).toBe(37035n);
  expect(edit.price.depositMinor).toBe(50000n);
  const entry=(kind:string,amountMinor:string)=>({id:randomUUID(),...paymentInput({kind,amountMinor,
    method:"cash",date:"2026-12-02",reference,reason:"",reverses:null})});
  const payments=[entry("advance","10000"),entry("deposit-in",String(edit.price.depositMinor))];
  const totalMinor=String(edit.price.rentalTotalMinor);
  expect(balances(totalMinor,payments)).toMatchObject({remainingMinor:"27035",depositHeldMinor:"50000",status:"partial"});
  payments.push(entry("payment","27035"));
  const ledger={revision:3,canPay:true,state:"confirme",signerId:null,eligibleSigners:[],locations:null,
    totalMinor,depositPlannedMinor:"50000",payments,...balances(totalMinor,payments)};
  const operations=readRentalOperations(ledger);
  expect(operations).toMatchObject({remainingMinor:"0",paidMinor:"37035",depositHeldMinor:"50000",status:"paid"});
  expect(()=>readRentalOperations({...ledger,state:["confirme"]})).toThrow();
  expect(()=>balances(totalMinor,[{...payments[0]!,reverses:randomUUID()}])).toThrow();
  expect(balances(totalMinor,[...payments,entry("deposit-out","50000")])).toMatchObject({depositHeldMinor:"0",paidMinor:"37035"});
  const total=money(String(edit.price.rentalTotalMinor));
  const pdf=await PDFDocument.create();pdf.addPage([595,842]);
  const blank=await pdf.save(),font=new Uint8Array();
  const values={"agency.name":locale==="ar"?"وكالة الاختبار":"Agence Test","contract.number":reference,"custom.driver":client,"custom.car":vehicle,"custom.price":total};
  const source=locale==="fr"?blank:zipSync({
    "[Content_Types].xml":strToU8("<Types/>"),"_rels/.rels":strToU8("<Relationships/>"),
    "word/document.xml":strToU8(`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${Object.keys(values).map(field=>`<w:p><w:pPr><w:bidi/></w:pPr><w:r><w:t>{{${field}}}</w:t></w:r></w:p>`).join("")}</w:body></w:document>`)
  });
  let filledXml="";
  const original=await renderDocument({original:source,format:locale==="fr"?"pdf":"docx",font,values,
    converter:{async convert(bytes){filledXml=strFromU8(docx(bytes)["word/document.xml"]!);return blank;}},
    config:{...config,locale,custom:["driver","car","price"],
      mappings:Object.keys(values).map((field,i)=>({...config.mappings[0]!,field,y:20+i*40,rtl:locale==="ar"}))}});
  if(locale==="ar"){
    expect(filledXml).toContain("<w:bidi/>");
    expect(filledXml).not.toContain("{{");
    for(const value of Object.values(values))expect(filledXml).toContain(value);
  }else expect(filledXml).toBe("");
  const checksum=digest(original),key=agencyId+"/issued/"+id+"/"+checksum+".pdf";
  const objects=new Map([[key,original]]);
  const session:Session={id:randomUUID(),agencyId,rentalId:id,artifactId:id,version:1,state:"awaiting_agency",locale,
    assurance:"simple",providerId:null,clientName:client,clientId,expiresAt:"2026-12-10T00:00:00Z",
    agencySignature:null,clientSignature:null,intermediate:null,final:null,
    original:{id,agencyId,rentalId:id,rentalVersion:3,templateVersionId:randomUUID(),key,checksum,sourceChecksum:digest(source),
    status:"issued",requestId:randomUUID(),createdAt:at,signing:{order:["agency","client"],evidence:null,zones:[
      {party:"agency",page:1,x:20,y:700,width:230,height:30},{party:"client",page:1,x:300,y:700,width:230,height:30}]}}};
  let staged:Revision|null=null;
  const challengeId=randomUUID();
  const repo:SigningRepository={async call<T>(tenant:string|null,action:string,input:object):Promise<T>{
    const p=input as Record<string,unknown>;
    if(tenant!==null&&tenant!==agencyId)throw Error("foreign");
    if(action==="get"||action==="document")return structuredClone(session) as T;
    if(action==="verify")return {challengeId,session} as T;
    if(action.startsWith("stage-"))staged={key:String(p.key),checksum:String(p.checksum)};
    else {
      if(action==="agency-sign"||action==="client-sign"){
        const agency=action==="agency-sign";
        const text=String(agency?(p.intent as {captureText:string}).captureText:p.captureText);
        const cap:Capture=JSON.parse(text);
        expect(session.state).toBe(agency?"awaiting_agency":"awaiting_client");
        if(!agency)expect(p.challengeId).toBe(challengeId);
        session[agency?"agencySignature":"clientSignature"]={...cap,method:"typed",assurance:"simple",artifactChecksum:digest(text),
          fontHash:signatureFontHash(font),at,actor:agency?agencyId:clientId,authority:"simulation",verification:"simulation"};
        if(agency)session.intermediate=staged;
        session.state=agency?"agency_signed":"client_signed";
      }else if(action==="invite")session.state="awaiting_client";
      else if(action==="finalize-prepare")session.state="finalization_pending";
      else if(action==="complete"){session.final=staged;session.state="completed";}
      else throw Error(action);
      session.version++;
    }
    return structuredClone(session) as T;
  }};
  const engine=new SigningEngine(repo,{async get(k){return objects.get(k)!;},async put(k,b){expect(objects.has(k)).toBe(false);objects.set(k,b);},async remove(){throw Error("immutable");}},"a".repeat(64));
  const command=()=>({sessionId:session.id,version:session.version,requestId:randomUUID()});
  const capture=(typedName:string,reviewedChecksum:string)=>({typedName,reviewedChecksum,reviewed:true,identityConfirmed:true,consent:true,consentVersion:consent[locale].version,executionRecordVersion:"b1-v1"});
  await engine.agencySign(agencyId,{...command(),capture:capture("Agence Test",checksum)});
  const invite=await engine.invite(agencyId,{...command(),renew:false},"https://example.invalid",locale);
  const token=invite.url.split("#token=")[1]!;
  const challenge=await engine.verify(token,invite.code,randomUUID());
  const sign={...command(),challengeId:challenge.challengeId};
  await expect(engine.clientSign(token,{...sign,capture:capture(client,checksum)})).rejects.toThrow("invalid");
  await engine.clientSign(token,{...sign,capture:capture(client,session.intermediate!.checksum)});
  const done=await engine.finalize(agencyId,session.id);
  const bytes=await engine.document(agencyId,session.id,undefined,true);
  expect(digest(bytes)).toBe(done.final!.checksum);
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  expect(objects.size).toBe(3);
  expect(digest(objects.get(key)!)).toBe(checksum);
  const archived=readArchivePage({asOf:at,total:1,items:[{id,reference,state:"confirme",version:3,createdAt:at,
    ...JSON.parse(edit.body),client,vehicle,archived:true,agencySigned:!!done.agencySignature,clientSigned:!!done.clientSignature,
    completed:done.state==="completed",payment:operations.status}]});
  expect(archived.items[0]).toMatchObject({completed:true,payment:"paid",agencySigned:true,clientSigned:true});
  const material={version:1 as const,locale,agencyName:values["agency.name"],recipient:c.value.email,replyTo:null,
    purpose:"final-document" as const,link:invite.url,code:null,expiresAt:session.expiresAt,reference};
  expect(message(material).text).toContain(reference);
  expect(whatsapp({...material,recipient:c.value.phone}).message).toContain(reference);
  const port=sheetPort({...claim,snapshot:{...claim.snapshot,values:{reference,total,clientName:client}}});
  expect(await port.worker.tick()).toBe(true);
  expect(port.write.mock.calls[0]).toEqual(["inert",agencyId,claim.destination,expect.arrayContaining([reference,"370.35"]),false]);
  expect(JSON.stringify(port.write.mock.calls)).not.toContain(client);
});
