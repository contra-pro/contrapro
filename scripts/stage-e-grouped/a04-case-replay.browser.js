await (async () => {
  const key = 'e3-a04-case-resume';
  const expected = { registration: 'E3-VEH-A04', make: 'renault', model: 'clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  let sent = false;
  try {
    if (location.origin !== 'https://dev.smartrentsign.com' || location.pathname !== '/fr/app/vehicles' ||
        window.e3A04V2 || window.e3A04CaptureInstalled) return { status: 'A04_CASE_REPLAY_BLOCKED_CONTEXT' };
    const capture = JSON.parse(sessionStorage.getItem(key));
    const sourceRaw = sessionStorage.getItem('e3-a04-v2');
    const source = JSON.parse(sourceRaw);
    const body = JSON.parse(capture?.rawBody);
    if (capture?.format !== 1 || capture.stage !== 'A04_CASE_CREATE_CONFIRMED' || capture.sent !== true ||
        capture.durable !== true || capture.replaySent || capture.httpStatus !== 200 || capture.ok !== true ||
        capture.version !== 1 || !uuid.test(capture.id) || !uuid.test(capture.requestId) ||
        capture.sourceSnapshot !== sourceRaw || source?.rawBody !== capture.rawBody ||
        source?.requestId !== capture.requestId || body.action !== 'create' || body.requestId !== capture.requestId ||
        Object.keys(body).sort().join() !== 'action,data,requestId' || !body.data ||
        Object.keys(body.data).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([field, value]) => body.data[field] === value)) {
      return { status: 'A04_CASE_REPLAY_BLOCKED_CAPTURE' };
    }
    const post = rawBody => fetch('/fr/app/vehicle-action', { method: 'POST', credentials: 'same-origin', redirect: 'error',
      cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: rawBody });
    const read = await post(JSON.stringify({ action: 'detail', id: capture.id }));
    const detail = await read.json();
    if (read.status !== 200 || detail?.ok !== true || detail.vehicle?.id !== capture.id || detail.vehicle.version !== 1 ||
        !Object.entries(expected).every(([field, value]) => detail.vehicle[field] === value)) {
      return { status: 'A04_CASE_REPLAY_BLOCKED_DETAIL' };
    }
    const latest = JSON.parse(sessionStorage.getItem(key));
    if (latest?.replaySent || latest?.rawBody !== capture.rawBody || latest?.requestId !== capture.requestId ||
        sessionStorage.getItem('e3-a04-v2') !== capture.sourceSnapshot) return { status: 'A04_CASE_REPLAY_CHANGED_OR_ALREADY_SENT' };
    capture.replaySent = true;
    const locked = JSON.stringify(capture);
    sessionStorage.setItem(key, locked);
    if (sessionStorage.getItem(key) !== locked) return { status: 'A04_CASE_REPLAY_STORAGE_FAILED_NO_SEND' };
    sent = true;
    const response = await post(capture.rawBody);
    const result = await response.json();
    const sameId = result.id === capture.id;
    const sameVersion = result.version === 1;
    return { status: response.status === 200 && result.ok === true && sameId && sameVersion
      ? 'E3_A04_CASE_REPLAY_HTTP_PASSED' : 'A04_CASE_REPLAY_STOP_RECONCILE_NO_RETRY',
      httpStatus: response.status, sameId, sameVersion };
  } catch { return { status: sent ? 'A04_CASE_REPLAY_STOP_RECONCILE_NO_RETRY' : 'A04_CASE_REPLAY_LOCAL_FAILURE_NO_CREATE_SENT' }; }
})();
