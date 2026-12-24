import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { PassThrough } from "node:stream";
import { PDFDocument } from "pdf-lib";
import { strToU8, zipSync } from "fflate";

const fake = vi.hoisted(() => ({ exec: vi.fn(), mkdir: vi.fn(), stat: vi.fn(), rmdir: vi.fn(), unlink: vi.fn(), write: vi.fn() }));
vi.mock("node:child_process", () => ({ execFile: fake.exec }));
vi.mock("node:fs/promises", () => ({
  mkdir: fake.mkdir, lstat: fake.stat, rmdir: fake.rmdir, unlink: fake.unlink,
  open: vi.fn(async () => ({ writeFile: fake.write, sync: vi.fn(), close: vi.fn() })),
}));
import { ContainerDocxConverter } from "./converter";

const source = zipSync({
  "[Content_Types].xml": strToU8("<Types/>"), "_rels/.rels": strToU8("<Relationships/>"),
  "word/document.xml": strToU8("<document/>"),
});
const id = "b".repeat(64);
const image = `local/libreoffice@sha256:${"a".repeat(64)}`;
type Reply = (args: string[], defaultResponse: () => string | Buffer) => string | Buffer | Error;
let binary: Buffer;

beforeAll(async () => {
  const doc = await PDFDocument.create();
  doc.addPage();
  binary = Buffer.from(await doc.save());
});
function simulate(reply?: Reply) {
  let job = "";
  const received: Buffer[] = [];
  fake.exec.mockImplementation((_exe: string, args: string[], _options: unknown,
    done: (error: Error | null, stdout: Buffer, stderr: Buffer) => void) => {
    const command = args.slice(4);
    const stdin = new PassThrough();
    stdin.on("data", (data: Buffer) => { if (command[0] === "start") received.push(data); });
    function defaultResponse(): string | Buffer {
      if (command[0] === "info") return "linux|2|true|true|true|true\n";
      if (command[0] === "image") return "linux|1|0\n";
      if (command[0] === "create") {
        job = command[command.indexOf("--label") + 1]!.split("=")[1]!;
        return id + "\n";
      }
      if (command[0] === "start") return binary;
      if (command[1] === "inspect") {
        if (command[3]!.includes("HostConfig.NetworkMode")) {
          return 'none|true|536870912|536870912|1000000000|64|none|65534:65534|empty|false|["ALL"]|["no-new-privileges:true"]|private|private|16777216\n';
        }
        return `${id}|${job}|exited|0|false\n`;
      }
      return "";
    }
    setImmediate(() => {
      const result = reply ? reply(command, defaultResponse) : defaultResponse();
      const stderr = command[0] === "start" ? `CONTRATPRO_DOCX_METRICS memoryPeakBytes=1234 cpuUsec=234 outputBytes=${binary.length}\n` : "";
      if (result instanceof Error) done(result, Buffer.alloc(0), Buffer.alloc(0));
      else done(null, Buffer.from(result), Buffer.from(stderr));
    });
    return { stdin };
  });
  return received;
}
const commands = () => fake.exec.mock.calls.map(call => (call[1] as string[]).slice(4));
beforeEach(() => {
  vi.resetAllMocks();
  fake.mkdir.mockResolvedValue(undefined);
  fake.stat.mockResolvedValue({ isDirectory: () => true, isSymbolicLink: () => false, uid: process.getuid?.(), mode: 0o700 });
});

it("streams only the bounded input and PDF through a local isolated job and confirms removal", async () => {
  const received = simulate(), observe = vi.fn();
  expect(await new ContainerDocxConverter(image, observe).convert(source)).toEqual(new Uint8Array(binary));
  expect(Buffer.concat(received)).toEqual(Buffer.from(source));
  const create = commands()[2]!;
  expect(fake.exec.mock.calls[2]?.[2]).toMatchObject({timeout:30000,shell:false});
  expect(create).toEqual(expect.arrayContaining([
    "--pull=never", "--network=none", "--read-only", "--cap-drop=ALL", "--memory=512m", "--memory-swap=512m",
    "--cpus=1", "--pids-limit=64", "--user=65534:65534", "--log-driver=none", "--init", image,
    "--tmpfs=/out:rw,noexec,nosuid,nodev,size=12m,nr_inodes=32,mode=1777",
  ]));
  expect(create).not.toContain("--mount");
  expect(commands().at(-2)).toEqual(["container", "rm", "--force", "--volumes", id]);
  expect(commands().at(-1)).toContain(`id=${id}`);
  expect(fake.exec.mock.calls[4]?.[2]).toMatchObject({ timeout: 30000, encoding: "buffer", maxBuffer: 10485760, shell: false });
  expect(fake.exec.mock.calls[0]?.[1][0]).toBe("--config");
  expect(observe).toHaveBeenCalledOnce();
  expect(fake.unlink).toHaveBeenCalledOnce();
  expect(fake.rmdir).toHaveBeenCalledOnce();
});

it("rejects a timeout and confirms that the exact container no longer exists", async () => {
  simulate((args, normal) => args[0] === "start" ? Error("timeout") : normal());
  await expect(new ContainerDocxConverter(image).convert(source)).rejects.toThrow("conversion-failed");
  expect(commands().at(-1)).toContain(`id=${id}`);
  expect(fake.rmdir).toHaveBeenCalledOnce();
});

it("retains its lock and withholds output if a stopped container cannot be reconciled", async () => {
  simulate((args, normal) => args[1] === "rm" ? Error("daemon disconnected") : args[1] === "ls" ? id : normal());
  const observe = vi.fn();
  await expect(new ContainerDocxConverter(image, observe).convert(source)).rejects.toThrow("conversion-failed");
  expect(observe).not.toHaveBeenCalled();
  expect(fake.unlink).not.toHaveBeenCalled();
  expect(fake.rmdir).not.toHaveBeenCalled();
});

it("retains intent on ambiguous creation and never removes a container by an unverified identity", async () => {
  simulate((args, normal) => args[0] === "create" ? Object.assign(Error("private error"),{killed:true}) : normal());
  const diagnose=vi.fn();
  await expect(new ContainerDocxConverter(image,undefined,diagnose).convert(source)).rejects.toThrow("conversion-failed");
  expect(diagnose).toHaveBeenCalledWith({stage:"create",exitCode:null,cause:"killed"});
  expect(commands()).toHaveLength(3);
  expect(fake.rmdir).not.toHaveBeenCalled();
});

it("fails closed before starting if another conversion owns the lock", async () => {
  fake.mkdir.mockRejectedValueOnce(Error("exists"));
  await expect(new ContainerDocxConverter(image).convert(source)).rejects.toThrow("conversion-failed");
  expect(fake.exec).not.toHaveBeenCalled();
  expect(fake.rmdir).not.toHaveBeenCalled();
});

it.each([["info", "linux|1|true|true|true|true"], ["image", "linux|1|1"]])(
  "rejects unsupported %s before creating a job",
  async (step, bad) => {
    simulate((args, normal) => args[0] === step ? bad : normal());
    await expect(new ContainerDocxConverter(image).convert(source)).rejects.toThrow("conversion-failed");
    expect(commands().some(args => args[0] === "create")).toBe(false);
  },
);
it("removes an owned container with unexpected network settings before attaching any input", async () => {
  simulate((args, normal) => args[0] === "container" && args[1] === "inspect" ? "bridge" : normal());
  await expect(new ContainerDocxConverter(image).convert(source)).rejects.toThrow("conversion-failed");
  expect(commands().some(args => args[0] === "start")).toBe(false);
  expect(commands().at(-1)).toContain(`id=${id}`);
});
