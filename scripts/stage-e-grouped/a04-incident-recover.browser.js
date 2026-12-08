(() => {
  // Inspection only: no fetch, click, navigation, storage mutation or new UUID.
  if (location.origin !== 'https://dev.smartrentsign.com' || location.pathname !== '/fr/app/vehicles/new') {
    return { status: 'A04_RECOVERY_BLOCKED_ORIGIN_OR_ROUTE' };
  }
  const expected = { registration: 'E3-VEH-A04', make: 'Renault', model: 'Clio', year: '2021', mileage: '31000',
    category: 'economy', fuelType: 'diesel', transmission: 'manual', rentalStatus: 'available' };
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  let captureExists = null;
  let storageReadable = true;
  try { captureExists = sessionStorage.getItem('e3-a04-create') !== null; } catch { storageReadable = false; }
  const candidates = new Set();
  const roots = new Set();
  for (const element of document.querySelectorAll('button')) {
    const key = Object.keys(element).find(name => name.startsWith('__reactFiber$'));
    let fiber = key && element[key];
    while (fiber?.return) fiber = fiber.return;
    if (fiber?.stateNode?.current) roots.add(fiber.stateNode.current);
  }
  // Inspect the committed tree, not a possibly stale DOM fiber's alternate.
  let inspected = 0;
  for (const root of roots) {
    const queue = [root];
    while (queue.length && inspected++ < 10000) {
      const fiber = queue.pop();
      if (fiber.memoizedProps?.persistence?.permissions && !fiber.memoizedProps.persistence.initial &&
          uuid.test(fiber.memoizedProps.persistence.requestId) && fiber.memoizedState?.memoizedState?.review) {
        candidates.add(fiber);
      }
      if (fiber.child) queue.push(fiber.child);
      if (fiber.sibling) queue.push(fiber.sibling);
    }
  }
  if (inspected >= 10000 || candidates.size !== 1) return { status: 'A04_ORIGINAL_MEMORY_UNAVAILABLE', captureExists, storageReadable };
  const fiber = [...candidates][0];
  const hooks = [];
  for (let hook = fiber.memoizedState; hook && hooks.length < 10; hook = hook.next) hooks.push(hook.memoizedState);
  const draft = hooks[0];
  const originalKey = hooks[4];
  const attributes = hooks[5];
  if (!uuid.test(originalKey) || !draft?.review || !attributes || typeof attributes !== 'object') {
    return { status: 'A04_ORIGINAL_MEMORY_UNAVAILABLE', captureExists, storageReadable };
  }
  const data = { ...draft.review, ...attributes };
  const body = { action: 'create', requestId: originalKey, data };
  const mismatchedFields = Object.keys(expected).filter(field => data[field] !== expected[field]);
  const extraFields = Object.keys(data).filter(field => !(field in expected));
  // Private reconstructed candidate, never a captured request or permission to submit.
  window.e3A04Recovered = { provenance: 'CURRENT_REACT_MEMORY_RECONSTRUCTION_NOT_CAPTURE',
    body, rawBody: JSON.stringify(body) };
  return { status: 'A04_CURRENT_MEMORY_RECOVERED_NOT_CAPTURED', captureExists, storageReadable,
    captureInstalled: window.e3A04CaptureInstalled === true,
    currentFetchHasCaptureGuard: Function.prototype.toString.call(window.fetch).includes('A04_CAPTURE_BLOCKED_SCOPE_OR_REPEAT'),
    formStatus: hooks[2], originalKeyPresent: true,
    keyStillMatchesProps: originalKey === fiber.memoizedProps.persistence.requestId,
    mismatchedFields, extraFields };
})();
