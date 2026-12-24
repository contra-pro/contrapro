import {strFromU8} from "fflate";
import {PDFDocument,PDFName,PDFDict,PDFArray,PDFStream} from "pdf-lib";
import {DocumentFault} from "./model";
export const maxUpload = 10 * 1024 * 1024;
export async function pdf(bytes: Uint8Array) {
  if (bytes.length < 8 || bytes.length > maxUpload || strFromU8(bytes.subarray(0, 5)) !== "%PDF-") throw new DocumentFault("invalid");
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
    if (doc.isEncrypted || doc.getPageCount() < 1 || doc.getPageCount() > 50) throw Error();
    const forbidden = ["JS", "JavaScript", "OpenAction", "AA", "Launch", "EmbeddedFiles", "EmbeddedFile", "Filespec", "RichMedia", "XFA", "URI", "SubmitForm", "AcroForm", "GoToR", "GoToE", "ImportData", "Rendition", "Movie", "Sound"];
    let visited = 0;
    const check = (object: unknown, depth = 0): void => {
      if (++visited > 100000 || depth > 40) throw Error();
      if (object instanceof PDFName && forbidden.includes(object.decodeText())) throw Error();
      if (object instanceof PDFDict) { if (forbidden.some(k => object.has(PDFName.of(k)))) throw Error(); for (const [, v] of object.entries()) check(v, depth + 1); }
      if (object instanceof PDFArray) for (const v of object.asArray()) check(v, depth + 1);
      if (object instanceof PDFStream) check(object.dict, depth + 1);
    };
    for (const [, object] of doc.context.enumerateIndirectObjects()) check(object);
    if (doc.getPages().some(p => p.getRotation().angle !== 0 || p.getWidth() <= 0 || p.getHeight() <= 0 || p.getWidth() > 2000 || p.getHeight() > 2000)) throw Error();
    return doc;
  } catch { throw new DocumentFault("unsupported"); }
}
