const ns = "http://www.w3.org/2000/svg";
const number = (v: string) => /^\d+(?:\.\d+)?$/.test(v) && Number(v) <= 4096;

/** Browser-only local file processing. No upload, storage, SDK, logging or secret extraction.
 * Rebuild a geometry-only SVG instead of displaying untrusted HTML/SVG active content. */
export function localQrImage(source: string): string {
  const reject = (): never => { throw new Error("LOCAL_QR_REJECTED"); };
  if (source.length > 1048576 || !source.trim() || /<!DOCTYPE|<!ENTITY/i.test(source)) return reject();
  let value = source.trim();
  if (!value.startsWith("data:") && !/^\s*(?:<\?xml|<svg\b)/i.test(value)) {
    // Never mount or parse the source HTML: even an inert HTML document may load images.
    const images = value.match(/<img\b[^>]*>/gi);
    if (images?.length !== 1) return reject();
    const src = images[0]!.match(/\bsrc\s*=\s*(["'])(data:image\/svg\+xml[^"']*)\1/i);
    if (!src || (images[0]!.match(/\bsrc\s*=/gi)?.length ?? 0) !== 1) return reject(); value = src[2]!;
  }
  // V2 enrollment wrote base64(SDK data URI), whereas a normal image holds base64(SVG).
  if (value.startsWith("data:image/svg+xml;base64,")) {
    const encoded = value.slice(26); if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) return reject();
    try { value = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))); } catch { return reject(); }
  }
  if (value.startsWith("data:image/svg+xml;utf-8,")) value = value.slice("data:image/svg+xml;utf-8,".length);
  else if (value.startsWith("data:image/svg+xml,")) { try { value = decodeURIComponent(value.slice(19)); } catch { return reject(); } }
  if (value.length > 1048576 || /<!DOCTYPE|<!ENTITY/i.test(value)) return reject();
  const doc = new DOMParser().parseFromString(value, "image/svg+xml"), root = doc.documentElement;
  if (doc.querySelector("parsererror") || root.localName !== "svg" || root.namespaceURI !== ns || root.children.length > 50000) return reject();
  const output = document.implementation.createDocument(ns, "svg", null), safe = output.documentElement;
  for (const a of root.attributes) {
    if (a.name === "xmlns" && a.value === ns) continue;
    if ((a.name === "width" || a.name === "height") && number(a.value) && Number(a.value) > 0) safe.setAttribute(a.name, a.value);
    else if (a.name === "viewBox" && a.value.trim().split(/[ ,]+/).length === 4 && a.value.trim().split(/[ ,]+/).every(number)) safe.setAttribute(a.name, a.value);
    else return reject();
  }
  if (!safe.hasAttribute("viewBox") && (!safe.hasAttribute("width") || !safe.hasAttribute("height"))) return reject();
  let count = 0;
  for (const child of root.children) {
    if (child.localName !== "rect" || child.namespaceURI !== ns || child.children.length) return reject();
    const rect = output.createElementNS(ns, "rect");
    for (const a of child.attributes) {
      if (["x", "y", "width", "height"].includes(a.name) && number(a.value)) rect.setAttribute(a.name, a.value);
      else if (a.name === "fill" && /^(?:#[a-f0-9]{3}|#[a-f0-9]{6}|black|white)$/i.test(a.value)) rect.setAttribute(a.name, a.value);
      else return reject();
    }
    if (!rect.hasAttribute("width") || !rect.hasAttribute("height")) return reject();
    safe.append(rect); count++;
  }
  if (!count) return reject();
  return `data:image/svg+xml;base64,${btoa(new XMLSerializer().serializeToString(safe))}`;
}
