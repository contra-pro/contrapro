import {rentalDateTime} from "../i18n/presentation";
import {isRecord,isUuid} from '../../../../packages/application/src/agency-management';
import {DocumentFault,type Configuration} from './model';

/** Adds authoritative conditions through the existing clause renderer. User
 * mappings cannot omit the amendment's subject, original binding or price delta. */
export function amendmentConfiguration(config:Configuration,snapshot:unknown):Configuration{
 if(!isRecord(snapshot)||snapshot.amendment===undefined)return config;
 const a=snapshot.amendment;
 if(!isRecord(a)||!isUuid(a.id)||a.rentalId!==snapshot.rentalId||
  !['reference','rootReference','oldEnd','newEnd'].every(k=>typeof a[k]==='string'&&a[k].length>0&&a[k].length<200&&!/[\u0000-\u001f]/.test(a[k]))||
  !['rootOriginalChecksum','rootFinalChecksum'].every(k=>typeof a[k]==='string'&&/^[a-f0-9]{64}$/.test(a[k]))||
  !['oldTotalMinor','newTotalMinor','differenceMinor'].every(k=>typeof a[k]==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(a[k]))||
  !Number.isFinite(Date.parse(String(a.oldEnd)))||!Number.isFinite(Date.parse(String(a.newEnd)))||Date.parse(String(a.newEnd))<=Date.parse(String(a.oldEnd)))throw new DocumentFault('invalid');
 if(BigInt(String(a.newTotalMinor))-BigInt(String(a.oldTotalMinor))!==BigInt(String(a.differenceMinor)))throw new DocumentFault('invalid');
 const amount=(key:string)=>{const n=BigInt(String(a[key]));return `${n/100n}.${(n%100n).toString().padStart(2,'0')}`;};
 const parties=isRecord(snapshot.parties)?snapshot.parties:{};
 const label=(group:string,key:string)=>{const p=parties[group];return isRecord(p)&&typeof p[key]==='string'?p[key]:'';};
 const identity=[label('agency','name'),label('primaryDriver','fullName'),label('secondaryDriver','fullName'),label('vehicle','registrationNumber')].filter(Boolean).join(' · ');
 const binding=`${a.reference}\n${a.rootReference}\n${identity}\nSHA-256 original: ${a.rootOriginalChecksum}\nSHA-256 final: ${a.rootFinalChecksum}`;
 const terms=isRecord(snapshot.terms)?snapshot.terms:{};
 const deposit=typeof terms.depositMinor==="string"&&/^\d{1,19}$/.test(terms.depositMinor)?BigInt(terms.depositMinor):null;
 const caution=deposit===null?"":(deposit/100n)+"."+(deposit%100n).toString().padStart(2,"0")+" MAD";
 const fr=`${binding}\nFin actuelle : ${rentalDateTime('fr',String(a.oldEnd))} (${a.oldEnd})\nFin proposée : ${rentalDateTime('fr',String(a.newEnd))} (${a.newEnd})\nTotal actuel : ${amount('oldTotalMinor')} MAD\nTotal proposé : ${amount('newTotalMinor')} MAD\nDifférence : ${amount('differenceMinor')} MAD\n${caution?"Caution distincte du loyer : "+caution+"\n":""}Les nouvelles conditions ne sont appliquées qu’après les deux signatures, la finalisation PDF et l’application atomique par un opérateur autorisé. Le contrat original reste conservé.`;
 const ar=`${binding}\nالنهاية الحالية: ${rentalDateTime('ar',String(a.oldEnd))} (${a.oldEnd})\nالنهاية المقترحة: ${rentalDateTime('ar',String(a.newEnd))} (${a.newEnd})\nالمجموع الحالي: ${amount('oldTotalMinor')} MAD\nالمجموع المقترح: ${amount('newTotalMinor')} MAD\nالفرق: ${amount('differenceMinor')} MAD\n${caution?"الضمان منفصل عن الكراء: "+caution+"\n":""}لا تطبق الشروط الجديدة إلا بعد توقيع الطرفين وإنهاء ملف PDF والتطبيق الذري من طرف مستخدم مخول. يبقى العقد الأصلي محفوظاً.`;
 const clause={id:a.id,clauseId:a.id,agencyId:String(snapshot.agencyId),revision:1,title:config.locale==='ar'?'ملحق تعاقدي — شروط التطبيق':'Avenant au contrat de location — conditions d’application',fr,ar,enabled:true};
 if((config.clauses?.length??0)>=40)throw new DocumentFault('invalid');
 return {...config,clauses:[...(config.clauses??[]),clause]};
}
