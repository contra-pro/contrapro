# Faithful read-only capture recovery v2 — local framing correction

2026-11-27 UTC. **Recovery completed locally. No remote retry or new snapshot is needed.** No SQL, database mutation, server startup, migration, backup, restoration or original-evidence modification occurred. D2 SYNTHETIC_NATIVE_ACCEPTANCE_PASSED and its sixteen successful native migrations remain intact.

## Exact root cause

The v1 package `84f04d2820bcadebacc42f4c325bc2945467c1a2b7dd28b02cd1fdbb9a838702` completed its psql capture. The failure occurred afterward in runner.mjs review(): `text.trim().split(/\r?\n/).map(x=>JSON.parse(x))` assumes each physical line is a complete JSON document. PostgreSQL's JSON aggregate serialization emitted six valid JSON documents spanning **564 physical lines**. F0 fits one line; the next line starts only part of F1, so local JSON.parse raises **SyntaxError: Unexpected end of JSON input**.

This is a local output-framing defect shared by F0–F5, not invalid SQL, TLS/authentication failure, transaction failure, schema drift, missing permission, timeout or byte/row cap. A balanced document decoder recovers all six results without repairing malformed input or changing any string value. The original strict review then passes unchanged. The previous six source tests used single-line fixture JSON; the new tests reproduce the real multiline capture as well as compact and hostile/malformed framing.

## Actual execution and integrity

Private directory:

`C:\Users\lenovo\AppData\Local\ContratPro-Faithful-evidence\capture-20261127T224506Z-4d2d7cb967c14cb786b9bfa44d44a368`

Receipt: CAPTURED, PID 16348, exitCode 0, signal null, terminationConfirmed true, at 22:46:26.737Z. Output length **237,217 bytes**, below 4 MiB. stderr is empty and its SHA-256 matches the empty-file hash. Output SHA-256 is `749d7c33624c72bd30200fcbe7ed0129a353830926410003884df63eb9981427`; receipt SHA-256 `6985782b323576d948ad4e234cc94353b88154f00c6240758e8a89a344ce5748`. Input query bytes match the pinned manifest/capture.sql. Source/binary/CA checks passed before execution; recovery rechecks the original package's source hashes and authorization/receipt/query/output bindings. Authorization flags and the successful receipt lie in their original bounded UTC window.

The successful client and F0 result establish database authentication/session entry and successful execution under the pinned verify-full TLS client configuration. F0 confirms postgres database/session/effective identity, PostgreSQL 17.11, read_only=on, repeatable read and the exact expected thirteen-version prefix. This corroborates the owner-bound route; SQL alone does not cryptographically prove the project reference. No backend TLS equivalence is inferred for the pooler.

The strict transaction guard completed and all six SELECTs returned. The exact pinned batch ends ROLLBACK; psql ON_ERROR_STOP exited 0 with empty stderr, supporting successful completion of that ROLLBACK. Connection termination is explicitly recorded and a fresh OS check finds PID 16348 absent. No separate remote transaction inspection was performed or needed. Nothing in this batch mutates database state.

## Successful/failed query inventory

| Query | Captured rows / total | Status |
| --- | --- | --- |
| F0-binding | 1 / 1 | Successful; exact session/history checks pass |
| F1-definitions | 42 / 42 | Successful; all D1 definition hashes match; nothing withheld |
| F2-expressions | 305 / 305 | Successful; no withheld definitions |
| F3-dependencies | 83 / 83 | Successful |
| F4-effective-authority | 41 / 41 | Successful |
| F5-provider-capabilities | 92 / 92 | Successful; no withheld event-trigger bodies |

**Failed SQL queries: none.** Only local review framing failed. All totals equal captured row counts and remain below 2,000. Query order and every existing review invariant pass. The full original single-transaction snapshot is reusable; no partial snapshots are merged. No current-state compatibility or managed-migration readiness is inferred merely from complete collection.

