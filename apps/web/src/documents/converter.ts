import { execFile } from "node:child_process";
import { lstat, mkdir, open, rmdir, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { DocumentFault } from "./model";
import type { DocxConverter } from "./render";
import { docx, maxUpload, pdf } from "./uploads";

const engineLabel = "org.contratpro.docx.protocol";
const jobLabel = "org.contratpro.docx.job";
const containerId = /^[a-f0-9]{64}$/;
const engineImage = /^(?:[a-z0-9./_:-]+@)?sha256:[a-f0-9]{64}$/;
const controlBytes = 64 * 1024;

export type ContainerMetrics = { elapsedMs: number; memoryPeakBytes: number; cpuUsec: number; outputBytes: number };
export type ContainerDiagnostic = { stage: string; exitCode: number | null; cause?: "killed"|"output-limit"|"missing-executable"|"access-denied"|"exit"|"process" };

class DockerExecutionError extends DocumentFault {
  constructor(readonly exitCode: number | null, readonly category: NonNullable<ContainerDiagnostic["cause"]>) { super("conversion-failed"); }
}

function localEngine() {
  if (process.platform === "win32") return "npipe:////./pipe/dockerDesktopLinuxEngine";
  if (process.platform !== "linux" || typeof process.getuid !== "function") throw new DocumentFault("unsupported");
  // This must be the local socket of the dedicated, unprivileged converter account.
  return `unix:///run/user/${process.getuid()}/docker.sock`;
}

function docker(path: string, engine: string, args: string[], timeout = 5000, input?: Uint8Array) {
  // Discard inherited Docker context, proxy, credential and application variables.
  const env: NodeJS.ProcessEnv = { NODE_ENV: "production" };
  for (const key of ["PATH", "SystemRoot", "WINDIR"]) {
    if (typeof process.env[key] === "string") env[key] = process.env[key];
  }
  return new Promise<{ stdout: Buffer; stderr: Buffer }>((resolve, reject) => {
    const child = execFile("docker", ["--config", path, "--host", engine, ...args], {
      env, windowsHide: true, shell: false, timeout, killSignal: "SIGKILL",
      encoding: "buffer", maxBuffer: input ? maxUpload : controlBytes,
    }, (error, stdout, stderr) => {
      if (error || stderr.length > controlBytes) {
        const code = error?.code;
        const category = stderr.length > controlBytes || code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" ? "output-limit"
          : error?.killed ? "killed" : code === "ENOENT" ? "missing-executable" : code === "EACCES" || code === "EPERM" ? "access-denied"
          : typeof code === "number" ? "exit" : "process";
        reject(new DockerExecutionError(typeof code === "number" ? code : null, category));
      }
      else resolve({ stdout, stderr });
    });
    if (input && !child.stdin) { reject(new DocumentFault("conversion-failed")); return; }
    // execFile owns the exit/deadline. In particular, do not start cleanup
    // concurrently with an attach command just because its pipe closes early.
    child.stdin?.on("error", () => { /* exit and PDF admission decide the outcome */ });
    child.stdin?.end(input);
  });
}

function metrics(stderr: Buffer, bytes: number, elapsedMs: number): ContainerMetrics {
  const match = /^CONTRATPRO_DOCX_METRICS memoryPeakBytes=([0-9]+) cpuUsec=([0-9]+) outputBytes=([0-9]+)\r?\n?$/.exec(stderr.toString("utf8"));
  if (!match) throw new DocumentFault("conversion-failed");
  const [memoryPeakBytes, cpuUsec, outputBytes] = match.slice(1).map(Number) as [number, number, number];
  if (![memoryPeakBytes, cpuUsec, outputBytes].every(Number.isSafeInteger) ||
      memoryPeakBytes <= 0 || memoryPeakBytes > 512 * 1024 * 1024 || cpuUsec <= 0 || outputBytes !== bytes) {
    throw new DocumentFault("conversion-failed");
  }
  return { elapsedMs, memoryPeakBytes, cpuUsec, outputBytes };
}

/** Local Docker executor for an approved Linux image. One owned job at a time. */
export class ContainerDocxConverter implements DocxConverter {
  constructor(private image: string, private observe?: (record: ContainerMetrics) => void,
    private diagnose?: (record: ContainerDiagnostic) => void) {
    if (!engineImage.test(image)) throw new DocumentFault("unsupported");
  }

  async convert(bytes: Uint8Array): Promise<Uint8Array> {
    docx(bytes);
    const engine = localEngine();
    const job = randomUUID();
    const name = `contratpro-docx-${job}`;
    // The stable directory is an exclusive, persistent interlock. An ambiguous
    // daemon outcome keeps it and the intent file for local reconciliation.
    const root = join(tmpdir(), `contratpro-docx-lock-${process.getuid?.() ?? "desktop"}`);
    const intent = join(root, "intent.json");
    let owned = false, recorded = false, creationSent = false, id: string | undefined;
    let output: Uint8Array | undefined, observation: ContainerMetrics | undefined;
    let stage = "interlock";
    const started = Date.now();
    try {
      await mkdir(root, { mode: 0o700 });
      owned = true;
      const stat = await lstat(root);
      if (!stat.isDirectory() || stat.isSymbolicLink() ||
          (process.platform === "linux" && (stat.uid !== process.getuid?.() || (stat.mode & 0o077) !== 0))) {
        throw new DocumentFault("conversion-failed");
      }
      stage = "daemon";
      const info = await docker(root, engine, ["info", "--format", "{{.OSType}}|{{.CgroupVersion}}|{{.MemoryLimit}}|{{.SwapLimit}}|{{.CPUCfsQuota}}|{{.PidsLimit}}"]);
      if (info.stdout.toString().trim() !== "linux|2|true|true|true|true") throw new DocumentFault("unsupported");
      stage = "image";
      const image = await docker(root, engine, ["image", "inspect", "--format",
        `{{.Os}}|{{index .Config.Labels "${engineLabel}"}}|{{len .Config.Volumes}}`, this.image]);
      if (image.stdout.toString().trim() !== "linux|1|0") throw new DocumentFault("unsupported");

      stage = "create";
      const record = await open(intent, "wx", 0o600);
      recorded = true;
      try { await record.writeFile(JSON.stringify({ job, name, image: this.image, createdAt: new Date().toISOString() })); await record.sync(); }
      finally { await record.close(); }
      creationSent = true;
      const created = await docker(root, engine, ["create", "--interactive", "--pull=never", "--name", name, "--label", `${jobLabel}=${job}`,
        "--network=none", "--read-only", "--cap-drop=ALL", "--security-opt=no-new-privileges:true",
        "--memory=512m", "--memory-swap=512m", "--cpus=1", "--pids-limit=64", "--user=65534:65534",
        "--ipc=private", "--cgroupns=private", "--shm-size=16m", "--init", "--no-healthcheck", "--log-driver=none",
        "--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=128m,nr_inodes=4096,mode=1777",
        "--tmpfs=/out:rw,noexec,nosuid,nodev,size=12m,nr_inodes=32,mode=1777",
        "--entrypoint=/usr/local/bin/contratpro-docx", this.image], 30000);
      const candidate = created.stdout.toString().trim();
      if (!containerId.test(candidate)) throw new DocumentFault("conversion-failed");
      id = candidate;
      stage = "policy";
      const policyFormat = [
        "{{.HostConfig.NetworkMode}}", "{{.HostConfig.ReadonlyRootfs}}", "{{.HostConfig.Memory}}",
        "{{.HostConfig.MemorySwap}}", "{{.HostConfig.NanoCpus}}", "{{.HostConfig.PidsLimit}}",
        "{{.HostConfig.LogConfig.Type}}", "{{.Config.User}}", "{{if .Mounts}}mounted{{else}}empty{{end}}",
        "{{.HostConfig.Privileged}}", "{{json .HostConfig.CapDrop}}", "{{json .HostConfig.SecurityOpt}}",
        "{{.HostConfig.CgroupnsMode}}", "{{.HostConfig.IpcMode}}", "{{.HostConfig.ShmSize}}",
      ].join("|");
      const policy = await docker(root, engine, ["container", "inspect", "--format", policyFormat, id]);
      if (policy.stdout.toString().trim() !==
        'none|true|536870912|536870912|1000000000|64|none|65534:65534|empty|false|["ALL"]|["no-new-privileges:true"]|private|private|16777216') {
        throw new DocumentFault("unsupported");
      }
      stage = "convert";
      const result = await docker(root, engine, ["start", "--attach", "--interactive", id], 30000, bytes);
      stage = "pdf";
      await pdf(result.stdout);
      stage = "metrics";
      const observed = metrics(result.stderr, result.stdout.length, Date.now() - started);
      // A byte stream alone is insufficient. Confirm the exact container's exit.
      stage = "exit";
      const state = await docker(root, engine, ["container", "inspect", "--format",
        `{{.Id}}|{{index .Config.Labels "${jobLabel}"}}|{{.State.Status}}|{{.State.ExitCode}}|{{.State.OOMKilled}}`, id]);
      if (state.stdout.toString().trim() !== `${id}|${job}|exited|0|false`) throw new DocumentFault("conversion-failed");
      observation = observed;
      output = new Uint8Array(result.stdout);
    } catch (error) {
      this.diagnose?.(error instanceof DockerExecutionError ? {stage, exitCode:error.exitCode, cause:error.category} : {stage,exitCode:null});
      throw new DocumentFault("conversion-failed");
    } finally {
      if (owned) {
        try {
          if (creationSent && !id) throw new Error("ambiguous creation");
          if (id) {
            await docker(root, engine, ["container", "rm", "--force", "--volumes", id]).catch(() => {});
            const remaining = await docker(root, engine, ["container", "ls", "--all", "--quiet", "--no-trunc", "--filter", `id=${id}`]);
            if (remaining.stdout.toString().trim()) throw new Error("container remains");
          }
          if (recorded) await unlink(intent);
          await rmdir(root);
        } catch {
          // Deliberately retain the lock/intent on uncertain cleanup, including
          // daemon interruption. A later request must not start a new job.
          this.diagnose?.({ stage: "cleanup", exitCode: null });
          throw new DocumentFault("conversion-failed");
        }
      }
    }
    if (!output || !observation) throw new DocumentFault("conversion-failed");
    this.observe?.(observation);
    return output;
  }
}
