import type { VehicleRecord } from "../../../../packages/application/src/vehicles";

export type FleetState = VehicleRecord["rentalStatus"] | "reserved";
export type FleetFilters = { status: string; category: string; fuelType: string; transmission: string; sort: string };
export const initialFleetFilters: FleetFilters = { status: "", category: "", fuelType: "", transmission: "", sort: "" };
export function fleetState(vehicle: VehicleRecord, reservedIds?: readonly string[]): FleetState {
  return vehicle.rentalStatus === "available" && reservedIds?.includes(vehicle.id) ? "reserved" : vehicle.rentalStatus;
}
export function fleetRows(items: readonly VehicleRecord[], filters: FleetFilters, reservedIds: readonly string[] | undefined, locale: string): VehicleRecord[] {
  const rows = items.filter(v => (!filters.status || fleetState(v, reservedIds) === filters.status)
    && (!filters.category || v.category === filters.category)
    && (!filters.fuelType || v.fuelType === filters.fuelType)
    && (!filters.transmission || v.transmission === filters.transmission));
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  if (filters.sort === "name") rows.sort((a, b) => collator.compare(a.make, b.make) || collator.compare(a.model, b.model) || collator.compare(a.registration, b.registration));
  else if (filters.sort === "mileage-asc") rows.sort((a, b) => Number(a.mileage) - Number(b.mileage));
  else if (filters.sort === "mileage-desc") rows.sort((a, b) => Number(b.mileage) - Number(a.mileage));
  else if (filters.sort === "year-desc") rows.sort((a, b) => Number(b.year) - Number(a.year));
  return rows;
}
