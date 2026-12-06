# B1 closure and executable B2 isolated restore package v1

**2026-11-28 private Review failure:** original V1/evidence are preserved. Only its started marker exists; no precise error/stage was retained and no passphrase mistake is established. [Read-only diagnosis and separately pinned recovery V2](b2-private-review-failure-recovery-v2.md) supersedes Review execution below for the existing attempt. Recovery adds durable safe diagnostics and tested exact Unicode transport; native/managed gates remain unchanged. Do not retry V1 or replay A/B1.

2026-11-28 UTC. **Offline implementation complete. Native execution is NOT authorized or ready yet.** No new sensitive authentication/decryption, PostgreSQL initialization/startup, SQL, actual restoration, remote connection, Docker/installation, existing-evidence deletion, commit or push occurred. D1/D2/faithful/semantic/A/B1 execution was not repeated. SYNTHETIC_NATIVE_ACCEPTANCE_PASSED remains closed. All sixteen managed candidates and original packages/evidence are unchanged; Stage D stays blocked.

## B1 officially closed within its scope

The actual owner B1 receipt, starting marker, upstream V2 package/resource pins, A receipt lineage, archive/quarantine/TOC hashes, empty listing diagnostics and private ACLs verify. Listing PID3520 recorded exit0/terminationConfirmed=true and is absent. Quarantine is a regular private owner/SYSTEM-only file, 505,396 bytes. No archive authentication was rerun.

| Binding | Verified SHA-256 |
|---|---|
| Original V2 package | `36f3dcfc08e3f31ea1623e2ce05926deb8e14fd1727c2cc72b9f6de15c0de8ae` |
| A receipt | `807c48628ae701c7e921295e8e456e3de499d1b2534424becefbd0bad264f34e` |
| B1 receipt | `b7b4af2ce21711d789f4614a77db1c20e15ecc51c2c21a4d5d33421782b3ceb6` |
| Original encrypted archive, 505,448 bytes | `28d5daf7211f2ae7e1f6e03921188a7fc6e3635154771bec71869e72381897d3` |
| Authenticated quarantine, 505,396 bytes | `248b38e2d7e7bcb45f44cd490923507dff55c7f6145066c590209edd28a98c97` |
| Authenticated archive TOC | `d7c26c3a5b2d226e57af15320ee96972766b8b45a56ffcbe29daedc95e931286` |

Actual TOC has **771 entries**, ten selected schemas: app_private, auth, extensions, identity, migration_control, platform, public, storage, supabase_migrations, tenancy. There are no EXTENSION entries; this does **not** prove absence of extension dependencies. Column DEFAULT entries are explicitly supported by the new parser, separately from DEFAULT ACL. Only catalogue metadata was inspected; no private routine definition or Auth row was disclosed.

The pinned B1 action authenticated the archive, then ran pg_restore --list without a database argument or connection environment. Its verified code path/receipt supports offline listing with no SQL/source writes by that tool, not an independent audit of all source-project activity. B1 result remains **ARCHIVE_AUTHENTICATED_LISTED_RESTORE_NOT_PROVEN**. Neither restore nor managed recoverability is claimed.

## New immutable implementation

Directory: `scripts/b2-isolated-restore-v1`.

Package SHA-256: **`4dedcf6e2fae9f9ef8e4781ac8051cfee4a41f55686392966c6388f938e2e2b3`**.

Single PowerShell entrypoint: `session.ps1`, with Check, Review, Restore, Status and Stop actions. Exact immutable bindings are in bindings.json. The new manifest pins upstream V2/original sources and candidate artifacts, B1 binding constants, new sources/tests, actual installed parser/pg dependencies and native resource files. No installation or shared-installation modification was performed.

