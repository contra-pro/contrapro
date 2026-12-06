# SQL Editor0013 — snapshot compatibility V2

**Execution closure,2026-11-29:** owner confirmed0013 V1 and0014 V2 committed, with matching permanent checkpoints and independent PASS; neither was replayed. All subsequent0015–0028 V3 postchecks passed. [Current completion evidence](managed-development-migration-completion.md) and [Stage E plan](stage-e-managed-acceptance-plan.md) supersede pending checkpoint/retry instructions below. Actual optional RLS injection remains plausible, not proven. This historical report and pinned V1/V2 artifacts are preserved; do not rerun their migration commands.

2026-11-29 UTC. Owner reports both00a and00b passed, then0013 returned
`42P01: relation "managed_memberships" does not exist`. SQL Editor supplied no
LINE, position or CONTEXT, confirmed explicitly by the owner. No connection or SQL
execution was performed by the agent. **Actual committed state remains unknown.**

## Source findings and exact diagnostic limit

V1 release26205a0e862713ac289b9a67e1924c97cc9b46c140dd123a58ba31556dba7415,
0013 derivative58ddaf6aa5724ee2f13091ac479bdcd28f8b9e0ed4a616d20c863865cd1a31fb
and underlying immutable managed source
4fa01fb3fe71c7eb1bb9885d5f664bae58a36ffcd5c7083b559a40caadbc2a5a
match their manifests. No prior SQL, generator, manifest or postcheck was edited.

The trace is the same in all16 derivatives:

| Snapshot | Creation/capture position in0013 V1 | Consumers/lifetime |
|---|---|---|
| managed_memberships | line61, unqualified CREATE TEMP TABLE AS; captures the six pg_auth_members edge fields before temporary authority | pg_temp.managed_memberships at final grantor/edge restoration; ON COMMIT DROP in V1 |
| managed_default_acl | line62, unqualified CTAS before narrowing public function defaults | pg_temp.managed_default_acl at exact default-ACL restoration; ON COMMIT DROP |
| managed_auth_count | line73, unqualified CTAS after history lock/check and before application mutations | pg_temp.managed_auth_count at Auth cardinality assertion; ON COMMIT DROP |

The managed originals also use these unqualified CTAS statements but without
ON COMMIT DROP; their former psql route used a fresh connection per migration.
V1 added transaction-end cleanup for SQL Editor. Every later reference to the
three snapshots is already pg_temp-qualified. The top-level search_path is
pg_catalog,pg_temp. The file contains exactly one BEGIN and final COMMIT, no
intermediate transaction boundary.

