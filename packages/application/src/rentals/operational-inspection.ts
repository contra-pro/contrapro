import { isRecord } from "../agency-management";
import { parseRentalTimestamp } from "../../../domain/src/rentals/timestamps";

export type InspectionStage = "departure" | "return";
export type OperationalInspection = {
  mileage: number; fuelLevel: number; exterior: "good" | "needs-attention"; interior: "good" | "needs-attention";
  damagePresent: boolean; damage: string; notes: string; occurredAt: string; roadworthy: boolean; legacyAcknowledged: boolean;
};
export const inspectionFailures = {
  P4V01: "vehicle-operationally-unavailable", P4V02: "inspection-mileage",
  P4I01: "inspection-required", P4I03: "inspection-legacy", P4I04: "inspection-time",
} as const;
export type InspectionFailure = typeof inspectionFailures[keyof typeof inspectionFailures];
export function inspectionFailure(sqlState: string): InspectionFailure | undefined {
  return Object.hasOwn(inspectionFailures, sqlState) ? inspectionFailures[sqlState as keyof typeof inspectionFailures] : undefined;
}
export function isInspectionFailure(code: string): code is InspectionFailure { return (Object.values(inspectionFailures) as string[]).includes(code); }
export function validOperationalInspection(value: unknown): value is OperationalInspection {
  if (!isRecord(value) || Object.keys(value).sort().join() !== "damage,damagePresent,exterior,fuelLevel,interior,legacyAcknowledged,mileage,notes,occurredAt,roadworthy") return false;
  if (typeof value.mileage !== "number" || !Number.isSafeInteger(value.mileage) || value.mileage < 0 || value.mileage > 9999999
    || typeof value.fuelLevel !== "number" || !Number.isInteger(value.fuelLevel) || value.fuelLevel < 0 || value.fuelLevel > 4
    || !["good", "needs-attention"].includes(String(value.exterior)) || !["good", "needs-attention"].includes(String(value.interior))
    || typeof value.damagePresent !== "boolean" || typeof value.roadworthy !== "boolean" || typeof value.legacyAcknowledged !== "boolean") return false;
  for (const field of ["damage", "notes", "occurredAt"] as const) if (typeof value[field] !== "string" || value[field].length > 2000 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value[field])) return false;
  if (value.damagePresent ? !String(value.damage).trim() : value.damage !== "") return false;
  try { parseRentalTimestamp(value.occurredAt as string); return true; } catch { return false; }
}
export type InspectionHistory = {
  items: { stage: InspectionStage; payload: OperationalInspection; actorMembershipId: string; recordedAt: string; rentalVersion: number;
    vehicleBeforeVersion: number; vehicleAfterVersion: number; mileageFloor: number; legacyDepartureMissing: boolean }[];
  vehicle: { version: number; mileage: number; state: string; rentalStatus: string };
  legacyDepartureMissing: boolean;
  physicallyOut: boolean;
};
