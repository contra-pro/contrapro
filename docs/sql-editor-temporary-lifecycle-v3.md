# SQL Editor 0014 checkpoint and temporary-object compatibility V3

**Execution closure,2026-11-29:** owner confirmed0014 V2 committed and independently postchecked PASS without replay, then0015–0028 V3 each PASS; final history29/Auth2/Storage1/0.0013 V1 also remains independently validated. [Consolidated executed lineage and incident limits](managed-development-migration-completion.md), [next Stage E](stage-e-managed-acceptance-plan.md). All pending-state/continuation commands and UNKNOWN0014 observations below describe the earlier preparation checkpoint and are now historical; do not replay. V3 package bytes and its manifest remain unchanged. Optional post-COMMIT RLS augmentation remains a plausible actual incident explanation, not a proven attribution.

2026-11-29 UTC. Scope: the existing dedicated development project `gllsiklbvqpxzucvkehw`; owner-operated SQL Editor only. No database connection or SQL execution was performed by the agent.

The owner independently validated 0013: `POSTCHECK_PASSED`, history 14, Auth 2, Storage 0/0. This confirms one of sixteen managed migrations. The executed 0014 V2 file returned `42P01 relation "managed_preservation" does not exist`. Its committed state remains UNKNOWN until the checkpoint below returns. Do not replay 0013 or infer a 0014 rollback from the error.

## Immediate read-only checkpoint

