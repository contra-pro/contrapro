import {parseRentalTimestamp} from "../../../../packages/domain/src/rentals/timestamps";
import {calculateRentalPrice} from "../../../../packages/domain/src/rentals/pricing";

export function extensionQuote(r:{starts_at:string;ends_at:string;daily_rate_minor:string;total_minor:string},end:string){
  try {
    const price=(until:string)=>calculateRentalPrice({
      startMicroseconds:parseRentalTimestamp(r.starts_at),endMicroseconds:parseRentalTimestamp(until),
      dailyRateMinor:BigInt(r.daily_rate_minor),depositMinor:0n
    });
    if(parseRentalTimestamp(end)<=parseRentalTimestamp(r.ends_at))return null;
    const before=price(r.ends_at),after=price(end);
    const extra=after.rentalTotalMinor-before.rentalTotalMinor;
    return {days:Number(after.billableDays)-Number(before.billableDays),extra:String(extra),total:String(BigInt(r.total_minor)+extra)};
  }catch{return null;}
}
