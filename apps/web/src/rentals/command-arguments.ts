import {isRecord,isUuid} from "../../../../packages/application/src/agency-management";
import {parseRentalCreateJson} from "../../../../packages/domain/src/rentals/json-boundary";
import {encodeRentalCreateRequest} from "../../../../packages/domain/src/rentals/rpc-request";
import {parseRentalTimestamp} from "../../../../packages/domain/src/rentals/timestamps";
import {RentalFault} from "./data";
export function rentalCommandArguments(agencyId:string,value:unknown){
 if(!isRecord(value)||typeof value.action!=="string"||!isUuid(value.id)||!isUuid(value.requestId)||typeof value.version!=="number"||!Number.isInteger(value.version)||value.version<1||value.version>=2147483647)throw new RentalFault("invalid");
 const fields:Record<string,string[]>={update:["action","id","version","requestId","data"],driver:["action","id","version","requestId","clientId"],extend:["action","id","version","requestId","end"],confirm:["action","id","version","requestId"],cancel:["action","id","version","requestId"]};
 const allowed=fields[value.action];if(!allowed||Object.keys(value).length!==allowed.length||Object.keys(value).some(k=>!allowed.includes(k)))throw new RentalFault("invalid");
 let data:object={};
 if(value.action==="update"){
  const parsed=parseRentalCreateJson(value.data);if(!parsed.ok)throw new RentalFault("invalid");
  const encoded=encodeRentalCreateRequest(parsed.value,agencyId,value.requestId);if(!encoded.ok)throw new RentalFault("invalid");data=encoded.value.p_details;
 }else if(value.action==="driver"){
  if(value.clientId!==null&&!isUuid(value.clientId))throw new RentalFault("invalid");data={clientId:value.clientId};
 }else if(value.action==="extend"){
  try{if(typeof value.end!=="string")throw Error();parseRentalTimestamp(value.end);}catch{throw new RentalFault("invalid");}data={end:value.end};
 }
 return {p_agency_id:agencyId,p_id:value.id,p_version:value.version,p_request_id:value.requestId,p_operation:value.action,p_data:data};
}