Copy the entire checkpoint into a fresh SQL Editor tab, select the correct project and postgres role, and run the whole file without an active selection:

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
Get-Content -Raw -LiteralPath '.\supabase\migration-candidates\sql-editor-development-v3\00-check-0014-state-readonly.sql' | Set-Clipboard
```

The file uses `REPEATABLE READ READ ONLY`, 10s statement / 2s lock / 10s idle limits and final `ROLLBACK`. It acquires no migration lock. It returns only identity, exact history versions, five vehicle column contracts, twelve routine names/signatures/owners/security settings and execution permissions, vehicle RLS/ownership, archive capability, authenticated column grants, relevant advisory/relation locks, and Auth/Storage counts. It does not return application records, routine bodies, secrets or other sessions' SQL text.

Interpret `checkpoint_status`:

| Result | Next action |
|---|---|
| `0014_RECORDED_OBJECTS_MATCH_RUN_INDEPENDENT_POSTCHECK_DO_NOT_REPLAY` | History is exactly 0000–0014 (15 rows) and expected 0014 permanent markers/capabilities match. Never reapply 0014; run its independent postcheck below. |
| `0014_NOT_RECORDED_NO_NEW_COLUMNS_REVIEW_BEFORE_ANY_RETRY` | Exact 0000–0013 history and no five new columns observed. This is evidence of an unapplied 0014, not a claim to have observed its past rollback. Review the full returned permissions/routines and prior postcheck before a separately deliberate continuation. No automatic retry. |
| Any `STOP_*` | Stop for the particular identity, active lock, history, schema or permission mismatch. Do not repair history or change data to fit the query. |

If 0014 is recorded, copy **only** the independent postcheck:

```powershell
Get-Content -Raw -LiteralPath '.\supabase\migration-candidates\sql-editor-development-v3\verify-0014-readonly.sql' | Set-Clipboard
```

This verifier is byte-identical to V1 and V2. Require `POSTCHECK_PASSED`, `logical_version=0014`, history 15, Auth 2 and Storage 0/0, together with the checkpoint's matching columns/capabilities and no active migration lock. It is not a migration or history repair. A verifier failure requires investigation, never replay.

## Evidenced compatibility defect and its limits

The official Studio source contains two connected behaviours:

1. `sql-event-parser.ts` detects top-level temporary `CREATE TABLE`, including CTAS. It strips dollar-quoted bodies before detection.
2. `getCreateTablesMissingRLS()` includes such detected temporary tables. If the optional automatic RLS augmentation is used, `appendEnableRLSStatements()` appends `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` **after the entire supplied SQL**, including an explicit final `COMMIT`.

Sources inspected: [official Studio parser](https://raw.githubusercontent.com/supabase/supabase/master/apps/studio/lib/sql-event-parser.ts), [official SQL Editor helpers](https://raw.githubusercontent.com/supabase/supabase/master/apps/studio/components/interfaces/SQLEditor/SQLEditor.utils.ts). PostgreSQL documents that [ON COMMIT DROP removes temporary tables at transaction end](https://www.postgresql.org/docs/17/sql-createtable.html).

This supplies a concrete post-commit failure path: the reviewed migration commits, all five temporary tables disappear, and a separately appended `ALTER TABLE managed_preservation ...` fails with an undefined relation. That later error cannot undo the earlier explicit commit. This is SQL augmentation rather than mere result rendering. An executable source-derived offline reference reproduces the generated post-COMMIT statements for all sixteen V1/V2 files. It does not execute SQL or claim to reproduce the hosted server.

**What remains unproven:** the exact hosted Studio release and submitted request body; whether the owner selected automatic RLS augmentation; the precise failing statement in this actual request. No LINE/position/CONTEXT or request trace is available. Therefore this report does not assert that the mechanism was definitively observed remotely, or that 0014 committed. Plain PostgreSQL TEMP/CTAS syntax, search_path changes, early commits, provider hooks and result rendering have not been shown to be the cause. The independently passed 0013 postcheck establishes a committed migration despite its displayed error, not the provenance of the later error.

V2 was incomplete: it addressed three CTAS initializers without testing the complete temporary inventory against Studio's post-submission SQL rewriting. Moving those three into DO also removed them from Studio detection; the next exposed table was `managed_preservation`. The remaining `d2_authority` declaration would be exposed too. The current tests demonstrate both omissions instead of patching a single reported name.

## Complete lifetime inventory

All sixteen V2 files were inspected, including the already committed 0013 for analysis only. Every file has exactly five temporary tables, one temporary function, zero remaining top-level CTAS, one BEGIN and one final COMMIT. The original V1/source lineage has three CTAS. There are no additional temporary SELECT INTO tables or hidden transaction boundaries in the inspected suffix. Full location/reference/search_path/role maps are pinned in `temporary-lifecycle-inventory.json`, including SQL embedded in DO and dynamic SQL references.

| Object | Creation/capture point | Uses and end of lifetime |
|---|---|---|
| `pg_temp.managed_memberships` | V2 typed CREATE+original SELECT INSERT in DO before temporary role changes | Exact grantor/admin/inherit/set edge restoration; ON COMMIT DROP |
| `pg_temp.managed_default_acl` | V2 typed CREATE+original SELECT INSERT in DO before default ACL changes | Bidirectional exact default ACL comparison after restoration; ON COMMIT DROP |
| `pg_temp.managed_auth_count` | V2 typed CREATE+original SELECT INSERT in DO before business changes | Auth count preservation; ON COMMIT DROP |
| `pg_temp.managed_preservation` | V3 qualified typed CREATE in DO at the original declaration point; original following snapshot loop unchanged | Old-column row-hash multisets for existing application/Auth/Storage records, with the original narrowly defined 0021 exception; ON COMMIT DROP |
| `pg_temp.d2_authority` | V3 qualified typed CREATE in DO at the original declaration point | Original per-role authority snapshot/restoration and exact assertions; ON COMMIT DROP |
| `pg_temp.d2_authorize(name)` | Original explicit-schema function, `search_path=pg_catalog,pg_temp`; original PUBLIC EXECUTE revoke retained | Called explicitly, authority restored, function explicitly DROPped before preservation postconditions; V3 asserts it is absent |

The session-local search_path remains `pg_catalog,pg_temp`; each original business function's own search_path and role transitions remain unchanged. Qualified temp references in dynamic SQL remain unchanged. V3 leaves all column types, nullability, primary keys, snapshots, capture positions, membership grantors, temporary authority, defaults, RLS, grants, ownership, timeouts, locks and atomic history SQL intact. No ON COMMIT behaviour is relaxed. New guards require the same top-level transaction, all five relations present before postconditions, and removal of the temporary function. Unexpected errors retain their SQLSTATE.

## V3 package and lineage

V3 contains **fifteen** derivatives, 0014–0028, plus their unchanged independent postchecks. There is no 0013 replay artifact. Each derivative has four exact reversible edits relative to V2: banner, two qualified TEMP declarations moved into DO at their existing positions, and the expanded lifetime assertion. `adaptation-diff.json` records complete before/after text and byte recovery hashes. All V1/V2/source hashes and prior artifacts are preserved. The original sixteen managed candidates and risk decision are unchanged.

| Artifact | SHA-256 |
|---|---|
| V2 manifest, preserved | `ba4b12e723b30eaa1e0b9e1a20e29f4b7872c629a7896c1d4da54f2fa3bce736` |
| V3 manifest | `a5c21e1a603297bf10c96796d09dc29e3c87226916ca6cd95b99c8b38bc5b638` |
| 0014 checkpoint | `e2087b47a85f1f47d7c8edefe4bd189ec774cf405d95e110feec57f1547cab4c` |
| Executed 0014 V2 input | `d52138390a9fbd38735ca15ec21a286e3c7355f2d2e4fbd7fe250173b869a40c` |
| Conditional 0014 V3 derivative | `a8fe3f05812f698aff371e995fd3bcc54c5f9ab4ae7e0ba3b160bf6a2472be3c` |
| Independent 0014 postcheck, unchanged | `d447a3793527f0e755e51ad810b9de9a311b603a128550c4b88617b78c2efc72` |

V3 directory: `supabase/migration-candidates/sql-editor-development-v3`. Full suffix filenames, source/derived/verification hashes and order are in `manifest.json`.

Only if the checkpoint and its review establish that 0014 is pending, this is the prepared file to copy; it is **not an instruction to retry now**:

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\supabase\migration-candidates\sql-editor-development-v3\20261122001400_vehicle_module_sql_editor_dev_v3.sql'
Get-Content -Raw -LiteralPath '.\supabase\migration-candidates\sql-editor-development-v3\20261122001400_vehicle_module_sql_editor_dev_v3.sql' | Set-Clipboard
```

