(() => {
  // Operator tool only. Arming and preparation NEVER send a create request.
  const key = 'e3-a04-v2';
  const origin = 'https://dev.smartrentsign.com';
  const route = '/fr/app/vehicle-action';
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const expected = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  let panel;
  let notice = 'A04_V2_NOT_ARMED';
  let capture = null;
  let resolveForm;
  let rejectForm;
  let released = false;
  let nativeFetch;
  const display = (status) => {
    notice = status;
    try {
      if (!panel) {
        panel = document.createElement('aside');
        panel.id = 'srs-a04-capture-v2';
        panel.setAttribute('role', 'status');
        panel.setAttribute('aria-live', 'polite');
        panel.style.cssText = 'border:2px solid;padding:12px;margin:12px;white-space:pre-wrap';
        document.body.prepend(panel);
      }
      panel.textContent = 'Outil de capture A04 — ' + status + '\n' +
        (capture?.sent ? 'Envoi engagé : ne pas recommencer. Conserver la capture.' :
          'Aucune création envoyée par cet outil. Ne pas recliquer.');
    } catch { /* Console remains a separate explicit diagnostic channel. */ }
    try { console.info(status); } catch { /* Never disrupt the form for logging. */ }
  };
  const status = () => ({ status: notice, stage: capture?.stage ?? null,
    captureExists: !!capture, durable: capture?.durable === true,
    hasOriginalKey: uuid.test(capture?.requestId), sent: capture?.sent === true,
    httpStatus: capture?.httpStatus ?? null, version: capture?.version ?? null,
    mismatchedFields: capture?.mismatchedFields ?? [] });
  const localRefusal = () => new Response(JSON.stringify({ ok: false, code: 'invalid', errors: { form: 'invalid' } }),
    { status: 400, headers: { 'Content-Type': 'application/json', 'X-SRS-Operator-Capture': notice } });
  const persist = () => {
    try {
      capture.durable = true;
      const raw = JSON.stringify(capture);
      sessionStorage.setItem(key, raw);
      if (sessionStorage.getItem(key) !== raw) throw new Error('storage-readback');
      return true;
    } catch {
      capture.durable = false;
      return false;
    }
  };
  const block = (reason) => {
    if (capture) capture.stage = reason;
    display(reason);
    return localRefusal();
  };
  const releaseOnce = async () => {
    if (released || capture?.stage !== 'A04_V2_PREPARED_NO_REQUEST' || !capture.durable ||
        !resolveForm || location.origin !== origin || location.pathname !== '/fr/app/vehicles/new') {
      display('A04_V2_RELEASE_BLOCKED_NO_NEW_REQUEST');
      return status();
    }
    released = true; // Lock before any asynchronous operation.
    capture.stage = 'A04_V2_SENDING';
    capture.sent = true;
    if (!persist()) {
      capture.sent = false;
      const response = block('A04_V2_STORAGE_FAILED_BEFORE_SEND');
      resolveForm(response);
      return status();
    }
    display('A04_V2_SENDING_ONCE');
    let response;
    try {
      response = await nativeFetch(route, { method: 'POST', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: capture.rawBody });
    } catch (error) {
      capture.stage = 'A04_V2_NETWORK_UNCERTAIN_NO_RETRY';
      persist();
      display('A04_V2_NETWORK_UNCERTAIN_NO_RETRY');
      rejectForm(error); // Actual transport failure, explicitly diagnosed above.
      return status();
    }
    capture.httpStatus = response.status;
    try {
      const body = await response.clone().json();
      capture.ok = body?.ok === true;
      capture.id = body?.id;
      capture.version = body?.version;
      capture.code = body?.code;
      capture.stage = response.status === 200 && !response.redirected && capture.ok && uuid.test(capture.id) && capture.version === 1
        ? 'A04_V2_CREATE_CONFIRMED' : 'A04_V2_RESPONSE_RECONCILE_NO_RETRY';
    } catch {
      capture.stage = 'A04_V2_RESPONSE_UNREADABLE_NO_RETRY';
    }
    if (!persist()) {
      // Keep response/ID/key in memory, stop success navigation and show the exact local cause.
      display('A04_V2_RESPONSE_STORAGE_FAILED_RECONCILE_NO_RETRY');
      resolveForm(localRefusal());
      return status();
    }
    display(capture.stage);
    resolveForm(response); // Normal form processing/navigation only AFTER durable acknowledgement capture.
    return status();
  };
  try {
    if (location.origin !== origin || location.pathname !== '/fr/app/vehicles/new' || window.e3A04V2 ||
        window.e3A04CaptureInstalled || sessionStorage.getItem(key) || sessionStorage.getItem('e3-a04-create')) {
      display('A04_V2_ARM_BLOCKED_EXISTING_CONTEXT');
      return status();
    }
    nativeFetch = window.fetch.bind(window);
    const wrapper = async (resource, init) => {
      let url;
      try { url = new URL(typeof resource === 'string' ? resource : resource instanceof URL ? resource.href : resource.url, location.href); }
      catch { return block('A04_V2_UNSUPPORTED_REQUEST_NO_SEND'); }
      if (url.origin !== origin || url.pathname !== route) return nativeFetch(resource, init);
      // Restrict this armed tab to the one preparation: no other action is dispatched by the wrapper.
      if (capture) {
        display('A04_V2_DUPLICATE_BLOCKED_NO_NEW_REQUEST');
        return localRefusal();
      }
      capture = { format: 2, rawBody: typeof init?.body === 'string' ? init.body : null,
        requestId: null, stage: 'A04_V2_CAPTURED_UNVALIDATED', sent: false, durable: false };
      let body;
      try { body = JSON.parse(capture.rawBody); capture.requestId = body?.requestId ?? null; } catch { /* Preserve the unparsed raw body. */ }
      // Original raw string AND key are in memory, then storage, BEFORE any scope/value validation.
      if (!persist()) return block('A04_V2_STORAGE_FAILED_NO_SEND');
      if (init?.method !== 'POST' || typeof init?.body !== 'string' || !body ||
          Object.keys(body).sort().join() !== 'action,data,requestId' || body.action !== 'create' || !uuid.test(body.requestId) ||
          !body.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
        capture.stage = 'A04_V2_REQUEST_SHAPE_BLOCKED_NO_SEND';
        persist();
        return block(capture.stage);
      }
      capture.mismatchedFields = Object.keys(expected).filter(field => body.data[field] !== expected[field]);
      capture.extraFields = Object.keys(body.data).filter(field => !Object.hasOwn(expected, field));
      if (capture.mismatchedFields.length || capture.extraFields.length) {
        capture.stage = 'A04_V2_FIELDS_BLOCKED_NO_SEND';
        persist();
        return block(capture.stage);
      }
      capture.stage = 'A04_V2_PREPARED_NO_REQUEST';
      if (!persist()) return block('A04_V2_STORAGE_FAILED_NO_SEND');
      display(capture.stage);
      return new Promise((resolve, reject) => { resolveForm = resolve; rejectForm = reject; });
    };
    if (!Reflect.set(window, 'fetch', wrapper) || window.fetch !== wrapper) {
      display('A04_V2_FETCH_INSTALL_FAILED_NO_SEND');
      return status();
    }
    window.e3A04V2 = { status, releaseOnce,
      exportCapture: () => capture ? JSON.parse(JSON.stringify(capture)) : null };
    display('A04_V2_ARMED_NO_REQUEST');
    return status();
  } catch {
    display('A04_V2_ARM_FAILED_NO_REQUEST');
    return status();
  }
})();
