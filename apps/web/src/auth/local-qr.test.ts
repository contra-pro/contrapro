// @vitest-environment jsdom
import { expect, it } from "vitest";
import { localQrImage } from "./local-qr";
const svg = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- SDK prologue -->\n<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="#ffffff"/><rect x="12" y="12" width="4" height="4" fill="#000000"/></svg>';
it("reads raw SDK SVG and the actual double-wrapped SDK data URI, preserving only safe geometry", () => {
  const sdk = `data:image/svg+xml;utf-8,${svg}`;
  const html = `<html><img src="data:image/svg+xml;base64,${btoa(sdk)}"></html>`;
  for (const source of [svg, sdk, html, `data:image/svg+xml,${encodeURIComponent(svg)}`]) {
    const result = localQrImage(source); expect(result).toMatch(/^data:image\/svg\+xml;base64,/);
    const decoded = atob(result.split(",")[1]!); expect(decoded).toContain('x="12"'); expect(decoded).not.toContain("SDK prologue");
  }
});
it.each([
  '<!DOCTYPE svg [<!ENTITY s SYSTEM "file:///secret">]><svg/>',
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><script>fetch("https://outside.example")</script></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect onload="alert(1)" width="1" height="1"/></svg>',
  svg.replace('fill="#000000"', 'fill="url(https://outside.example)"'),
  svg.replace('width="256"', 'width="999999"'),
  svg.replace('<rect x="12"', '<image href="https://outside.example" x="12"'),
  '<img src="https://outside.example/qr.svg">', '<img src="data:image/svg+xml;base64,!!!">',
  `${svg}<svg/>`, "x".repeat(1048577),
])("rejects external resources, active content, malformed or excessive input without network", source => {
  expect(() => localQrImage(source)).toThrow("LOCAL_QR_REJECTED");
});
