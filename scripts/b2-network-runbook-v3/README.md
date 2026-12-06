# B2 network runbook V3

This is a separate, offline-prepared network procedure, not a restore-package or
profile successor. The validated B2 integrated V2 bindings stay unchanged.
Stage D stays BLOCKED. Importing `recovery.ps1` has no side effects.

`recovery.ps1` is a dependency-injected recovery policy used by the real operator
and synthetic PowerShell tests. It validates exact original GUID + case-insensitive
ordinal Windows PnP InstanceId + exact description + physical/virtual identity.
Absent devices are pending, never restored. A replacement GUID, duplicate identity
or other mismatch stops actions. Physical recovery precedes virtual recovery.
Each enable is requested at most once in one invocation, after explicit owner
confirmation, fresh identity and deadline checks. Only read polling follows.

The shared recovery budget is120 seconds from the first inventory read,61 core
inventory reads maximum,2 seconds between pending observations. Identity rechecks
inside the actual enable callback are additional bounded-in-number OS reads, within
the same clock budget. The operator prompt counts toward the deadline. Slow OS
calls are not forcibly killed; after returning they cannot cause a late mutation.
Thus these are polling/action bounds, not a hard kill deadline for a hung driver.

`session.ps1` is a future operator entrypoint with Check, Plan, Inspect, Isolate
and Recover. During development only syntax is inspected: no live action is run.
V3 plans use a separate owner/SYSTEM-only private root, fresh unique directories,
exclusive evidence files, fixed manifest/package/profile/machine/SID bindings and
before-state hashes retained separately. Existing V2 plans are rejected, preserved
and never upgraded in place. Each manual recovery has a new private journal.

Recover checks the B2 server is absent/stopped before network changes and again
inside each enable callback. It requires a truthful never-started or verified
shutdown boundary. Plan-wide confirmation and a per-interface OUI are mandatory.
`-Confirm:$false` on the final enable only avoids a second unbounded prompt after
these confirmations and the last identity/deadline checks; no approval is automatic.
No retry is automatic. After timeout, ambiguity, partial failure or interruption,
Inspect is read-only; another recovery requires a separately authorized manual
decision, never an automatic scheduled loop or a driver/network reset.

The final result distinguishes administrative recovery from connectivity and
functional recovery, which are never asserted by the script. It rechecks all
targets in one final inventory. A successful limited restore still cannot prove
managed Supabase recovery; all existing B2 guards remain in the unchanged package.

Owner instructions: `docs/b2-session-proprietaire-hors-ligne-v3.md`.
Tests: `recovery.tests.ps1` and `node --test .../safety.test.mjs`.
No native network actions were validated or authorized during preparation.
