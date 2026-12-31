import type {Locale} from "../i18n/locales";
import {ActionIcon} from "../signing/action-icon";
import trip from "./handover.module.css";
type GuideProps={locale:Locale;signed:boolean;canReview:boolean;inspecting:boolean;unavailable:boolean;planned:string;navigate:(tab:"documents"|"actions")=>void};
export function HandoverGuide({locale,signed,canReview,inspecting,unavailable,planned,navigate}:GuideProps){
  const ar=locale==="ar";
  return <section data-next-step data-signed={signed&&!unavailable} className={trip.guide}>
    <div>
      <h3><ActionIcon name={unavailable?"stop":signed?"check":"clock"}/>
        {unavailable?(ar?"السيارة غير متاحة":"Véhicule indisponible"):signed?(ar?"تم توقيع العقد":"Contrat signé"):(ar?"التحضير للتسليم":"Préparation du départ")}</h3>
      <p>{ar?"موعد التسليم المبرمج":"Départ prévu"} · <bdi>{planned}</bdi></p>
      {!unavailable&&inspecting&&<p>{ar?"سجّل الوقت الفعلي عند تسليم السيارة.":"Indiquez l’heure réelle au moment de la remise."}</p>}
    </div>
    <div>
      {!signed&&canReview&&<button type="button" data-guide="next" onClick={()=>navigate("documents")}><ActionIcon name="file"/>{ar?"التحقق من التوقيع":"Vérifier la signature"}</button>}
      {!inspecting&&!unavailable&&<button type="button" data-guide={signed||!canReview?"next":undefined} onClick={()=>navigate("actions")}><ActionIcon name="car"/>{ar?"فحص التسليم":"Préparer la remise du véhicule"}</button>}
    </div>
  </section>;
}
