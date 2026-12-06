# B2 real-profile dependencies and recovery strategy

**V4 authenticated Review is CLOSED/PASS for profile generation. Actual restore,
faithful provider acceptance and managed recovery remain NO-GO; Stage D is BLOCKED.**
Stage A/B1, D1 and synthetic native acceptance remain closed. No backup, decryption,
Review/extraction replay, connection, SQL execution, startup, restore, VM/network
change, deletion or candidate modification occurred in this batch. Historical
0008/0009 provenance remains UNKNOWN; no completed implementation is reopened.

## Verified V4 closure

Package `fe0dd29efdad2370008f4516be24895e6cf849c66fefde1cff2bebba4b47ed94`,
attempt `12934edff0d34470ae78093cf743adf1`, profile
`86ecc9a3652324f6b04508a8e40aea2e90dc6a82a7dc642e91012e9b0832c425`.

The actual immutable profile/receipt hashes, restore TOC/schema hashes, original
authenticated checkpoint chain, private owner/SYSTEM capture and source ACLs,
20 sequential STARTED/COMPLETED progress events and operator exit0 verify.
Schema/sequence/journal extractions each have CAPTURED/exit0/empty stderr/confirmed
termination with matching hashes (403,106/873/1,070 output bytes). Recorded
Node6708 and pg_restore2968/16596/15712 are absent; port54339 has no listener.
No process was signalled. Original review status remains AUTHENTICATED_REVIEW_BLOCKED
with exactly the original ten blockers. The profile was not rewritten or approved.

[Sanitized evidence assessment](b2-real-profile-dependency-assessment.json) records
technical names, hashes and classifications only. Private SQL/Auth/preservation
contents remain in their original protected directories.

## Consolidated ten-blocker matrix

“Classified” resolves the explanation, **not** the execution gate. No role is
invented, no helper is allowlisted by name, and no provider object is removed.

