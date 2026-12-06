# B2 network runbook V3 — offline verification

2026-11-29 UTC. **IMPLEMENTATION PASSED OFFLINE; STAGE D BLOCKED.**

The owner confirms that the interrupted V2 session's seven original interfaces
are administratively restored,7/7 Conforme=True. Wi-Fi Direct#12 returned with
its original GUID and was explicitly re-enabled by the owner. This closes that
administrative incident; it does not establish every network function. No network
change was performed during this V3 preparation.

[New complete French owner runbook](b2-session-proprietaire-hors-ligne-v3.md)
replaces only the network procedure. The B2 integrated restore package remains V2
at `9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1`;
its profile remains
`80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4`.
There is no new restore package or profile, Compile, decryption or native run.

The independent network-only V3 manifest is
`14812df990b4223fa4c7b55270cad0e07f545ed13cb59d7ba85f088aeb33c85b`.
It pins new helper/test sources and the existing private-filesystem helper. Its
preservation inventory binds23 existing artifacts, including the original V2
incident plan/hash file, original V2 guide, archive/quarantine, B2 package/profile
and all16 managed candidates. Original package component hashes and prior
profile/metadata capture hashes were also verified. No old evidence is rewritten.

## Implemented behavior

- Separate V3 plan root and fresh exclusive private directories/files; immutable
  before-state and separately retained hash. Existing V2 plans are rejected,
  preserved and never upgraded in place. No V3 private plan was created here.
- Exact GUID + ordinal case-insensitive PnP InstanceId, exact description and
  physical/virtual attributes; no wildcard substitution or replacement GUID.
- Physical recovery precedes virtual recovery. An absent/non-present identity
  stays pending. Ambiguity/mismatch stops actions; missing is never recovered.
- Global120s/61-core-read limit,2s pending polling interval, recheck after slow
  reads/prompts, at most one Enable request per target/invocation. After an Enable,
  only reads wait for propagation. Windows calls already in progress are not
  forcibly terminated; no new activation is initiated after expiry.
- Plan-wide explicit confirmation and per-interface OUI, followed by fresh identity
  and deadline checks. Final Enable uses the exact CIM object and no second prompt;
  this avoids delaying action after the last checks, without automatic approval.
- Fresh exclusive journal for every manually authorized recovery. Partial failures
  and interruptions are retained, with no automatic retry. Reconnection requires
  verified B2 absence/shutdown, both before recovery and before each activation.
- Final all-target snapshot. Administrative recovery, owner-observed connectivity
  and functional recovery remain distinct; the latter two are never auto-passed.
- Offline A/B instructions include private review, all three unchanged owner
  decisions, RAM/disk guards, new plan, cutover, unchanged native preflight/lifecycle,
  shutdown, bounded recovery, power-loss/absence/identity/policy failure handling.

## Actual tests

**19/19 PowerShell synthetic scenarios passed** using the actual recovery policy
and injected inventory, action, confirmation, wait and clock callbacks. No real
adapter cmdlet runs in these tests. Cases cover delayed reappearance, permanent
absence, wrong PnP/same GUID, replacement GUID, duplicate identity, partial Enable
failure/no retry, explicit confirmation, already-restored observation, refusal,
missing PnP, Up/PnP-disabled inconsistency, expiry after read, stalled-clock cap,
final snapshot drift, initially-disabled rejection, invalid limits,7-target order,
Windows PnP casing/description checks and unknown/ambiguous PnP state.

**3/3 Node safety/integrity tests passed**: preserved artifacts and manifest,
side-effect-free policy/synthetic test separation, operational source guards and
absence of SQL/restore/environment/driver-reset operations. **All3 PowerShell
source files and all12 owner runbook blocks parse.** The fenced owner commands
were never executed. Actual new network **Check** passed and performed only local
code/binding checks, not Plan/Inspect/Isolate/Recover. Final scoped Git whitespace
and preservation checks pass; no index mutation, commit or push.

## Changed files and limits

Created `scripts/b2-network-runbook-v3/`:
`recovery.ps1`, `session.ps1`, `recovery.tests.ps1`, `safety.test.mjs`,
`build.mjs`, `manifest.json`, `README.md`.
Created this report and `docs/b2-session-proprietaire-hors-ligne-v3.md`.
Updated only current entries in `docs/mvp-tracker.md` and `docs/mvp-completion-plan.md`.
Local static/final checks: `.verification/b2-network-v3-runbook.ps1` and
`.verification/b2-network-v3-final.mjs`.

**GO for review of the V3 procedure; no execution authorization implied.** Actual
V3 isolation/recovery, driver timing, connectivity and network functions remain
unverified by these offline tests. A fresh network window and any native lifecycle
require their own authorization and freshly satisfied original B2 guards. Existing
profile approvals are not automatically supplied or altered. A compatible allowed
execution method must support the bounded session without policy bypass.

Stage A/B1/V4 and SYNTHETIC_NATIVE_ACCEPTANCE_PASSED remain closed. Supported
managed recovery and faithful upgrade acceptance remain separate and unproven;
Stage D remains BLOCKED. UNKNOWN0008/0009 provenance, original MVP scope and
deferred commercial/legal decisions are unchanged. No PostgreSQL startup, SQL,
Restore, Compile, migration, capture/backup replay, actual network/driver/service/
firewall/registry/Hyper-V/DNS/IP change or deployment occurred in this batch.
