# Faithful upgrade: bounded missing-evidence package v1

**Current execution status — 2026-11-27:** all six queries executed successfully and the complete original snapshot is reusable. The apparent failure was post-capture JSON line framing, recovered locally by separate package `8c69f2f3f740fe5dcd5997988dc302af4dc80383ee77f10717a6a37a1bce2877`. [Exact diagnosis, query counts, receipt/rollback/termination evidence, local-only command and next step](faithful-readonly-capture-recovery-v2.md). No remote retry or old capture command should be run for this defect. The PREPARED/NOT EXECUTED labels and commands below describe the original preparation stage, not current collection status. Local semantic compatibility review remains pending; UNKNOWN provenance and no-managed-authority boundaries remain intact.

2026-11-27 UTC. **PREPARED OFFLINE, NOT EXECUTED.** D1 collection, historical discovery and D2 synthetic acceptance are complete and were not repeated. No remote connection, SQL execution, PostgreSQL startup, backup, restoration, cleanup or migration occurred. Native SYNTHETIC_NATIVE_ACCEPTANCE_PASSED remains closed; faithfulUpgradeAccepted=false and managedMigrationAuthorized=false.

## Evidence reused and genuine gaps

Reuse [D1 final review](d1-final-evidence-review.md), [0000–0028 reconciliation worksheet](d1-migration-reconciliation-worksheet.md), [native closure evidence](d2-synthetic-closure-evidence.json), [closure/faithful strategy](d2-synthetic-closure-and-faithful-upgrade.md), current tracker and completion plan. D1 already established project/use/route bindings, PostgreSQL 17.11, recorded prefix 0000–0012, object/column inventories, routine identity/hash/security metadata, policy/constraint/trigger hashes, ACL subsets, two Auth users, and no Storage buckets/objects. None of those broad inventories/counts is recollected here.

Missing evidence materially affecting the suffix: actual routine bodies and full constraint/policy/trigger/default/index expressions; dependency-linked owners; effective/transitive role capabilities rather than only direct edges; actual provider table/schema DDL authority and event-trigger behavior. D1's procedure/signature set is frozen: 42 routines (39 application routines plus auth.uid/role/jwt), selected from the accepted private Q4 CSV. Its raw SHA and every existing definition SHA are embedded in the new manifest. Public function definitions are schema code, not application records. No Auth/customer/Storage-content rows, migration statement contents, passwords, tokens, Vault data or pg_authid are queried.

**0008/0009 historical identity stays UNKNOWN.** D1 recorded their versions and object families, not deployed bytes. No source variant is selected, no new artifact search performed and no history repaired. The owner may approve an observed-current-state starting contract after this capture/local review and isolated semantic reproduction. That establishes prospective compatibility, never retrospective source identity. If relevant definitions drift from D1, this runner stops for review rather than silently accepting new code. No automatic recapture or pagination occurs.

## Exact query inventory

Files: [scripts/faithful-evidence-v1](../scripts/faithful-evidence-v1/manifest.json). F0–F5 are reviewed SELECT bodies; capture.sql is the only executable batch. Bodies are enclosed by one REPEATABLE READ READ ONLY transaction, strict session guard and final ROLLBACK. No application RPC, SET ROLE, temp object, DML or schema change is invoked. The DO block only asserts fixed target/session settings and raises on mismatch.

