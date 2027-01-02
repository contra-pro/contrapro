import {expect,it} from "vitest";
import {clientLicencePresentation} from "./client-licence-presentation";
const at=Date.parse("2026-12-28T12:00:00Z");
const licence={licenceNumber:"SYNTHETIC-001",licenceIssueDate:"2020-01-01",licenceExpiryDate:"2027-01-27"};
it("distinguishes stored expiry dates at the Casablanca 30-day boundary",()=>{
 expect(clientLicencePresentation({...licence,licenceExpiryDate:"2026-12-27"},at)).toEqual({level:"expired",days:-1,date:"2026-12-27"});
 expect(clientLicencePresentation({...licence,licenceExpiryDate:"2026-12-28"},at)).toEqual({level:"today",days:0,date:"2026-12-28"});
 expect(clientLicencePresentation(licence,at)).toEqual({level:"soon",days:30,date:"2027-01-27"});
 expect(clientLicencePresentation({...licence,licenceExpiryDate:"2027-01-28"},at)).toEqual({level:"later",date:"2027-01-28"});
 expect(clientLicencePresentation({...licence,licenceIssueDate:"2020-01-01",licenceExpiryDate:"2026-05-02"},Date.parse("2026-05-01T23:30:00Z"))).toMatchObject({level:"today",days:0});
});
it("does not present absent, invalid or contradictory dates as valid",()=>{
 expect(clientLicencePresentation({licenceNumber:"",licenceIssueDate:"",licenceExpiryDate:""},at)).toEqual({level:"missing"});
 for(const fields of [{licenceNumber:""},{licenceExpiryDate:"2027-02-29"},{licenceIssueDate:"2027-01-01"},{licenceExpiryDate:"2019-09-01"}]){
  expect(clientLicencePresentation({...licence,...fields},at)).toEqual({level:"unknown"});
 }
});
