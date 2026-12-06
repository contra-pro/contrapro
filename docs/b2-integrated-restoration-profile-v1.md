# B2 dependency integration and restoration preparation — 2026-11-29 UTC

**Metadata capture CLOSED/VERIFIED. Immutable limited-native profile GENERATED.
Actual restoration NO-GO. Managed recovery NOT ESTABLISHED. Stage D BLOCKED.**
Stage A, B1, V4 Review and synthetic D2 acceptance remain closed. No additional
connection/SQL, decryption, backup/Review replay, PostgreSQL startup, actual restore,
migration, VM/network/firewall change, installation, deletion, commit or push occurred.

## Capture closure and scope of evidence

Package `3d73027d72f57fbbf0451476c0fa6a07fd2e22e7a5826213a787c92eb964c472`;
private child `b2-dependency-capture-v1-1a95e58fbb484a57a03494ca87d4a60d` under the
existing SameProject capture. All seven input files are pinned and unchanged.

Actual authorization flags/window/project match; exact SQL/output/stderr hashes,
two complete JSON query documents, history/helper-definition/event drift guards,
13 role records/9 membership records and private owner/SYSTEM ACLs verify.
Process12488 has CAPTURED/exit0/signal=null/terminationConfirmed=true and is absent.
The pinned batch ended with ROLLBACK; its guard observed READ ONLY/repeatable-read.
The existing trusted psql/Node/CA, session-pooler route and project username enforce
client TLS verify-full. **Backend SSL was false**, a separate pooler/backend
observation; it is not evidence that client TLS was disabled. No credentials were
read by the agent. The privileged postgres login was used by the owner;
leastPrivilegeEstablished remains false.

Source continuity is demonstrated for the captured identity/history/provider guards
plus unchanged overlap role flags/membership options, under the owner's continuity
attestation. This does not prove every application row stayed unchanged after the
backup point or retrospectively prove previously uncollected role properties.

## All ten original blockers

The original V4 profile and all ten blocker entries remain byte-identical. The new
derivative makes separate, explicit claims for limited archive restoration.

| Original blocker | Actual resolution and retained boundary |
|---|---|
| MISSING_ROLE_ATTRIBUTES:dashboard_user | **Resolved from capture.** NOSUPERUSER, NOLOGIN, INHERIT, CREATEROLE, CREATEDB, REPLICATION, NOBYPASSRLS; connection limit-1, no expiry/settings, database ownership count0. No incident membership was captured. Archived Auth/extensions/storage grants and default ACLs remain intact; no role flags are invented. |
| MISSING_ROLE_ATTRIBUTES:supabase_etl_admin | **Resolved from capture.** NOSUPERUSER, LOGIN, INHERIT, NOCREATEROLE, NOCREATEDB, REPLICATION, BYPASSRLS; limit-1, no expiry/settings, ownership0. Captured memberships in supabase_privileged_role, pg_monitor and pg_read_all_data have grantor supabase_admin, ADMIN=false/INHERIT=true/SET=true. The latter two are newly evidenced supplements, not new source grants. Native LOGIN has no copied source password and HBA remains restricted to local controllers. |
| MISSING_ROLE_ATTRIBUTES:supabase_realtime_admin | **Resolved from capture.** NOSUPERUSER, NOLOGIN, NOINHERIT, NOCREATEROLE, NOCREATEDB, NOREPLICATION, NOBYPASSRLS; limit-1/no expiry; search_path=public, extensions, realtime. Source anon/authenticated/service_role memberships retain ADMIN=false/INHERIT=false/SET=true, grantor supabase_admin. **27 database-owned objects are outside the archive**; no placeholders or full Realtime ownership/service proof are fabricated. |
| UNREVIEWED_EXTENSION_REFERENCE:grant_pg_cron_access | Exact supabase_admin provider helper definition/F5 event association verified; retained with every archived ACL. No pg_cron runtime or unarchived global event hook is reproduced. Requires explicit archive-only scope acceptance. |
| UNREVIEWED_EXTENSION_REFERENCE:grant_pg_graphql_access | Exact provider GraphQL provisioning helper retained; GraphQL service/extension behavior remains outside native proof. No replacement stub. |
| UNREVIEWED_EXTENSION_REFERENCE:grant_pg_net_access | Exact provider permission/security DDL helper retained. Parsed net.http_* references are ALTER/GRANT/REVOKE signatures, not HTTP invocation. No external access, pg_net service or extra EXECUTE privilege is enabled. |
| UNREVIEWED_EXTENSION_REFERENCE:pgrst_ddl_watch | Exact archived PostgREST NOTIFY helper retained; its unarchived global watcher and external cache behavior are not claimed. |
| UNREVIEWED_EXTENSION_REFERENCE:pgrst_drop_watch | Same exact-definition preservation and explicit provider/cache boundary for drops. |
| UNREVIEWED_EXTENSION_REFERENCE:set_graphql_placeholder | Exact GraphQL fallback-provisioning helper retained, with its internal reviewed helper relationship. No GraphQL service equivalence claim. |
| UNSUPPORTED_NATIVE_IO_OR_PROVIDER_DEPENDENCY | **Classified for inert archived definitions only.** Six exact body/F5 identities remain bound; no unreviewed caller/global-hook attachment is allowed. New/changed body, active IO outside those definitions, unknown setting or unexpected grant fails closed. No general runtime allowlist or network exception was introduced. Full provider runtime remains unaccepted. |

