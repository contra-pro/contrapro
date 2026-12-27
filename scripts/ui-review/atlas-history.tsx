import {useState} from "react";
import {type Agency,dayKey} from "./premium-data";
import {formatRentalMad} from "../../apps/web/src/rentals/form";
import {rentalMessages} from "../../apps/web/src/rentals/messages";

export function AtlasHistory({data,id,locale,vehicle}:{vehicle:boolean;data:Agency;id:string;locale:"fr"|"ar"}){
 const ar=locale==="ar";
 const [page,setPage]=useState(1);
 const rows=data.rentals.filter(r=>vehicle?r.vehicle_id===id:r.client_id===id||r.secondaryClientId===id);
 const last=Math.ceil(rows.length/5);
 const states:Record<string,string>=rentalMessages(locale).states;
 return <section className="srs-history"><h2>{ar?"سجل الكراء":"Historique des locations"}</h2>
 {rows.length?<ul>{rows.slice((page-1)*5,page*5).map(r=><li key={r.id}><a href={"/"+locale+"/app/rentals/"+r.id}>{r.contract_number??states.brouillon}</a>
 <bdi>{dayKey(r.starts_at)} → {dayKey(r.ends_at)}</bdi><span>{states[r.state]}</span><bdi>{formatRentalMad(BigInt(r.total_minor))}</bdi></li>)}</ul>:<p>{ar?"لا عقود مرتبطة":"Aucun contrat associé"}</p>}
 {last>1&&<nav className="client-pagination">
 <button type="button" disabled={page<=1} onClick={()=>setPage(page-1)}>{ar?"السابقة":"Précédente"}</button>
 <bdi>{page} / {last}</bdi>
 <button type="button" disabled={page>=last} onClick={()=>setPage(page+1)}>{ar?"التالية":"Suivante"}</button></nav>}</section>
}
