import {expect,it} from "vitest";
import {resolveWall,casablancaWall} from "./casablanca";
it("keeps Morocco's two occurrences distinct and refuses the missing hour",()=>{
 expect(resolveWall("2026-02-15T02:30")).toEqual(["2026-02-15T02:30:00+01:00","2026-02-15T02:30:00+00:00"]);
 expect(resolveWall("2026-03-22T02:30")).toEqual([]);
 expect(resolveWall("2026-02-30T10:00")).toEqual([]);
 expect(casablancaWall("2026-12-01T23:15:00Z")).toBe("2026-12-01T23:15:00");
});

it("applies the September transition and the civil year without host Intl rules",()=>{
 expect(resolveWall("2026-09-20T01:30")).toEqual(["2026-09-20T01:30:00+01:00","2026-09-20T01:30:00+00:00"]);
 expect(casablancaWall("2026-12-31T23:30:00Z")).toBe("2026-12-31T23:30:00");
 expect(casablancaWall("2027-01-01T00:00:00Z")).toBe("2027-01-01T00:00:00");
 expect(casablancaWall("2026-02-20T12:00:00Z")).toBe("2026-02-20T12:00:00");
 expect(casablancaWall("2026-06-01T23:30:00Z")).toBe("2026-06-02T00:30:00");
});