All ten original mechanical/role findings now have evidence-bound dispositions.
The seven provider-related dispositions are **not full managed-runtime acceptance**.
The original archive contains no EXTENSION, EVENT TRIGGER, foreign/publication/
subscription or TABLESPACE declaration; none is silently filtered. Every archived
helper/owner/ACL/policy/trigger remains. Six source global event triggers known
from F5 and the27 Realtime-owned objects are explicitly outside this archive.

## New immutable profile and package

Package: `scripts/b2-integrated-restore-v1/package.json`.

SHA-256: `16f2c9c9f4dfbbbf4ff46c80951a1b42abfee5dee8bc0abf6f895052c5cc74b7`.

New profile SHA-256:
`da773e82dd34c996ecd250857d5f6cb95c0d4e496e1571d31bd5484e6a66808d`.

Private directory:
`C:\Users\lenovo\AppData\Local\ContratPro-SameProject-upgrade\attempt-20261128T000836Z-6921e309284844a6a70de667201fcc19\b2-integrated-profile-v1-96a525e5dcea4ce2ad7854eb48179303`.

Six exclusive files: profile.private.json, review-receipt.json, restore.toc,
source-schema.stdout, compiled-roles.sql and compiled-schemas.sql. Owner/SYSTEM ACLs
and linked-ancestor rejection verify. This is a deterministic derivative, not a
repeated authenticated Review. Preflight recomputes and compares the evidence-bound
derivation, original archive/quarantine/sidecar lineage, V4 profile
`86ecc9a3652324f6b04508a8e40aea2e90dc6a82a7dc642e91012e9b0832c425`, capture
receipt/output and compiled SQL hashes. Old evidence is never overwritten.

The derivative contains **25 role definitions/28 memberships**, including the two
exact ETL supplements. Known overlap attributes/options match. It preserves the
original54 private preservation manifests, Auth2/identity count/fingerprints,
Storage0/0,13 history versions/foundation journal, one sequence, original schema
contract and effective-routine-permission expectations. No managed candidate changed.

### Genuine role-setting and ownership limits

B1 intentionally returned only the name of unreviewed setting
`supabase_admin.log_statement`; its **value remains unknown**. The proposed native
privacy contract sets logging NONE for non-builtin restored roles/controller and
requires explicit owner acceptance. Known captured settings/limits/expiry are
replayed and checked for13 roles. Full source role-settings equivalence is explicitly
false; unknown non-logging settings are rejected. This is a blocking scope decision,
not a warning or an invented source value. The managed/full-fidelity blocker remains.

Likewise27 unarchived Realtime-owned objects and six global provider hooks are not
recreated, substituted or represented as preserved. Full source/provider recovery
remains a hard separate blocker. Native compatibility and native execution readiness
are distinct; an empty mechanical nativeCompatibilityBlockers list is not a GO.