| Component | Implemented behavior |
|---|---|
| core.mjs | Package/upstream/resource/private-file verification; target constants; bounded exclusive command supervisor; strict metadata parser; no-retry markers before process launch; private receipts/hashes. |
| review.mjs | Local masked-passphrase sidecar GCM authentication and original receipt binding; private source schema/sequence/journal extraction with pg_restore in file-output mode, without DB connection; immutable profile/TOC/result. |
| profile.mjs | Private dependency/role/language/I/O checks, exact journal/sequence/preservation contracts, explicit schema-bootstrap mapping, SQL AST comparison and source-grantor ordering. Unknown attributes/dependencies block initialization. |
| restore.mjs | Fixed local TLS/SCRAM native controller, transactionally scoped role/schema bootstrap, single-transaction full archive restore, counts/hashes/history/sequence/permission/schema checks, deadline/network/disk monitor and private failure evidence. |
| session.ps1 | Hidden-aware link/ACL/path validation; resource/runtime confirmation before secret prompts or directory creation; new destination only; local CA/certificate and fresh credentials; startup ownership/listener checks; PID/start-time/executable/data-path matched shutdown in finally; child termination and final receipt. |

Upstream V2 is not modified and its AuthenticateArchive must not be rerun. No mutation action is the default. There is no arbitrary host/port/database/SQL/URI option, migration loop, provider activation, .env loading, blanket ADMIN workaround, --no-owner, --clean, trigger disable or replication-role bypass.

## Remaining private sidecar step — executable, not run here

After separate owner authorization, **Review**:

1. Refuses inherited provider/PG/runtime controls before asking for a secret. Uses the existing backup passphrase only through a masked private PowerShell prompt/BSTR/transient environment; no source database password or service-role key.
2. Creates a NEW protected `capture/b2-review-v1` directory, never reusing/overwriting an old attempt. Authenticates before.enc, after.enc, preservation-before.enc, preservation-after.enc and dump-diagnostic.enc; verifies exact original stdout/stderr hashes, successful process receipts and equality. It does not reauthenticate the already-accepted database archive.
3. Stores authenticated compatibility/preservation manifests privately. Storage handler definitions/hashes/owners, role attributes/memberships/grantors, extension names/versions/schemas and provider owner/ACL details stay inside the capture boundary. No definitions/records are printed.
4. Extracts bounded schema-only SQL, sequence SET entries and **only migration_control.journal** data from the authenticated quarantine with pg_restore, without --dbname. It verifies the original journal row (0000_roles.sql, ordinal0, runner1, checksum `21151a1df3618242132084c03f86916280e6c1503e3303b60c87a411beb098b7`). No Auth data is exported into query files.
5. Supplements role attributes/edges from the existing accepted F4 baseline, whose exact properties were reasserted by Stage A. No D1 recollection or guessed role defaults. Missing ACL grantee/owner/role facts, unknown language/I/O mechanism, unsupported extension reference/version/schema or impossible grantor chain become explicit profile blockers.
6. Produces private profile/schema/preservation files, a restore TOC, immutable review receipt and profile SHA-256. Storage semantic approval remains an **explicit private operator review** of those files, not a claim that regex checks understand every routine. Do not paste them into chat.

Native dependency mapping currently permits required installed pgcrypto/uuid-ossp versions in extensions only; unsupported mappings fail closed rather than installing modules or stubbing provider behavior. The profile records that ownership of unarchived extension objects is unproven. It retains all source archive objects. Schema CREATE TOC entries alone are replaced by explicit identical name/owner bootstrap; ACL/comment/data/constraint/index/trigger/policy entries are retained. This replacement is necessary for default public and extension prerequisites and is disclosed in the private profile/receipt. Extra or missing catalogue statements later fail comparison.

**Current profile verdict: AUTHENTICATION/PRIVATE REVIEW PENDING, NOT APPROVED.** No actual sidecar was decrypted in this batch, so no complete compatible-profile claim is made. Role attributes for every newly discovered grantee and exact extension dependencies cannot be inferred from TOC labels. Review identifies exact blockers before native execution; do not create placeholder roles or remove objects to pass it. A genuine missing catalogue fact requires a separately scoped evidence request, never a broad recollection or silent assumption.

## Fixed native destination and lifecycle