Execute an exact reviewed whole file, one migration at a time, followed by its separate readonly postcheck. **Do not allow SQL Editor to append automatic RLS statements or otherwise rewrite the file.** If its warning offers optional automatic RLS additions, choose execution of the original reviewed SQL without those additions. This preserves the explicit, validated RLS and permissions in the migration; it does not authorize disabling any application RLS, role control, guard or provider policy. Permanent application tables may still legitimately appear in Studio's RLS warning; V3 does not hide or alter their SQL or add a blanket policy. If the Dashboard cannot execute the exact original file, stop rather than accept unreviewed additions. Never copy migration and postcheck together or run only a selection.

If 0014 is already committed and passes its postcheck, next is `20261122001500_rental_mvp_sql_editor_dev_v3.sql` followed by `verify-0015-readonly.sql`; continue numerically through 0028 with each manifest-specified file/postcheck pair. Do not replay any recorded version. Unexpected error: stop and check permanent state independently before any further action.

## Actual offline verification

31 targeted and retained regressions passed (7 new V3, 8 V2, 9 V1, 7 managed-source). This includes the source-derived Studio rewrite, all fifteen suffix files, exact inverse diffs, full inventory/lifetime checks, negative source/lifetime/receipt drift cases, 0013 replay rejection, all guards and atomic history preservation, original source/V1/V2 integrity, unchanged postchecks, quoted/Unicode identifiers, nested dollar bodies and read-only checkpoint safety.

SQL parsing: all fifteen V3 migrations plus sixteen readonly files passed. PL/pgSQL: all fifteen V3 complete migrations and 45 added/replaced blocks passed offline. Existing source/V1/V2 checks retain only the previously documented standalone catalogue-dependent `r.starts_at` diagnostic for 0013; no new diagnostic was introduced. The new checkpoint is an offline parser-validated query, not an observed remote result. No claim of new managed execution, native acceptance or visual acceptance is made.

No connection, SQL, environment/credential file access, VM/Docker/PostgreSQL startup, network change, backup/restore work, migration execution, reset, deletion, history repair, commit or push occurred. The owner's development-only recovery-risk decision remains in force. Synthetic native acceptance remains closed and passed; faithful/managed recovery and production readiness remain separately unqualified. Deferred payment/pricing/legal decisions and all original MVP acceptance work are unchanged.
