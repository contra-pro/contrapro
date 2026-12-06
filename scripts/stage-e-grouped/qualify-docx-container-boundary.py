"""Exercise only the local Docker engine and a digest-bound synthetic converter."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import uuid

image = sys.argv[1]
if not re.fullmatch(r"contratpro-docx@sha256:[a-f0-9]{64}", image):
    raise SystemExit("Exact local converter image required")
if sys.platform == "win32":
    engine = "npipe:////./pipe/dockerDesktopLinuxEngine"
elif sys.platform == "linux":
    engine = f"unix:///run/user/{os.getuid()}/docker.sock"
else:
    raise SystemExit("Unsupported local engine host")

environment = {k: os.environ[k] for k in ("PATH", "SystemRoot", "WINDIR") if k in os.environ}
boundary_script = """
set -eu
test "$(ls -1 /sys/class/net)" = lo
awk '$5 == "/" && $6 ~ /(^|,)ro(,|$)/ { found=1 } END { exit !found }' /proc/self/mountinfo
test ! -S /var/run/docker.sock
test "$(id -u)" = 65534
grep -Eq '^CapEff:[[:space:]]+0+$' /proc/self/status
grep -Eq '^NoNewPrivs:[[:space:]]+1$' /proc/self/status
test "$(cat /sys/fs/cgroup/memory.max)" = 536870912
test "$(cat /sys/fs/cgroup/memory.swap.max)" = 0
test "$(cat /sys/fs/cgroup/pids.max)" = 64
read -r quota period < /sys/fs/cgroup/cpu.max
test "$quota" = "$period"
test "$quota" != max
if dd if=/dev/zero of=/out/bounded bs=1048576 count=13 status=none 2>/dev/null; then exit 1; fi
test "$(wc -c < /out/bounded)" = 12582912
"""

with tempfile.TemporaryDirectory(prefix="contratpro-docx-qualification-") as config:
    docker = ["docker", "--config", config, "--host", engine]

    def call(*args, timeout=8):
        return subprocess.run(docker + list(args), env=environment, capture_output=True,
                              timeout=timeout, check=True).stdout.decode("utf-8").strip()

    for scenario in ("boundary", "interrupted-attach", "internal-deadline"):
        label = uuid.uuid4().hex
        options = [
            "create", "--interactive", "--pull=never", "--name", "contratpro-docx-verification-" + label,
            "--label", "org.contratpro.docx.qualification=" + label,
            "--network=none", "--read-only", "--cap-drop=ALL", "--security-opt=no-new-privileges:true",
            "--memory=512m", "--memory-swap=512m", "--cpus=1", "--pids-limit=64", "--user=65534:65534",
            "--ipc=private", "--cgroupns=private", "--shm-size=16m", "--init", "--no-healthcheck",
            "--log-driver=none", "--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=128m,nr_inodes=4096,mode=1777",
            "--tmpfs=/out:rw,noexec,nosuid,nodev,size=12m,nr_inodes=32,mode=1777",
        ]
        tail = ["--entrypoint=/bin/sh", image, "-c", boundary_script] if scenario == "boundary" else [image]
        identifier = call(*options, *tail)
        if not re.fullmatch(r"[a-f0-9]{64}", identifier):
            raise SystemExit("Container identity ambiguous. Inspect qualification label " + label)
        process = subprocess.Popen(docker + ["start", "--attach", "--interactive", identifier], env=environment,
                                   stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        start = time.monotonic()
        try:
            if scenario == "interrupted-attach":
                while call("container", "inspect", "--format", "{{.State.Running}}", identifier) != "true":
                    if process.poll() is not None or time.monotonic() - start > 10:
                        raise RuntimeError("Qualification did not observe a running container")
                    time.sleep(0.2)
                process.kill()
                process.wait(timeout=5)
            else:
                expected = 0 if scenario == "boundary" else 124
                if process.wait(timeout=38) != expected:
                    raise RuntimeError("Unexpected qualification exit for " + scenario)
                if call("container", "inspect", "--format", "{{.State.Status}}|{{.State.ExitCode}}", identifier) != f"exited|{expected}":
                    raise RuntimeError("Unconfirmed qualification exit")
            elapsed = round((time.monotonic() - start) * 1000)
        finally:
            if process.poll() is None:
                process.kill()
                process.wait(timeout=5)
            for stream in (process.stdin, process.stdout, process.stderr):
                if stream is not None:
                    stream.close()
            call("container", "rm", "--force", "--volumes", identifier)
            if call("container", "ls", "--all", "--quiet", "--no-trunc", "--filter", "id=" + identifier):
                raise RuntimeError("Qualification container still exists")
        print(json.dumps({"scenario": scenario, "elapsedMs": elapsed, "removedVerified": True}), flush=True)