| Query | Missing purpose / exact scope | Output and permissions |
| --- | --- | --- |
| F0-binding | Fresh session binding and exact expected thirteen prefix versions | One metadata row: postgres database/session/effective role, 170011, read-only/isolation, version array. This minimal live prerequisite is time-sensitive, not a repeat D1 audit. SELECT on history needed |
| F1-definitions | Only the 42 D1 signature-bound routines | Definition, owner, kind/definer, search_path/row_security, SHA and effective EXECUTE for authenticated/anon/service_role. Compare every SHA to D1, require all 42. Ordinary catalog visibility; no function execution |
| F2-expressions | Missing full expressions on application schemas identity/tenancy/app_private/platform; public ContratPro relations if any; only auth.users/storage.objects/storage.buckets for providers | Current relation owner, constraint validation, noninternal trigger bodies/enabled state, policy USING/WITH CHECK/command/permissiveness/role OIDs, defaults and indexes. Reuse D1 column metadata, do not query table rows |
| F3-dependencies | pg_depend for F1 routines and the bounded F2 relations | Object/dependency descriptions and dependency type only. PostgreSQL does not fully track dynamic SQL or all procedural references: inspect captured bodies locally; any genuinely uncovered external dependency remains named and blocked |
| F4-effective-authority | postgres, anon/authenticated/authenticator/service_role, ContratPro roles and relevant schema-owner roles, with recursive membership ancestors | Safe role attributes, effective USAGE/SET, membership grantor and ADMIN/INHERIT/SET. No password/verifier column. No role change or SET ROLE probe |
| F5-provider-capabilities | Auth user / Storage bucket-object column shapes and owners/ACL/RLS, actual postgres INSERT/UPDATE/TRIGGER/owner inheritance; relevant schema CREATE/USAGE/default ACLs and database event triggers | Catalog metadata only; full event-trigger function definition with same withholding limits. Database event triggers may affect any suffix DDL, so their bodies are relevant. Provider API configuration authority cannot be proven solely by SQL privileges |

SELECT/catalogue access under the already established postgres route is used; it is **not least privilege**. No new role/grant or service-role key is requested. A different existing catalogue-reader login would require a separately pinned identity/privilege binding, not passing a new username into this fixed package. Fresh target/CA/route confirmations do not assume a shared pooler endpoint alone proves project identity.

Definitions are capped at 65,536 bytes and likely embedded credential patterns/credential URLs/private keys are withheld **server-side**. NULL/withheld definitions make capture incomplete. This is a conservative filter, not proof that arbitrary SQL source cannot contain a secret. The operator must not approve credential-bearing schema code for this packet; if suspected, stop for a sanitized definition/fingerprint-only revision. Raw code remains private; no raw output/error/connection string is printed to chat or public reports. Field names such as password/token in provider column metadata are names, not values. The packet does not read Vault contents or Auth row values.

## Bounds, transport and private capture

One psql process/snapshot; fixed session pooler aws-0-eu-west-1.pooler.supabase.com:5432, database postgres, qualified login postgres.gllsiklbvqpxzucvkehw. Driver imports only the proven D1 boundedRead/runtimeConflict transport, and pins its complete source. It does not repurpose the old query runner or change its allowlist.

- TLS verify-full with existing current-confirmed C:\Users\lenovo\Downloads\prod-ca-2021.crt, raw SHA `700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7`, certificate CA/validity checks. Client-to-pooler TLS is distinct from backend pg_stat_ssl.
- Pinned node.exe and psql.exe are the same absolute D1 binaries/hashes. No install or fallback path. psql -X -w -q -t -A, ON_ERROR_STOP=1, no startup files, pager or password prompt.
- statement 5 seconds; lock 2 seconds; idle transaction 10 seconds; connection 5 seconds; whole client 60 seconds plus bounded 2-second termination confirmation; combined stdout/stderr 4 MiB; operator window 10 minutes.
- At most 2,001 rows serialized per query; totals above 2,000 or count/coverage mismatches stop review. Byte cap still protects aggregate/large-code results. No silent truncation is accepted.
- PGPASSWORD is supplied only through the operator's masked prompt/process memory, absent from arguments/files/receipts. The transient variable introduced by this wrapper is removed in finally. Existing PG/Node debug/preload/TLS/secret controls are refused, never cleared or overridden. Whitespace-only NODE_OPTIONS is allowed; nonempty enforced options stop execution.
- Child environment is explicit; unused PG password/service/client-cert paths disable automatic discovery. No .env/.pgpass/provider credentials are loaded. No transcript/debug/shared-terminal capture is permitted by operator confirmation.
- New private root: C:\Users\lenovo\AppData\Local\ContratPro-Faithful-evidence\capture-<UTC>-<GUID>. Protected ACL: current user + SYSTEM FullControl only. Reject reparse points/path escape; existing attempts/authorization/receipt refuse reuse. No D1/D2 private directory is overwritten or cleaned.
- Private artifacts: authorization.json, exact capture.sql, capture.jsonl, stderr.private, receipt.json and review.json. Receipt includes package/query/output hashes, byte count, PID, exit status/signal and termination confirmation; review.json appears only after complete semantic packet validation. A CAPTURED transport receipt is not itself a compatibility verdict. Error, timeout, blocked output or drift stops without retry.