| Original blocker | Exact evidence/root cause and responsibility | Status and exact remaining action | Separate authorization |
|---|---|---|---|
| MISSING_ROLE_ATTRIBUTES:dashboard_user | Archived grantee of ALL on auth/extensions/storage schemas, Auth helpers, cron/net helpers, Auth tables/sequence and three Auth default-ACL entries. Owns no archived object. Its login/super/bypass/other role flags and complete memberships are absent from A/F4/D1/baseline coverage. A provider-schema access principal is observed; its product role/flags cannot be inferred from its name. | **Unresolved.** Capture actual role attributes, settings and incident/upstream/grantor graph with B1; preserve every ACL, without guessing a placeholder NOLOGIN role. | New bounded read-only capture; later native role replay separately. |
| MISSING_ROLE_ATTRIBUTES:supabase_etl_admin | Observed member of supabase_privileged_role, grantor supabase_admin, ADMIN=false/INHERIT=true/SET=true. No archived ownership. Missing member attributes; a replication/ETL service capability is not proved by the name alone. | **Unresolved.** Same B1, including effective SET/USAGE and ownership counts. Do not assume REPLICATION/BYPASSRLS/SUPERUSER. | Same single capture. |
| MISSING_ROLE_ATTRIBUTES:supabase_realtime_admin | Observed memberships in anon/authenticated/service_role, grantor supabase_admin, ADMIN=false/INHERIT=false/SET=true. No archived ownership. Its complete flags/graph are missing. | **Unresolved.** Same B1; preserve explicit membership options. Native role replay cannot reproduce a running Realtime service. | Same single capture. |
| UNREVIEWED_EXTENSION_REFERENCE:grant_pg_cron_access | Ordinary archived extensions.grant_pg_cron_access(), owned by supabase_admin; F5 maps active issue_pg_cron_access to CREATE EXTENSION. Exact body agrees between archive and F5. DDL grants/revokes/ownership/default privileges provision cron; this is not an installed-extension requirement inferred merely from schema name. | **Provider classification verified.** Keep original definition/ACL. Native relational proposal may retain it without attaching unarchived global hooks. Actual cron/provider security semantics require matching runtime/authority or an explicit non-coverage decision. | Native scope/security approval and actual acceptance; no new definition capture. |
| UNREVIEWED_EXTENSION_REFERENCE:grant_pg_graphql_access | Ordinary supabase_admin helper, active issue_pg_graphql_access/CREATE EXTENSION in F5; provisions GraphQL resolver/permissions and calls set_graphql_placeholder. Exact body match. | **Provider classification verified.** Preserve definition/ACL; actual GraphQL resolver/extension and permission behavior remain outside a bare native clone. | Same scope/provider acceptance; no recollection. |
| UNREVIEWED_EXTENSION_REFERENCE:grant_pg_net_access | Ordinary supabase_admin helper, active issue_pg_net_access/CREATE EXTENSION. Exact body match. Parsed PL/pgSQL shows net.http_* references only in ALTER/GRANT/REVOKE statements, provisioning pg_net function security/permissions. | **Provider classification verified.** Preserve it; no permissive stub or name-based exception. Provider pg_net runtime is not installed or accepted locally. | Same scope/provider acceptance; no HTTP probe or recollection. |
| UNREVIEWED_EXTENSION_REFERENCE:pgrst_ddl_watch | Ordinary supabase_admin event-trigger function; F5 records active ddl_command_end watcher. Parsed body inspects DDL and sends transactional NOTIFY pgrst for schema-cache reload. | **Provider classification verified.** Preserve definition. Native NOTIFY syntax alone cannot validate external PostgREST cache/REST behavior. | Scope approval; future provider-aware acceptance if claiming REST equivalence. |
| UNREVIEWED_EXTENSION_REFERENCE:pgrst_drop_watch | Ordinary supabase_admin function; F5 records active sql_drop watcher. Body inspects dropped objects and NOTIFY pgrst. | **Provider classification verified.** Same preservation and external cache boundary. | Same; no source recapture. |
| UNREVIEWED_EXTENSION_REFERENCE:set_graphql_placeholder | Ordinary supabase_admin function, active issue_graphql_placeholder/sql_drop with DROP EXTENSION tag. Creates provider GraphQL fallback routine; exact body match. | **Provider classification verified.** Preserve original helper, not a replacement stub. Placeholder creation does not reproduce GraphQL service functionality. | Scope/provider approval and acceptance. |
| UNSUPPORTED_NATIVE_IO_OR_PROVIDER_DEPENDENCY | The archived generic screen is explained by grant_pg_net_access's net/http **DDL signatures**. All six bodies parse offline; only this helper matches the screen. No application-schema routine directly calls these six helpers. Static DDL classification is not runtime safety proof. | **Heuristic origin resolved; provider boundary unresolved.** Keep original blocker/profile intact. Any future scope-specific derivative must bind exact body hashes, retain unknown/active-I/O rejection, and require native isolation/security acceptance. | Explicit limited-proof contract plus separately authorized acceptance; no guard relaxation. |

Dashboard grant observations do not establish all database-wide ownership or all
memberships; B1 covers that uncertainty. Existing D1 Q7 selected ContratPro/common
roles, F4 selected owner/member-upward seeds, and A's roles plus baseline supplied
22 definitions, none for these three. Repeating those old captures cannot supply
the missing facts.

## Critical archive/provider boundary

F5 already captured all six enabled global event triggers and their definitions/
tags/owners. **None is in this schema-selected archive's TOC.** Their functions
are archived, but restoring the archive into an empty native cluster cannot
reconstruct full source provider state. This is a documented archive scope gap,
not permission to silently delete hooks, ignore them on the managed source, or
claim full recovery from fullArchiveObjectPreservation=true (an archive-only claim).

All six helper body byte hashes agree between archived SQL and authenticated F5
definitions. Their properties/identity have not been guessed from public template
versions. The classifier verifies those bytes and never authorizes execution.
No direct helper call was found in archived identity/tenancy/app_private/platform/
public routine bodies or the scoped application/migration source search. Provider
REST/GraphQL/extension behavior is still indirectly relevant to managed operation.

