# Same-project preparation v1: release verification

**2026-11-28:** this v1 hash/evidence record remains unchanged in scope. [Path recovery v2](same-project-prepare-path-recovery-v2.md) preserves every v1 pinned byte and corrects the confirmed hidden AppData Prepare defect in a separate release. Use its v2 commands for new attempts; no remote/backup/migration execution occurred during recovery.

2026-11-27 UTC. Offline verification only. No database/backup/restore command was executed. [Current strategy, operator procedure and gates](same-project-controlled-upgrade-v1.md).

## Pinned release

| Artifact | SHA-256 |
|---|---|
| `scripts/same-project-upgrade-v1/package.json` | `6d1c3cb83ef4cb562f8b12af41763b5e52411b46b383615ef9c975d19f810e84` |
| `policy.json` | `1ce408d48ff9fa22ce4679c326a833f5ea5c4e4866bcdf8858afd4c6b79528eb` |
| `compatibility.sql` | `a04751931614366833e53bef2d062e9384c636c5cd52e06ae1f2154e45386b76` |
| `fingerprints.sql` | `b927b7a7a52f3757bdd83c9529578f5be1a5aa4a8d42d1129a70d9935fdcc96f` |
| Existing managed manifest, unchanged | `e2e067642a1635b6c6a26d09b5a90aef118536cfa714278b66b7df6defa8af7d` |
| Existing observed-state baseline, unchanged | `de735e3d272d2640e443176ccd9b5a670599c2a9f4d16067f58e40643ba47703` |

The package manifest pins every new source/SQL/test/operator file, the reused D1 transport and all sixteen managed SQL files/baseline/manifest. `policy.json` pins trusted Node/psql/pg_dump/pg_restore/CA and installed DLLs. Existing pg_dump and pg_restore file versions both read 17.11; discovery only touched the known installation's binaries/resources. The native/managed/historical artifacts were not rewritten. The original conditional-approval flags are retained in immutable files and superseded by the new external owner decision record.

## Actual checks

- `node --test scripts/same-project-upgrade-v1/package.test.mjs scripts/managed-upgrade.test.mjs`: **20 passed, 0 failed**, 13 new tests plus 7 existing artifact-contract tests.
- New minimal compatibility SQL and fingerprint generator: PostgreSQL grammar/PLpgSQL parser pass; READ ONLY/ROLLBACK, bounded scope/time/output, no application RPC or row output. This is parsing, not SQL execution.
- All sixteen unchanged managed candidates parse. PLpgSQL 15/16 pass; the sole `r.starts_at` catalogue-dependent diagnostic is unchanged from the existing native-compiled source. No native acceptance repeated.
- Coverage: exact target/version/history, resource hashes, sensitive backup argument vector/scope, minimal credential child environment, rejection of inherited guards/DNS/preloads/debug/PG settings, AES-GCM roundtrip/wrong-key/header/body/tag/truncation rejection, byte bound, mocked child failure/timeout/termination, readonly/current-data drift gates, migration order/checkpoint/replay rejection, exact authority/default ACL restoration and preservation-before-history/commit, unbound D refusal before any transport, exclusive receipts and PowerShell safety.
- `verify-powershell.ps1`: **POWERSHELL_SYNTAX_PASS_NO_OPERATOR_EXECUTION**. Parser only, no operator dot-source.
- Actual `operator.ps1 -Action Check` with this exact release hash: **OFFLINE_BINDINGS_VERIFIED_NO_CONNECTION**, **BLOCKED_RECOVERABILITY_UNBOUND**. All pinned current local resource/artifact/CA validity checks passed. No private attempt/credential/connection was created.
- `git diff --check`: pass. New untracked package/document whitespace is checked separately by the final local verification helper; no application build/test rerun is needed for this tooling/documentation-only scope.

Streaming failure tests use in-memory mock children and synthetic bytes; they do not demonstrate a real dump, restoration, managed permissions, live process shutdown or provider behavior. No backup or private capture exists for this new package. D remains blocked in both PS and Node, before credential/connection, by an unbound readiness profile; no command-line flag or invented success receipt can enable it.

## Modified/prepared files in this batch

- New `scripts/same-project-upgrade-v1/`: README, build/core/crypto/runtime/runner modules, operator, parser-only PS verifier, compatibility/fingerprint SQL, policy, pinned package and targeted tests.
- New `docs/same-project-controlled-upgrade-v1.md` and this verification record.
- Updated `docs/d2-synthetic-closure-and-faithful-upgrade.md`, `docs/mvp-tracker.md`, `docs/mvp-completion-plan.md` with the superseding owner decision and exact remaining gates.

No .env file, credential source, UI, application business logic, existing database data, old migration/candidate/package/private evidence, installation or security policy was modified. No connection/SQL/export/restore/startup/provisioning/commit/push/deploy. SYNTHETIC_NATIVE_ACCEPTANCE_PASSED remains closed and unchanged; faithfulUpgradeAccepted=false; managedMigrationAuthorized=false.
