import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join, resolve, dirname, basename, relative } from "node:path";
import { PDFDict, PDFName } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { pdf } from "./uploads";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const reference = process.env.CONTRATPRO_NATIVE_REVIEW_REFERENCE ?? join(root, ".verification/docx-native-office-436df862/review-reference.json");
if (!/^\.verification[\\/](?:docx-native-office-436df862|docx-native-win10-[a-f0-9]{12})[\\/]review-reference\.json$/.test(relative(root, resolve(reference)))) {
  throw Error("EXACT_NATIVE_REVIEW_REFERENCE_REQUIRED");
}
// Intentionally NOT TESTED until the owner has run the actual native conversion.
describe.skipIf(!existsSync(reference))("actual native LibreOffice PDF admission (no simulated conversion)", () => {
  it.each(["fr", "ar"] as const)("validates the real %s PDF, stopped receipt and embedded Noto font", async locale => {
    const index = JSON.parse(await readFile(reference, "utf8"));
    expect(index.status).toBe("NATIVE_OFFICE_CONVERSIONS_RECORDED_REVIEW_REQUIRED");
    const item = index.conversions[locale];
    const expectedParent = resolve(process.env.LOCALAPPDATA!, "ContratPro-Docx-native");
    expect(dirname(resolve(item.caseDirectory)).toLowerCase()).toBe(expectedParent.toLowerCase());
    expect(basename(item.caseDirectory)).toMatch(/^case-[a-f0-9]{32}$/);
    const receipt = JSON.parse((await readFile(join(item.caseDirectory, "conversion.json"), "utf8")).replace(/^\uFEFF/, ""));
    expect(receipt.stopped).toBe(true); expect(receipt.pdfSha256).toBe(item.pdfSha256);
    const bytes = await readFile(join(item.caseDirectory, "job/output/contract.pdf"));
    expect(bytes.length).toBe(item.bytes); expect(createHash("sha256").update(bytes).digest("hex")).toBe(item.pdfSha256);
    const document = await pdf(bytes); expect(document.getPageCount()).toBe(1);
    const names: string[] = []; let embedded = false;
    for (const [, object] of document.context.enumerateIndirectObjects()) {
      if (!(object instanceof PDFDict)) continue;
      const name = object.get(PDFName.of("BaseFont")); if (name) names.push(name.toString());
      if (object.has(PDFName.of("FontFile2")) || object.has(PDFName.of("FontFile3"))) embedded = true;
    }
    expect(names.some(name => /NotoSansArabic/i.test(name))).toBe(true); expect(embedded).toBe(true);
  });
});
