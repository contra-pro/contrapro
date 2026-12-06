# Same-project controlled managed upgrade preparation

**2026-11-28 B1 closed / B2 tooling implemented:** [New pinned isolated restore package](b2-isolated-restore-package-v1.md) provides private authenticated sidecar/profile preparation and a single guarded native lifecycle/restore/acceptance entrypoint. B1's actual evidence verifies without replay. Native execution remains NO-GO pending authenticated private profile approval, supported dependencies, isolation/resource gates and separate authorization. No sensitive decryption/SQL/startup/restore occurred in implementation. Original candidates/evidence and Stage D block remain intact.

**2026-11-28 Stage A review:** owner V2 export succeeded. [Verified receipts/ciphertext hashes, compatibility/preservation findings, exact B1 command and minimum B2 requirements](same-project-stage-a-review-stage-b-plan.md). Archive 505,448 bytes; export review passes, GCM authentication/restoration remain unexecuted. Next is separately authorized local B1; Stage D stays blocked. No replay or remote work was performed during review.

**2026-11-28 path-fix update:** original v1 is preserved. Its Prepare guard failed on hidden AppData metadata inspection. [Confirmed diagnosis, separately pinned v2, test evidence and corrected Check/Prepare/conditional Backup commands](same-project-prepare-path-recovery-v2.md) supersede the v1 operator commands below for new attempts. Strategy, SQL, backup/recovery gates and Stage D block are unchanged. No backup or remote execution is authorized by this correction.

2026-11-27 UTC. **Offline preparation complete; no remote connection, SQL, backup, restoration, startup or migration executed.** Owner decision supersedes the separate hosted Supabase test-project proposal: that project is cancelled, not pending. Target remains dedicated development project `gllsiklbvqpxzucvkehw`; preserve both existing Auth users and every application row. The conditional observed-state baseline is owner-approved. Historical 0008 deployed bytes and 0009 variant remain **UNKNOWN**, without further historical search or invented identity.

**SYNTHETIC_NATIVE_ACCEPTANCE_PASSED** remains closed within its demonstrated contract. `faithfulUpgradeAccepted=false`; `managedMigrationAuthorized=false`. This task supplies tooling and gates, not execution permission. No UI/business implementation, feature activation or original candidate changed. Full MVP/A6/browser/dashboard/provider/infrastructure acceptance and deferred payment, pricing and final legal decisions remain intact.

## Evidence and immutable inputs

Reuse [D1 reconciliation](d1-migration-reconciliation-worksheet.md), [D2 consolidated evidence](d2-synthetic-closure-evidence.json), [completed F0–F5 review](faithful-readonly-recovery-review.json) and [sixteen-version semantic/managed matrix](faithful-managed-semantic-preparation-v1.md). Do not recollect those packages or replay native tests. D1 proves the recorded 0000–0012 history and observed catalogue, not historical source bytes. F0–F5 provide the complete accepted snapshot (42 routines, 305 expressions, 83 dependencies, 41 authority rows, 92 provider metadata rows). Native acceptance proves sixteen commits and the prepared synthetic obligations; it does not prove managed hooks, managed restoration, live providers or browser acceptance.

Managed candidate directory: `supabase/migration-candidates/managed-current-state-v1`.

- Manifest: `e2e067642a1635b6c6a26d09b5a90aef118536cfa714278b66b7df6defa8af7d`.
- Baseline: `de735e3d272d2640e443176ccd9b5a670599c2a9f4d16067f58e40643ba47703`.
- Git checkpoint supplied by owner: `13f2ac52623c39d65996d730ce16467ea97273ef` (context, not a claim that uncommitted preparation is committed).

The immutable v1 manifest/baseline still say OWNER_APPROVAL_PENDING. This new decision record supersedes that approval status externally; the historical bytes are deliberately retained. It does not turn the candidates' execution flags on. Current-state semantic compatibility, supported by verified guards and explicit owner acceptance, can replace unavailable source identity as the chosen baseline strategy. It cannot retroactively prove a 0008/0009 checksum or authorize history repair/replay.