Raw routines, expressions, capabilities and private output remain in the original protected capture. ACL checks confirm protected current-user ownership, exactly current-user/SYSTEM FullControl rules and no unexpected/inherited rules. Only [sanitized recovery verdict/count/hash evidence](faithful-readonly-recovery-review.json) was written to documentation. Original authorization, receipt, SQL, output and stderr files are byte-identical and remain untouched; no replacement review.json is written into the old capture.

## Minimal separately pinned correction

New package: scripts/faithful-evidence-recovery-v2, SHA-256:

**`8c69f2f3f740fe5dcd5997988dc302af4dc80383ee77f10717a6a37a1bce2877`**

Its manifest pins original v1 package/bound sources and the exact five private input hashes. New files are json-documents.mjs, review-local.mjs and a local-only PowerShell operator. No original file, SQL query, scope, timeout, row cap, TLS/target validation, private capture policy or old execution token is changed. Do not execute the original remote command again to fix this parser error.

The decoder tracks nested objects/arrays, quotes and escapes. It accepts exactly six root objects, permits only legal JSON separator whitespace, enforces the unchanged 4-MiB bound, uses strict UTF-8 decoding, and rejects malformed/truncated documents, unexpected text or extra/missing frames. Each recovered document is serialized in memory into the format the existing strict review accepts. Definitions and values are preserved; no source text is logged. Identity, thirteen-version history, routine SHA comparisons, null/withheld checks, coverage and row bounds remain the original v1 invariants.

The v2 entry point only reads/validates local files and emits a sanitized verdict. It has no remote execution, password prompt, child process or private write action. The old transport is a pinned dependency through the original reviewer but is never invoked. The optional local operator preserves source/Node hashes, ACL/reparse checks and nonempty NODE_OPTIONS/debug/TLS policy refusals. No guard or execution policy is relaxed.

## Verification and optional exact operator command

**12 targeted offline tests pass:** six new framing/recovery tests and six existing faithful-package safety tests. Coverage includes actual private multiline output reproduction; nested/braced/quoted/escaped/Unicode values; malformed/trailing/truncated/extra documents and byte overflow; unchanged drift/withholding/session/coverage rejection; SQL syntax and pinned READ ONLY/ROLLBACK envelope; all original input/source hashes; no private write or transport invocation; original deadlines/output caps and private operator safeguards. PowerShell AST PASS; private ACL check PASS; original client PID absent. Whitespace/hash checks PASS. No D1/native acceptance or remote query was rerun.

Recovery has **already completed under the authorized local scope**. No operator action is necessary to salvage the capture. If the owner wants independent local-only verification, run:

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& '.\scripts\faithful-evidence-recovery-v2\operator.ps1' `
  -PackageSha256 '8c69f2f3f740fe5dcd5997988dc302af4dc80383ee77f10717a6a37a1bce2877'
```

Optional local confirmation token: **FAITHFUL-LOCAL-REVIEW-V2**. No database password, CA reconfirmation, new capture directory or remote authorization is involved. If existing runtime policy rejects this optional command, report it; do not clear policy variables or bypass execution policy. No new remote execution command/token is prepared because no new SQL is necessary.

## Verdict and next step

**GO: use this complete, integrity-verified snapshot for local semantic compatibility assessment.** Collection status after local recovery is CAPTURED_REVIEW_REQUIRED; recovery status LOCAL_REVIEW_RECOVERED. Historical 0008/0009 source identity remains UNKNOWN; faithfulUpgradeAccepted=false and managedMigrationAuthorized=false.

**NO-GO for an unnecessary remote retry as a recovery step.** Separately authorized further read-only execution is only justified by a specific new gap or independently established target drift after semantic review; it must not replay these six successful queries reflexively. The next work is local comparison of the recovered definitions/security/provider evidence against the existing sixteen-candidate matrix, then an explicit observed-current-state baseline decision and managed artifact preparation. Backup/restore/managed changes remain separate gates.

Updated faithful report and MVP tracker reflect collection recovery, not completed faithful compatibility. Full original MVP scope, A6/manual/provider/infrastructure acceptance and deferred commercial/legal decisions remain unchanged.