**42P01 establishes an unresolved relation, not why it was unresolved.** The source
does not prove that ON COMMIT DROP fired early, that SQL Editor split transactions,
that a provider hook failed, that creation succeeded, or that the owner ran only
a selection. An unqualified CREATE TEMP TABLE is valid PostgreSQL; ON COMMIT DROP
normally acts at transaction end. Claiming either as the proven server root cause
would exceed the available evidence. [PostgreSQL17 semantics](https://www.postgresql.org/docs/17/sql-createtable.html).

The actual failing statement/server mechanism cannot be identified from the bare
message supplied. The source-level compatibility correction below eliminates the
common unqualified-CTAS initialization path and gives stage-specific diagnostics;
it is **not a claimed reproduction or successful validation of that managed path**.

## First action: permanent-state checkpoint, read only

On the same exact Dashboard project gllsiklbvqpxzucvkehw and postgres role, copy/run
the whole [00-check-0013-state-readonly.sql](../supabase/migration-candidates/sql-editor-development-v2/00-check-0013-state-readonly.sql).
It checks exact recorded history, the four rental tables, rental writer role,
18 relevant routine names and other holders of the migration advisory lock. It
returns no records, credentials, routine bodies or secrets, and ends with ROLLBACK.
The absence of a temporary relation in a new Run/backend would not establish a
past rollback; this checkpoint intentionally uses permanent state instead.

```powershell
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\supabase\migration-candidates\sql-editor-development-v2\00-check-0013-state-readonly.sql' -Raw | Set-Clipboard
```

Interpret checkpoint_status strictly:

- `NO_COMMITTED_0013_OBSERVED`:13 exact original versions, no new four tables,
  role or relevant routines, no observed migration lock holder. This is consistent
  with rollback/no committed0013 effects; it is not a retrospective transaction
  receipt or a claim about every possible unrelated object/data write. Review this
  result before a single manual corrected continuation. The corrected file's
  original locks/predecessor checks remain mandatory and refuse new contention.
- `0013_PRESENT_RUN_POSTCHECK_DO_NOT_REAPPLY`:14 exact versions, four tables,
  role and18 routine names present. **Never run0013 again.** Use the unchanged
  full readonly postcheck. Only POSTCHECK_PASSED validates the prepared structural/
  security postconditions. Preserve that0013 was executed from V1; do not relabel
  it as deployed V2. Then use V2 for the uncommitted suffix0014–0028.
- `INCONSISTENT_OR_ACTIVE_STOP`, unexpected fields or any query error: no retry,
  history insertion, reset or next migration. Review only the precise discrepancy
  or active transaction. The checkpoint alone does not authorize repair.

Do not repeat the already passed preflights by default. Source evidence does not
establish an actual rollback, partial application or successful commit before this
owner-operated check returns.

## Versioned correction, narrow scope

New path: `supabase/migration-candidates/sql-editor-development-v2`.
New network/VM/restore infrastructure: none. Owner development risk decision
f75f7e501ce6ed5e1b4a0b88bfff091e30e0ff232d690b864e93974badf320f3
is unchanged; production recovery qualification remains deferred, not passed.

All16 migrations0013–0028 have the same three initializer changes:

1. Replace each CTAS at its original capture position with a single anonymous DO
   containing typed CREATE TEMP TABLE **pg_temp.name** ON COMMIT DROP followed
   by INSERT INTO **pg_temp.name** using its exact original SELECT.
2. Match original CTAS types/nullability/order: membership oid/oid/oid/bool/bool/bool;
   default ACL oid/oid/**pg_catalog."char"**/text, not SQL bpchar; count int8.
   No added constraints, defaults, changed source rows or grants.
3. Add visibility checks and a transaction-local top-level xid marker, validated
   by the next captures and before the existing postconditions. These fail closed
   on transaction/state loss; they do not make split requests atomic.
4. Rethrow initializer errors with original SQLSTATE plus the snapshot stage name.
   No error is suppressed or treated as PASS. These paths query only relevant
   catalogue metadata/Auth count, never personal records in returned results.

The original search_path remains restricted. There is no SET ROLE workaround,
provider/event-trigger disabling, public/permanent snapshot, IF NOT EXISTS reuse,
DROP TABLE or weaker cleanup. Existing preservation, exact grantors/default ACLs,
role restoration, Auth cardinality and atomic migration-history INSERT/postconditions
remain byte-identical. Five edits per V1 file: banner, three initializers and one
visibility/transaction assertion. Their inversion recovers all16 V1 hashes exactly.
All other source/business bytes are unchanged through the V1-to-managed lineage.

The all-version [snapshot trace](../supabase/migration-candidates/sql-editor-development-v2/snapshot-trace.json)
and [exact adaptation diffs](../supabase/migration-candidates/sql-editor-development-v2/adaptation-diff.json)
record creation and consumption separately. All16 independent postchecks are
copied byte-for-byte, not weakened or regenerated with different expectations.

## Hashes and conditional copying of0013

| Artifact | SHA-256 |
|---|---|
| New V2 manifest | ba4b12e723b30eaa1e0b9e1a20e29f4b7872c629a7896c1d4da54f2fa3bce736 |
| Readonly checkpoint |59d920490c6a9771d159e591c80d367c1fb0cb2a967f33e191be07843d06076c |
| Corrected0013 |2b4ab61925e6204dd48e359cf86a0aef5223a53091ac4cd19042444a1a4f2b8c |
| Unchanged0013 readonly postcheck |fbf34dcef5f2625267d24ec3230dc8402c57e7095d3280c7a6459e379838acbe |

**Prepare/copy only after the checkpoint has been reviewed.** Do not execute a
corrected0013 when the version is already present, the state is inconsistent or a
transaction is still active. Copying commands do not execute SQL:

```powershell
$fichier0013 = 'C:\Users\lenovo\contratpro\supabase\migration-candidates\sql-editor-development-v2\20261120001300_rental_contracts_sql_editor_dev_v2.sql'
if ((Get-FileHash -LiteralPath $fichier0013 -Algorithm SHA256).Hash.ToLowerInvariant() -cne '2b4ab61925e6204dd48e359cf86a0aef5223a53091ac4cd19042444a1a4f2b8c') { throw 'Fichier0013 différent : arrêter' }
Get-Content -LiteralPath $fichier0013 -Raw | Set-Clipboard
```

Owner manually pastes the whole file and runs it once in SQL Editor, in one request,
only for an uncommitted consistent prefix. BEGIN/COMMIT and history are included;
no partial selection or independent history insert. Then copy the readonly check:

```powershell
$verification0013 = 'C:\Users\lenovo\contratpro\supabase\migration-candidates\sql-editor-development-v2\verify-0013-readonly.sql'
if ((Get-FileHash -LiteralPath $verification0013 -Algorithm SHA256).Hash.ToLowerInvariant() -cne 'fbf34dcef5f2625267d24ec3230dc8402c57e7095d3280c7a6459e379838acbe') { throw 'Postcheck différent : arrêter' }
Get-Content -LiteralPath $verification0013 -Raw | Set-Clipboard
```

Require POSTCHECK_PASSED, logical_version0013, history_rows14, Auth2/Storage0/0
matching accepted preflight. Then proceed only with the uncommitted V2 suffix,
one migration and its readonly verifier at a time. No0014 before0013 postcheck.
Timeout/error/lost acknowledgement: stop and inspect state, not an automatic retry.
Original2s locks/30s statements/10s idle bounds and Dashboard limits are unchanged.

## Actual offline verification and limitations

-8 targeted tests pass: all16 source patterns, explicit namespace/types, original
  SELECT AST equivalence, nullable CTAS-equivalent shape, same capture order,
  transaction boundaries, exact byte reversal, preserved security/history,
  source-drift negatives, readonly checkpoint and immutable release/postchecks.
-64/64 new initializer/probe blocks parse as PL/pgSQL.16 full SQL files parse;
 15/16 full PL/pgSQL files parse, with the same catalogue-dependent r.starts_at
  diagnostic for0013 as V1. No new diagnostic is hidden.
- All original V1 release files/tooling and16 original managed hashes verify.
  No preflight is claimed re-executed; both passes are owner-reported facts.
- Final scoped whitespace and pinned-file checks are run separately. No remote
  connection, SQL execution, PostgreSQL startup, new backup/capture, restoration,
  VM/Docker/network work, data deletion, history repair, commit or push.

**Next action is the readonly checkpoint, not an automatic migration retry.** V2
is an offline-verified conservative compatibility correction with improved
diagnostics. The precise server cause and real V2 success remain unproven.
Continue toward real MVP acceptance after the actual committed suffix is verified;
do not reopen B2 or waive other security/preservation checks.