Fresh root: `C:\Users\lenovo\AppData\Local\ContratPro-B2-restore\pg17-54339`; data is its data child. Refuse an existing root, junction/symlink ancestor, unsafe ACL, occupied port or adoption. No retained D2 directory or other application database is accessed. Only the verified bin/lib/share resources at `C:\Program Files\PostgreSQL\17-EtsyHunter-Test` are read.

Networking: IPv4 **127.0.0.1:54339** only, fresh private CA/leaf with localhost/IP SAN, verify-full clients, TLS1.2 minimum and SCRAM. No global certificate trust installation. HBA permits only the native bootstrap/controller accounts on loopback and rejects other IPv4/IPv6 connections. Source-role LOGIN attributes are retained without source role passwords; restored privileged roles cannot authenticate through HBA.

**Native outbound isolation prerequisite:** this package requires all non-loopback interfaces down in a separately approved isolated execution window/environment. It checks OS interfaces before initialization and monitors every second during bounded CLI operations. It does not disable adapters, add firewall rules or change policies. Loopback listening/Node socket guards alone do not isolate native PostgreSQL. Current machine Check reports nativeNetworkIsolated=false, so Restore presently refuses. This is a conservative operational check/monitor, not an atomic OS firewall guarantee if an external actor re-enables networking; retain the isolated window and privately review restore-time SQL/dependencies.

Initialization uses a **new local postgres bootstrap**, not an existing database/login/credential. This preserves native pg_monitor grantor provenance. A fixed local TLS protocol connection creates a private controller; the source postgres role then receives its observed NOSUPERUSER/other attributes and PASSWORD NULL **before archive data import**. Standard builtin membership edges are verified, not replayed through temporary ADMIN cycles. Other grants require the captured valid SUPERUSER/ADMIN chain and exact grantor. No source role is elevated as a workaround.

The generated native credential exists in memory and one exclusive owner-only initdb password file, removed immediately after the bounded initializer. That is disposal of a newly generated one-use credential, not deletion of original evidence. It never contains a source password. Native private key/data/configuration, logs, source archive and all receipts remain for separate cleanup approval. JavaScript/PowerShell strings cannot be reliably zeroed; BSTR/cryptographic key lifetimes are bounded and the operator terminal must remain private/non-transcribed.

Roles bootstrap is one transaction, database creation is necessarily separate, schema/extension bootstrap is one transaction, then `pg_restore --exit-on-error --single-transaction --use-list ... --dbname contratpro_b2_restore` is atomic. Bootstrap commits may remain after a restore failure; do not pretend archive rollback undoes them. Stop, retain all evidence and require a reviewed recovery package rather than retry/reset/delete.

Fresh available-RAM/disk/port checks precede initialization. Configuration: shared_buffers128MiB, work_mem4MiB, maintenance_work_mem64MiB, max_connections8, worker/parallel limits2, temp_file_limit64MiB per session, WAL128/32MiB target/minimum. Statements30s, locks2s, idle transactions10s; initdb client60s, pg_ctl startup/shutdown30s, restore10min, driver20min, per-command output4MiB, monitored session disk2GiB. Disk/memory settings are operational bounds/checks, not OS quotas; lifecycle includes bounded init/start/stop and verification overhead beyond the driver window.

## Restoration acceptance implemented

No acceptance below has run natively. The future driver:

- Asserts local CA/TLS/version170011/role/database/IP/port and destination owner before SQL; checks exact state/config/HBA/CA hashes and owned listener/PID. No source route is an execution parameter.
- Matches **every authenticated table count and sorted SHA-256 multiset**, preserving duplicates and full Auth users/identities/related data without displaying records. Mandatory manifests include auth.users=2, auth.identities, buckets=0, objects=0, history=13 and journal=1. Uses UTC formatting; a mismatch stops, not an automatic conversion to obtain a pass.
- Verifies the thirteen original versions and exact foundation checksum/ordinal/runner again. Does not apply 0013–0028 or repair history.
- Verifies all archived sequence last_value/is_called states without nextval/setval during acceptance. Those expected states are archive snapshot evidence, not a new source observation.
- Compares captured role attributes and memberships including grantors/ADMIN/INHERIT/SET. Verifies the accepted 42 routine owners/definition hashes and effective authenticated/anon/service_role EXECUTE flags.
- Compares normalized **complete schema SQL AST statement multisets** against the archive profile, retaining duplicate statements and ignoring only dump locations/comments plus explicitly declared unarchived standard-extension bootstrap statements. Constraints/indexes/triggers/RLS/default ACLs/grants/owners/functions/types remain in the contract; unexpected differences fail. This is catalogue/permission restoration proof, not a replay of business/provider/tenant scenarios.
- Records private result/failure/command evidence and resource/disk monitoring. PS finally stops only the exact owned server and verifies recorded child PIDs, listener and pidfile termination. Consolidated success is emitted only after result and shutdown receipts both verify.

