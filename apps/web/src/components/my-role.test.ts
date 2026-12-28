import {it,expect} from "vitest";
import {myRole} from "./my-role";
const member={id:"m",userId:"u",state:"active" as const,revision:1,roles:["r"],signer:false,signerName:"old",eligible:true};
const team={canManage:true,members:[member],permissions:[],invitations:[],roles:[{id:"r",name:"Owner",key:"owner",permissions:[]}]};
it("does not turn ownership into a signing grant",()=>{
 expect(myRole(team,"u","m","fr")).toEqual({roles:["Propriétaire"],signer:false,name:"",eligible:true,manage:true});
});
it("reads the current signer without exposing the team",()=>{
 expect(myRole({...team,members:[{...member,signer:true}]},"u","m","ar")).toEqual({roles:["مالك الوكالة"],signer:true,name:"old",eligible:true,manage:true});
});
it("rejects mismatches, duplicate or revoked memberships",()=>{
 expect(myRole(team,"v","m","fr")).toBeNull();
 expect(myRole(team,"u","z","fr")).toBeNull();
 expect(myRole({...team,members:[member,member]},"u","m","fr")).toBeNull();
 expect(myRole({...team,members:[{...member,state:"revoked"}]},"u","m","fr")).toBeNull();
});
