// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,it,vi} from "vitest";
import {RentalOperationsPanel} from "./rental";
import {TripComparison} from "../rentals/inspection-workspace";

it.each(["fr","ar"] as const)("compares return readings in %s",locale=>{
 const start={mileage:15005,fuelLevel:3,exterior:"good",interior:"good",damagePresent:false,damage:"",notes:"",occurredAt:"2026-12-31T21:46:00Z",roadworthy:true,legacyAcknowledged:false} as const;
 const html=renderToStaticMarkup(<TripComparison locale={locale} start={start} end={{...start,mileage:15025,fuelLevel:2}}/>);
 expect(html).toContain("20 km");
 expect(html).toContain("1/4");
 expect(html).toContain(locale==="ar"?"انخفاض الوقود":"Baisse de carburant");
});
it.each(["fr","ar"] as const)("suggests only the held balance after return without sending in %s",async locale=>{
 vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
 const request=vi.fn();
 vi.stubGlobal("fetch",request);
 const host=document.createElement("div"),root=createRoot(host);
 const data={revision:1,locations:null,signerId:null,payments:[],paidMinor:"60000",remainingMinor:"0",depositHeldMinor:"35000",depositPlannedMinor:"100000",status:"paid",canPay:true,state:"termine",eligibleSigners:[]};
 try {
   const render=(state:string,remainingMinor:string)=>root.render(<RentalOperationsPanel key={state+remainingMinor} locale={locale} rentalId="sample" initial={{...data,state,remainingMinor,status:remainingMinor==="0"?"paid":"partial"}}/>);
   const kind=()=>host.querySelector<HTMLSelectElement>('select[name="kind"]')?.value;
   await act(async()=>render("termine","0"));
   expect(kind()).toBe("deposit-out");
   expect(host.querySelector<HTMLInputElement>('input[name="amount"]')?.value).toBe("350.00");
   await act(async()=>render("termine","10000"));
   expect(kind()).not.toBe("deposit-out");
   await act(async()=>render("en_cours","0"));
   expect(kind()).not.toBe("deposit-out");
   expect(request).not.toHaveBeenCalled();
 } finally {await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
