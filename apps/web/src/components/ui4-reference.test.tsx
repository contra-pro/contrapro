import {it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {renderToStaticMarkup} from "react-dom/server";
import {AreaShell} from "./area-shell";
import {AgencyNavigation} from "./agency-navigation";
import {OperationalDashboard} from "./operational-dashboard";

it("pins the approved visual rules without loading the viewer runtime",()=>{
 const css=readFileSync("src/app/approved-foundation.css","utf8").replaceAll("\r","");
 for(const name of ["agency-preview","premium","premium-refined"]){
   expect(css.includes(readFileSync("../../scripts/ui-review/"+name+".css","utf8").replaceAll("\r","").trim())).toBe(true);
 }
 expect(css).toContain("prefers-reduced-motion");
});
it.each(["fr","ar"] as const)("UI 4 %s — authenticated presentation and unavailable sources",locale=>{
 const off={status:"unavailable"} as const;
 const html=renderToStaticMarkup(<AreaShell locale={locale} area="agency" agencyName="Test" navigation={<AgencyNavigation locale={locale}/>}>
 <OperationalDashboard locale={locale} at={1797768000000} data={{rentals:off,signing:off,delivery:off,sheets:off}}/>
 </AreaShell>);
 for(const name of ["mp-office","mp-search","mp-crumb","mp-stats","mp-panels","mp-chart","mp-fleet","ui4-planning"])expect(html).toContain(name);
 expect(html.match(/aria-controls="agency-tasks"/g)).toHaveLength(6);
 expect(html).not.toMatch(/Atlas Car|Yasmine|ui=4|href="[^"]*\/rentals\/new|href="[^"]*\/templates/);
 expect(html).toContain(locale==="ar"?"بيانات التحصيل غير متاحة":"Encaissements indisponibles");
});
