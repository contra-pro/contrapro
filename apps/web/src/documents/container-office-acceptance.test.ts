import { createHash } from "node:crypto";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDict, PDFName } from "pdf-lib";
import { strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { ContainerDocxConverter, type ContainerMetrics } from "./converter";
import { configuration } from "./model";
import { renderDocument } from "./render";
import { docx, pdf } from "./uploads";

const image = process.env.CONTRATPRO_DOCX_QUALIFICATION_IMAGE;
const root = fileURLToPath(new URL("../../../../", import.meta.url));
const assets = join(root, ".verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce");
const fontPath = join(root, "resources/fonts/noto-sans-arabic-8b0a1d0f5983/NotoSansArabic[wdth,wght].ttf");
const hash = (value: Uint8Array) => createHash("sha256").update(value).digest("hex");

describe.skipIf(!image)("actual digest-pinned LibreOffice conversion, no providers", () => {
  it.each(["fr", "ar"] as const)("renders and admits the existing synthetic %s contract with custom fields", async locale => {
    const raw = await readFile(join(assets, "manifest.json"));
    expect(hash(raw)).toBe("2d7cf3054abb4c59bc7838ac745a7b8d051dd0c8e7d9222990154d96d9e3ae2b");
    const files = JSON.parse(raw.toString("utf8")).files as { name: string; sha256: string }[];
    const bound = async (name: string) => {
      const bytes = await readFile(join(assets, name));
      expect(hash(bytes)).toBe(files.find(file => file.name === name)?.sha256);
      return bytes;
    };
    const original = await bound(`template-${locale}.docx`);
    const config = configuration(JSON.parse(await bound(`config-${locale}.json`).then(bytes => bytes.toString("utf8"))));
    const font = await readFile(fontPath);
    expect(hash(font)).toBe("63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e");
    const values = Object.fromEntries(config.mappings.map(mapping => [mapping.field, locale === "ar" ? "اختبار 01" : "Essai É 01"]));
    values["agency.name"] = locale === "ar" ? "وكالة تجريبية" : "Agence É TEST";
    values["custom.test_reference"] = locale === "ar" ? "مرجع خاص ٧٣١٨" : "Référence spéciale 7318";
    const reports: ContainerMetrics[] = [];
    const converter = new ContainerDocxConverter(image!, report => reports.push(report),
      diagnostic => console.log(JSON.stringify({ status: "CONTAINER_OFFICE_DIAGNOSTIC", locale, ...diagnostic })));
    let renderedByOffice: Uint8Array | undefined;
    const final = await renderDocument({ original, format: "docx", config, values, font, converter: {
      async convert(filled) {
        const xml = strFromU8(docx(filled)["word/document.xml"]!);
        expect(xml).toContain(values["custom.test_reference"]);
        expect(xml).not.toContain("{{");
        if (locale === "ar") expect(xml).toContain("<w:bidi/>");
        renderedByOffice = await converter.convert(filled);
        return renderedByOffice;
      },
    } });
    expect(reports).toHaveLength(1);
    expect(renderedByOffice).toBeDefined();
    const admitted = await pdf(renderedByOffice!);
    expect(admitted.getPageCount()).toBe(1);
    const objects = admitted.context.enumerateIndirectObjects().map(([, value]) => value).filter(value => value instanceof PDFDict);
    expect(objects.some(dict => /NotoSansArabic/i.test(String(dict.get(PDFName.of("FontName")))) &&
      (dict.has(PDFName.of("FontFile2")) || dict.has(PDFName.of("FontFile3"))))).toBe(true);
    await pdf(final);
    const directory = await mkdtemp(join(root, ".verification/docx-container-"));
    await writeFile(join(directory, `contract-${locale}.pdf`), final, { flag: "wx", mode: 0o600 });
    await writeFile(join(directory, "report.json"), JSON.stringify({
      image, locale, sourceSha256: hash(original), officePdfSha256: hash(renderedByOffice!), finalPdfSha256: hash(final),
      metrics: reports[0], embeddedNoto: true, pdfValidated: true, visualReviewed: false,
    }, null, 2), { flag: "wx", mode: 0o600 });
    console.log(JSON.stringify({ status: "CONTAINER_OFFICE_PDF_REVIEW_REQUIRED", locale, directory, ...reports[0] }));
  }, 65000);
});
