import {it,expect} from "vitest";
import {extensionQuote} from "./extension-quote";
const r={starts_at:"2026-12-28T08:18:00Z",ends_at:"2026-12-31T08:18:00Z",daily_rate_minor:"35000",total_minor:"105000"};
it("estimates only the additional rent",()=>{
 expect(extensionQuote(r,"2027-01-02T08:18:00Z")).toEqual({days:2,extra:"70000",total:"175000"});
 expect(extensionQuote(r,r.ends_at)).toBeNull();
 expect(extensionQuote(r,"2026-12-31T08:19:00Z")?.days).toBe(1);
});