Possible success: **LIMITED_NATIVE_RELATIONAL_RESTORE_PASSED**, with managedRecoveryProven=false, faithfulUpgradeAccepted=false and Stage D blocked. Native UTF8/C locale does not reproduce managed en_US.UTF-8 collation; collation-sensitive application/provider behavior remains outside this proof. Standard extensions and extra local controller are explicit fixture boundaries. No real Auth login/JWT/service-key/Storage API or managed Supautils behavior is simulated as successful.

## Resources and current blockers

At `2026-11-28T00:48:35.609Z`: **2,757,185,536 bytes available RAM (2.57GiB)**, **33,072,902,144 bytes free disk (30.80GiB)**, four logical CPUs, zero listeners on54339. Resource files still report17.11 and match old resource pins plus newly pinned native DLLs; no native program was run. These are observations, not reservations. Recheck minimum **2GiB available RAM/10GiB disk/free54339** at execution. Expected small rehearsal use is approximately0.5–1GiB RAM and0.1–0.5GiB initial disk, subject to real measurements; compressed archive size does not establish restored size. No new hosted project, Docker or installation is necessary for the conditional native path.

Current execution blockers are consolidated:

1. Five sidecars are not yet authenticated and the actual private profile/Storage semantics are not reviewed. Review action is ready for separate authorization; no secret must be sent to Codex.
2. Profile-specific role/dependency/version/grantor blockers, if any, cannot be waived. Native resources lack Supautils/pg_graphql/pg_net/supabase_vault controls; only actual required references decide a block. Missing facts are not silently fabricated.
3. An approved offline native execution window is not established; current network gate is false.
4. The exact generated profile SHA/private semantic approval, fresh resource gates and separate native initialization/SQL/restore authorization are required. Existing path must remain absent.

Thus **GO for separately authorized Review only; NO-GO for Restore now**. If Review has zero blockers, the owner approves the exact profile/boundaries and isolation/resource gates pass, the prepared single Restore action can perform the rehearsal without another implementation batch. Unsupported dependencies require a specific compatible-local-environment decision, not removing objects or opening another hosted project.

## Remaining same-project managed recovery requirements

Native bootstrap has full control only over its fresh local cluster. The managed postgres principal is non-superuser; Auth/Storage ownership and reserved roles belong to provider control. Local creation of provider role names is not permission to create/alter/grant them on Supabase. Actual Supautils settings and managed policy/trigger behavior need managed acceptance under their real authority.

Before Stage D, bind a **supported, reviewed same-project recovery mechanism**: verified provider recovery facility if actually available, or explicitly supported selective recovery/forward repair with exact required permissions, provider exclusions, object/data order and validation. No such complete managed recovery procedure has been demonstrated. Free-plan/manual export is not itself evidence of recoverability. Do not restore this full bootstrap archive over the source or use role-bootstrap SQL there.

Primary migration-failure containment remains stop → separately authorized minimal read-only committed-checkpoint reconciliation → reviewed forward-only correction/remaining suffix, preserving earlier commits and both users. It is not disaster recovery, an inverse migration or permission to reset. If data restore is necessary, its separately reviewed managed profile must respect actual Auth/Storage owners, reserved schemas/migration journals, constraints/triggers/RLS and user relationships. Restore ordering/authority and actual recovery validation must be established before use, not invented here.

