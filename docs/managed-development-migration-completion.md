# Managed development migration completion

## Later development changes

The independently postchecked development history now has 33 entries through 0032 V2. [The pinned 0029–0032 lineage](../supabase/migration-candidates/development-history-0029-0032.json) records the follow-up corrections and keeps the abandoned variants outside automatic discovery. The execution table below continues to document the original 0013–0028 window.

Recorded 2026-11-29 UTC. Target: the existing, dedicated ContratPro Supabase development project `gllsiklbvqpxzucvkehw`, database `postgres`, previously observed PostgreSQL 17.11. **MANAGED_DEVELOPMENT_MIGRATIONS_COMPLETED_OWNER_REPORTED.** All sixteen versions 0013–0028 were applied manually by the owner and independently postchecked by the owner. This report records that supplied evidence; the agent did not connect, execute SQL, inspect new remote results, or independently attest the remote database.

## Execution and independent postchecks

| Logical version | Executed package | Independent postcheck | History rows | Auth users | Storage buckets | Storage objects |
|---|---|---|---:|---:|---:|---:|
| 0013 | SQL Editor V1 | PASS | 14 | 2 | 0 | 0 |
| 0014 | SQL Editor V2 | PASS | 15 | 2 | 0 | 0 |
| 0015 | SQL Editor V3 | PASS | 16 | 2 | 0 | 0 |
| 0016 | SQL Editor V3 | PASS | 17 | 2 | 1 | 0 |
| 0017 | SQL Editor V3 | PASS | 18 | 2 | 1 | 0 |
| 0018 | SQL Editor V3 | PASS | 19 | 2 | 1 | 0 |
| 0019 | SQL Editor V3 | PASS | 20 | 2 | 1 | 0 |
| 0020 | SQL Editor V3 | PASS | 21 | 2 | 1 | 0 |
| 0021 | SQL Editor V3 | PASS | 22 | 2 | 1 | 0 |
| 0022 | SQL Editor V3 | PASS | 23 | 2 | 1 | 0 |
| 0023 | SQL Editor V3 | PASS | 24 | 2 | 1 | 0 |
| 0024 | SQL Editor V3 | PASS | 25 | 2 | 1 | 0 |
| 0025 | SQL Editor V3 | PASS | 26 | 2 | 1 | 0 |
| 0026 | SQL Editor V3 | PASS | 27 | 2 | 1 | 0 |
| 0027 | SQL Editor V3 | PASS | 28 | 2 | 1 | 0 |
| 0028 | SQL Editor V3 | PASS | 29 | 2 | 1 | 0 |

Final owner-supplied SQL Editor output:

```json
[{"status":"POSTCHECK_PASSED","logical_version":"0028","history_rows":29,"auth_user_count":2,"storage_bucket_count":1,"storage_object_count":0}]
```

This is the cumulative migration history through 0028, starting from the accepted thirteen-version 0000–0012 baseline. Storage count changed at 0016, consistent with the reviewed `contract-documents` bucket migration. Aggregate counts alone do not establish live upload/download policies, exact preserved Auth identities, every row's contents, or successful application journeys. The independent verifiers establish only their encoded checks; no broader assertion is inferred.

## Immutable artifact lineage

The actual execution lineage is mixed and must stay explicit: 0013 **V1**, 0014 **V2**, 0015–0028 **V3**. Do not relabel the first two as V3, reconstruct history, or replay any of the sixteen migrations. Logical 0014 is included in the V3 prepared package but its V3 derivative was **not** the executed artifact. Package preparation flags such as `sqlExecuted:false` describe the original agent-side build and remain immutable historical metadata; this closure does not rewrite them to manufacture execution receipts.

| Manifest | SHA-256 |
|---|---|
| SQL Editor V1 | `26205a0e862713ac289b9a67e1924c97cc9b46c140dd123a58ba31556dba7415` |
| SQL Editor V2 | `ba4b12e723b30eaa1e0b9e1a20e29f4b7872c629a7896c1d4da54f2fa3bce736` |
| SQL Editor V3 | `a5c21e1a603297bf10c96796d09dc29e3c87226916ca6cd95b99c8b38bc5b638` |

