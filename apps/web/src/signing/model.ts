import { isRecord, isUuid } from "../../../../packages/application/src/agency-management";
import type { Artifact, Zone } from "../documents/model";
import {parseRentalTimestamp} from '../../../../packages/domain/src/rentals/timestamps';
import { drawing, drawingNotice, type Drawing } from "./representation";
export class SigningFault extends Error {
  constructor(readonly code: "invalid" | "forbidden" | "not-found" | "conflict" | "expired" | "consumed" | "rate-limited" | "verification-failed" | "unsupported-assurance" | "modified-document" | "unavailable" | "reconciliation-required" | "quota" | "restricted") { super(code); }
}
export const states = ["awaiting_agency", "agency_signed", "awaiting_client", "client_signed", "finalization_pending", "completed", "expired", "declined", "cancelled", "failed", "reconciliation_required"] as const;
export type SigningState = typeof states[number];
export type Assurance = "simple" | "external-advanced" | "external-qualified-requested";
/** UI proposal only: PostgreSQL still rechecks version/latest issued artifact. */
export function eligibleSigningArtifacts(artifacts:Artifact[],rentalVersion?:number):Artifact[]{
 const issued=artifacts.filter(a=>a.status==='issued');if(rentalVersion===undefined)return issued;
 try{const dates=issued.map(a=>({artifact:a,time:parseRentalTimestamp(a.createdAt)}));if(!dates.length)return[];
  const latest=dates.reduce((max,x)=>x.time>max?x.time:max,dates[0]!.time);
  const candidates=dates.filter(x=>x.time===latest);
  if(candidates.length!==1)return [];
  const artifact=candidates[0]!.artifact;
  return artifact.rentalVersion===rentalVersion?[artifact]:[];
 }catch{return[];}
}
export type Capture = { typedName: string; reviewed: true; identityConfirmed: true; consent: true; consentVersion: "simple-fr-v1" | "simple-ar-v1"; reviewedChecksum: string; drawing?:Drawing; drawingNotice?:string; executionRecordVersion?:"b1-v1" };
export type SignatureRecord = Capture & { method: "typed"; assurance: "simple"; artifactChecksum: string; fontHash: string; at: string; actor: string; authority: string; verification: string };
export type ProviderSignatureRecord={method:"provider";assurance:Exclude<Assurance,"simple">;operationId:string;artifactChecksum:string;at:string;providerId:string;transactionId:string;evidenceChecksum:string;typedName?:never;fontHash?:never};
export type Revision = { key: string; checksum: string };
export type Session = { id: string; agencyId: string; rentalId: string; artifactId: string; version: number; state: SigningState; locale: "fr" | "ar"; assurance: Assurance;
  original: Artifact; clientName: string; clientId: string; expiresAt: string; agencySignature: SignatureRecord | ProviderSignatureRecord | null; clientSignature: SignatureRecord | ProviderSignatureRecord | null;
  intermediate: Revision | null; final: Revision | null; providerId: string | null; clientVerified?:boolean; recoveryAvailable?:boolean };
export const consent = {
  fr: { version: "simple-fr-v1" as const, text: "Je confirme mon identité déclarée, avoir examiné ce document et vouloir le signer par une signature électronique simple sous forme de mon nom saisi. Cette méthode ne constitue pas une signature électronique qualifiée." },
  ar: { version: "simple-ar-v1" as const, text: "أؤكد هويتي المصرح بها وأنني راجعت هذا المستند وأوافق على توقيعه بتوقيع إلكتروني بسيط عبر كتابة اسمي. هذه الطريقة ليست توقيعاً إلكترونياً مؤهلاً." },
};
export function capture(input: unknown, locale: "fr" | "ar", checksum: string): Capture {
  if (!isRecord(input) || typeof input.typedName !== "string" || input.typedName.trim().length < 2 || input.typedName.length > 100 ||
    /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(input.typedName) || input.reviewed !== true || input.identityConfirmed !== true || input.consent !== true ||
    input.consentVersion !== consent[locale].version || input.reviewedChecksum !== checksum || !/^[a-f0-9]{64}$/.test(checksum)) throw new SigningFault("invalid");
  if(Object.keys(input).some(k=>!["typedName","reviewed","identityConfirmed","consent","consentVersion","reviewedChecksum","drawing","drawingNotice","executionRecordVersion"].includes(k)) || input.executionRecordVersion!==undefined&&input.executionRecordVersion!=="b1-v1")throw new SigningFault("invalid");
  let representation: Pick<Capture,"drawing"|"drawingNotice">={};
  if(input.drawing!==undefined){try{representation={drawing:drawing(input.drawing),drawingNotice:drawingNotice[locale]};}catch{throw new SigningFault("invalid");}if(input.drawingNotice!==drawingNotice[locale])throw new SigningFault("invalid");}
  else if(input.drawingNotice!==undefined)throw new SigningFault("invalid");
  return { typedName: input.typedName.trim().normalize("NFC"), reviewed: true, identityConfirmed: true, consent: true, consentVersion: consent[locale].version, reviewedChecksum: checksum,...representation,...(input.executionRecordVersion?{executionRecordVersion:"b1-v1" as const}:{}) };
}
export function uuid(...ids: unknown[]) { if (!ids.every(isUuid)) throw new SigningFault("invalid"); }
export function signingZones(zones: Zone[]) {
  if (!Array.isArray(zones) || !zones.length || zones.length > 20 || !["agency","client"].every(p => zones.some(z => z.party === p)) || zones.some(z =>
    !["agency","client"].includes(z.party) || !Number.isInteger(z.page) || z.page < 1 || z.page > 50 || ![z.x,z.y,z.width,z.height].every(Number.isFinite) || z.x < 0 || z.y < 0 || z.width < 30 || z.height < 12)) throw new SigningFault("invalid");
  return zones;
}
export type EvidenceEvent = { sequence: number; previousHash: string; hash: string; event: string };
export interface SigningRepository { call<T>(agencyId: string | null, action: string, input: object): Promise<T> }
