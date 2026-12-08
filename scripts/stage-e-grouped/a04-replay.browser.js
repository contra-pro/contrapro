await (async () => {
  const marker = 'e3-a04-replay-sent';
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const expected = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  let sent = false;
  try {
    if (location.origin !== 'https://dev.smartrentsign.com' || location.pathname !== '/fr/app/vehicles' ||
        sessionStorage.getItem(marker)) return { status: 'A04_REPLAY_BLOCKED_NO_REQUEST' };
    const capture = JSON.parse(sessionStorage.getItem('e3-a04-create'));
    const body = JSON.parse(capture?.rawBody);
    if (!capture.sent || capture.httpStatus !== 200 || capture.ok !== true || capture.version !== 1 ||
        !uuid.test(capture.id) || !uuid.test(capture.requestId) || body?.action !== 'create' ||
        body.requestId !== capture.requestId || Object.keys(body).sort().join() !== 'action,data,requestId' ||
        !body.data || Object.keys(body.data).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([field, value]) => body.data[field] === value)) {
      return { status: 'A04_REPLAY_BLOCKED_CAPTURE' };
    }
    const post = rawBody => fetch('/fr/app/vehicle-action', {
      method: 'POST', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: rawBody
    });
    const detailResponse = await post(JSON.stringify({ action: 'detail', id: capture.id }));
    const detail = await detailResponse.json();
    if (detailResponse.status !== 200 || detail?.ok !== true || detail.vehicle?.id !== capture.id ||
        detail.vehicle.version !== 1 || !Object.entries(expected).every(([field, value]) => detail.vehicle[field] === value) ||
        sessionStorage.getItem(marker)) return { status: 'A04_REPLAY_BLOCKED_SCOPE_OR_VERSION' };
    sessionStorage.setItem(marker, '1');
    sent = true;
    const response = await post(capture.rawBody);
    const result = await response.json();
    const sameId = result.id === capture.id;
    const sameVersion = result.version === 1;
    return { status: response.status === 200 && result.ok === true && sameId && sameVersion
      ? 'E3_A04_REPLAY_HTTP_PASSED' : 'A04_REPLAY_STOP_NO_RETRY',
      httpStatus: response.status, sameId, sameVersion };
  } catch {
    return { status: sent ? 'A04_REPLAY_STOP_NO_RETRY' : 'A04_REPLAY_BLOCKED_BEFORE_CREATE' };
  }
})();