## Pins and operator commands

Package SHA-256 (package.json, covering manifest/query/runner/operator and D1 transport source):

`84f04d2820bcadebacc42f4c325bc2945467c1a2b7dd28b02cd1fdbb9a838702`

Query manifest SHA-256:

`170f1ea3d0497e9c9334e6220e8c25ff4c2df62b549800c597c42bc2a388252c`

Prepared exact commands, **not executed here**. Use the existing policy-permitted private PowerShell process; do not add ExecutionPolicy Bypass or modify lean-ctx if rejected.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$FaithfulSha = '84f04d2820bcadebacc42f4c325bc2945467c1a2b7dd28b02cd1fdbb9a838702'
& '.\scripts\faithful-evidence-v1\operator.ps1' -PrepareOnly -PackageSha256 $FaithfulSha
```

PrepareOnly creates the protected output directory and checks local bindings; it does not prompt for a password or connect. After **separate exact-package read-only authorization**, copy that returned path into the following command:

```powershell
& '.\scripts\faithful-evidence-v1\operator.ps1' -Execute `
  -PackageSha256 $FaithfulSha `
  -CaptureDirectory '<exact private path returned by PrepareOnly>' `
  -ConfirmCurrentProjectCA -ConfirmTargetRoute -AcknowledgePostgresLogin `
  -AcceptUnknownHistoricalProvenance -ConfirmPrivateTerminal