## Five bounded stages

| Stage | Scope and required authorization | Result/gate |
|---|---|---|
| A | Separately authorize exact package, minimum missing checks and sensitive private backup; current Dashboard route/CA confirmation, privileged postgres acknowledgement, quiescence and independent passphrase custody | Encrypted custom archive, fresh compatibility and private aggregate preservation manifests. Export is not recovery proof. No DB mutations. |
| B | Separately authorize local archive authentication/listing; subsequently bind and authorize a disposable local restoration rehearsal and recovery-path review | GCM authentication/TOC alone is insufficient. Actual restoration comparisons and a supported same-project recovery path are mandatory. |
| C | Review A/B receipts, private provider definitions, maintenance window, baseline approval, residual risk and exact candidate/package pins | Produce a separately reviewed, time-bounded readiness binding. No readiness receipt exists now. |
| D | Separate exact-package managed migration authorization after C; fresh predecessor checks and still-quiescent project | Sixteen atomic migrations, immutable per-migration evidence; stop on any error/ambiguous commit. This v1 release deliberately blocks D. |
| E | Separate managed acceptance authorization, including any synthetic identities/rows/Storage bytes and later cleanup scope | Managed checks below; full browser/provider stages follow. Never report faithful acceptance from migration exit codes alone. |

There is no second hosted project. Direct same-project execution first exercises provider DDL hooks on the database being upgraded. Prefix commits survive a later failure; rollback of one transaction does not undo earlier migrations. Quiescence is an operational owner commitment, not a setting silently applied by these scripts. Close app/review sessions and scheduled workers/writers, prevent new sign-ins/invitations/uploads/Sheets/delivery work and external administrative DDL during the agreed window; do not change product flags, terminate unrelated sessions or disable provider guards. If the window is released between A/B/C/D, require a fresh bounded backup/preservation binding before D. Matching before/after snapshots detect drift but cannot enforce a global write freeze or exclude arbitrary intervening ABA writes.

## Minimum remaining compatibility checks, bundled into A

`compatibility.sql` uses READ ONLY, REPEATABLE READ, explicit ROLLBACK; 5s statement, 2s lock, 10s idle transaction, 60s client and 4 MiB combined output limits. It reuses the first candidate's exact 42 routine/effective EXECUTE, 305 expression/policy/owner, role/membership/grantor, 234 column, public default ACL and thirteen-version history guards. These are fresh drift assertions, not another broad evidence inventory. No migration/application RPC is invoked.

Only missing provider/baseline details are output, encrypted privately:

| Check | Required finding / action |
|---|---|
| `platform.admin_identities` | id uuid, state text. A mismatch stops; no implicit cast/adoption. |
| Supautils policy hook | Actual `supautils.policy_grants` permits postgres policy operations on storage.objects; retain effective supabase_privileged_role membership. Configuration presence is necessary, not proof that actual CREATE POLICY succeeds; E must test it. Never SET provider configuration or grant provider owner roles. |
| Storage controls | Only function definitions/owners/hashes for non-internal bucket/object trigger handlers (24 handler/64 KiB definition caps) plus provider relation ACL/owner/effective ownership metadata. Review allowed MIME evolution and provider housekeeping before C; never disable triggers or accept unexpected 0021 row deltas. |
| Execution authority | Existing postgres non-superuser attributes and relevant exact ADMIN/INHERIT/SET/grantor relationships/default ACLs; effective schema/table authority. No blanket grants or ADMIN cycles. |
| Drift and restore dependencies | Exact original history/prefix contracts, relevant roles and memberships, installed extension versions, scoped dependency count and unexpected-schema check. Unexpected dependencies require a specific scope review; do not silently widen the archive or query set. |
| Existing data/Auth/Storage | Full-visibility Auth count exactly two; Storage buckets/objects still 0/0. If either Storage count changes, stop before dump: metadata-only backup cannot recover bytes. |

