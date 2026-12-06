import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { release } from "node:os";
import { PDFDocument } from "pdf-lib";
import { strToU8, zipSync } from "fflate";
const fake = vi.hoisted(() => ({ exec: vi.fn(), files: new Map<string, Buffer>(), link: "", hardlink: "" }));
vi.mock("node:child_process", () => ({ execFile: fake.exec }));
vi.mock("node:fs/promises", () => ({
  readFile: vi.fn(async (p: string) => { const b = fake.files.get(resolve(p)); if (!b) throw Error("missing"); return b; }),
  realpath: vi.fn(async (p: string) => resolve(p)),
  lstat: vi.fn(async (p: string) => ({ isSymbolicLink: () => resolve(p) === fake.link, isFile: () => fake.files.has(resolve(p)),
    size: fake.files.get(resolve(p))?.length ?? 0, nlink: resolve(p) === fake.hardlink ? 2 : 1 })),
}));
import { NativeDocxConverter, nativeChecks, nativeEnvironment } from "./native-converter";
import { documentConverter } from "./converter-runtime";
const platform = Object.getOwnPropertyDescriptor(process, "platform")!, arch = Object.getOwnPropertyDescriptor(process, "arch")!;
afterAll(() => { Object.defineProperty(process, "platform", platform); Object.defineProperty(process, "arch", arch); });
const source = zipSync({ "[Content_Types].xml": strToU8("<Types/>"), "_rels/.rels": strToU8("<Relationships/>"), "word/document.xml": strToU8("<document/>") });
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const root = resolve(".verification/synthetic-native-adapter"), caseDirectory = join(root, "ContratPro-Docx-native", "case-" + "a".repeat(32));
const admissionPath = join(root, "admission.json"), host = join(root, "WindowsDocxHost.exe"), runtime = join(root, "runtime.json"), font = join(root, "font.ttf");
let result: Record<string, unknown>, stdout: string, env: Partial<NodeJS.ProcessEnv>, admission: Record<string, unknown>;
const put = (p: string, b: Uint8Array | string) => { const bytes = Buffer.from(b); fake.files.set(resolve(p), bytes); return { path: p, sha256: sha(bytes) }; };
const bind = () => put(admissionPath, JSON.stringify(admission));
beforeEach(async () => {
  vi.clearAllMocks(); fake.files.clear(); fake.link = ""; fake.hardlink = "";
  Object.defineProperty(process, "platform", { value: "win32", configurable: true }); Object.defineProperty(process, "arch", { value: "x64", configurable: true });
  const document = await PDFDocument.create(); document.addPage(); const rendered = await document.save();
  admission = { version: 1, status: "NATIVE_DOCX_ACCEPTED", osRelease: release(), arch: "x64", host: put(host, "SYNTHETIC HOST, NOT EXECUTABLE"),
    runtime: put(runtime, "{}"), font: put(font, "SYNTHETIC FONT"), checks: Object.fromEntries(nativeChecks.map(k => [k, true])) };
  put(join(caseDirectory, "job/output/contract.pdf"), rendered);
  result = { status: "CONFINED_CONVERSION_COMPLETED_APPLICATION_ADMISSION_REQUIRED", caseDirectory, pdfSha256: sha(rendered), bytes: rendered.length, peakJobMemoryBytes: 10000, stopped: true };
  put(join(caseDirectory, "conversion.json"), "\uFEFF" + JSON.stringify(result));
  stdout = JSON.stringify({ status: "DOCX_NATIVE_RESOURCE_CHECK" }) + "\n" + JSON.stringify(result);
  env = { LOCALAPPDATA: root, CONTRATPRO_DOCUMENT_FONT_PATH: font, CONTRATPRO_SIGNING_SECRET: "SYNTHETIC-NOT-FOR-CHILD", NODE_OPTIONS: "--dns-result-order=ipv4first" };
  fake.exec.mockImplementation((_host, _args, _options, done) => {
    queueMicrotask(() => done(null, stdout, "")); return { stdin: { on: vi.fn(), end: vi.fn() } };
  });
});
it("transports DOCX through stdin and admits only a matching stopped receipt and validated PDF", async () => {
  const bytes = await new NativeDocxConverter(bind(), env).convert(source); expect(bytes[0]).toBe(37);
  expect(fake.exec).toHaveBeenCalledOnce(); const [exe, args, options] = fake.exec.mock.calls[0]!;
  expect(exe).toBe(host); expect(args).toEqual(["--convert-stdin", runtime, (admission.runtime as {sha256:string}).sha256]);
  expect(options).toMatchObject({ shell: false, windowsHide: true, timeout: 120000, maxBuffer: 65536, env: { NODE_ENV: "production", LOCALAPPDATA: root } });
  expect(fake.exec.mock.results[0]!.value.stdin.end).toHaveBeenCalledWith(source);
  expect(JSON.stringify(options)).not.toContain("SYNTHETIC-NOT-FOR-CHILD"); expect(options.env.NODE_OPTIONS).toBeUndefined();
});
it.each(nativeChecks)("requires actual native evidence for %s before subprocess", async check => {
  (admission.checks as Record<string, boolean>)[check] = false;
  await expect(new NativeDocxConverter(bind(), env).convert(source)).rejects.toThrow("conversion-failed"); expect(fake.exec).not.toHaveBeenCalled();
});
it.each(["host", "runtime", "font"])("rejects drift in %s", async key => {
  const binding = bind(), p = (admission[key] as {path:string}).path; put(p, "tampered");
  await expect(new NativeDocxConverter(binding, env).convert(source)).rejects.toThrow(); expect(fake.exec).not.toHaveBeenCalled();
});
it.each(["link", "hardlink"] as const)("rejects %s inputs", async field => {
  const binding = bind(); fake[field] = resolve(runtime);
  await expect(new NativeDocxConverter(binding, env).convert(source)).rejects.toThrow(); expect(fake.exec).not.toHaveBeenCalled();
});
it("rejects partial probe receipts as admission", async () => {
  admission.status = "SYNTHETIC_LPAC_PROBES_PASSED_LIBREOFFICE_NOT_QUALIFIED";
  await expect(new NativeDocxConverter(bind(), env).convert(source)).rejects.toThrow(); expect(fake.exec).not.toHaveBeenCalled();
});
it.each(["stopped", "outside", "hash", "receipt", "active-pdf", "timeout", "diagnostic"])("fails closed without retry or fallback: %s", async scenario => {
  const binding = bind();
  if (scenario === "stopped") result.stopped = false;
  if (scenario === "outside") result.caseDirectory = root;
  if (scenario === "hash") result.pdfSha256 = "f".repeat(64);
  if (scenario === "receipt") put(join(caseDirectory, "conversion.json"), "{}");
  if (scenario === "active-pdf") { const d = await PDFDocument.create(); d.addPage(); d.addJavaScript("bad", "app.alert(1)"); const b = await d.save(); result.pdfSha256 = sha(b); result.bytes = b.length; put(join(caseDirectory, "job/output/contract.pdf"), b); put(join(caseDirectory, "conversion.json"), JSON.stringify(result)); }
  stdout = JSON.stringify({ status: "DOCX_NATIVE_RESOURCE_CHECK" }) + "\n" + JSON.stringify(result);
  if (scenario === "timeout" || scenario === "diagnostic") fake.exec.mockImplementationOnce((_h, _a, _o, done) => {
    queueMicrotask(() => done(scenario === "timeout" ? Error("private diagnostic") : null, stdout, scenario === "diagnostic" ? "private diagnostic" : "")); return { stdin: { on: vi.fn(), end: vi.fn() } };
  });
  await expect(new NativeDocxConverter(binding, env).convert(source)).rejects.toThrow("conversion-failed"); expect(fake.exec).toHaveBeenCalledOnce();
});
it("rejects invalid DOCX before a subprocess", async () => {
  await expect(new NativeDocxConverter(bind(), env).convert(new Uint8Array([1]))).rejects.toThrow(); expect(fake.exec).not.toHaveBeenCalled();
});
it("retains default-off/container behavior and rejects incomplete or conflicting native configuration", () => {
  expect(documentConverter({})).toBeUndefined(); expect(documentConverter({ CONTRATPRO_DOCX_IMAGE: "local/lo@sha256:" + "a".repeat(64) })).toBeDefined();
  expect(() => documentConverter({ CONTRATPRO_DOCX_NATIVE_ADMISSION_PATH: admissionPath })).toThrow();
  expect(() => documentConverter({ CONTRATPRO_DOCX_NATIVE_ADMISSION_PATH: admissionPath, CONTRATPRO_DOCX_NATIVE_ADMISSION_SHA256: "a".repeat(64), CONTRATPRO_DOCX_IMAGE: "any" })).toThrow();
  expect(nativeEnvironment({ SUPABASE_SERVICE_ROLE_KEY: "not-forwarded", PATH: "not-forwarded" })).toEqual({NODE_ENV:"production"});
});
