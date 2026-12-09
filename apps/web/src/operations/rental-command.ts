import { isRecord, isUuid } from "../../../../packages/application/src/agency-management";
import { validateRentalCreateInput } from "../../../../packages/domain/src/rentals/create-input";
import { shape, paymentInput, locationInput, OperationFault } from "./model";
export const rentalCommandNames = ["rental-create", "locations", "signer-select", "payment"] as const;
export function rentalCommandInput(action: string, value: unknown): Record<string, unknown> {
  const fields: Record<string, string[]> = { "rental-create":["requestId","details","locations"],locations:["requestId","rentalId","revision","locations"],"signer-select":["requestId","rentalId","revision","membershipId"],payment:["requestId","rentalId","revision","payment"] };
  if (!Object.hasOwn(fields,action)) throw new OperationFault("invalid"); shape(value,fields[action]!); const input={...value};
  if(!isUuid(input.requestId)||action!=="rental-create"&&(!isUuid(input.rentalId)||typeof input.revision!=="number"||!Number.isInteger(input.revision)||input.revision<0||input.revision>=2147483647))throw new OperationFault("invalid");
  if("locations" in input)input.locations=locationInput(input.locations);
  if(action==="payment")input.payment=paymentInput(input.payment);
  if(action==="signer-select"&&!isUuid(input.membershipId))throw new OperationFault("invalid");
  if(action==="rental-create"&&!validateRentalCreateInput(input.details).ok)throw new OperationFault("invalid");
  return input;
}
export function rentalCommandConfirmed(action:string,input:Record<string,unknown>,value:unknown):boolean {
  if(!isRecord(value)||!isUuid(value.id))return false;
  if(action==="rental-create")return value.version===1&&value.state==="brouillon"&&value.number===null;
  return ["locations","signer-select","payment"].includes(action)&&value.id===input.rentalId&&typeof input.revision==="number"&&value.revision===input.revision+1;
}