`fingerprints.sql` adds only the sensitive backup's private aggregate comparison manifest: table names, counts and sorted SHA-256 multiset hashes (duplicates retained) for application, Auth, Storage and both history schemas; no row identifiers or records output. At most 128 relations, 5s per generated SELECT, 60s client/4 MiB. It uses safely quoted catalogue names and psql `\gexec` exclusively for generated SELECTs inside READ ONLY/ROLLBACK. Pre/post preservation manifests must match; expiry/background Auth changes are real drift, not silently ignored. A single `pg_dump` snapshot is internally consistent; the surrounding checks use independent snapshots under the attested window, without claiming one exported shared snapshot.

## Private backup and integrity procedure

Resources discovered read-only: existing `C:\Program Files\PostgreSQL\17\bin\pg_dump.exe` and `pg_restore.exe`, file versions 17.11. Both, existing psql/Node/CA and every DLL in that known bin directory are pinned. No installation or database directory was accessed. Paths and SHA-256 values are in `scripts/same-project-upgrade-v1/policy.json`.

The exact dump argument vector is generated by `backupArgs`:

```text
pg_dump.exe -w --format=custom --compress=6 --lock-wait-timeout=2000 --strict-names
  --schema=public --schema=identity --schema=tenancy --schema=app_private
  --schema=platform --schema=auth --schema=storage --schema=supabase_migrations
  --schema=migration_control --schema=extensions
```

This is the supervised argument vector, not a command to paste with unbound credentials. The child receives a minimal fixed environment: exact session-pooler host/port/database/login, verify-full with pinned currently confirmed CA, 5s connect/30s statement/2s lock/10s idle transaction limits, default_transaction_read_only=on and absent pass/service/client-key file bindings. No real env file, URI/password argument, service-role key, Vault export or role-password query. Unapproved inherited PG/credential/Node preload/debug/TLS settings stop execution; never clear enforced settings. The postgres login is privileged and is explicitly acknowledged, not labelled least privilege.

