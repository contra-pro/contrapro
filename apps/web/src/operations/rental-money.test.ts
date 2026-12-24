import {expect,it} from "vitest";
import {toCentimes,toDirhams,paymentLimit} from "./rental-money";
it.each([["1","100"],["1,01","101"],["0.09","9"],["11,1","1110"],["9999999999999999.99","999999999999999999"]])("converts %s exactly", (input,expected)=>{
 expect(toCentimes(input)).toBe(expected);
 expect(toCentimes(toDirhams(expected))).toBe(expected);
});
it.each(["0","-1","1e2","1.234","10 000","1,","1..2"])("rejects %s",raw=>expect(toCentimes(raw)).toBeNull());
it("separates advance, remaining rent, planned deposit and maximum refundable deposit",()=>{
 const data={remainingMinor:"27035",depositPlannedMinor:"50000",depositHeldMinor:"20100"};
 expect(paymentLimit(data,"advance")).toBe("27035");
 expect(paymentLimit(data,"payment")).toBe("27035");
 expect(paymentLimit(data,"deposit-out")).toBe("20100");
 expect(paymentLimit(data,"deposit-in")).toBe("29900");
});