## Practical strategy comparison

| Option | Feasibility, resource and coverage verdict |
|---|---|
| A — faithful native PostgreSQL | **NO-GO as a complete Supabase reproduction.** Native17.11 can potentially restore relational objects/data, but cannot by itself reproduce GoTrue/Auth, PostgREST, Storage service, GraphQL, Realtime, provider role management/Supautils and six global event hooks. Matching pg_cron/pg_graphql/pg_net control resources are absent from the known installation. Parser success is not native runtime proof. |
| B — explicit limited native relational proof | **Recommended next acceptance scope, conditionally.** First obtain the three exact role definitions, bind an approved isolated destination and explicitly approve the non-provider proof contract. Preserve every archived object/ACL/policy/trigger/helper; there is currently no demonstrated need to filter out these six definitions. Do not create/attach the six unarchived global hooks or substitute stubs. Disclose that their live behavior/services and managed recovery are not covered. If an actual incompatibility later requires an exclusion, enumerate exact TOC IDs and lost security/service semantics for separate approval; no exclusion has been implemented here. Existing min2GiB free RAM/10GiB free disk and2GiB session monitoring remain. |
| C — compatible isolated Supabase environment | **Not executable with current bindings/resources.** Requires approved matched service/database/provider versions and a supported offline containment model. No image/tool/service installation, container or hosted project is authorized. A multi-service/container bridge would fail the existing native no-nonloopback gate; it cannot be silently exempted. No new hosted project or paid facility is requested. |
| D — supported managed same-project recovery | **Mandatory and unproven.** A native limited restore can support data/SQL evidence but cannot establish managed recovery authority or procedure. Keep source provider objects/hook state intact and obtain a provider-supported project-specific recovery contract before Stage D. No restore/reset/reverse SQL is invented in this report. |

### Isolation and capacity actually observed

Windows10 Enterprise19045, total RAM8,458,571,776 bytes (~7.88GiB), 2 physical cores/
4 logical processors, ~28,977,750,016 bytes (~26.99GiB) free disk. Available memory
fluctuated from1,897,656,320 to2,479,570,944 bytes (~1.77–2.31GiB) during read-only
checks; a fresh native gate is always required. The unchanged native guard sees
seven non-loopback addresses and remains **false**. No adapter/firewall was changed.

HypervisorPresent=true and vmms/vmcompute are running. **Get-VMHost and Get-VM were
denied by Windows authorization**; no elevation, alternate access route or policy
change was attempted. CPU virtualization flags reported under the active
hypervisor are not evidence that Hyper-V hardware support is absent. There is no
approved clean VHDX/hash or guest handoff binding in this session.

The previous zero-NIC Windows guest is a conditional design, not an available
environment: budget at least4GiB guest RAM (must still prove2GiB free inside) plus
host reserve, existing pinned Windows tools, an approved disk image with10GiB free
inside, and guest-SID/path rebinding/custody. Current2.31GiB available host RAM
cannot support that reservation plus reserve. A Windows image may also consume
much of the observed disk; its actual size is unbound. Do not overcommit memory,
stop the owner's applications or change adapters automatically. The smallest
practical alternative is an already available, owner-approved offline Windows
machine/guest meeting unchanged gates; none is assumed available. Any guest
creation, sensitive handoff or native run needs separate authorization.

Known pgcrypto/uuid-ossp control files are present; pg_cron/pg_graphql/pg_net controls
are absent. No library/install/data directory was modified or database accessed.

## Managed recoverability contract still required

The owner-observed Free project/main branch has no backup shown. That observation
does not establish a supported managed/PITR/whole-project restoration entitlement.
Current provider support was **not revalidated online** under this offline-only
authorization. Existing local references and exports do not supply the missing
provider-approved procedure. Do not state that managed recovery is ready or that
Free categorically lacks every recovery mechanism.

The minimum defensible same-project contract must explicitly address:

