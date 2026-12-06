# B2 V2 — exact DNS-only runtime compatibility

2026-11-29 UTC. **OFFLINE IMPLEMENTATION PASSED. Stage D BLOCKED.**
Only the B2 integrated execution path changes. Stage A/B1/V4 Review and
SYNTHETIC_NATIVE_ACCEPTANCE_PASSED remain closed. No live lifecycle is claimed.

The confirmed DNS preference is a Node runtime compatibility case: V1 rejects
every nonempty NODE_OPTIONS value. V2 allows only the exact ordinal string
`--dns-result-order=ipv4first`, in addition to absent/empty/Unicode-whitespace-only
values. No trimming, option parsing, token filtering, environment clearing or
Windows/User/Process environment modification occurs. PowerShell validates after
binary/package integrity and **before the first Node invocation**; Node validates
all dispatched actions and retains the native entrypoint check. Additional Node
arguments are rejected. Mixed options, preloads/imports/loaders, debugging,
instrumentation and previously rejected credential/TLS environments stay blocked.
Only the existing internally generated bootstrap credential remains permitted
within Initialize/PgCtlStart/Restore, followed by the existing cleanup/shutdown.

## Immutable bindings

| Artifact | SHA-256 |
|---|---|
| Original integrated V1 package, preserved | `16f2c9c9f4dfbbbf4ff46c80951a1b42abfee5dee8bc0abf6f895052c5cc74b7` |
| Original integrated V1 profile, preserved | `da773e82dd34c996ecd250857d5f6cb95c0d4e496e1571d31bd5484e6a66808d` |
| New integrated V2 package | `9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1` |
| New integrated V2 profile | `80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4` |

New six-file private profile directory under the existing protected capture root:
`b2-integrated-profile-v2-3eccae8d7d99478dbaf3a509392cb511`.
New future runtime binding (absent):
`b2-integrated-runtime-v2-d74adbe14cc74e8c88b9cee9e5da588a`.
Destination remains the originally reviewed fresh `ContratPro-B2-restore/pg17-54339`.

The V2 package pins V1 package bytes, its entire source/resource chain, all six
previous profile files and the seven role-metadata capture files. Existing archive,
quarantine and authenticated V4 inputs are revalidated locally, with no capture,
authentication replay or sensitive decryption. The new profile is deterministically
derived and compared against the hash-bound previous profile. Only root
`packageHash` and the two explicitly named provenance links
`previousIntegratedPackageSha256` / `previousIntegratedProfileSha256` may differ.
Role/grant data, preservation contracts, Auth/Storage expectations, provider and
privacy boundaries, approvals, resource/isolation requirements and Stage D are
identical. Compiled roles SQL, schemas SQL, TOC and source schema are byte-identical.
All sixteen managed candidates still match their manifest hashes.

## Files

All new package files are under `scripts/b2-integrated-restore-v2/`:

- `runtime-guard.mjs`, `runtime-guard.ps1`: matching pure runtime validators.
- `core.mjs`, `runner.mjs`, `session.ps1`: V2-only guard wiring, early PowerShell
  validation and previous-profile private ACL verification.
- `equivalence.mjs`, `evidence.mjs`: pinned predecessor and fail-closed semantic
  comparison; independent exclusive derived profile/receipt.
- `runtime.mjs`: existing lifecycle, with only the versioned self-integrity prefix
  updated. Owned-PID, shutdown, authorization and resource gates remain intact.
- `integrate.mjs`, `profile.mjs`, `native.mjs`, `guards.mjs`: byte-identical V1 copies.
- `bindings.json`, `package.json`, `build.mjs`, `README.md`: new fixed paths and
  immutable hash bindings, versioned preparation and scope documentation.
- `runtime-cases.json`, `runtime.test.mjs`, `runtime-tests.ps1`: targeted regression
  fixtures and PowerShell syntax checks.

Documentation: this report, new `b2-session-proprietaire-hors-ligne-v2.md`, and
current entries in `mvp-tracker.md` / `mvp-completion-plan.md`. The original runbook
is preserved. New local `.verification/b2-runtime-v2-*` helpers perform closure,
ACL/port, documentation generation and static runbook checks only.

## Actual verification

- **50/50 Node tests passed**, including 43 shared runtime cases, old D1/B2 DNS
  rejection, semantic drift negatives, unchanged native SQL/guards, dispatch wiring,
  no NODE_OPTIONS mutation, strict authorization/isolation/resources/freshness and
  repeated deterministic derivation from existing real evidence.
- **43/43 shared PowerShell cases passed**; all three new package PowerShell files
  parsed successfully. Synthetic environment entries only, never actual environment
  overrides; no loader or preload was executed.
- Actual new **Check** passed, followed by exactly one offline **Compile** into
  the new exclusive private profile directory. Six files, protected private ACLs,
  owner/SYSTEM-only access, no links; original private inputs remain hash-identical.
- Final local closure passed: deterministic derived profile/receipt integrity,
  semantic equivalence, four identical SQL/TOC/schema files, sixteen unchanged
  managed candidates, destination and runtime directory absent; no listener54339.
- Actual V2 **Preflight without any approval switches** passed runtime/integrity
  validation and correctly returned `ready=false`, `PREFLIGHT_ONLY_NO_STARTUP`.
  RAM2,675,843,072 bytes and disk29,460,594,688 bytes exceeded unchanged minimums;
  port available, destination absent.12 Windows non-loopback address records,
  nativeNetworkIsolated=false. These are transient host measurements.
- Remaining preflight blockers: native network isolation and all three explicit
  owner decisions. Approval booleans remained false. No PostgreSQL, SQL, restore,
  remote connection, migration, backup/capture replay, network change or policy
  change occurred. No native lifecycle acceptance was repeated.
- All 13 PowerShell blocks in the new owner guide passed static syntax parsing;
  fenced commands were not executed. Git whitespace checks are recorded with
  the final verification closure: all28 scoped source/documentation/helper files
  pass `git diff --no-index --check`; tracked documentation also passes
  `git diff --check`. The Git index was not modified.

## Next action

**GO for the new offline Check/Preflight; NO-GO for restoration now.** Save the
[complete V2 owner guide](b2-session-proprietaire-hors-ligne-v2.md) before any future
disconnect. In normal private PowerShell B, use the new exact package/profile
hashes for Check and Preflight, without approval switches. Nothing is cleared from
NODE_OPTIONS. Do not rerun Compile or an older failed package.

Privately review the new exact profile and make the three decisions personally.
Console A's existing GUID-bound isolation/reconnection procedure has new hashes
in the V2 guide; it remains **separately authorized future work**, along with a
single native Restore. No network plan, adapter operation or approval was created
or applied here. RAM/disk/port/isolation must be freshly satisfied at execution.
Future Restore token stays `B2-INTEGRATED-ARCHIVE-ONLY-LOGGING-NONE-54339`;
owned-stop token stays `B2-STOP-OWNED-54339`.

A limited native relational result still cannot prove full managed Supabase
recovery: unarchived provider/global objects, services and the logging fidelity
boundary remain outside that proof. Faithful upgrade acceptance, supported managed
recoverability and Stage D execution readiness/authorization remain separate.
UNKNOWN0008/0009 provenance, full MVP scope and deferred commercial/legal work are
preserved. No commit, push or deployment.
