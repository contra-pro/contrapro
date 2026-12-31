// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {expect,it,vi} from "vitest";
import {deliveryCopy} from "./copy";
import {DeliveryDashboard} from "./workspace";
const send=vi.hoisted(()=>vi.fn());
vi.mock("./client",()=>({sendDelivery:send}));

it.each(["fr","ar"] as const)("prioritizes cancellations over manual observations in %s",async locale=>{
  const host=document.createElement("div"),root=createRoot(host),c=deliveryCopy(locale);
  const rentalId="11111111-1111-4111-8111-111111111111";
  const base={rentalId,sessionId:"session",state:"cancelled",channel:"manual-whatsapp",
    manualStatus:"copied-link",expiresAt:new Date(Date.now()+3600000).toISOString()};
  const items=[
    {...base,id:"current",purpose:"final-document",state:"queued"},
    {...base,id:"old",purpose:"final-document"},
    {...base,id:"code",purpose:"verification-code",manualStatus:"not-shared",channel:"manual-out-of-band"},
    {...base,id:"invite",purpose:"invitation"}
  ];
  send.mockResolvedValueOnce({items,total:4});
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  try{
    await act(async()=>root.render(<DeliveryDashboard locale={locale}/>));
    const rows=Array.from(host.querySelectorAll("li"));
    expect(rows).toHaveLength(4);
    expect(rows[0]?.textContent).toContain(c.manual["copied-link"]);
    for(const row of rows.slice(1)){
      expect(row.textContent).toContain(c.states.cancelled);
      expect(row.textContent).not.toContain(c.manual["copied-link"]);
      expect(row.textContent).not.toContain(c.manual["not-shared"]);
    }
    expect(host.textContent).not.toContain(rentalId);
    expect(host.querySelector("li a")?.getAttribute("href")).toBe(`/${locale}/app/rentals/${rentalId}#documents`);
    expect(host.textContent).not.toContain(c.previous);
    expect(host.textContent).not.toContain(c.next);
  }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});