| Boundary | Required procedure/evidence before authorization |
|---|---|
| Application schema/data/sequences | Quiesced recovery window; restore dependencies/owners/ACL/RLS/constraints/triggers and all54 private count/hash comparisons. Describe failed-in-transaction versus post-COMMIT recovery. Rollback before commit is not a post-commit recovery plan. No generic --clean/--no-owner/--no-acl shortcut. |
| Auth users/identities | Preserve both original user UUIDs and identity associations, constraints/indexes and private row fingerprints. Preserve provider-managed Auth service/configuration/encryption dependencies; a logical table copy or count2 alone does not prove login/MFA/session recovery. No Auth records/keys are requested through chat. |
| Provider Auth/Storage objects | Identify exactly which provider-owned schema objects stay in place and which application-owned changes need recovery. Do not drop/recreate managed schemas or replay full native bootstrap into Supabase. Storage0/0 describes the backup point only; any future object bytes require their own recovery proof. Validate actual source Storage guards and provider policy behavior. |
| Roles/effective permissions | Source postgres has CREATEROLE/CREATEDB/BYPASSRLS but is not SUPERUSER. Existing F5 showed INSERT/UPDATE/TRIGGER on selected Auth/Storage relations but ownerUsage=false for their provider owners. Those facts do not authorize dropping/re-owning schemas, replaying grantors or controlling provider hooks. Require explicit allowed operations/authority, complete role attributes/options and exact restoration of temporary permissions. Never create privileged roles from names alone. |
| Histories | Preserve native0000–0012 and the exact foundation journal; unknown0008/0009 source identity remains unknown. An applied suffix needs explicit checkpoint/history handling in any forward repair or recovery; no migration-history repair is authorized. |
| Provider services/hooks | Preserve source six enabled global triggers, extensions and service-managed definitions. Verify Supautils/provider restrictions and service compatibility; no permissive helpers or suppression of source controls. Establish provider-supported ordering for Auth/Storage/API components and catalog restoration. |
| After recovery | Private row/identity/sequence fingerprints,13 history versions at the backup point, foundation checksum, RLS/permissions/default ACL/ownership/constraints/triggers plus provider Auth/Storage/API functional acceptance and secret/configuration custody. Keep services quiesced until validation; do not infer success from pg_restore exit0. |

Proposed ordering **for provider confirmation, not execution**: bind the recovery
point and custody → quiesce writers/services through supported controls → verify
the managed platform/Auth/Storage versions and ownership remain intact → use only
the approved application/global-role operations and ordered relational/data/history
restoration → verify private preservation/security and provider boundaries → resume
services only after acceptance. If replacing provider-owned Auth/Storage objects
is necessary, the provider must supply the supported authority and sequencing.

Owner/provider question (draft only, not sent): “For development project
gllsiklbvqpxzucvkehw on the current Free plan, what supported same-project procedure
recovers an application upgrade while preserving the two Auth user identities,
provider-owned Auth/Storage schemas/roles and event hooks, and migration history
from this private logical archive? Which operations are allowed to the postgres
login, which require provider intervention, which service/configuration/key
dependencies are not in the archive, and what validation/ordering is required?
No reset, new project, purchase or recovery execution is approved by this question.”

Absent that supported/testable contract, managed recovery and Stage D remain NO-GO
even after a future limited native restore passes.

## One minimal proposed source capture

Package `scripts/b2-dependency-evidence-v1/package.json`, SHA-256:
`3d73027d72f57fbbf0451476c0fa6a07fd2e22e7a5826213a787c92eb964c472`.

The entire executable SQL is inspectable in `capture.sql`:

