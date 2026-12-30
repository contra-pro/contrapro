import { describe, expect, it } from "vitest";
import { configuration, fields } from "./model";
import { displayValue } from "./pdf-output";
import { renderDocument } from "./render";
import { standardContractBase64, standardContractConfig, standardContractFile } from "./standard-contract";
import { pdf, validateUpload } from "./uploads";

const original = new Uint8Array(Buffer.from(standardContractBase64, "base64"));
describe("standard contract", () => {
  it("is an accepted upload with every placement inside its two pages", async () => {
    const config = configuration(standardContractConfig);
    await expect(validateUpload(original, standardContractFile, "application/pdf", config)).resolves.toBe("pdf");
    expect((await pdf(original)).getPageCount()).toBe(2);
    expect(config.signatures.map(z => z.party)).toEqual(["agency", "client"]);
  });
  it("renders long realistic values without overflow", async () => {
    const values: Record<string, string> = Object.fromEntries(fields.map(f => [f, "Valeur de test"]));
    Object.assign(values, { "rental.start": "2026-12-25T13:00:00+00:00", "rental.end": "2026-12-26T13:00:00+00:00", "contract.issueDate": "2026-12-25", "agency.address": "125 boulevard Mohammed Zerktouni, Casablanca" });
    const bytes = await renderDocument({ original, format: "pdf", config: standardContractConfig, values, font: new Uint8Array() });
    expect((await pdf(bytes)).getPageCount()).toBe(2);
  });
  it("shows readable Casablanca dates and leaves other values alone", () => {
    expect(displayValue("2026-12-25")).toBe("25/12/2026");
    expect(displayValue("2026-12-25T13:00:00+00:00")).toMatch(/^25\/12\/2026 1[34]:00$/);
    expect(displayValue("UI4-LOC-2612")).toBe("UI4-LOC-2612");
  });
});

it("marks missing optional standard fields only at render time and preserves required checks",async()=>{
  const values:Record<string,string>={"contract.number":"CTR-TEST","primaryDriver.fullName":"Test",
    "vehicle.registrationNumber":"ABC","rental.start":"2026-12-27","rental.end":"2026-12-30","rental.totalMinor":"900"};
  const input={original,format:"pdf" as const,config:standardContractConfig,values,font:new Uint8Array()};
  const output=await renderDocument(input);
  expect(values["agency.phone"]).toBeUndefined();
  const explicit=await renderDocument({...input,values:{...values,"agency.phone":"-"}});
  expect(Buffer.from(output).equals(Buffer.from(explicit))).toBe(true);
  await expect(renderDocument({...input,values:{...values,"vehicle.registrationNumber":""}})).rejects.toThrow("missing-values");
});
