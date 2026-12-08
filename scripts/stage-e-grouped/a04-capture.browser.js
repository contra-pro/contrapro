(() => {
  const key = 'e3-a04-create';
  if (location.origin !== 'https://dev.smartrentsign.com' ||
      location.pathname !== '/fr/app/vehicles/new' || sessionStorage.getItem(key) || window.e3A04CaptureInstalled) {
    return { status: 'A04_CAPTURE_BLOCKED' };
  }
  const nativeFetch = window.fetch.bind(window);
  const expected = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  window.fetch = async (resource, init) => {
    const url = new URL(typeof resource === 'string' ? resource : resource instanceof URL ? resource.href : resource.url, location.href);
    if (url.origin !== location.origin || url.pathname !== '/fr/app/vehicle-action') return nativeFetch(resource, init);
    let body;
    try { body = JSON.parse(init?.body); } catch { throw new Error('A04_CAPTURE_BLOCKED_BODY'); }
    if (body.action !== 'create') return nativeFetch(resource, init);
    if (sessionStorage.getItem(key) || init?.method !== 'POST' || typeof init.body !== 'string' ||
        Object.keys(body).sort().join() !== 'action,data,requestId' || !uuid.test(body.requestId) ||
        !body.data || Object.keys(body.data).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([field, value]) => body.data[field] === value)) {
      throw new Error('A04_CAPTURE_BLOCKED_SCOPE_OR_REPEAT');
    }
    // Synchronous private capture succeeds BEFORE the single original network send.
    const capture = { rawBody: init.body, requestId: body.requestId, sent: true };
    sessionStorage.setItem(key, JSON.stringify(capture));
    console.info('A04_BODY_CAPTURED_BEFORE_SEND');
    const response = await nativeFetch(resource, init);
    try {
      const result = await response.clone().json();
      capture.httpStatus = response.status;
      capture.ok = result.ok === true;
      capture.id = result.id;
      capture.version = result.version;
      sessionStorage.setItem(key, JSON.stringify(capture));
    } catch { /* Preserve the original sent capture for reconciliation; never resend. */ }
    return response;
  };
  window.e3A04CaptureInstalled = true;
  return { status: 'A04_CAPTURE_ARMED_NO_REQUEST' };
})();