| Query | Purpose/output | Permissions/minimization |
|---|---|---|
| B0-binding | Exact established session-pooler route/username/client verify-full and owner-confirmed project; server login/db/version/READ ONLY/repeatable-read,13-version history, six function-definition **hashes** and existing event metadata. A guarded division fails before B1 on drift. | SELECT system catalogues/history and pg_get_functiondef hashing of the already captured six helpers; no routine definitions returned. Backend SSL is observed, not confused with client TLS. These small fresh hashes bind the new role observation to reused evidence; this is not D1/F5 recollection. |
| B1-roles | Three missing role definitions; incident memberships and upstream role/grantor closure with ADMIN/INHERIT/SET, postgres effective SET/USAGE, connection/expiry flags, reviewed non-secret settings, unknown setting **keys only**, database-wide ownership counts. | pg_roles/pg_auth_members/pg_shdepend/pg_database metadata; no pg_authid password or arbitrary role-setting value.48 roles/160 edges maximum, matching existing compatibility ceilings. Totals must equal captured lengths; overflow/missing roles fail. |

One snapshot READ ONLY/ROLLBACK;5s statement/2s lock/10s idle,60s client/4MiB output,
10-minute operator authorization window. Trusted existing Node/psql/CA hashes,
private hidden-aware/reparse/containment/owner-SYSTEM ACL checks, exclusive fresh
capture directory and immutable separate receipts are enforced. Existing psql
-X/-w/ON_ERROR_STOP, masked transient PGPASSWORD and boundedRead architecture are
reused. No service-role key or backup passphrase is needed. The privileged postgres
login is explicitly acknowledged; least privilege is **not** claimed. Permission,
source drift, unknown configuration or extra ownership gaps cannot be silently
waived. No remote action has run in this batch.

### Exact owner command after separate read-only authorization

Check is local-only. Capture is one separately authorized operation; the flags must
truthfully confirm the existing same project/route/CA and absence of relevant
administrative drift, and a private non-transcribed terminal. No new CA comparison
or connection preparation is requested unless a binding actually changed.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$packageSha = '3d73027d72f57fbbf0451476c0fa6a07fd2e22e7a5826213a787c92eb964c472'
& .\scripts\b2-dependency-evidence-v1\operator.ps1 -Action Check -PackageSha256 $packageSha

# Only after authorization for ONE metadata-only connection:
$captureId = [Guid]::NewGuid().ToString('N')
& .\scripts\b2-dependency-evidence-v1\operator.ps1 -Action Capture -PackageSha256 $packageSha -CaptureId $captureId -ConfirmBindings -AcknowledgePostgresLogin -ConfirmSourceContinuity -ConfirmPrivateTerminal
```

Token: **`B2-MISSING-ROLES-METADATA-ONLY-gllsiklbvqpxzucvkehw`**.
The masked prompt is for the **database password**, not the backup passphrase.
Never place either secret in chat, scripts or command history. Capture writes only
a new `b2-dependency-capture-v1-<CaptureId>` child under the established private
SameProject attempt root. No re-use, automatic retry or old evidence overwrite.

## Actual offline verification and shortest path

Seven targeted Node tests PASS: SQL syntax/catalogue-only READ ONLY/ROLLBACK safety;
bounded formatted-JSON decoder/drift/missing-role/truncation rejection; exact-body
classification and active-call rejection; runtime/path protection; **mock-only**
future capture/TLS/environment/budget/credential-cleanup/exclusive-replay guards;
PowerShell safety contract; actual V4/F5 helper/evidence integrity and classification.
Actual PowerShell Check PASS validates all package/tool/CA/input hashes and private
ACLs without connection or credential prompt. Existing approved filesystem helper
is unchanged; no native/synthetic D2 acceptance or private Review was repeated.
SQL was parsed, not executed. Whitespace checks PASS. No policy bypass, network
configuration, VM, installation, database operation or evidence deletion occurred.

Minimum next execution is **one** separately authorized bounded source capture,
then local incorporation of its receipt without a second authenticated Review.
In parallel, the owner can provide a supported managed recovery response/document
and choose an already suitable offline destination or separately authorize a
feasible zero-NIC guest after resource/permission/image bindings are met. These
are genuine decisions/prerequisites, not repeated audits. Actual limited restore
and managed recovery acceptance remain separate later authorizations.
