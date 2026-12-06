"""Render only hash-bound synthetic container qualification output."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import uuid

review_image, *cases = sys.argv[1:]
if not re.fullmatch(r"contratpro-docx-review@sha256:[a-f0-9]{64}", review_image):
    raise SystemExit("Exact local Poppler review image required")
if sys.platform == "win32":
    engine = "npipe:////./pipe/dockerDesktopLinuxEngine"
elif sys.platform == "linux":
    engine = f"unix:///run/user/{os.getuid()}/docker.sock"
else:
    raise SystemExit("Unsupported local Docker engine")
environment = {k: os.environ[k] for k in ("PATH", "SystemRoot", "WINDIR") if k in os.environ}

root = Path(__file__).resolve().parents[2] / ".verification"
for argument in cases:
    case = root / argument
    if case.parent != root or not case.name.startswith("docx-container-") or case.is_symlink():
        raise SystemExit("Unexpected qualification case")
    receipt = json.loads((case / "report.json").read_text(encoding="utf-8"))
    locale = receipt["locale"]
    if locale not in ("fr", "ar") or receipt["pdfValidated"] is not True:
        raise SystemExit("Qualification receipt mismatch")
    source = case / f"contract-{locale}.pdf"
    data = source.read_bytes()
    if source.is_symlink() or hashlib.sha256(data).hexdigest() != receipt["finalPdfSha256"]:
        raise SystemExit("Qualification PDF hash mismatch")
    with tempfile.TemporaryDirectory(prefix="contratpro-docx-raster-") as config:
        docker = ["docker", "--config", config, "--host", engine]

        def review(tool, *options):
            label = "contratpro-docx-raster-" + uuid.uuid4().hex
            try:
                return subprocess.run(docker + [
                    "run", "--rm", "--pull=never", "--interactive", "--name", label, "--network=none",
                    "--read-only", "--memory=192m", "--memory-swap=192m", "--pids-limit=32", "--cpus=1",
                    "--cap-drop=ALL", "--security-opt=no-new-privileges:true", "--log-driver=none",
                    "--user=65534:65534", "--entrypoint=" + tool, review_image, *options,
                ], input=data, env=environment, capture_output=True, timeout=22, check=True).stdout
            finally:
                subprocess.run(docker + ["container", "rm", "--force", label],
                               env=environment, capture_output=True, timeout=8)
                remaining = subprocess.run(docker + ["container", "ls", "--all", "--quiet", "--filter",
                                           "name=^/" + label + "$"], env=environment, capture_output=True,
                                           timeout=8, check=True).stdout
                if remaining.strip():
                    raise RuntimeError("Review container still exists")

        text = review("/usr/bin/pdftotext", "-nopgbrk", "-", "-").decode("utf-8")
        if "{{" in text or (locale == "fr" and "Référence spéciale 7318" not in text):
            raise SystemExit("Missing or unresolved custom field")
        raster = review("/usr/bin/pdftoppm", "-f", "1", "-l", "1", "-r", "108", "-png", "-singlefile", "-")
        if not raster.startswith(b"\x89PNG\r\n\x1a\n") or len(raster) > 10 * 1024 * 1024:
            raise SystemExit("Invalid raster output")
        destination = source.with_suffix(".png")
        with destination.open("xb") as output:
            output.write(raster)
        print(json.dumps({"locale": locale, "preview": str(destination), "textExtracted": True}))
