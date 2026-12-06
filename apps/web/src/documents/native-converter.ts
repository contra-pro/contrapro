import { execFile } from "node:child_process";
import { readFile, lstat, realpath } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, isAbsolute, join, parse, relative, resolve } from "node:path";
import { release } from "node:os";
import { DocumentFault } from "./model";
import type { DocxConverter } from "./render";
import { docx, maxUpload, pdf } from "./uploads";

// A probe receipt alone is insufficient. These must be backed by reviewed native evidence.
export const nativeChecks = ["lpac", "noCapabilities", "networkIpv4", "networkIpv6", "networkLanExternal",
  "filesystemDenied", "immutableInput", "memoryCpuBounds", "timeoutChildrenStopped", "interruptionChildrenStopped",
  "libreOfficeFr", "libreOfficeAr", "fontEmbedding", "pdfAdmission", "visualFrAr"] as const;
type Binding = { path: string; sha256: string };
type Admission = { version: 1; status: "NATIVE_DOCX_ACCEPTED"; osRelease: string; arch: "x64";
  host: Binding; runtime: Binding; font: Binding; checks: Record<typeof nativeChecks[number], boolean> };
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const guard = (value: unknown): void => { if (!value) throw new DocumentFault("unsupported"); };
async function localFile(file: string, limit: number): Promise<Buffer> {
  guard(typeof file === "string" && isAbsolute(file) && !file.startsWith("\\\\") && !/[\r\n\0]/.test(file));
  for (let p = resolve(file); ; p = dirname(p)) {
    guard(!(await lstat(p)).isSymbolicLink()); if (p === parse(p).root) break;
  }
  guard((await realpath(file)).toLowerCase() === resolve(file).toLowerCase());
  const stat = await lstat(file); guard(stat.isFile() && stat.nlink === 1 && stat.size > 0 && stat.size <= limit);
  const bytes = await readFile(file); guard(bytes.length === stat.size); return bytes;
}
async function boundFile(binding: Binding, limit: number) {
  guard(binding && /^[a-f0-9]{64}$/.test(binding.sha256));
  const bytes = await localFile(binding.path, limit); guard(hash(bytes) === binding.sha256); return bytes;
}
export function nativeEnvironment(env: Partial<NodeJS.ProcessEnv>): NodeJS.ProcessEnv {
  // Do not pass runtime keys, Auth credentials or NODE_OPTIONS to the document host/LibreOffice.
  return { NODE_ENV: "production", ...Object.fromEntries(["SystemRoot", "WINDIR", "TEMP", "TMP", "LOCALAPPDATA", "USERPROFILE"]
    .filter(k => typeof env[k] === "string").map(k => [k, env[k]])) };
}
async function execute(host: string, runtime: Binding, bytes: Uint8Array, env: Partial<NodeJS.ProcessEnv>): Promise<string> {
  return new Promise((accept, reject) => {
    const child = execFile(host, ["--convert-stdin", runtime.path, runtime.sha256], {
      windowsHide: true, shell: false, timeout: 120000, maxBuffer: 65536, env: nativeEnvironment(env),
      encoding: "utf8", killSignal: "SIGKILL",
    }, (error, stdout, stderr) => {
      // Never publish raw subprocess diagnostics or attempt a fallback/retry.
      if (error || stderr.length) reject(new DocumentFault("conversion-failed")); else accept(stdout);
    });
    if (!child.stdin) { reject(new DocumentFault("conversion-failed")); return; }
    child.stdin.on("error", () => reject(new DocumentFault("conversion-failed")));
    child.stdin.end(bytes);
  });
}
/** Windows bridge only; disabled until an independently reviewed, hash-bound admission exists.
 * The native host owns private staging/ACLs and the LPAC/Job lifecycle, including descendants.
 * All generated cases/evidence are retained. Ambiguous termination is a hard stop, never a retry.
 */
export class NativeDocxConverter implements DocxConverter {
  constructor(private admission: Binding, private env: Partial<NodeJS.ProcessEnv> = process.env) {}
  async convert(bytes: Uint8Array): Promise<Uint8Array> {
    try {
      guard(process.platform === "win32" && process.arch === "x64"); docx(bytes);
      const admission = JSON.parse((await boundFile(this.admission, 65536)).toString("utf8")) as Admission;
      guard(admission.version === 1 && admission.status === "NATIVE_DOCX_ACCEPTED" && admission.arch === "x64" && admission.osRelease === release());
      guard(nativeChecks.every(k => admission.checks?.[k] === true));
      guard(/WindowsDocxHost\.exe$/i.test(admission.host.path));
      await boundFile(admission.host, 32 * 1024 * 1024);
      await boundFile(admission.runtime, 4 * 1024 * 1024);
      await boundFile(admission.font, 10 * 1024 * 1024);
      guard(this.env.CONTRATPRO_DOCUMENT_FONT_PATH && resolve(this.env.CONTRATPRO_DOCUMENT_FONT_PATH).toLowerCase() === resolve(admission.font.path).toLowerCase());
      const output = await execute(admission.host.path, admission.runtime, bytes, this.env);
      const lines = output.trim().split(/\r?\n/).map(line => JSON.parse(line));
      guard(lines.length === 2 && lines[0]?.status === "DOCX_NATIVE_RESOURCE_CHECK");
      const result = lines[1];
      guard(result?.status === "CONFINED_CONVERSION_COMPLETED_APPLICATION_ADMISSION_REQUIRED" && result.stopped === true);
      guard(Number.isSafeInteger(result.bytes) && result.bytes > 0 && result.bytes <= maxUpload && /^[a-f0-9]{64}$/.test(result.pdfSha256));
      guard(typeof this.env.LOCALAPPDATA === "string" && typeof result.caseDirectory === "string");
      const parent = resolve(this.env.LOCALAPPDATA!, "ContratPro-Docx-native");
      guard(/^case-[a-f0-9]{32}$/.test(relative(parent, resolve(result.caseDirectory))));
      const receipt = JSON.parse((await localFile(join(result.caseDirectory, "conversion.json"), 65536)).toString("utf8").replace(/^\uFEFF/, ""));
      guard(JSON.stringify(receipt) === JSON.stringify(result));
      const rendered = await localFile(join(result.caseDirectory, "job/output/contract.pdf"), maxUpload);
      guard(rendered.length === result.bytes && hash(rendered) === result.pdfSha256);
      await pdf(rendered); return new Uint8Array(rendered);
    } catch { throw new DocumentFault("conversion-failed"); }
  }
}
