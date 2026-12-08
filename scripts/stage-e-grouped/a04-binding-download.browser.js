await (async () => {
  // Local export only: no fetch, no replay, no storage change and no new UUID.
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const expected = { registration: 'E3-VEH-A04', make: 'renault', model: 'clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  let url;
  let anchor;
  try {
    if (location.origin !== 'https://dev.smartrentsign.com' || location.pathname !== '/fr/app/vehicles') {
      return { status: 'A04_BINDING_EXPORT_BLOCKED_CONTEXT' };
    }
    const capture = JSON.parse(sessionStorage.getItem('e3-a04-case-resume'));
    const sourceRaw = sessionStorage.getItem('e3-a04-v2');
    const source = JSON.parse(sourceRaw);
    const body = JSON.parse(capture?.rawBody);
    if (capture?.format !== 1 || capture.stage !== 'A04_CASE_CREATE_CONFIRMED' || capture.sent !== true ||
        capture.durable !== true || capture.httpStatus !== 200 || capture.ok !== true || capture.version !== 1 ||
        typeof capture.id !== 'string' || typeof capture.requestId !== 'string' ||
        capture.id.length !== 36 || capture.requestId.length !== 36 ||
        !uuid.test(capture.id) || !uuid.test(capture.requestId) || capture.sourceSnapshot !== sourceRaw ||
        capture.rawBody !== source?.rawBody || capture.requestId !== source?.requestId ||
        body.action !== 'create' || body.requestId !== capture.requestId ||
        Object.keys(body).sort().join() !== 'action,data,requestId' || !body.data ||
        Object.keys(body.data).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([field, value]) => body.data[field] === value)) {
      return { status: 'A04_BINDING_EXPORT_CAPTURE_INVALID' };
    }
    const bytes = new TextEncoder().encode(JSON.stringify({ id: capture.id, requestId: capture.requestId }) + '\n');
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const sha256 = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    // The blob contains only the two UUIDs, never tokens, cookies or the full capture.
    url = URL.createObjectURL(new Blob([bytes], { type: 'application/json;charset=utf-8' }));
    anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'srs-a04-binding.json';
    anchor.hidden = true;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return { status: 'A04_BINDING_DOWNLOAD_REQUESTED_NO_NETWORK', fileName: 'srs-a04-binding.json', sha256 };
  } catch {
    try { anchor?.remove(); if (url) URL.revokeObjectURL(url); } catch { /* No private error details. */ }
    return { status: 'A04_BINDING_EXPORT_FAILED_NO_NETWORK' };
  }
})();
