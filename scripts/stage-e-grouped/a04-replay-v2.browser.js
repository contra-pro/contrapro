await (async () => {
  const key = 'e3-a04-v2';
  const expected = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  let sent = false;
  let capture;
  try {
    if (location.origin !== 'https://dev.smartrentsign.com' || location.pathname !== '/fr/app/vehicles') {
      return { status: 'A04_V2_REPLAY_BLOCKED_ORIGIN_NO_SEND' };
    }
    capture = JSON.parse(sessionStorage.getItem(key));
    const body = JSON.parse(capture?.rawBody);
    if (capture?.format !== 2 || capture.stage !== 'A04_V2_CREATE_CONFIRMED' || !capture.sent || !capture.durable ||
        capture.replaySent || capture.httpStatus !== 200 || capture.ok !== true || capture.version !== 1 ||
        !uuid.test(capture.id) || !uuid.test(capture.requestId) || body.action !== 'create' ||
        body.requestId !== capture.requestId || Object.keys(body).sort().join() !== 'action,data,requestId' ||
        !body.data || Object.keys(body.data).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([field, value]) => body.data[field] === value)) {
      return { status: 'A04_V2_REPLAY_BLOCKED_CAPTURE_NO_SEND' };
    }
    const post = rawBody => fetch('/fr/app/vehicle-action', { method: 'POST', credentials: 'same-origin',
      redirect: 'error', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: rawBody });
    const read = await post(JSON.stringify({ action: 'detail', id: capture.id }));
    const detail = await read.json();
    if (read.status !== 200 || detail?.ok !== true || detail.vehicle?.id !== capture.id || detail.vehicle.version !== 1 ||
        !Object.entries(expected).every(([field, value]) => detail.vehicle[field] === value)) {
      return { status: 'A04_V2_REPLAY_BLOCKED_DETAIL_NO_SEND' };
    }
    // Recheck the durable lock after the asynchronous detail read.
    if (JSON.parse(sessionStorage.getItem(key))?.replaySent) return { status: 'A04_V2_REPLAY_ALREADY_SENT' };
    capture.replaySent = true;
    const locked = JSON.stringify(capture);
    sessionStorage.setItem(key, locked);
    if (sessionStorage.getItem(key) !== locked) return { status: 'A04_V2_REPLAY_STORAGE_FAILED_NO_SEND' };
    sent = true;
    const response = await post(capture.rawBody);
    const result = await response.json();
    const sameId = result.id === capture.id;
    const sameVersion = result.version === 1;
    return { status: response.status === 200 && result.ok === true && sameId && sameVersion
      ? 'E3_A04_V2_REPLAY_HTTP_PASSED' : 'A04_V2_REPLAY_STOP_RECONCILE_NO_RETRY',
      httpStatus: response.status, sameId, sameVersion };
  } catch {
    return { status: sent ? 'A04_V2_REPLAY_STOP_RECONCILE_NO_RETRY' : 'A04_V2_REPLAY_LOCAL_FAILURE_NO_CREATE_SENT' };
  }
})();