## Executable native preparation and acceptance

Versioned derivatives reuse the pinned bounded lifecycle/driver, with separate
runtime output (no appending to the immutable profile), fresh destination,
loopback127.0.0.1:54339, TLS/SCRAM, local random credentials, no source credentials,
PID/executable/data-directory/start-time ownership, resource/network monitoring and
finally shutdown/termination checks. No migration application or managed route is
available. All native actions remain separately authorized and fail before init
when isolation/resources/explicit approval gates fail.

The native role bootstrap now asserts the exact fresh-initdb pg_monitor grants
(grantor postgres) before narrowly reconciling the three source grants to
supabase_admin. It neither revokes unrelated memberships nor introduces ADMIN
cycles. This prevents the known factory/source grantor difference from becoming
an avoidable acceptance failure. Predefined role attributes remain checked.

Prepared acceptance checks cover archive single-transaction failure containment;
all54 count/hash manifests; two Auth user identities/identity associations through
private fingerprints; Storage0/0; all13 versions and exact foundation journal;
sequence state;25 role flags/28 grantor/options;13 captured metadata/settings sets
under logging NONE; absence of unarchived global hooks; source schema/ownership/
constraint/index/RLS/policy/trigger/default-ACL contract and original routine EXECUTE
matrix. This does not rerun D2 business scenarios or prove managed service behavior.

Bootstrap roles/database/schema can commit before an archive failure; the receipt
marks that partial state and requires shutdown. No retry/reset/replay is automatic.
Runtime logs/receipts/data are retained. The ephemeral local init password file
is removed only inside a future authorized initialization lifecycle, not as evidence
cleanup. No such initialization or deletion happened here.

## Actual verification and limitations

**10 targeted Node tests PASS**, including synthetic integration and missing-role,
extra-role/grant, changed ADMIN/options, source drift, unknown non-logging setting,
provider hash drift/active IO/helper caller/global hook, network/resource/approval
and invalid-binding negatives. Actual captured-data integration and SQL/PLpgSQL
parser checks pass for the generated25-role/28-membership plan. Mock-only complete
native orchestration parses generated acceptance SQL and retains managed=false;
mocked archive failure preserves partial-bootstrap/shutdown-required status with
one attempt only. PowerShell lifecycle binding/gating/finally paths are checked.

Synthetic driver tests inject test runtime data and mocked transport/controller;
the real CLI still checks actual enforced process arguments/environment. No
NODE_OPTIONS, execution policy, instrumentation or isolation protection was cleared
or changed. No real client/SQL/server was invoked by those mocked native tests.

Actual PowerShell Check, authorized offline Compile, private ACL/integrity checks
and read-only Preflight complete. SQL was parsed, **not natively compiled/applied**.
Native RLS/permission/data restoration execution, rollback, resource peak and server
shutdown are not claimed passed. No server was started; source client12488 is absent
and port54339 has no listener. Whitespace and original16 candidate hashes verify.

## Actual readiness and minimum isolation solution

Actual preflight returned ready=false with:

- NATIVE_NETWORK_ISOLATION_REQUIRED: seven non-loopback addresses in the unchanged
  Node guard (14 Windows address records; those are different counts).
- AVAILABLE_RAM_BELOW_2_GIB: observed1,995,657,216 bytes (~1.86GiB).
- EXACT_PRIVATE_SEMANTIC_REVIEW_REQUIRED.
- ARCHIVE_ONLY_PROVIDER_BOUNDARY_APPROVAL_REQUIRED.
- LOGGING_NONE_NONFIDELITY_BOUNDARY_APPROVAL_REQUIRED.

Disk28,640,034,816 bytes (~26.67GiB) exceeds10GiB; port is free; native destination
and runtime directory are absent. Memory fluctuates and is checked again before
initialization. Native budgets retain shared_buffers128MiB, work_mem4MiB,
maintenance_work_mem64MiB/max_connections8, session disk monitoring2GiB, per-client/
restore/batch bounds and loopback-only TLS/SCRAM. Actual peak consumption is unmeasured.

