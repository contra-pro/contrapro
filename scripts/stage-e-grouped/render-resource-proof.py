"""Render only generated synthetic qualification PDFs. No install or external process."""
import importlib.util
import json
from pathlib import Path

root = Path(__file__).resolve().parents[2]
if importlib.util.find_spec("pymupdf") is None:
    print(json.dumps({"status": "PDF_VISUAL_RENDERER_UNAVAILABLE_NO_INSTALL"}))
    raise SystemExit(2)
import pymupdf

results = []
for directory in sorted((root / ".verification").glob("document-resources-*")):
    if directory.is_symlink() or not directory.is_dir():
        raise RuntimeError("QUALIFICATION_PATH_REJECTED")
    for source in sorted(directory.glob("filled-*.pdf")):
        if source.is_symlink():
            raise RuntimeError("QUALIFICATION_PATH_REJECTED")
        with pymupdf.open(source) as doc:
            if doc.page_count != 1:
                raise RuntimeError("QUALIFICATION_PAGE_COUNT")
            destination = source.with_suffix(".png")
            if destination.exists():
                continue
            image = doc[0].get_pixmap(matrix=pymupdf.Matrix(1.5, 1.5), alpha=False)
            with destination.open("xb") as output:
                output.write(image.tobytes("png"))
            results.append(str(destination))
print(json.dumps({"status": "SYNTHETIC_PDF_RASTERS_CREATED_NOT_ACCEPTED", "files": results}))