```

Token: **FAITHFUL-READONLY-V1**. This accepts UNKNOWN historical identity for current-state *assessment*, not a final baseline or migration approval. Confirm the project is still development-only/dedicated, the Dashboard still binds the documented session route/login and the CA is still current. These flags must be true, not supplied merely to satisfy a script. Supply database password only at the masked prompt. If scope/code privacy or an enforced runtime policy is unclear, stop and report the exact missing binding/blocked command. No additional general audit or service-role key is required.

Expected successful collection status: CAPTURED_REVIEW_REQUIRED, with historicalProvenance UNKNOWN and managedMigrationAuthorized false. Local review must then check every definition/dependency/capability against the matrix below before signing a current-state baseline.

## Preliminary sixteen-candidate managed compatibility matrix

All sixteen have exact-hash native commit/declared structural/RLS/preservation/history/restoration proof in the closure ledger. Business evidence below is only the dedicated prepared scenario, not blanket module acceptance. All remain **native-only**, not approved managed artifacts.

Common managed contract **T**: exact actual predecessor/history and project/executor guards; fixed approved lock/statement budget; one transaction per logical migration containing DDL/data work, postconditions and history append; no nested runner transaction and no history pre-insert. Reconcile wrapper authority against F4/F5; only approved temporary INHERIT/SET/schema CREATE and exact original grantor/ACL restoration, never ADMIN self-grant cycles or blanket grants. **P**: pre-existing Auth/application rows preserved under a separately approved consistent backup/preservation contract; any intended reference/branding change has explicit allowed delta. Error rolls back only the uncommitted stage. Prior commits survive and require checkpoint-based forward recovery, not destructive down SQL/history repair. No synthetic identities, model markers, gateway keys or native-only target assumptions enter managed artifacts.

| Version | Native evidence retained | Managed adaptation / missing evidence | Transaction, authority, preservation/recovery |
| --- | --- | --- | --- |
| 0013 | Compilation/rollback, rental lifecycle, tenant/private denials | Actual vehicle/client/canonical/receipt semantics, constraints and 0008/0009 compatibility: F1–F4 | T/P; new restricted rental writer and predecessor owner/EXECUTE verified, exact restoration |
| 0014 | Declared object/security checks; no dedicated business scenario | Vehicle predecessor definitions/constraints/RLS: F1/F2/F3 | T/P; rental-owner authority; preserve existing vehicle rows |
| 0015 | Declared object/security checks; no dedicated business scenario | Rental/agency predecessor types/functions: F1–F3 | T/P; rental-owner/schema rights; additive/default/backfill compatibility reviewed |
| 0016 | PDF metadata/MAC/Storage RLS/foreign rejection | Managed Storage ownership/shapes/policies, renderer boundary: F1/F2/F5; private bucket setup path | T/P; split provider-owned bucket/policy actions if SQL authority unsupported; never borrow synthetic Storage-owner grants |
| 0017 | Agency-first order, agency signature/invitation | Auth helpers/JWT settings and canonical membership semantics: F1/F3/F4/F5 | T/P; rental helper execution/owner grants; preserve users and immutable signing history |
| 0018 | Delivery claim/lease/invalid lease refusal | Signing/delivery ownership/trigger/provider dependencies: F1–F5 | T/P; rental/delivery authority; no delivery transport/key activation |
| 0019 | Concurrent idempotency/outbox uniqueness/OAuth replay | Actual receipt/locking/identity/security semantics: F1–F4 | T/P; rental/Sheets worker exact grants; no OAuth provider connection or credential seeding |
| 0020 | Synthetic billing dashboard/tenant rejection | Actual platform-admin/AAL2 helpers/roles and default grants: F1–F5 | T/P; rental/billing owners; billing foundation only, no payment activation |
| 0021 | Declared object/security checks; no dedicated business scenario | Signer/team/branding references, managed logo Storage path: F1/F2/F3/F5 | T/P; rental/delivery/Sheets/A1 owners; explicit PNG MIME delta; preserve two Auth users and existing data |
| 0022 | Corrected native wrapper committed/restored; no dedicated preview scenario | Billing EXECUTE dependency and document owner/Storage policy rights: F1/F4/F5 plus accepted predecessor 0021 | T/P; rental + billing temporary authority retained in reviewed managed form; exact restoration, no permanent workaround |
| 0023 | Corrected native wrapper committed/restored; no dedicated reminder scenario | 0021 delivery owner lineage and managed default/event-trigger effects: F4/F5, source dependency review | T/P; rental + delivery owner authority for ALTER/REPLACE, including inherited ownership; no inferred EXECUTE-as-ALTER |
| 0024 | Declared object/security checks; no dedicated archive scenario | Sheets/billing function/owner chain and platform semantics: F1/F3/F4 | T/P; rental/Sheets/billing owner restoration, immutable archive/event histories |
| 0025 | Declared object/security checks; no dedicated worker/physical cleanup scenario | Storage policy/DDL/renderer/existing worker rights: F2–F5 | T/P; new restricted maintenance role + rental/billing owner rights; cleanup schedules remain inactive; never delete data during migration |
| 0026 | Declared object/security checks; no dedicated dashboard scenario | Existing membership/role/navigation dependencies: F1/F3/F4 | T/P; rental owner; no dashboard visual acceptance inferred |
| 0027 | Profile save/get, subject separation/private denial | Actual canonical Auth/provisioning/agency helper semantics: F1–F5 | T/P; existing agency writer + rental snapshot owner; no duplicate user provisioning/backfill without explicit contract |
| 0028 | Drawn validator, typed client/idempotency/finalization/capture hash/agency evidence | Actual managed signing predecessor rights/providers and unchanged historical semantics: F1/F3/F4 plus pending suffix chain | T/P; rental wrapper execution/owner chain; preserve historical evidence; no fabricated old signing rows or 0029 |

F1–F5 prove only actual prefix/provider starting semantics. Pending roles/objects arise later in ordered managed candidates; verify source lineage plus per-stage postconditions, not missing current-object assumptions. After capture, build an immutable baseline manifest with semantic deltas and UNKNOWN historical identity; owner accepts it explicitly. Reproduce that starting contract with synthetic rows in a separately authorized compatible environment, rerunning only changed/baseline/provider-dependent acceptance. Backup/restore and managed changes remain separate approvals. No additional query is automatic merely because a procedural dependency is not catalogued.

## Backup and restoration prerequisite — not ready or executed

Current official guidance recommends Free projects maintain manual exports/off-site copies; do not rely on accessible daily backups or PITR being available for this project. [Supabase database backups](https://supabase.com/docs/guides/platform/backups).

Before any managed mutation, separately authorize a protected logical backup of **all application schemas, native/foundation migration histories, and complete relevant Auth data**, plus reviewed roles/grants/schema customizations. Exports containing Auth password verifiers, user PII or session tokens require a distinct sensitive-backup authorization: they are expressly excluded from this read-only metadata package and must never enter chat/model context. Preserve both Auth users and canonical IDs/memberships. Encryption, owner-only custody, hashes, off-site copy, retention/deletion schedule, and a consistent write-free window/snapshot must be established. Broad roles-only exports must not read pg_authid verifiers; restore required login credentials through a separately approved secret channel.

Use compatible PostgreSQL dump/restore tooling and an approved supported direct/session route. No CLI, Docker or dump binary was installed/discovered for this task; its exact version/hash, included/excluded objects and privileges must be reviewed before executing. Do not blindly run Supabase CLI defaults or a public-only dump and claim Auth coverage. Keep schema, data, custom roles/grants, platform customizations and migration histories individually accounted for and reconciled; no import-time history repair. The provider guide distinguishes custom changes in managed schemas and configuration not copied by database exports. [Supabase backup/restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).

Restore proof requires a **new separately authorized compatible disposable destination**, never the retained D2 cluster or existing database. First synthetic fixture restore; if actual sensitive backup restore is needed, obtain explicit private-destination authorization/containment. Verify exact user/identity/membership preservation, expected row counts/private preservation fingerprints, constraints, owners/ACL/RLS, sequences/history, application operations and recovery under restricted principals. A dump exit code or file existence is not restoration evidence. Separate snapshots taken at different times require a quiescent window or reconciliation; cross-export consistency cannot be assumed.

Storage database metadata does not back up physical Storage files. D1 observed zero buckets/objects, but that old observation does not prove future zero content: any later backup must account for then-current buckets/objects and supported private file export if needed. No Storage object contents are retrieved here. Provider configuration, Auth callbacks/SMTP/API settings and signing configuration need separate documented recovery; database files are not a platform configuration backup. [Backup/restore exclusions](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).

Auth user restoration and session-token continuity differ. Restoring required Auth tables can preserve users/password hashes, while destination signing keys may invalidate existing tokens and require reauthentication. Do not promise exported asymmetric private keys or request signing/service-role secrets for this packet. Recovery acceptance must explicitly cover the existing accounts and agreed reauthentication behavior. [Supabase Auth migration guidance](https://supabase.com/kb/troubleshooting/migrating-auth-users-between-projects).

Rollback plan: failure before COMMIT rolls back that one stage; failure after earlier commits stops and uses the verified checkpoint plus approved forward correction, or the demonstrated full restoration procedure under separate destructive authorization. No automatic reset, down migration, role repair or Auth-user recreation. Supabase Free plan/provider privilege limits may prevent a faithful self-managed full restore; that is a genuine blocker to managed execution until a supported recovery route is demonstrated, not a reason to weaken guards. Backup and restoration readiness is **NOT ESTABLISHED**.

## Verification and verdict

Six targeted offline tests pass: package/binary/CA hash verification; six SELECT ASTs + complete transaction SQL parsing; builtin-only inspection calls; malformed/partial/drift/wrong-session/withheld output rejection; absent/whitespace versus enforced runtime options; scripted transport clean exit/output cap/deadline termination; private operator ACL/masked prompt/pins/no-retry safeguards. All tests are inert/scripted; no psql or SQL was executed. Native acceptance was not rerun. PowerShell AST and Git diff/new-package whitespace checks PASS. No catalog-dependent runtime success is claimed from the parser.

**Conditional GO for separately authorized read-only capture**, not current execution authority. Prerequisites: explicit package/category approval including private schema-code bodies; current exact project/session route/CA confirmations; policy-compatible private terminal; acknowledgement of existing administrative postgres breadth and UNKNOWN historical identity. Local pinned binary/CA checks passed during tests. If any of these is missing or code may embed credentials, stop before execution. No baseline/managed migration/backup/restore/cleanup authorization follows from collection.

Changed artifacts: new scripts/faithful-evidence-v1 queries/manifest/package/operator/runner/tests; offline builder/finalization/verification helpers; this plan and current faithful strategy/MVP tracker updates. No previous pinned D1/D2 artifact, historical SQL, main application source, environment or retained synthetic cluster was modified. Full MVP scope and deferred payment/pricing/legal decisions remain intact.
