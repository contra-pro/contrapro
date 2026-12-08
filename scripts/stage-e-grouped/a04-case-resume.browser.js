(() => {
  // Consumes the EXISTING blocked V2 capture. Never changes it, its body or key.
  // Installing this controller and navigating to the list do not send a create.
  const sourceKey = 'e3-a04-v2';
  const resumeKey = 'e3-a04-case-resume';
  const origin = 'https://dev.smartrentsign.com';
  const route = '/fr/app/vehicle-action';
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const expected = { registration: 'E3-VEH-A04', make: 'renault', model: 'clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  let record;
  let running = false;
  const report = status => ({ status, stage: record?.stage ?? null, durable: record?.durable === true,
    sent: record?.sent === true, replaySent: record?.replaySent === true,
    httpStatus: record?.httpStatus ?? null, version: record?.version ?? null,
    hasOriginalKey: uuid.test(record?.requestId) });
  const persist = () => {
    try {
      record.durable = true;
      const raw = JSON.stringify(record);
      sessionStorage.setItem(resumeKey, raw);
      if (sessionStorage.getItem(resumeKey) !== raw) throw Error('readback');
      return true;
    } catch { record.durable = false; return false; }
  };
  const verify = () => {
    const sourceRaw = sessionStorage.getItem(sourceKey);
    const source = JSON.parse(sourceRaw);
    const body = JSON.parse(source?.rawBody);
    if (!source || source.format !== 2 || source.stage !== 'A04_V2_FIELDS_BLOCKED_NO_SEND' ||
        source.sent !== false || source.durable !== true || source.replaySent || !uuid.test(source.requestId) ||
        !Array.isArray(source.mismatchedFields) || [...source.mismatchedFields].sort().join() !== 'make,model' ||
        !Array.isArray(source.extraFields) || source.extraFields.length !== 0 || body.action !== 'create' ||
        Object.keys(body).sort().join() !== 'action,data,requestId' || body.requestId !== source.requestId ||
        !body.data || Object.keys(body.data).length !== Object.keys(expected).length ||
        !Object.entries(expected).every(([field, value]) => body.data[field] === value)) throw Error('source-scope');
    if (record && (record.format !== 1 || record.sourceSnapshot !== sourceRaw || record.rawBody !== source.rawBody ||
        record.requestId !== source.requestId)) throw Error('source-changed');
    return { sourceRaw, source };
  };
  const sendOnce = async () => {
    if (running || location.origin !== origin || location.pathname !== '/fr/app/vehicles' ||
        window.e3A04V2 || window.e3A04CaptureInstalled) return report('A04_CASE_SEND_BLOCKED_CONTEXT_NO_SEND');
    try {
      verify();
      const latest = JSON.parse(sessionStorage.getItem(resumeKey));
      if (record.stage !== 'A04_CASE_PREPARED_NO_REQUEST' || record.sent || !record.durable ||
          latest?.sent || latest?.stage !== record.stage || latest?.rawBody !== record.rawBody ||
          latest?.requestId !== record.requestId || latest?.sourceSnapshot !== record.sourceSnapshot) {
        return report('A04_CASE_SEND_BLOCKED_STATE_NO_NEW_SEND');
      }
      running = true;
      record.sent = true;
      record.stage = 'A04_CASE_SENDING';
      if (!persist()) { record.sent = false; record.stage = 'A04_CASE_STORAGE_FAILED_BEFORE_SEND'; return report(record.stage); }
    } catch { return report('A04_CASE_SOURCE_OR_STORAGE_INVALID_NO_SEND'); }
    let response;
    try {
      response = await fetch(route, { method: 'POST', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: record.rawBody });
    } catch {
      record.stage = 'A04_CASE_NETWORK_UNCERTAIN_NO_RETRY'; persist(); return report(record.stage);
    }
    record.httpStatus = response.status;
    try {
      const body = await response.json();
      record.ok = body?.ok === true; record.id = body?.id; record.version = body?.version; record.code = body?.code;
      record.stage = response.status === 200 && !response.redirected && record.ok && uuid.test(record.id) && record.version === 1
        ? 'A04_CASE_CREATE_CONFIRMED' : 'A04_CASE_RESPONSE_RECONCILE_NO_RETRY';
    } catch { record.stage = 'A04_CASE_RESPONSE_UNREADABLE_NO_RETRY'; }
    if (!persist()) return report('A04_CASE_RESPONSE_STORAGE_FAILED_NO_RETRY');
    return report(record.stage);
  };
  try {
    if (location.origin !== origin || !['/fr/app/vehicles/new', '/fr/app/vehicles'].includes(location.pathname)) {
      return report('A04_CASE_BLOCKED_ORIGIN_OR_ROUTE');
    }
    if (window.e3A04CaseResume) return window.e3A04CaseResume.status();
    const prior = sessionStorage.getItem(resumeKey);
    record = prior ? JSON.parse(prior) : null;
    const { sourceRaw, source } = verify();
    if (!record) {
      if (location.pathname !== '/fr/app/vehicles/new' || !window.e3A04V2 ||
          JSON.stringify(window.e3A04V2.exportCapture()) !== sourceRaw || window.e3A04V2.status().sent !== false) {
        return report('A04_CASE_ORIGINAL_MEMORY_MISMATCH_NO_SEND');
      }
      record = { format: 1, sourceSnapshot: sourceRaw, rawBody: source.rawBody, requestId: source.requestId,
        stage: 'A04_CASE_PREPARED_NO_REQUEST', sent: false, replaySent: false, durable: false };
      if (!persist()) return report('A04_CASE_PREPARATION_STORAGE_FAILED_NO_SEND');
    }
    window.e3A04CaseResume = { status: () => {
      try {
        verify();
        const sameSnapshot = sessionStorage.getItem(resumeKey) === JSON.stringify(record);
        return { ...report(sameSnapshot ? record.stage : 'A04_CASE_DURABLE_MISMATCH_STOP'),
          sameSnapshot, sameBody: record.rawBody === JSON.parse(record.sourceSnapshot).rawBody,
          sameKey: record.requestId === JSON.parse(record.sourceSnapshot).requestId };
      } catch { return report('A04_CASE_SOURCE_CHANGED_STOP'); }
    }, sendOnce, exportCapture: () => JSON.parse(JSON.stringify(record)) };
    return window.e3A04CaseResume.status();
  } catch { return report('A04_CASE_PREPARATION_BLOCKED_NO_SEND'); }
})();
