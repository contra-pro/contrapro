"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import type { Locale } from "../i18n/locales";
import { clientMessages } from "../i18n/clients";
import { isRecord } from "../../../../packages/application/src/agency-management";
import { defaultClientQuery, validateClientQuery, type ClientListItem, type ClientPage, type ClientQuery } from "../../../../packages/application/src/clients";
import { NavigationIcon } from "./navigation-icon";
import { LicenceNotices } from "./licence-notices";
import { readClientListPage, sortClientPage } from "./client-list-display";
import styles from "./client-workspace.module.css";

export function ClientList({ locale, initial, canCreate, recent, agencyScope }: { locale: Locale; initial: ClientPage; canCreate: boolean; recent?: ClientListItem | null; agencyScope?: string }) {
  const copy = clientMessages(locale), ar = locale === "ar";
  const [page, setPage] = useState(initial), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const [invalid, setInvalid] = useState(false), [attempt, setAttempt] = useState<ClientQuery | null>(null);
  const flight = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const [sort, setSort] = useState("");
  const [licences, setLicences] = useState(false);
  const items = recent && page === initial ? [recent, ...page.items.filter(item => item.id !== recent.id)] : page.items;
  const visible = sortClientPage(items, sort, locale);
  const labels = ar ? {
    directory:"دليل العملاء", name:"العميل", shown:"المعروضون", applied:"البحث المطبق", type:"الوثيقة المسجلة",
    sort:"الترتيب في هذه الصفحة", defaultSort:"الترتيب الافتراضي", nameAsc:"الاسم تصاعدياً", nameDesc:"الاسم تنازلياً", city:"المدينة",
    retry:"إعادة تحميل النتائج", invalid:"تحقق من معايير البحث.", licences:"مراجعة آجال رخص السياقة",
    licenceScope:"فحص مستقل لملفات الوكالة، صفحة بصفحة.", close:"إغلاق مراجعة الرخص"
  } : {
    directory:"Annuaire clients", name:"Client", shown:"Affichés", applied:"Recherche appliquée", type:"Document renseigné",
    sort:"Tri sur cette page", defaultSort:"Par défaut", nameAsc:"Nom A → Z", nameDesc:"Nom Z → A", city:"Ville",
    retry:"Réessayer le chargement", invalid:"Vérifiez les critères de recherche.", licences:"Vérifier les échéances des permis",
    licenceScope:"Vérification indépendante des dossiers de l’agence, page par page.", close:"Fermer la vérification des permis"
  };
  const number = (n:number) => new Intl.NumberFormat(locale).format(n);
  async function load(query: ClientQuery) {
    if (flight.current) return;
    flight.current = true; setAttempt(query); setBusy(true); setFailed(false); setInvalid(false);
    try {
      const response = await fetch(`/${locale}/app/client-action`, { method: "POST", credentials: "same-origin", cache: "no-store", redirect:"error",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "list", query }) });
      const result: unknown = await response.json();
      if (response.status !== 200 || response.redirected || !isRecord(result) || result.ok !== true) throw Error();
      const parsed = readClientListPage(result.page, query);
      if (!parsed) throw Error();
      setPage(parsed);
    } catch { setFailed(true); } finally { flight.current = false; setBusy(false); }
  }
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (flight.current) return;
    const values = new FormData(event.currentTarget);
    const query = validateClientQuery({ search: values.get("search"), identityType: values.get("identityType"), page: 1, pageSize: Number(values.get("pageSize")) });
    if (query) void load(query); else {setInvalid(true);}
  }
  function reset() {
    if (flight.current) return;
    const el = form.current;
    if (el) {
      (el.elements.namedItem("search") as HTMLInputElement).value = defaultClientQuery.search;
      (el.elements.namedItem("identityType") as HTMLSelectElement).value = defaultClientQuery.identityType;
      (el.elements.namedItem("pageSize") as HTMLSelectElement).value = String(defaultClientQuery.pageSize);
    }
    setSort(""); setInvalid(false);
    if (failed || Object.keys(defaultClientQuery).some(key=>page.query[key as keyof ClientQuery]!==defaultClientQuery[key as keyof ClientQuery])) void load({...defaultClientQuery});
  }
  return <section className={styles.directory} aria-label={copy.title} aria-busy={busy} dir={ar?"rtl":"ltr"}>
    <header className={styles.heading}>
      <div><h2>{labels.directory}</h2>{!failed && <bdi className={styles.count} aria-label={copy.results}>{number(page.total)}</bdi>}</div>
      {canCreate && <Link className={`dashboard-primary-action ${styles.create}`} href={`/${locale}/app/clients/new`} prefetch={false}><NavigationIcon index={10}/>{copy.create}</Link>}
    </header>
    {agencyScope && <div className={styles.licencePanel}>
      <button type="button" aria-expanded={licences} aria-controls="client-licence-panel" onClick={()=>setLicences(value=>!value)}><NavigationIcon index={1}/>{licences?labels.close:labels.licences}</button>
      <div id="client-licence-panel" hidden={!licences}>
        {licences && <><small>{labels.licenceScope}</small><LicenceNotices locale={locale} scope={agencyScope} showStatus /></>}
      </div>
    </div>}
    <form ref={form} onSubmit={search} className={styles.tools}>
      <div className={styles.search}><label htmlFor="client-search">{copy.search}</label><input id="client-search" name="search" type="search" maxLength={100} autoComplete="off" defaultValue={initial.query.search} /></div>
      <div><label htmlFor="client-filter">{copy.filter}</label><select id="client-filter" name="identityType" defaultValue={initial.query.identityType}>
        <option value="all">{copy.all}</option><option value="none">{copy.none}</option><option value="cin">{copy.cin}</option><option value="passport">{copy.passport}</option></select></div>
      <button className={styles.searchButton} type="submit" disabled={busy}>{busy ? copy.busy : copy.searchButton}</button>
      <button type="button" disabled={busy} onClick={reset}>{copy.reset}</button>
      <div className={styles.secondaryTools}>
        <div><label htmlFor="client-size">{copy.size}</label><select id="client-size" name="pageSize" defaultValue={initial.query.pageSize}><option value="10">10</option><option value="20">20</option><option value="50">50</option></select></div>
        <div><label htmlFor="client-sort">{labels.sort}</label><select id="client-sort" value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="">{labels.defaultSort}</option><option value="name-asc">{labels.nameAsc}</option><option value="name-desc">{labels.nameDesc}</option><option value="city">{labels.city}</option>
        </select></div>
      </div>
    </form>
    {invalid && <p role="alert">{labels.invalid}</p>}
    {busy && <p role="status">{copy.busy}</p>}
    {failed ? <div className={styles.empty}><p role="alert">{copy.unavailable}</p>
      {attempt && <button type="button" disabled={busy} onClick={()=>void load(attempt)}>{labels.retry}</button>}
    </div> : <>
      <div className={styles.resultLine} aria-live="polite">
        <span>{copy.results} <bdi>{number(page.total)}</bdi></span><span>{labels.shown} <bdi>{number(visible.length)}</bdi></span>
        {(page.query.search||page.query.identityType!=="all") && <span>{labels.applied} : {page.query.search&&<bdi>{page.query.search}</bdi>}{page.query.search&&page.query.identityType!=="all"?" · ":""}{page.query.identityType!=="all"?copy[page.query.identityType]:null}</span>}
      </div>
      {!visible.length ? <div className={styles.empty}><NavigationIcon index={2}/><p>{page.query.search || page.query.identityType !== "all" ? copy.noResults : copy.empty}</p></div> :
      <div className={styles.tableWrap}><table className={styles.table}><caption>{copy.title}</caption><thead><tr>
        <th scope="col">{labels.name}</th><th scope="col">{copy.fields.phone}</th><th scope="col">{copy.fields.email}</th><th scope="col">{copy.fields.city}</th><th scope="col">{labels.type}</th>
      </tr></thead><tbody>{visible.map(item => <tr key={item.id}>
        <th scope="row"><Link className={styles.personLink} href={`/${locale}/app/clients/${item.id}`} prefetch={false}><span aria-hidden="true" className={styles.avatar}>{Array.from(item.firstName)[0]}{Array.from(item.lastName)[0]}</span><bdi>{item.firstName} {item.lastName}</bdi></Link></th>
        <td data-col="phone"><small>{copy.fields.phone}</small><bdi dir="ltr">{item.phone}</bdi></td>
        <td data-col="email"><small>{copy.fields.email}</small><bdi dir="ltr">{item.email || "—"}</bdi></td>
        <td data-col="city"><small>{copy.fields.city}</small><bdi>{item.city || "—"}</bdi></td>
        <td data-col="type"><span data-document={item.identityType} className={styles.badge}>{copy[item.identityType]}</span></td>
      </tr>)}</tbody></table></div>}
      <nav className={styles.pagination} aria-label={copy.page}>
        <button type="button" disabled={busy || page.query.page <= 1} onClick={() => void load({ ...page.query, page: page.query.page - 1 })}>{copy.previous}</button>
        <span>{copy.page} <bdi>{number(page.query.page)} / {number(Math.max(1,Math.ceil(page.total/page.query.pageSize)))}</bdi></span>
        <button type="button" disabled={busy || page.query.page >= 10000 || page.query.page * page.query.pageSize >= page.total} onClick={() => void load({ ...page.query, page: page.query.page + 1 })}>{copy.next}</button>
      </nav>
    </>}
  </section>;
}
