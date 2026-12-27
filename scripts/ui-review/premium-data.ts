import {calculateRentalPrice} from "../../packages/domain/src/rentals/pricing";
import {balances,type Payment} from "../../apps/web/src/operations/model";

export const dayKey=(value:string|Date)=>new Date(value).toLocaleDateString("sv-SE",{timeZone:"Africa/Casablanca"});
export const shift=(date:string,n:number)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
const id=(n:number)=>"41000000-0000-4000-8000-"+String(n).padStart(12,"0");
const cars=["Dacia Logan","Renault Clio","Hyundai Tucson","Kia Picanto","Peugeot 208","Dacia Duster","Volkswagen Golf","Fiat 500","Toyota Yaris","Renault Captur","Hyundai i10","Dacia Sandero","Peugeot 308","Citroën C3","Kia Sportage","Toyota Corolla","Renault Express","Volkswagen Polo","Hyundai Accent","Dacia Jogger"];
const names="Inès Amrani|Youssef Idrissi|Salma Berrada|Mehdi Bennani|Lina Mansouri|Adam Fassi|Meryem Alaoui|Ayoub Naciri|Sara Tazi|Amine Elmi|Nora Saadi|Anas Daoudi|Hiba Chraibi|Karim Fikri|Imane Alami|Nabil Zakri|Rania Lahlou|Yassine Rahmi|Sofia Azzouzi|Ilyas Amiri|Nisrine Bennis|Rayan Maliki|Sanaa Toumi|Sami Rami|Hajar Ziani|Adil Lazrak|Rim Kadiri|Hamza Omari|Aya Saidi|Omar Azizi".split("|");
export type Trip={id:string;client_id:string;secondaryClientId?:string|null;vehicle_id:string;contract_number:string|null;state:string;starts_at:string;ends_at:string;createdAt:string;payments:Payment[];total_minor:string;demoStage?:string};
export type Fleet={id:string;make:string;model:string;registration:string;rentalStatus:string};
export type Agency={rentals:Trip[];clients:{id:string;firstName:string;lastName:string}[];vehicles:Fleet[];sessions:{rentalId:string;state:string}[];profile:{name:string}};
export function atlas(seed:{client:object;vehicle:object;rental:object;profile:object;template:object;brand:object},now=new Date()){
 const today=dayKey(now);
 const profile={...seed.profile,name:"Atlas Car Rental",city:"Casablanca"};
 const clients=names.map((n,i)=>({...seed.client,id:id(i),firstName:n.split(" ")[0]!,lastName:n.split(" ")[1]!,phone:"+2126000000"+String(i).padStart(2,"0"),email:"demo"+i+"@example.invalid",licenceNumber:"SIM"+(1000+i),licenceIssueDate:"2022-01-01",licenceExpiryDate:"2034-01-01"}));
 const vehicles=cars.map((n,i)=>({...seed.vehicle,id:id(100+i),make:n.split(" ")[0]!,model:n.split(" ")[1]!,registration:(12458+i*317)+"-A-6",rentalStatus:i>=18?"maintenance":"available"}));
 // Offsets in elapsed days. Each vehicle has disjoint bookings.
 const periods=[[0,-3,2],[1,0,3],[2,-4,0],[3,-2,4],[4,1,4],[5,-5,-1],[6,-7,0],[7,0,2],[8,-2,1],[9,-1,5],[10,-3,3],[11,-3,0],[12,-2,4],[13,-1,2],[14,0,5],[15,2,5],[16,4,7],[17,1,3]];
 while(periods.length<40){const j=periods.length-18;periods.push([(j+3)%18,-10-j,-8-j+j%3]);}
 const rentals=periods.map(([v=0,from=0,to=0],i)=>{
  const starts_at=shift(today,from)+"T08:00:00Z",ends_at=shift(today,to)+"T08:00:00Z";
  const state=i>=18?"termine":from>=0?"confirme":"en_cours";
  const rate=[320,350,780,270,390,530,620,350,360,480][v%10]!;
  const price=calculateRentalPrice({startMicroseconds:BigInt(Date.parse(starts_at))*1000n,endMicroseconds:BigInt(Date.parse(ends_at))*1000n,dailyRateMinor:BigInt(rate*100),depositMinor:200000n});
  const total=price.rentalTotalMinor,createdAt=new Date(Math.min(+now-i*3600000,Date.parse(starts_at)-86400000)).toISOString();
  const payments:Payment[]=[];
  const add=(kind:Payment["kind"],amount:bigint,date:string)=>payments.push({id:id(500+3*i+payments.length),kind,amountMinor:String(amount),date,method:i%2?"cash":"card",reference:"SIM-"+i,reason:"",reverses:null});
  if(i>=18||i%4!==1)add("advance",total/2n,dayKey(createdAt));
  if(i>=18||i%4===0)add("payment",total/2n,shift(today,Math.min(0,from)));
  return {...seed.rental,id:id(200+i),client_id:clients[i%30]!.id,vehicle_id:vehicles[v]!.id,starts_at,ends_at,createdAt,state,
   contract_number:"CTR-"+today.slice(0,4)+"-"+(1040-i),version:2,revision:1,archived:false,locations:{pickup:"Casablanca",returnLocation:"Casablanca"},
   daily_rate_minor:String(price.dailyRateMinor),total_minor:String(total),deposit_minor:String(price.depositMinor),billable_days:price.billableDays,payments,
   demoStage:state==="termine"||i%3===0?"completed":state==="confirme"?"awaiting_agency":i%3===1?"awaiting_client":"completed"};
 }).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return {profile,clients,vehicles,rentals,templates:[seed.template],brand:seed.brand,clauses:[],sessions:[],files:[]};
}
export function due(r:Trip){
 if(!["en_cours","termine","confirme"].includes(r.state)||!Array.isArray(r.payments))return null;
 try{return BigInt(balances(r.total_minor,r.payments).remainingMinor);}catch{return null;}
}
export function revenue(rows:Trip[],today:string,period:number){
 const dates=Array.from({length:period},(_,i)=>period===12?new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7)-period+i,1)).toISOString().slice(0,7):shift(today,i-period+1));
 const amounts=dates.map(()=>0n);
 for(const r of rows){
  if(!Array.isArray(r.payments))return null;
  try{balances(r.total_minor,r.payments);}catch{return null;}
  for(const p of r.payments){
   const source=p.kind==="reversal"?r.payments.find(x=>x.id===p.reverses):p;
   if(!source||!["payment","advance"].includes(source.kind))continue;
   if(!/^\d{4}-\d\d-\d\d$/.test(p.date)||!Number.isFinite(Date.parse(p.date))||shift(p.date,0)!==p.date)return null;
   const i=dates.indexOf(period===12?p.date.slice(0,7):p.date);
   if(i>=0&&p.date<=today)amounts[i]=amounts[i]!+BigInt(p.amountMinor)*(p.kind==="reversal"?-1n:1n);
  }
 }
 return {dates,amounts,total:amounts.reduce((a,b)=>a+b,0n)};
}
