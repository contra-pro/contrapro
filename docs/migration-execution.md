# Migration execution model — offline implementation, connected execution unverified

## Managed development lineage through 0032

The owner verified 33 history entries on the existing development project after 0032 V2. [The pinned lineage](../supabase/migration-candidates/development-history-0029-0032.json) identifies applied Email OTP 0029, Auth Bridge 0030 V2, Team Roles 0031 V2 and Client Archive 0032 V2, and separately retains the superseded variants. The 0013–0028 lineage continues to use the existing [completion record](managed-development-migration-completion.md). No production replay or fresh end-to-end installation follows from this evidence.

`supabase/migrations/` is the fixed 0000–0007 foundation directory. Both the 0029 SQL Editor artifact and the rejected schema-USAGE 0030 trial were moved byte-for-byte out of that directory. The rejected 0030 can no longer be found by automatic discovery. The original provisioning manifests, source pins and historical commands retain their original paths as evidence of the closed execution windows. Tooling needing that historical layout must use an isolated offline snapshot, with the pinned bytes restored to those paths in that snapshot only. Keep the live checkout's foundation inventory exact. No automated migration selection from the candidate directory is supported.

The following 0030 entries are chronological records of the incident and its resolution. The archived candidate's new path is `supabase/migration-candidates/rejected-0030-auth-schema-usage/20261202003000_billing_auth_schema_usage.sql`.

