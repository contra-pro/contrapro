import {it,expect} from "vitest";
import {presence,reviewIdentity,type DraftIdentity} from "./draft-identity";
const r={agency_id:"A",id:"r",version:1,client_id:"client",secondaryClientId:null};
const full:DraftIdentity={...r,primary:"present",secondary:"unknown",ice:"present"};
it("distinguishes blank values from denied reads",()=>{
  expect(presence("   ")).toBe("missing");
  expect(presence(undefined)).toBe("unknown");
  expect(presence("TEST-987")).toBe("present");
});
it.each([false,true])("does not expose identifiers or infer missing data, Arabic=%s",ar=>{
  expect(reviewIdentity(r,full,ar)).toEqual({missing:[],unknown:[]});
  const gaps=reviewIdentity(r,{...full,primary:"missing",ice:"missing"},ar);
  expect(gaps.missing).toHaveLength(2);
  expect(gaps.missing[1]).toContain("ICE");
  for(const data of [null,{...full,agency_id:"B"},{...full,id:"other"},{...full,version:2},{...full,client_id:"other"}]){
    const result=reviewIdentity(r,data,ar);
    expect(result.unknown).toHaveLength(2);
    expect(result.missing).toHaveLength(0);
  }
  const two={...full,secondaryClientId:"second"};
  expect(reviewIdentity(two,{...two,secondary:"missing"},ar).missing).toHaveLength(1);
});
