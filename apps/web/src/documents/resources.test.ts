import { expect, it } from "vitest";
import { readFile, mkdtemp, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { strFromU8 } from "fflate";
import { configuration } from "./model";
import { fillDocx, renderDocument } from "./render";
import { docx, pdf } from "./uploads";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const assets = join(root, ".verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce");
const fonts = join(root, "resources/fonts/noto-sans-arabic-8b0a1d0f5983");
const hash = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const fontPath = join(fonts, "NotoSansArabic[wdth,wght].ttf");
const sample = { fr: "Contrat français ÉÈÀÇŒœ 0123456789", ar: "وكالة تجريبية عقد كراء سيارة توقيع العميل ٠١٢٣٤٥٦٧٨٩" };
it("binds the unmodified official font and its embedding license", async () => {
  const bytes = await readFile(fontPath), license = await readFile(join(fonts, "OFL.txt"));
  expect(hash(bytes)).toBe("63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e");
  expect(hash(license)).toBe("07fc70bfeb985cc1a87a8587d0a0c80bab11c86c9dc3fd95b6f0cb332f983e96");
  let os2 = -1;
  for (let i = 0; i < bytes.readUInt16BE(4); i++) {
    const row = 12 + i * 16;
    if (bytes.toString("ascii", row, row + 4) === "OS/2") os2 = bytes.readUInt32BE(row + 8);
  }
  expect(os2).toBeGreaterThan(0); expect(bytes.readUInt16BE(os2 + 8)).toBe(0); // fsType: no restricted embedding bits.
  const doc = await PDFDocument.create(); doc.registerFontkit(fontkit); const face = await doc.embedFont(bytes, { subset: true });
  const glyphs = new Set(face.getCharacterSet());
  for (const text of Object.values(sample)) expect([...text].filter(c => !glyphs.has(c.codePointAt(0)!))).toEqual([]);
});
it.each(["fr", "ar"] as const)("qualifies the existing %s inputs and actual PDF embedding; fills DOCX without conversion", async locale => {
  const config = configuration(JSON.parse(await readFile(join(assets, `config-${locale}.json`), "utf8")));
  const original = await readFile(join(assets, `template-${locale}.pdf`)); await pdf(original);
  const word = await readFile(join(assets, `template-${locale}.docx`)); docx(word);
  const values = Object.fromEntries(config.mappings.map(m => [m.field, locale === "ar" ? "اختبار 01" : "Essai É 01"]));
  values["agency.name"] = locale === "ar" ? "وكالة تجريبية" : "Agence É TEST";
  values["primaryDriver.fullName"] = locale === "ar" ? "سائق تجريبي" : "Conducteur synthétique";
  const filled = fillDocx(word, config, values), xml = strFromU8(docx(filled)["word/document.xml"]!);
  expect(xml).not.toContain("{{"); if (locale === "ar") expect(xml).toContain("<w:bidi/>");
  const rendered = await renderDocument({ original, config, values, font: await readFile(fontPath), format: "pdf", preview: true });
  expect((await pdf(rendered)).getPageCount()).toBe(1);
  const out = await mkdtemp(join(root, ".verification/document-resources-"));
  await writeFile(join(out, `filled-${locale}.pdf`), rendered, { flag: "wx" });
  await writeFile(join(out, `filled-${locale}.docx`), filled, { flag: "wx" });
  await writeFile(join(out, "report.json"), JSON.stringify({ locale, fontSha256: hash(await readFile(fontPath)), pdfSha256: hash(rendered), docxSha256: hash(filled), pdfRendered: true, docxConverted: false, visualAccepted: false, uploaded: false }, null, 2), { flag: "wx" });
  console.log(JSON.stringify({ status: "SYNTHETIC_DOCUMENT_RESOURCES_RENDERED_NOT_VISUALLY_ACCEPTED", locale, directory: out }));
});
