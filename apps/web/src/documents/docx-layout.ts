import { configuration } from "./model";

// A portable layout contains geometry only. Never import tenant-owned references.
export async function docxLayout(source: File, layout: File) {
  if (!/\.docx$/i.test(source.name) || !source.size || source.size > 10485760 || layout.size > 131072) throw Error("invalid");
  const digest = await crypto.subtle.digest("SHA-256", await source.arrayBuffer());
  const sha = Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,"0")).join("");
  const raw = JSON.parse(await layout.text());
  if (raw?.sha256 !== sha || Object.keys(raw).some(k=>!["sha256","locale","custom","mappings","signatures"].includes(k))) throw Error("invalid");
  const {locale,custom,mappings,signatures}=raw;
  if (typeof locale!=="string") throw Error("invalid");
  const parsed=configuration({locale,custom,mappings,signatures});
  const geometry=["page","x","y","width","height"];
  if (parsed.mappings.some(m=>Object.keys(m).some(k=>![...geometry,"field","required","fontSize","rtl"].includes(k))) ||
    parsed.signatures.some(z=>typeof z.party!=="string"||Object.keys(z).some(k=>![...geometry,"party"].includes(k)))) throw Error("invalid");
  return parsed;
}
