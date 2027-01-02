"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { NavigationIcon } from "./navigation-icon";
import { fleetRows, fleetState, initialFleetFilters, type FleetState, type FleetFilters } from "./vehicle-list-display";
import styles from "./vehicle-workspace.module.css";
import type { Locale } from "../i18n/locales";
import { vehicleMessages } from "../i18n/vehicles";
import { validVehicleSearch, validVehiclePage, vehicleInputFields, vehicleAttributeOptions, validateVehicleInput, vehiclePageSize, vehicleVersionLimit, type VehiclePage, type VehicleRecord } from "../../../../packages/application/src/vehicles";
import { isRecord, isUuid } from "../../../../packages/application/src/agency-management";
export function VehicleList({ locale, data, canCreate, recent, reservedIds }: { locale: Locale; data: VehiclePage; canCreate: boolean; recent?: VehicleRecord | null; reservedIds?:readonly string[] }) {
  const copy = vehicleMessages(locale);
  const [page, setPage] = useState(data), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const items = recent && page === data ? [recent, ...page.items.filter(vehicle => vehicle.id !== recent.id)] : page.items;
  const flight = useRef(false);
  const [filters, setFilters] = useState<FleetFilters>(initialFleetFilters);
  const searchInput = useRef<HTMLInputElement>(null);
  const [attempt, setAttempt] = useState<{ page: number; search: string } | null>(null);
  const ar = locale === "ar";
  const labels = ar ? {
    heading: "أسطول السيارات", all: "الكل", scope: "العدادات والتصفية والترتيب تخص هذه الصفحة فقط.",
    status: "حالة الأسطول", visible: "المعروضة", sort: "الترتيب", defaultSort: "الترتيب الافتراضي",
    nameSort: "العلامة والطراز", lowMileage: "المسافة: الأقل أولاً", highMileage: "المسافة: الأعلى أولاً", newest: "السنة: الأحدث أولاً",
    vehicle: "السيارة", specifications: "المواصفات", mileage: "العداد المسجل", action: "الإجراء",
    newRental: "إعداد كراء", retry: "إعادة تحميل النتائج",
    searchApplied: "البحث المطبق", km: "كم", fleetHint: "حالة الأسطول المسجلة لا تضمن التوفر للحجز في الفترة المطلوبة.",
    reserved: "محجوز"
  } : {
    heading: "Parc automobile", all: "Tous", scope: "Compteurs, filtres et tri : cette page uniquement.",
    status: "État du parc", visible: "Affichés", sort: "Trier", defaultSort: "Par défaut",
    nameSort: "Marque et modèle", lowMileage: "Kilométrage croissant", highMileage: "Kilométrage décroissant", newest: "Année décroissante",
    vehicle: "Véhicule", specifications: "Caractéristiques", mileage: "Kilométrage enregistré", action: "Action",
    newRental: "Préparer une location", retry: "Réessayer le chargement",
    searchApplied: "Recherche appliquée", km: "km", fleetHint: "L’état enregistré du parc ne garantit pas la disponibilité pour la période de location souhaitée.",
    reserved: "Réservé"
  };
  const stateLabel = (value: FleetState) => value === "reserved" ? labels.reserved : copy.options[value];
  const visible = fleetRows(items, filters, reservedIds, locale);
  const stateOptions: FleetState[] = ["available", "rented", "maintenance", "unavailable", "unknown", ...(reservedIds !== undefined ? ["reserved" as const] : [])];
  const update = (key: keyof FleetFilters, value: string) => setFilters(current => ({ ...current, [key]: value }));
  const localFilters = Object.values(filters).some(Boolean);
  const number = (value: number) => new Intl.NumberFormat(locale).format(value);
  async function load(number: number, search: string) {
    if (flight.current) return;
    setAttempt({ page: number, search });
    if (!validVehiclePage(number) || !validVehicleSearch(search)) { setFailed(true); return; }
    flight.current = true; setBusy(true); setFailed(false);
    try {
      const response = await fetch(`/${locale}/app/vehicle-action`, { method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "list", page: number, search }) });
      const result: unknown = await response.json();
      if (response.status !== 200 || !isRecord(result) || result.ok !== true || !isRecord(result.page)) throw new Error();
      const value = result.page;
      if (value.page !== number || value.search !== search || !Number.isSafeInteger(value.total) || (value.total as number) < 0 || !Array.isArray(value.items) || value.items.length > vehiclePageSize ||
        (value.total as number) < value.items.length || (value.items.length && (value.total as number) < (number - 1) * vehiclePageSize + value.items.length)) throw new Error();
      const items: VehicleRecord[] = value.items.map((row: unknown) => {
        if (!isRecord(row) || !isUuid(row.id) || typeof row.version !== "number" || !Number.isSafeInteger(row.version) || row.version < 1 || row.version > vehicleVersionLimit ||
          Object.keys(row).sort().join() !== [...vehicleInputFields, "id", "version"].sort().join()) throw new Error();
        const parsed = validateVehicleInput(Object.fromEntries(vehicleInputFields.map(field => [field, row[field]])));
        if (!parsed.ok) throw new Error(); return { ...parsed.value, id: row.id, version: row.version };
      });
      if (new Set(items.map(item => item.id)).size !== items.length) throw new Error();
      setPage({ items, total: value.total as number, page: number, search });
    } catch { setFailed(true); } finally { flight.current = false; setBusy(false); }
  }
  function search(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void load(1, String(new FormData(event.currentTarget).get("search") ?? "")); }
  function reset() {
    if (flight.current) return;
    setFilters(initialFleetFilters);
    if (searchInput.current) searchInput.current.value = "";
    if (failed || page.page !== 1 || page.search) void load(1, "");
  }
  return <section className={styles.fleet} aria-label={copy.title} aria-busy={busy} dir={ar ? "rtl" : "ltr"}>
    <header className={styles.heading}>
      <div><h2>{labels.heading}</h2>{!failed && <bdi className={styles.count} aria-label={copy.results}>{number(page.total)}</bdi>}</div>
      {canCreate && <Link className={`dashboard-primary-action ${styles.create}`} prefetch={false} href={`/${locale}/app/vehicles/new`}><NavigationIcon index={10}/>{copy.create}</Link>}
    </header>
    {!failed && <div className={styles.filters}>
      <div className={styles.states} role="group" aria-label={labels.status}>
        <button type="button" aria-pressed={!filters.status} onClick={() => update("status", "")}>{labels.all}<bdi>{number(items.length)}</bdi></button>
        {stateOptions.map(value => <button type="button" key={value} data-fleet-filter={value} aria-pressed={filters.status === value} onClick={() => update("status", value)}>
          {stateLabel(value)}<bdi>{number(items.filter(vehicle => fleetState(vehicle, reservedIds) === value).length)}</bdi>
        </button>)}
      </div>
      <small>{labels.scope}</small>
    </div>}
    <form className={styles.tools} onSubmit={search}>
      <div className={styles.search}><label htmlFor="vehicle-search">{copy.search}</label>
        <input ref={searchInput} id="vehicle-search" name="search" type="search" maxLength={100} defaultValue={data.search ?? ""} autoComplete="off" />
      </div>
      <button className={styles.searchButton} type="submit" disabled={busy}>{copy.searchButton}</button>
      <button type="button" disabled={busy} onClick={reset}>{copy.reset}</button>
      <div className={styles.attributes}>
        {(["category", "fuelType", "transmission"] as const).map(field => <div key={field}>
          <label htmlFor={`fleet-${field}`}>{copy.attributes[field]}</label>
          <select id={`fleet-${field}`} value={filters[field]} onChange={e => update(field, e.target.value)}>
            <option value="">{labels.all}</option>{vehicleAttributeOptions[field].map(option => <option value={option} key={option}>{copy.options[option]}</option>)}
          </select>
        </div>)}
        <div><label htmlFor="fleet-sort">{labels.sort}</label>
          <select id="fleet-sort" value={filters.sort} onChange={e => update("sort", e.target.value)}>
            <option value="">{labels.defaultSort}</option><option value="name">{labels.nameSort}</option>
            <option value="mileage-asc">{labels.lowMileage}</option><option value="mileage-desc">{labels.highMileage}</option><option value="year-desc">{labels.newest}</option>
          </select>
        </div>
      </div>
    </form>
    {busy && <p role="status">{copy.loading}</p>}
    {failed ? <div className={styles.empty}><p role="alert">{copy.unavailable}</p>
      {attempt && validVehicleSearch(attempt.search) && validVehiclePage(attempt.page) && <button type="button" disabled={busy} onClick={() => void load(attempt.page, attempt.search)}>{labels.retry}</button>}
    </div> : <>
      <div className={styles.resultLine} role="status" aria-live="polite">
        <span>{copy.results} <bdi>{number(page.total)}</bdi></span><span>{labels.visible} <bdi>{number(visible.length)} / {number(items.length)}</bdi></span>
        {page.search && <span className={styles.applied}>{labels.searchApplied} : <bdi>{page.search}</bdi></span>}
      </div>
      {visible.length ? <div className={styles.tableWrap}>
        <table className={styles.table}><thead><tr>
          <th scope="col">{labels.vehicle}</th><th scope="col">{labels.specifications}</th><th scope="col">{labels.mileage}</th><th scope="col">{labels.status}</th><th scope="col">{labels.action}</th>
        </tr></thead><tbody>{visible.map(vehicle => {
          const state = fleetState(vehicle, reservedIds);
          return <tr key={vehicle.id}>
            <th scope="row"><Link prefetch={false} href={`/${locale}/app/vehicles/${vehicle.id}`} className={styles.vehicleLink}>
              <span className={styles.vehicleIcon}><NavigationIcon index={3}/></span>
              <span><bdi className={styles.vehicleName}>{vehicle.make} {vehicle.model}</bdi><small className={styles.registration}><bdi>{vehicle.registration}</bdi></small></span>
            </Link></th>
            <td data-column="specifications"><small className={styles.mobileLabel}>{labels.specifications}</small><bdi>{vehicle.year}</bdi> · {copy.options[vehicle.category]}<small>{copy.options[vehicle.fuelType]} · {copy.options[vehicle.transmission]}</small></td>
            <td data-column="mileage"><small className={styles.mobileLabel}>{labels.mileage}</small><strong><bdi>{number(Number(vehicle.mileage))} {labels.km}</bdi></strong></td>
            <td data-column="state"><span className={styles.badge} data-fleet-state={state}>{stateLabel(state)}</span></td>
            <td data-column="action">{state === "available" ?
              <Link prefetch={false} className={styles.rowAction} href={`/${locale}/app/rentals/new#vehicle=${vehicle.id}`}>{labels.newRental}</Link> :
              <span className={styles.muted} aria-hidden="true">—</span>}</td>
          </tr>;
        })}</tbody></table>
      </div> : <div className={styles.empty}><NavigationIcon index={3}/><p role="status">{page.search || localFilters ? copy.noResults : copy.empty}</p></div>}
      <small className={styles.hint}>{labels.fleetHint}</small>
      <nav className={styles.pagination} aria-label={copy.page}>
        <button type="button" disabled={busy || page.page <= 1} onClick={() => void load(page.page - 1, page.search ?? "")}>{copy.previous}</button>
        <span>{copy.page} <bdi>{number(page.page)} / {number(Math.max(1, Math.ceil(page.total / vehiclePageSize)))}</bdi></span>
        <button type="button" disabled={busy || page.page >= 10000 || page.page * vehiclePageSize >= page.total} onClick={() => void load(page.page + 1, page.search ?? "")}>{copy.next}</button>
      </nav>
    </>}
  </section>;
}
