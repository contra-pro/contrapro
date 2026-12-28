import {expect,it} from "vitest";
import {licenceWindow,licenceSummary} from "./licence-window";
import {casablancaDisplay} from "../rentals/casablanca-zone";
const at=Date.parse("2026-12-28T12:00:00Z");
it.each([[-1,"expired"],[0,"today"],[1,"week"],[7,"week"],[8,"soon"],[15,"soon"],[16,"month"],[30,"month"]] as const)("classifies day %i",(days,level)=>{
 expect(licenceWindow(new Date(at+days*86400000).toISOString().slice(0,10),at)).toEqual({days,level});
});
it.each(["","2027-01-28","2026-02-30","2027-01-04T00:00:00Z"])("ignores missing, invalid or distant dates %s",date=>expect(licenceWindow(date,at)).toBeNull());
it("compares Casablanca calendar days near midnight",()=>{
 const t=Date.parse("2025-01-01T23:30:00Z");
 expect(licenceWindow(casablancaDisplay(t).toISOString().slice(0,10),t)?.days).toBe(0);
});

it("distinguishes missing expiry dates from deadline alerts and failed reads",()=>{
 const data={alerts:[],missing:1,failed:0};
 expect(licenceSummary(data,false)).toBe("1 fiche sans date d’expiration");
 expect(licenceSummary(data,true)).toContain("بدون تاريخ انتهاء");
 expect(licenceSummary({...data,missing:0,failed:1},false)).toBe("1 fiche non vérifiée");
 expect(licenceSummary({...data,missing:0},false)).toBe("Aucune alerte sur cette page");
});