The archive includes application DDL/data, public RPCs, complete Auth users/identities/associated Auth records, Storage metadata, sequences, ACL/ownership and both journals. It intentionally contains sensitive Auth verifiers/session material; Stage A needs sensitive-export authorization beyond earlier metadata permission. `pg_dump` cannot capture global roles, so encrypted compatibility metadata separately preserves relevant non-password role attributes/memberships/grantors and the archive carries schema/object ACL/default ownership. No `pg_dumpall` provider-role/password dump. The selected schemas can have external dependencies; extension binaries/provider configuration and cross-schema dependencies must be resolved in the restoration profile, not assumed covered. [PostgreSQL dump semantics](https://www.postgresql.org/docs/17/app-pgdump.html).

The supervisor streams stdout directly into AES-256-GCM; no plaintext archive is written at A. Per-file random salt/nonce, authenticated versioned header, PBKDF2-HMAC-SHA256/600000 rounds, independently escrowed minimum-24-character passphrase. Keys/BSTRs are zeroed; JavaScript strings cannot be reliably erased. Database password/passphrase are masked, transient process memory/environment only, excluded from child argv/receipts/files. Do not use a transcribed/shared terminal or paste any secret into chat. A new private attempt directory has protected current-operator/SYSTEM-only ACLs, reparse-path rejection and exclusive-create evidence. No receipt is overwritten. At least 3 GiB free private capture disk is checked before either A or archive authentication. 1 GiB plaintext archive, 10min dump, 4 MiB diagnostics and 15min complete authorization window; child termination is recorded, no retries or automatic limit increases. Partial/failed artifacts are retained and never accepted.

Store an encrypted archive/receipt copy under owner-controlled off-machine custody, plus the exact package and passphrase escrow separately. Verify SHA-256 after copying; escrow access and off-machine location are not established in this task. Do not upload private results to Git/chat. Keep original D1/F/native evidence and retained stopped synthetic cluster untouched.

At B, `AuthenticateArchive` checks the bound A receipt/archive hash, authenticates the entire GCM envelope to an owner-only quarantine and only then runs pinned `pg_restore --list` with no database argument/connection environment. It requires expected schemas and Auth users/identities/history data entries. Quarantine plaintext is sensitive: never consume it after failed authentication; no automatic deletion is performed. TOC and authenticated hash prove archive integrity/scope only. No SQL is executed by this action. [PostgreSQL restore semantics](https://www.postgresql.org/docs/17/app-pgrestore.html).

Storage is currently observed empty. Only a fresh full-visibility 0/0 check permits a no-byte-export manifest. If objects/buckets appear, A stops; bind an explicitly authorized, least-privilege read-only Storage API/S3 byte export (including object paths/version/size/hash, metadata and private encrypted custody), verify every referenced object and rehearse byte re-upload/metadata restoration. No such route/credential binding exists now; no service-role key is requested and no incomplete backup is accepted.

## Minimum practical recoverability, without another hosted project

The smallest useful next restoration proof is a **new separately authorized disposable local PG17.11 destination**, loopback/TLS/SCRAM/private directory, proposed unused port 54339 (fresh check required), separate from retained D2 port54329 and every existing database. Budget at least 2 GiB available RAM/10 GiB disk; verify archive size/resource needs before authorization. Existing installed binaries are reusable read-only; data/services from any other application are excluded. No startup/provisioning/SQL is authorized by this preparation.

Before any restore, review the authenticated TOC/schema privately, pin an explicit destination identity and recovery profile, reproduce required role names/ownership/extension availability without role passwords, and exclude provider-owned migrations/configuration that a managed restore must not overwrite. Native PG alone cannot emulate Supautils or all Supabase extension/Auth/Storage services. If archive/provider DDL needs unsupported extensions, use a separately authorized compatible **local** Supabase environment or a reviewed adaptation preserving the source archive. A provider stub can establish limited relational/data restoration only; it cannot establish provider parity. Docker/install resources are not assumed available or authorized. Do not reuse/reset the retained synthetic cluster.

The actual proof must restore the archive into the bound disposable destination using a reviewed TOC and fail-on-error/transaction strategy, with no source target, --clean, --create, --no-owner, trigger disable or replication-role bypass. Compare restored table counts/multiset hashes against the private A manifest, both exact Auth IDs and canonical/application relationships without displaying them, associated Auth rows, history/journal, sequences, constraints/indexes/RLS/default ACLs/owners/memberships and zero Storage bytes. Run only required restoration tests, not completed D2 acceptance again. Record actual results, restore/tool/archive/profile hashes and destination isolation/shutdown. Failure leaves evidence and blocks C.

Then review how the tested restore maps back onto the **existing managed project**, including reserved/provider ownership and existing object conflicts, Auth account/session/key/config continuity and Storage service behavior. A local superuser restore does not prove the non-superuser managed recovery route. Review a provider-supported selective recovery/forward-repair strategy and its exact authority, order, downtime and validation requirements; do not invent a broad inverse migration or run a trial over the source. The two users may require an explicitly agreed reauthentication plan; dumping Auth tables alone does not capture signing keys, Dashboard Auth/provider settings or Storage bytes. Record settings/issuer/key references through approved control-plane procedures without exporting secrets here. [Supabase backup limits](https://supabase.com/docs/guides/platform/backups).

**Exact current recovery blocker:** no authenticated private backup, disposable restore/profile/results or supported same-project managed Auth/Storage recovery evidence exists. Free-plan Dashboard availability is not a proven backup/restore facility. Export alone cannot clear this gate. Alternatives are (1) bounded local restoration plus a verified provider-compatible same-project recovery procedure, or (2) an actually available provider-supported recovery facility with independently verified coverage/custody/restoration semantics. No new hosted project/paid facility is presumed. If neither can demonstrate adequate recovery, D remains NO-GO under the owner's selected constraints; report that gap rather than silently accepting it as residual risk.

## Controlled execution and failure recovery contract

The versioned package pins all sixteen managed candidates byte-for-byte. Its D supervisor is prepared but deliberately **not enabled**: `policy.readinessBindings=null`; both operator and Node refuse Execute before reading a password or connecting. A/B receipts or user-created boolean files cannot enable it. After A/B/C, a separately reviewed/re-pinned release must bind exact evidence/readiness/backup hashes, target/control-plane confirmation, fresh preservation/predecessor/maintenance evidence, time window and independent execution authorization. Custom GUCs in SQL are bindings, not independent project identity, TLS or authorization proof. verify-full authenticates the pooler hostname; exact project selection also depends on the owner-confirmed project-scoped session-pooler username/route, not just SQL database/user strings.

The prepared supervisor runs each immutable file in a distinct noninteractive psql process (`-X -w -v ON_ERROR_STOP=1`) to avoid retained pg_temp snapshot collisions. No shell/URI/interpolation/env loading. Each file freshly validates target/history/predecessor, required authority and current object owners, snapshots old memberships/default ACLs/data/Auth, obtains the migration transaction lock, applies one atomic BEGIN/COMMIT, restores exact grantors/INHERIT/SET/schema/default authority, verifies old-column SHA multisets/Auth cardinality (only documented 0021 PNG delta), then records the new version inside that same transaction. No old native/foundation journal repair. Candidate hashes, process/exit/termination and private stdout/stderr hashes get new exclusive per-version receipts. 3min client per migration, 30min batch, SQL's 30s statements/2s locks; no automatic retry or time extension.

Any transport error, timeout, unexpected diagnostic or lost COMMIT acknowledgement stops the batch. Do not infer rollback or history from phase labels. Preserve earlier successful commits and all receipts. Reconcile ambiguous outcome with separately authorized minimal read-only history/object/ownership/authority/preservation checks; a history row alone is not enough. A reviewed checkpoint must bind the exact committed prefix candidate hashes and all postconditions, explicitly resolve unknown commit status, and carry a new scoped authorization. `migrationPlan` returns only the remaining suffix and rejects holes, unknown versions, missing postconditions or unverified commits. No bootstrap/old migration/business-test replay. If a migration is committed and defective, prepare an explicit forward-only correction for separate authorization; never silently reapply or add 0029. If recovery is necessary, use only the reviewed recovery profile and new owner authorization—never restore destructively by default.

## Managed-specific acceptance after D

No item below has passed on the managed target. Reuse native proof where applicable, exercise only actual managed differences and missing paths. E needs an explicit synthetic test namespace/identities and mutation/cleanup authorization; preserve both original users/all old data. Do not impersonate them, activate providers, seed secrets or simulate success.

| Boundary | Minimum managed acceptance/evidence |
|---|---|
| Auth | Real supported Auth subject/issuer/canonical mapping and membership authorization under JWT claims; public unauthenticated denial; existing two users/associated records and agreed session/reauthentication behavior preserved. No password/token output. |
| Storage/Supautils | Actual private contract-documents creation, required MIME evolution/managed controls, intended policies including restrictive maintenance policy, synthetic upload/download/unauthorized/cross-tenant rejection; verify metadata and physical byte hash. No provider-owner grants or hook/trigger disabling. |
| Tenant/RLS | Two separately authorized synthetic agencies/users; member vs nonmember SELECT/mutation/EXECUTE, cross-tenant denials and role restoration, with provider roles and ordinary authenticated context. |
| Preservation/authority/history | Private A old-column multiset comparison including Auth/related records and histories; only reviewed schema/additive/PNG deltas, all sixteen exact version rows, no old journal changes, correct owners/default ACL/grantor edges and no retained temporary authority. |
| Contracts/documents | Actual managed agency/client/vehicle contract creation and lifecycle receipt/idempotency; configured document generation/metadata/object linkage/tenant denial. Renderer or provider unavailable stays explicitly blocked, not simulated. |
| Internal signatures | Agency-first order, consent, typed/drawn payload/hash rejection, immutable evidence, session/invitation expiry, idempotent finalization and finalized metadata/evidence hashes under actual permissions. Native scenarios remain passed but do not replace managed boundary validation. |
| Final integrity | Constraint/index validity, RLS/policy coverage and grants, dependencies/trigger state, history, Auth/data comparison, queue/outbox integrity and no unexpected orphan rows. Separate full browser/provider/infrastructure acceptance follows; payment/pricing/legal stay deferred. |

The sixteen-migration compatibility/transaction/authority matrix remains [the existing reviewed matrix](faithful-managed-semantic-preparation-v1.md#3-complete-cumulative-compatibility-matrix); this decision replaces its proposed separate hosted environment, not its technical gates or immutable artifacts. A provider DDL failure first discovered during D is still possible; mandatory backup/recovery and atomic suffix continuation mitigate rather than eliminate that risk.

## Operator commands and next authorization

Use a supported private PowerShell terminal subject to existing execution policy. No `-ExecutionPolicy Bypass`, global allowlist, shell escape or policy clearing. If lean-ctx or the installed policy refuses this invocation or its bounded duration, report the exact blocked command for supported scoped authorization; do not retry via a different interpreter. A backup can take up to 15min, so a 120s wrapper is insufficient—do not detach or bypass it. Earlier proven private operator invocation is the proposed route; permission/duration must be confirmed before A.

Release SHA-256 is recorded in [same-project release verification](same-project-upgrade-verification-v1.md). Use that exact pinned value, never a newly computed unreviewed replacement:

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$release = '6d1c3cb83ef4cb562f8b12af41763b5e52411b46b383615ef9c975d19f810e84'
# Local only; no password, private attempt, SQL or connection:
& .\scripts\same-project-upgrade-v1\operator.ps1 -Action Check -PackageSha256 $release
```

**Exact next owner action:** separately authorize Stage A for that release: sensitive Auth/application backup read, bounded READ ONLY compatibility/preservation checks, encrypted private export only, maximum 15min, no database mutations; confirm current same-project session-pooler route/CA, privileged postgres login, private non-transcribed terminal, quiescence and independent escrow/off-machine custody. Nothing is executed by this document. Once those bindings and supported execution are confirmed:

```powershell
& .\scripts\same-project-upgrade-v1\operator.ps1 -Action Prepare -PackageSha256 $release
# Copy ONLY the returned private path into this local variable (never a secret):
$capture = 'EXACT_PREPARED_PRIVATE_PATH'
& .\scripts\same-project-upgrade-v1\operator.ps1 -Action Backup -PackageSha256 $release `
  -CaptureDirectory $capture -ConfirmCurrentProjectCA -ConfirmSessionPoolerRoute -AcknowledgePostgresLogin `
  -ConfirmPrivateTerminal -ConfirmQuiescence -AuthorizeSensitiveAuthBackup `
  -ConfirmIndependentPassphraseEscrow
```

Confirmation token: **`SAME-PROJECT-BACKUP-V1:gllsiklbvqpxzucvkehw`**. The script asks for masked database password and an independently escrowed masked backup passphrase; do not put either in these commands. The script prints sanitized status/private path only.

After A receipt/private diagnostics review and separate authorization of B's local integrity/decryption step (sensitive plaintext quarantine):

```powershell
& .\scripts\same-project-upgrade-v1\operator.ps1 -Action AuthenticateArchive `
  -PackageSha256 $release -CaptureDirectory $capture -ConfirmPrivateTerminal
```

Confirmation token: **`SAME-PROJECT-ARCHIVE-INTEGRITY-V1`**. No DB password, connection or SQL. Success is `ARCHIVE_AUTHENTICATED_LISTED_RESTORE_NOT_PROVEN`. Actual restore commands and D/E commands are intentionally withheld: destination/recovery/readiness/test-identity bindings are not established. Do not substitute guessed ports/profiles or point restoration at the source.

**Verdict:** conditional GO for separately authorized A after the named operator/custody/window confirmations; NO-GO for managed execution or a faithful acceptance claim. Recovery proof is a mandatory gate, not an optional risk acknowledgement.
