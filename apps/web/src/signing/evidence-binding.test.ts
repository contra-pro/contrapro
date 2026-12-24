import {it,expect} from "vitest";
import {SigningEngine} from "./service";
import {digest} from "./crypto";
const agency="11111111-1111-4111-8111-111111111111",sessionId="22222222-2222-4222-8222-222222222222";
const text="synthetic",checksum=digest(text),previousHash="0".repeat(64),event="created";
const hash=digest(previousHash+"|1|"+event);
const evidence={session:{agencyId:agency,id:sessionId,assurance:"simple",agencySignature:{artifactChecksum:checksum},clientSignature:null},
 events:[{event,previousHash,sequence:1,hash}],signatureArtifacts:{agency:{text,checksum},client:null}};
function read(value:unknown){
 const denied=async()=>{throw Error("no storage");};
 return new SigningEngine({async call<T>(){return value as T;}},{get:denied,put:denied,remove:denied},"").dossier(agency,sessionId);
}
it("returns a bound proof with its chain head",async()=>expect(await read(evidence)).toMatchObject({integrity:{head:hash}}));
it.each([{events:[]},{signatureArtifacts:{}},{signatureArtifacts:{agency:{text:"other",checksum:digest("other")}}},
 {session:{...evidence.session,agencyId:sessionId}},{session:{...evidence.session,id:agency}}])("refuses wrong or incomplete evidence",async patch=>{
 await expect(read({...evidence,...patch})).rejects.toThrow();
});
