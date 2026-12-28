import type {Team} from "../operations/model";
import type {Locale} from "../i18n/locales";
import type {MyRole} from "./account-options";

export function myRole(team:Team,userId:string,membershipId:string,locale:Locale):MyRole|null{
 if(!team||!Array.isArray(team.members)||!Array.isArray(team.roles))return null;
 const matches=team.members.filter(m=>m?.id===membershipId&&m.userId===userId);
 const m=matches[0];
 if(matches.length!==1||!m||m.state!=="active"||!Array.isArray(m.roles)||typeof m.signer!=="boolean"||typeof m.eligible!=="boolean")return null;
 const roles=team.roles.filter(r=>r&&m.roles.includes(r.id)&&typeof r.name==="string")
   .map(r=>r.key==="owner"?(locale==="ar"?"مالك الوكالة":"Propriétaire"):r.name);
 return {roles,signer:m.signer,eligible:m.eligible,name:m.signer&&typeof m.signerName==="string"?m.signerName:"",manage:team.canManage===true};
}
