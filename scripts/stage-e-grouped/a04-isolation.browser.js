(() => {
  // Installing the tool never sends a request. Each remote step is an explicit operator call.
  const origin = 'https://dev.smartrentsign.com';
  const route = '/fr/app/vehicle-action';
  const ownerKey = 'e3-a04-isolation-owner-v1';
  const importKey = 'e3-a04-isolation-import-v1';
  const markerKey = 'srs-e3-a04-b-to-a-update-v1';
  const lockName = 'srs-e3-a04-b-to-a-v1';
  const expected = { registration: 'E3-VEH-A04', make: 'renault', model: 'clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  const fields = Object.keys(expected);
  const uuid = value => typeof value === 'string' && value.length === 36 && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
  const hash = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  const encode = text => new TextEncoder().encode(text);
  const validSnapshot = value => value?.schema === 'srs-e3-a04-isolation-v1' && value.kind === 'vehicle' &&
    Object.keys(value).sort().join() === 'data,id,kind,schema,version' && uuid(value.id) && value.version === 1 &&
    value.data && Object.keys(value.data).length === fields.length && fields.every(field => value.data[field] === expected[field]);
  const dataOf = vehicle => {
    if (!vehicle || !uuid(vehicle.id) || !Number.isSafeInteger(vehicle.version) || vehicle.version < 1 ||
        Object.keys(vehicle).sort().join() !== [...fields, 'id', 'version'].sort().join() ||
        !fields.every(field => typeof vehicle[field] === 'string')) return null;
    return Object.fromEntries(fields.map(field => [field, vehicle[field]]));
  };
  const post = async body => {
    const response = await fetch(route, { method: 'POST', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { httpStatus: response.status, body: await response.json() };
  };
  const readEnvelope = async key => {
    const envelope = JSON.parse(sessionStorage.getItem(key));
    if (!envelope || typeof envelope.rawFile !== 'string' || !validSnapshot(envelope.snapshot) ||
        JSON.stringify(JSON.parse(envelope.rawFile)) !== JSON.stringify(envelope.snapshot) ||
        await hash(encode(envelope.rawFile)) !== envelope.sha256) throw Error('invalid-envelope');
    return envelope;
  };
  const persist = (key, value) => {
    const raw = JSON.stringify(value); sessionStorage.setItem(key, raw);
    if (sessionStorage.getItem(key) !== raw) throw Error('storage');
  };
  const download = envelope => {
    const url = URL.createObjectURL(new Blob([encode(envelope.rawFile)], { type: 'application/json;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'srs-e3-a04-owner-snapshot.json';
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  let loadingStatus = 'A04_ISOLATION_TOOL_READY_NO_REQUEST';
  let probeRunning = false;
  const snapshotA = async () => {
    try {
      if (location.pathname !== '/fr/app/vehicles') return { status: 'A04_OWNER_SNAPSHOT_BLOCKED_ROUTE' };
      let envelope;
      if (sessionStorage.getItem(ownerKey)) {
        envelope = await readEnvelope(ownerKey); // Re-export the original baseline; never replace it after a probe.
      } else {
        const capture = JSON.parse(sessionStorage.getItem('e3-a04-case-resume'));
        if (capture?.stage !== 'A04_CASE_CREATE_CONFIRMED' || capture.httpStatus !== 200 || capture.ok !== true ||
            capture.version !== 1 || !uuid(capture.id)) return { status: 'A04_OWNER_CAPTURE_UNAVAILABLE' };
        const result = await post({ action: 'detail', id: capture.id });
        const data = dataOf(result.body?.vehicle);
        if (result.httpStatus !== 200 || result.body?.ok !== true || result.body.vehicle?.id !== capture.id ||
            result.body.vehicle.version !== 1 || !data || !fields.every(field => data[field] === expected[field])) {
          return { status: 'A04_OWNER_SNAPSHOT_REVIEW_REQUIRED' };
        }
        const snapshot = { schema: 'srs-e3-a04-isolation-v1', kind: 'vehicle', id: capture.id, version: 1, data };
        const rawFile = JSON.stringify(snapshot) + '\n';
        envelope = { snapshot, rawFile, sha256: await hash(encode(rawFile)) };
        persist(ownerKey, envelope);
      }
      download(envelope);
      return { status: 'A04_OWNER_SNAPSHOT_READY', version: 1, durable: true,
        fileName: 'srs-e3-a04-owner-snapshot.json', sha256: envelope.sha256 };
    } catch { return { status: 'A04_OWNER_SNAPSHOT_FAILED_NO_MUTATION' }; }
  };
  const loadSnapshot = () => {
    try {
      if (sessionStorage.getItem(importKey)) return { status: 'A04_SNAPSHOT_ALREADY_IMPORTED_NO_OVERWRITE' };
      const wanted = prompt('SHA-256 du fichier snapshot exporte par A (64 caracteres)');
      if (typeof wanted !== 'string' || wanted.length !== 64 || !/^[0-9a-f]{64}$/i.test(wanted)) {
        return { status: 'A04_SNAPSHOT_SHA256_INPUT_INVALID' };
      }
      const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json';
      input.setAttribute('aria-label', 'Snapshot prive A04 exporte par agence A');
      const label = document.createElement('p'); label.textContent = 'Choisir le fichier snapshot A04 prive exporte par A.';
      document.body.prepend(label); document.body.prepend(input);
      loadingStatus = 'A04_SNAPSHOT_FILE_CHOOSER_READY_NO_REQUEST';
      input.addEventListener('change', async () => {
        try {
          if (input.files?.length !== 1 || input.files[0].size > 8192) throw Error('file');
          const bytes = new Uint8Array(await input.files[0].arrayBuffer());
          const sha256 = await hash(bytes);
          if (sha256 !== wanted.toUpperCase()) throw Error('hash');
          const rawFile = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
          const snapshot = JSON.parse(rawFile);
          if (!validSnapshot(snapshot) || sessionStorage.getItem(importKey)) throw Error('scope');
          persist(importKey, { snapshot, rawFile, sha256 });
          loadingStatus = 'A04_SNAPSHOT_FILE_LOADED_SHA256_VERIFIED';
          label.textContent = loadingStatus; input.remove();
        } catch { loadingStatus = 'A04_SNAPSHOT_FILE_REJECTED_NO_REQUEST'; label.textContent = loadingStatus; }
      }, { once: true });
      input.click();
      return { status: loadingStatus };
    } catch { return { status: 'A04_SNAPSHOT_IMPORT_FAILED_NO_REQUEST' }; }
  };
  const probeB = async () => {
    if (probeRunning) return { status: 'A04_B_TO_A_ALREADY_STARTED_NO_RETRY' };
    probeRunning = true;
    const match = location.pathname.match(/^\/fr\/app\/vehicles\/([0-9a-f-]{36})$/i);
    if (!match || !uuid(match[1]) || !navigator.locks?.request) {
      return { status: 'A04_B_TO_A_BLOCKED_CONTEXT_OR_LOCKS_NO_MUTATION' };
    }
    let mutationAttempted = false;
    try {
      return await navigator.locks.request(lockName, async () => {
        if (localStorage.getItem(markerKey)) return { status: 'A04_B_TO_A_ALREADY_ISSUED_NO_RETRY' };
        const envelope = await readEnvelope(importKey);
        const target = envelope.snapshot;
        if (match[1] === target.id) return { status: 'A04_B_OWN_CONTROL_IS_TARGET_NO_MUTATION' };
        const own = await post({ action: 'detail', id: match[1] });
        if (own.httpStatus !== 200 || own.body?.ok !== true || own.body.vehicle?.id !== match[1] || !dataOf(own.body.vehicle)) {
          return { status: 'A04_B_POSITIVE_CONTROL_FAILED_NO_MUTATION' };
        }
        const foreign = await post({ action: 'detail', id: target.id });
        if (foreign.httpStatus !== 404 || foreign.body?.ok !== false || foreign.body?.code !== 'not-found') {
          return { status: 'A04_FOREIGN_READ_UNEXPECTED_STOP_NO_MUTATION', positiveControl: true, directReadDenied: false };
        }
        // Persistent across B tabs/restarts; Web Locks serializes same-profile callers.
        const marker = JSON.stringify({ issued: true, snapshotSha256: envelope.sha256 });
        localStorage.setItem(markerKey, marker);
        if (localStorage.getItem(markerKey) !== marker) throw Error('marker');
        mutationAttempted = true;
        const result = await post({ action: 'update', id: target.id, version: 2000000000, data: target.data });
        const denied = result.httpStatus === 404 && result.body?.ok === false && result.body?.code === 'not-found';
        return { status: denied ? 'TENANT_UPDATE_DENIED' : 'A04_B_TO_A_STOP_RECONCILE_NO_RETRY',
          positiveControl: true, directReadDenied: true, directReadHttpStatus: 404,
          mutationAttempted: true, httpStatus: result.httpStatus };
      });
    } catch { return { status: mutationAttempted ? 'A04_B_TO_A_STOP_RECONCILE_NO_RETRY' : 'A04_B_TO_A_BLOCKED_BEFORE_UPDATE', mutationAttempted }; }
  };
  const verifyA = async () => {
    try {
      if (location.pathname !== '/fr/app/vehicles') return { status: 'A04_OWNER_VERIFY_BLOCKED_ROUTE' };
      const { snapshot: target } = await readEnvelope(ownerKey);
      const result = await post({ action: 'detail', id: target.id });
      const current = result.body?.vehicle;
      const data = dataOf(current);
      const sameId = result.httpStatus === 200 && result.body?.ok === true && current?.id === target.id;
      const sameVersion = sameId && current.version === target.version;
      const sameFields = !!data && fields.every(field => data[field] === target.data[field]);
      return { status: sameId && sameVersion && sameFields ? 'TARGET_UNCHANGED' : 'TARGET_REVIEW_REQUIRED',
        sameId, sameVersion, sameFields, expectedVersion: 1 };
    } catch { return { status: 'A04_OWNER_VERIFY_FAILED_RECONCILE' }; }
  };
  if (location.origin !== origin || !/^\/fr\/app\/vehicles(?:\/[0-9a-f-]{36})?$/i.test(location.pathname)) {
    return { status: 'A04_ISOLATION_BLOCKED_ORIGIN_OR_ROUTE' };
  }
  if (window.e3A04Isolation) return { status: 'A04_ISOLATION_ALREADY_INSTALLED_NO_REQUEST' };
  window.e3A04Isolation = { snapshotA, loadSnapshot, probeB, verifyA,
    status: async () => {
      try {
        const envelope = await readEnvelope(importKey);
        return { status: 'A04_SNAPSHOT_FILE_LOADED_SHA256_VERIFIED', version: envelope.snapshot.version,
          sha256: envelope.sha256, probeAlreadyIssued: !!localStorage.getItem(markerKey) };
      } catch { return { status: loadingStatus }; }
    } };
  return { status: 'A04_ISOLATION_TOOL_READY_NO_REQUEST' };
})();