**0030 Bridge Managed development CLOSED —2026-12-02, owner actual evidence.** `0030_BRIDGE_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED`, passed=true/all22checks=true/history31/trialfalse. Applied logical0030 is the versioned `sql-editor-0030-bridge-v2/20261202003000_billing_auth_bridge.sql`, not the preserved failed schema-USAGE variant. Do not replay either the migration or its successful postcheck. [Authorized catalogue/gateway continuation](stage-e-auth-bridge-recovery.md#actuel--bridge0030-validé-reprise-autorisée) now uses the existing Bridge entry. No functional JWT/RLS, production/recovery or catalogue provisioning acceptance is inferred from this migration closure.

**2026-12-02 —0030 first attempt AUTHORITY_GUARD_FAILED; not replayable.** Owner reports preguard42501 before any schema grant/history insertion. Existing READ ONLY postcheck requested to establish actual rollback; not yet received. The provider-managed auth schema cannot be delegated using this login. [0030 bridge v2 selection and commands](stage-e-auth-bridge-recovery.md) prepared, preserving the original file and90/80pins. Apply only the new `sql-editor-0030-bridge-v2/20261202003000_billing_auth_bridge.sql` if original0030 is absent/exact30history; it reuses the existing postgres-owned subject bridge and normal0029 application-owner authority, never provider-owner escalation. No history repair or parallel0031. The old canonical-directory0030 remains historical evidence and must be explicitly excluded from any future automated migration selection; SQL Editor currently uses the versioned derivative only. No new connected migration/OTP/trial by agent.

**2026-12-02, forward0030 PREPARED / NOT APPLIED.** Owner metadata confirms billing_writer lacks auth schema USAGE, blocking the mandatory auth.uid call in the real catalogue RPC despite successful Email OTP. Existing0013–0029 history/successes untouched. `20261202003000_billing_auth_schema_usage.sql` grants only USAGE to that restricted role and records0030 atomically under strict expected30-history/authority/preservation guards. [Independent postcheck and owner runbook](stage-e-0030-catalogue-recovery.md). No RLS/function/membership change, no Auth data mutation/trial. On error inspect checkpoint, never manually insert history or blindly replay. Actual application/31-history and catalogue acceptance await owner evidence; offline parser/tests are not native execution.

**Managed development0029 closure,2026-12-01:** owner reports migration0029 applied and independent postcheck PASS: history30/Auth4, expected policy/ACL/private-table protections, no widened writer and unchanged memberships; current_owner_edge=null is expected restoration. Do not replay0029 or its history29 precheck. [Remaining Email OTP configuration and owner test](stage-e-platform-email-otp.md) start at Dashboard/template/private key/candidate binding, without another migration. No real Email OTP, production or recovery acceptance is inferred from this database result. The prior preparation entries below remain historical.

**Prepared additive change,2026-12-01:** `20261201002900_platform_email_stepup.sql` implements the owner-approved Platform Admin password+Email OTP policy, keeping authentic AAL1 JWTs and existing agency permissions. It is **not remotely applied**. Use only the [reviewed0029 SQL Editor preflight/migration/independent postcheck sequence](stage-e-platform-email-otp.md) after separate validation; no historical runner, blind migration replay or inferred history. Managed0013–0028 remain completed. Real Auth totals have since changed through owner-created test/Admin accounts; the0029 precheck supplies the current preservation reference.

**Current development closure,2026-11-29:** the owner completed0013–0028 manually through Supabase SQL Editor and independently postchecked all16:0013 V1,0014 V2,0015–0028 V3; final history29/Auth2/Storage1/0. [Executed artifact lineage and limits](managed-development-migration-completion.md), [next Stage E acceptance](stage-e-managed-acceptance-plan.md). This does not validate or enable the historical CLI described below; do not use it to replay the successful prefix. Its offline implementation history remains unchanged. Production recovery qualification remains mandatory; no new SQL, migration planning cycle or restore investigation is requested.

The operational CLI was NOT invoked in P1.2B-1R. Unit tests inject doubles; SQL
parsers inspect text without executing it. Connected execution requires separate
approval of a specific isolated PostgreSQL target, role provisioning, synthetic
fixtures and recovery/cleanup actions. No Docker or production authority is implied.

## Inert by default

Normal package imports, Next.js startup/build, test commands and importing the CLI
do not connect. There is no application migration endpoint. Only the CLI's direct
entry point calls main. Validation occurs before dynamic pg import/client creation.

Future authorized operator workflow, NOT executed in this task:

1. Review canonical UTF-8/LF SQL files. Use `npm run migrations:plan
   --workspace=@contratpro/database` to print ordered raw-file SHA-256 checksums and
   the combined plan digest. This command is offline and reads no credentials.
2. Obtain actual target identity through separately approved read-only connection
   preflight. Keep credentials in the operator environment, never command arguments,
   browser bundles, logs, `.env` commits or chat.
3. Supply all settings below and invoke the CLI only after explicit authorization.

| Environment variable prefix: `CONTRATPRO_MIGRATION_` | Required value |
| --- | --- |
| `ENVIRONMENT` | `development` only |
| `CONNECTION_MODE` | Verified `direct` or `session`; declaration alone does not prove provider mode |
| `TARGET_ID` | Explicit approved target label, 8–64 lowercase alphanumeric/underscore/hyphen characters |
| `DATABASE` | Expected database name |
| `DATABASE_OID` | Expected database OID from approved preflight |
| `LOGIN` | Expected SQL session_user/current_user, separate from NOLOGIN capability roles |
| `JOURNAL_OWNER` | Original administrative bootstrap login owning the control schema/table |
| `SERVER_ADDRESS` | Expected database backend IP from approved preflight |
| `SERVER_PORT` | Expected database backend port, potentially different from pooler endpoint port |
| `PLAN_SHA256` | Reviewed combined plan digest |
| `URL` | Explicit PostgreSQL URL with host/port/user/password/database; no query options or fragment |

The CLI requires exactly:

```text
npm run migrations:apply --workspace=@contratpro/database -- --apply --stage bootstrap --confirm-target TARGET_ID
npm run migrations:apply --workspace=@contratpro/database -- --apply --stage foundation --confirm-target TARGET_ID
```

These are separate invocations with separately approved credentials/settings as
appropriate. Bootstrap applies only 0000 and creates the journal in the same
transaction. An operator then reviews/grants owner SET/CREATE and migration-login
journal access as described in [role strategy](database-role-strategy.md).
Foundation requires that committed bootstrap and applies 0001–0003 in order.
There is no force/adopt/down flag or environment fallback to DATABASE_URL/PGUSER.

Only reviewed PostgreSQL 16–18 targets are accepted. TLS verification remains on;
no URL sslmode/options parameters can override the driver's SSL policy. Database
name/OID, backend address/port, initial session/effective login, version and recovery
state are checked before DDL. The plan digest is checked before connection creation.
IP/OID drift or a restored/renamed target requires renewed preflight/approval, not
automatic replacement of expected values. These controls are operator safeguards,
not cryptographic proof that an operator has selected a development system.

## Serialization and transaction ownership

- One dedicated pg.Client for the entire invocation; no pool.query or transaction
  pooler. Session timeouts are bounded. No tenant request credential is accepted as
  an operational login.
- A nonblocking session advisory lock with fixed two-integer key serializes
  cooperating runners for the database. A busy lock fails before DDL.
- Backend PID/lock ownership are checked inside each transaction before changes.
  A lost connection is not retried. The CLI closes its client on every exit path.
- The SQL parser requires plain outer BEGIN/COMMIT, rejects inner transaction
  control/session SET, and removes only the parsed outer wrappers using byte
  offsets. PL/pgSQL blocks and quoted semicolons remain intact.
- The runner issues BEGIN, checks the session, executes the body, returns to the
  original login with SET LOCAL ROLE NONE, validates control/role boundaries,
  inserts the journal row and commits. It never blindly nests draft transactions.
- Bootstrap control-schema creation, roles and the first journal row are in one
  transaction. Later file changes and their journal rows commit together.
- Fixed role names are cluster-scoped, while advisory locks are database-scoped.
  Use one approved isolated ContratPro installation per cluster/project. Other
  database installations sharing those role names are collisions, not reusable roles.

## Journal and replay contract

`migration_control.journal` is owned by the approved administrative bootstrap login.
It is control-plane state, not a tenant table. It uses private ACLs rather than
tenant RLS. PUBLIC, tenant runtime, platform runtime and the migration owner have
no access. A distinct migration login receives only approved USAGE/SELECT/INSERT.

The table contains migration ID (PK), ordinal (unique), raw-file SHA-256, target ID,
runner version, server timestamp and session actor. The runner checks ownership,
column signature, version marker, primary/ordinal uniqueness and unexpected triggers.
History must be an exact prefix of the reviewed plan with matching hashes/target/
version. Complete stages replay as no-ops; an interrupted completed prefix resumes
only its suffix. No ON CONFLICT or IF NOT EXISTS masks unknown baseline state.

Unexpected control namespaces, empty existing journals, unknown history, gaps,
checksum mismatch, existing private schemas/roles without the journal, or wrong
role authority stop execution. The runner does not auto-adopt manually applied SQL.

## Failure and recovery

- A statement failure rolls back the current file and journal row, stops the run,
  and leaves previously committed rows intact. This is a design contract, not yet
  observed PostgreSQL durability evidence.
- A lost COMMIT acknowledgement is an uncertain outcome. Do not claim rollback or
  retry the SQL. Close the connection and inspect journal/catalog state using a new
  approved connection. Atomic rows should identify which prefix committed; prove
  this with actual crash/network tests before relying on it.
- Rollback/lock-release failures require session closure and investigation. Driver
  errors are not printed raw because they can contain sensitive details.
- Never edit a migration after applying it, change a stored checksum, delete history,
  disable RLS, broaden runtime grants, or DROP CASCADE to make a retry pass. Use a
  reviewed forward correction or separately approved restore on a disposable target.
- Do not mark an existing manual baseline as applied automatically. Its provenance,
  ownership, ACLs and schema must be reconciled separately.

## PostgreSQL acceptance gates after separate approval

Verify real journal ACLs, owner SET authority, the function-default ACL correction,
RLS/constraints, actual restricted logins and inability to recover admin session
authority. Run two real concurrent clients, interrupted statements, lost COMMIT
acknowledgements, replay/checksum/gap cases and restore tests. Also verify selected
Supabase managed-role permissions and session pooling. Offline doubles and syntax
parsing cannot establish any of these enforcement/durability guarantees.
