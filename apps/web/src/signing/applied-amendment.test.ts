import {it,expect} from "vitest";
import {appliedFor,signedThroughAmendment as signed} from "./applied-amendment";
const a={rentalId:"r",baseVersion:2,appliedVersion:3,state:"applied" as const,artifactId:"annex",sessionId:"s2",rootSessionId:"s1"};
const root={id:"original",rentalId:"r",agencyId:"A",rentalVersion:2,status:"issued" as const};
const annex={...root,id:"annex"};
const docs=[root,annex];
const s1={id:"s1",rentalId:"r",agencyId:"A",artifactId:"original",state:"completed" as const};
const s2={...s1,id:"s2",artifactId:"annex"};
const both=[s1,s2];
it("recognizes the applied version and the two signed PDFs",()=>{
  expect(appliedFor([a],"r",3).length).toBe(1);
  expect(signed([a],"r",3,docs,both)).toBe(true);
});
it("rejects unrelated or stale amendments",()=>{
  expect(appliedFor([a],"other",3).length).toBe(0);
  expect(appliedFor([a],"r",4).length).toBe(0);
  expect(appliedFor([{...a,state:"finalized",appliedVersion:null}],"r",3).length).toBe(0);
  expect(signed([a,a],"r",3,docs,both)).toBe(false);
});
it("requires both completed sessions and their exact links",()=>{
  expect(signed([a],"r",3,docs,null)).toBe(false);
  expect(signed([a],"r",3,docs,[s2])).toBe(false);
  expect(signed([a],"r",3,docs,[s1,{...s2,state:"awaiting_client"}])).toBe(false);
  expect(signed([a],"r",3,docs,[s1,{...s2,agencyId:"B"}])).toBe(false);
  expect(signed([a],"r",3,docs,[s1,{...s2,artifactId:"other"}])).toBe(false);
});
it("defers to a new issue and rejects missing or mismatched PDFs",()=>{
  expect(signed([a],"r",3,[root],both)).toBe(false);
  expect(signed([a],"r",3,[root,{...annex,rentalVersion:1}],both)).toBe(false);
  expect(signed([a],"r",3,[...docs,{...root,id:"new",rentalVersion:3}],both)).toBe(false);
});