Logical database backup does not prove signing-key/Auth Dashboard/provider configuration/session continuity or Storage byte recovery. Existing account/identity preservation needs appropriate managed Auth validation/reauthentication decisions; no keys or passwords are requested here. Storage byte absence applies to the captured0/0 snapshot only. Independent encrypted custody/escrow remains operator-attested until verified without exposing secrets. Fresh backup/current-state/quiescence/readiness are required if writes resume before a future migration window, but **no A/B1 replay is requested in this batch**. Native C collation/extension/provider differences remain explicit; UNKNOWN0008/0009 provenance is not changed.

## Exact owner commands and authorization tokens

Use an approved private PowerShell process under existing lean-ctx/Windows policy. Do not use ExecutionPolicy Bypass, unrestricted Start-Process, an alternate shell to evade rejection or clear enforced environment protections. Long native execution needs the supported private operator route; do not wrap it in a known120s-limited launcher or detach it as a workaround.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$package = '4dedcf6e2fae9f9ef8e4781ac8051cfee4a41f55686392966c6388f938e2e2b3'
& .\scripts\b2-isolated-restore-v1\session.ps1 -Action Check -PackageSha256 $package
```

After **separate local sidecar/private-schema review authorization**:

```powershell
& .\scripts\b2-isolated-restore-v1\session.ps1 -Action Review `
  -PackageSha256 $package -ConfirmPrivateTerminal
```

Token: **`B2-AUTHENTICATED-SIDECARS-LOCAL-ONLY`**. The existing passphrase is entered only at the masked local prompt. Review never starts a server or runs SQL. It prints sanitized blockers/profile hash/private path only. Inspect protected profile/source schema/Storage semantics privately; never upload them to chat.

Only after zero blockers, an approved isolated window, exact profile review and **separate native rehearsal authorization**:

```powershell
$profile = 'EXACT_PROFILE_SHA256_RETURNED_BY_SUCCESSFUL_REVIEW'
& .\scripts\b2-isolated-restore-v1\session.ps1 -Action Restore `
  -PackageSha256 $package -ReviewedProfileSha256 $profile `
  -ConfirmPrivateTerminal -ConfirmPrivateSemanticReview -AcceptLimitedRelationalProof
```

Token: **`B2-RESTORE-LOCAL-ONLY-54339`**. This action includes fresh local credential generation/one-use credential disposal, initdb, local server startup, local SQL/restore/acceptance and owned shutdown. It is not currently authorized. No source DB credential is used or requested. A failed phase stops without retry or cleanup.

Status/shutdown for a later existing owned rehearsal:

```powershell
& .\scripts\b2-isolated-restore-v1\session.ps1 -Action Status -PackageSha256 $package
& .\scripts\b2-isolated-restore-v1\session.ps1 -Action Stop -PackageSha256 $package
```

Stop token: **`B2-STOP-OWNED-54339`**. No arbitrary PID/path/port input and no kill fallback. Keep every source/archive/native receipt and new cluster until separate cleanup approval.

## Offline verification results

**16 tests pass**, PowerShell parser passes, original pins/resources/candidate hashes and changed-file whitespace verify. Tests cover actual guarded-baseline role graph SQL generation, column DEFAULT/DEFAULT ACL parsing, synthetic GCM wrong-key/tamper/hash rejection, private manifest/journal contracts, loopback/TLS/owner/route/runtime guards, unsupported role/provider dependency blocks, full schema AST drift/duplicate detection, grantor/no-cycle constraints, exclusive failure evidence/no replay, and mocked protocol controller identity/close behavior. No private sidecar decryption, SQL or real native lifecycle is implied by these tests. Native startup/shutdown handling additionally has static contract coverage; actual native acceptance remains unrun.

New source files: bindings/core/profile/review/restore/runner/build, session.ps1, parser verifier, README, tests and package manifest. Updated current same-project report, B1/B2 plan, MVP tracker and completion plan. No application UI/business logic, feature/provider activation, historical SQL or managed candidate edit. Full MVP/A6/browser/provider/infrastructure scope and deferred payment/pricing/final legal decisions remain intact.