Retain `supabase/migration-candidates/managed-current-state-v1`, `sql-editor-development-v1`, `sql-editor-development-v2`, `sql-editor-development-v3`, their manifests, baseline, exact source and derivative hashes, reversible adaptation diffs, independent postchecks and tooling. Existing backups, encrypted/private captures, profiles, journals and synthetic native evidence remain untouched. Exact historical 0008 deployed bytes and 0009 source-variant identity remain **UNKNOWN**; accepted current-state semantic compatibility does not establish historical source identity.

## Incident reconciliation — closed for execution, attribution limited

- 0013 displayed missing `managed_memberships`, but the owner checked permanent state, confirmed commit and obtained its independent PASS. It was not replayed.
- 0014 V2 displayed missing `managed_preservation`, but the owner checked history and expected permanent objects, confirmed commit and obtained its independent PASS. It was not replayed.
- V3 reviewed all five temporary tables and the temporary authority function, adapted the exposed declarations and preserved security, preservation and atomic history checks. The owner reports uninterrupted success for 0015–0028.
- Optional Studio RLS augmentation after COMMIT remains a source-supported **plausible explanation**, not a proven cause for either actual request. Do not upgrade that hypothesis to a confirmed incident attribution.

The old checkpoint/retry commands are now historical. No checkpoint replay, new migration, 0029, manual history insertion or recovery investigation is required by this closure.

## What closes, and what stays open

**Closed:** the authorized managed **development migration execution** stage, sixteen of sixteen, with owner-reported independent postchecks. Existing `SYNTHETIC_NATIVE_ACCEPTANCE_PASSED` remains closed within its separately demonstrated synthetic scope; its native tests are not repeated.

**Open:** [Stage E real managed functional/security acceptance](stage-e-managed-acceptance-plan.md); actual Supabase Auth/JWT/RLS and Storage behaviour; registration/onboarding and existing-user continuity; all contract/document/signature/delivery/Sheets/billing/operational journeys; FR/AR/RTL, mobile, accessibility and authenticated dashboard acceptance. Migration postchecks do not prove these.

The owner superseded mandatory B2 native restore/managed recovery gates **for this dedicated development migration only**, accepting residual risk because no important business data was present. The old Stage D runner remains unbound/disabled; its blocked machinery is not enabled by this report. The separately authorized SQL Editor development execution stage is complete. Backup/restoration and supported managed Auth/Storage recovery qualification remain mandatory before production, unproven and deferred. No production, faithful-target restore acceptance or deployment approval is asserted.

Payment-provider implementation/activation, final pricing/catalog/limits and final legal documents remain deferred before commercial launch, not removed from the roadmap. Internal simple signatures remain the selected MVP method; external higher-assurance signature providers and Supabase Google sign-in remain optional deferred extensions. Google Sheets OAuth remains a required, separate integration acceptance path. All original P0–P12 scope and unresolved operational/security requirements remain tracked.

## Documentation-step verification

Only documentation and local documentation-integrity verification are changed in this step. Local hashes are checked against the pinned V1/V2/V3 manifests and sixteen selected execution artifacts/postchecks; this proves local artifact integrity, not remote byte identity or functional PASS. Actual local checks PASS: three pinned package manifests, sixteen selected artifact/source/postcheck bindings, sixteen owner-evidence rows and seven local links in the two new reports. Scoped `git diff --check` and new-report whitespace checks PASS. No completed native/migration/backup/provider tests are replayed. No environment file or credential, remote connection, SQL, new account, provider activation, process/service startup, Docker, deployment, commit or push is used.

Next: Stage E0 operator/runtime binding review, then separately authorized E1 real Auth and tenant acceptance. Use the [exact commands and authorization scope](stage-e-managed-acceptance-plan.md#next-action-and-exact-commands); no further migration investigation is on the critical path.
