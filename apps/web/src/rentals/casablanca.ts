import { casablancaDisplay } from "./casablanca-zone";
export function casablancaWall(instant:string){
  if(!instant||!Number.isFinite(Date.parse(instant)))return "";
  return casablancaDisplay(Date.parse(instant)).toISOString().slice(0,19);
}
export function resolveWall(value:string){
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(value))return [];
  const wall=value.length===16?value+":00":value;
  const epoch=Date.parse(wall+"Z");
  if(!Number.isFinite(epoch))return [];
  const offsets=new Set<number>();
  for(const days of [-1,0,1]){
    const instant=epoch+days*86400000;
    offsets.add((Date.parse(casablancaWall(new Date(instant).toISOString())+"Z")-instant)/60000);
  }
  return [...offsets].filter(n=>Number.isInteger(n)&&Math.abs(n)<=840).map(n=>wall+(n<0?"-":"+")+
    String(Math.floor(Math.abs(n)/60)).padStart(2,"0")+":"+String(Math.abs(n)%60).padStart(2,"0"))
    .filter(candidate=>casablancaWall(candidate)===wall).sort((a,b)=>Date.parse(a)-Date.parse(b));
}