The minimum practical option is an **explicitly owner-approved offline window on
this existing Windows host**, with enough headroom and every non-loopback physical
and virtual interface absent from the unchanged guard. That needs separate network
change/downtime authorization and an exact reversible owner plan; no adapter commands
or changes are included in this release. Merely unplugging one physical link is
insufficient while virtual addresses remain. Do not force the guard true or stop
unrelated applications to free RAM. An already suitable offline Windows environment
is an alternative but requires explicit path/SID/custody rebinding.

No Hyper-V availability is assumed. Prior management reads were authorization-denied;
there is no bound image/guest or approved capacity reservation. A VM/container,
firewall rule, paid facility or hosted project is not required or provisioned by
this proposal. Current host remains **NO-GO**.

## Exact next executable operator action

Read-only preflight is ready now and may still correctly report NO-GO:

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$packageSha = '16f2c9c9f4dfbbbf4ff46c80951a1b42abfee5dee8bc0abf6f895052c5cc74b7'
$profileSha = 'da773e82dd34c996ecd250857d5f6cb95c0d4e496e1571d31bd5484e6a66808d'
& .\scripts\b2-integrated-restore-v1\session.ps1 -Action Preflight -PackageSha256 $packageSha -ReviewedProfileSha256 $profileSha
```

Do not repeat Compile, Review, capture or backup. The existing Compile action rejects
directory reuse. After private review, explicit scope/logging acceptance, a separately
authorized feasible offline window/resources and native execution authorization,
the single prepared lifecycle command is:

```powershell
# NOT authorized/ready by this report. All listed approvals must be truthful.
& .\scripts\b2-integrated-restore-v1\session.ps1 -Action Restore -PackageSha256 $packageSha -ReviewedProfileSha256 $profileSha -ConfirmPrivateTerminal -ConfirmPrivateSemanticReview -AcceptLimitedRelationalProof -AcceptNativeLoggingBoundary
```

Token: `B2-INTEGRATED-ARCHIVE-ONLY-LOGGING-NONE-54339`.
One command initializes/restores/accepts/shuts down the dedicated new cluster, with
no source credential prompt. Existing execution policies still apply; if a wrapper
rejects or cannot support the bounded execution, stop/report the exact command,
never bypass it or add unrestricted Start-Process permissions.

Future owned status/shutdown only (no current server exists):

```powershell
& .\scripts\b2-integrated-restore-v1\session.ps1 -Action Status -PackageSha256 $packageSha
& .\scripts\b2-integrated-restore-v1\session.ps1 -Action Stop -PackageSha256 $packageSha
# Stop token: B2-STOP-OWNED-54339
```

## Managed recoverability verdict

**NOT ESTABLISHED / NO-GO.** The role evidence does not supply a supported
same-project managed recovery procedure. Source postgres is not SUPERUSER; captured
postgres SET/USAGE for supabase_admin is false. Native superuser bootstrap is not a
managed recovery tool. Existing relation DML/TRIGGER privileges do not establish
authority to drop/re-own provider schemas, reverse provider-owned Auth triggers,
replay global grantors or control managed services.

The required project-specific supported contract remains the one documented in
[the prior recovery matrix](b2-real-profile-dependency-resolution.md): preserve
both Auth identities/links and provider configuration/keys/services, all application
data, Storage/provider guards and future object-byte requirements, exact role/ACL/
ownership/history/global-hook state, quiescence/ordering/authority and post-recovery
validation, including post-COMMIT failure recovery. Free-plan/dashboard observations
are not a demonstrated restoration entitlement. Existing offline evidence neither
proves that no supported route exists nor establishes one. No online/provider/remote
action was authorized or performed in this batch.

No further source query is needed merely to run the proposed limited native proof.
In parallel, obtain the supported managed recovery contract through the owner/provider
and bind actual execution readiness. Even a future limited native PASS cannot clear
Stage D automatically. All16 managed candidates, original evidence, UNKNOWN historical
provenance, full MVP scope and deferred commercial/legal decisions remain intact.
