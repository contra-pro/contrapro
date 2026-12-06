# Same-project Prepare path recovery v2

**2026-11-28 subsequent owner execution:** Stage A completed successfully with this unchanged V2 release. [Local success review and B1/B2 plan](same-project-stage-a-review-stage-b-plan.md) supersede the earlier next-backup action below. Original path-fix evidence/commands are retained; do not replay Stage A.

2026-11-28 UTC. Local filesystem correction only. No remote connection, SQL, backup, restore, migration, PostgreSQL startup, policy change, commit or push. D1/D2/faithful/semantic work was not repeated.

## Confirmed cause and existing state

The exact AppData hypothesis was reproduced on this machine:

| Inspection of `C:\Users\lenovo\AppData` | Actual result |
|---|---|
| `Test-Path -LiteralPath ... -ErrorAction Stop` | True |
| `Get-Item -LiteralPath ... -ErrorAction Stop` | Fails: IOException, ObjectNotFound |
| `Get-Item -LiteralPath ... -Force -ErrorAction Stop` | Succeeds; Hidden=True, ReparsePoint=False |

V1 `Assert-NoLinks` used Test-Path followed by Get-Item without Force. Its walk reached the legitimate hidden AppData ancestor and stopped before private-root creation. This was a filesystem-provider hidden-item visibility defect, not proof of missing AppData or an ACL/link failure. The original v1 function was also extracted without invoking the operator and reproduced the same failure under an isolated real hidden ancestor. The corrected guard passes that case.

Read-only inventory found **the real private root absent**, so there was no partial root/attempt directory to inspect, delete, repair or reuse. No real capture was created by this correction. Synthetic regression fixtures under `.verification/same-project-fs-*` are separate, retained and contain only test directories/a synthetic sentinel. No previous evidence path was modified or followed through a junction.

## Minimal production correction and inspection review

New `scripts/same-project-upgrade-v2/filesystem.ps1` centralizes the existing filesystem guards. V2 operator dot-sources that pinned helper after package/resource validation, at the same stage where the original functions were defined.

- Metadata reads use `Get-Item -LiteralPath -Force -ErrorAction Stop`. Force reveals hidden/system entries; it does not bypass Windows permissions or permit links.
- Optional existence probes accept only an actual `ItemNotFoundException` with ObjectNotFound classification. Access-denied and ambiguous I/O failures propagate. Mandatory inspection never accepts absence.
- Ancestor walks still inspect every existing ancestor and reject ReparsePoint (junction/symlink) and non-directory entries. Missing prospective paths are allowed only for creation/probes; existing parents are still checked.
- Base-existence and absent-libpq-file probes use the same helper. A hidden sentinel is present and rejected, rather than treated as absent.
- ACL reads/writes keep exact owner/SYSTEM FullControl, protected inheritance, two-entry/owner/type/rights/inheritance/propagation checks. ACL targets are first verified as real directories. No ACL is automatically repaired on existing capture roots.
- New-Item has no Force; GUID attempt creation and authorization/receipt CreateNew remain exclusive. Path containment and Node realpath/lstat checks are unchanged.

All related package filesystem calls were reviewed: this was the sole plain Get-Item pattern. Get-Acl works on the real hidden fixture and remains terminating; it has no equivalent hidden-visibility workaround to add. Get-FileHash/Get-Content are explicit literal-path resource reads and existing resource checks pass. Node lstat/realpath/stat/readFile do not use PowerShell hidden filtering; their implementation remains byte-identical. Environment enumeration is unrelated and unchanged.

SQL, policy, runtime, encryption, limits and original safety tests are byte-identical copies from v1. The existing backup/confirmation token is deliberately retained; the release hash binds the new package. No candidate/history/default privilege/role/TLS/credential/output/time/target assertion was changed. Stage D still refuses before credential read/connection because readinessBindings is null.

## Hashes and preservation

| Package | SHA-256 |
|---|---|
| Original v1, preserved | `6d1c3cb83ef4cb562f8b12af41763b5e52411b46b383615ef9c975d19f810e84` |
| Corrected v2 | `36f3dcfc08e3f31ea1623e2ce05926deb8e14fd1727c2cc72b9f6de15c0de8ae` |
| Managed candidates manifest, unchanged | `e2e067642a1635b6c6a26d09b5a90aef118536cfa714278b66b7df6defa8af7d` |
| Observed-state baseline, unchanged | `de735e3d272d2640e443176ccd9b5a670599c2a9f4d16067f58e40643ba47703` |

The v2 manifest pins all original v1 files and its original manifest, plus new v2 files. Building v2 first verifies original v1; it never runs the v1 generator or writes v1 files. Original reports remain historical records; only documentation/tracker updates point new attempts to v2.

## Actual local verification

- **12 isolated PowerShell filesystem tests pass:** actual AppData reproduction, original v1 hidden-ancestor failure, corrected hidden ancestor/hidden ACL target, missing paths, mandatory absence rejection, injected inaccessible/ambiguous I/O errors, actual NTFS junction and descendant rejection, symbolic-link reparse metadata, inherited/unsafe ACL rejection, hidden sentinel, directory collision, non-directory ancestor, and full fresh Prepare flow under a hidden synthetic root.
- **23 Node tests pass:** thirteen copied safety tests, three new recovery/integrity tests and seven existing managed candidate-contract tests. Target/TLS, credential handling, encryption, command bounds, migration order/checkpoint/no-replay, preservation, authority restoration and exclusive receipts remain intact. No SQL execution or native acceptance replay.
- PowerShell parser passes operator, shared helper and filesystem tests without invoking an operator action.
- Corrected `Check` passes real local package/resource bindings and reports `OFFLINE_BINDINGS_VERIFIED_NO_CONNECTION` / `BLOCKED_RECOVERABILITY_UNBOUND`.
- All original v1 pins and all sixteen managed candidates verify unchanged. SQL parsers retain the already-known catalogue-dependent 0013 diagnostic; no native scenario was rerun.
- Package and changed-file whitespace checks pass. No application build is relevant to this local launcher-only change.

Test limitations are explicit: access-denied/symbolic-link branches use deterministic metadata/error injection; actual hidden directories and a real NTFS junction are exercised. An initial attempt to apply an unsafe ACL fixture was refused with SeSecurityPrivilege; no privilege was enabled. Final unsafe-descriptor rejection is in memory. Read-only ACL inspection confirms all retained failed-test fixtures still have exactly two private rules and zero Everyone rules; no repair/deletion was needed. Real capture Prepare was not run by the agent; only its filesystem flow was exercised under the isolated fixture.

## Exact corrected owner commands

Use the existing supported private PowerShell terminal and execution policy. Do not clear NODE_OPTIONS or enable privileges, change policy, detach a process or bypass a lean-ctx rejection. The correction grants no additional execution authorization.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$release = '36f3dcfc08e3f31ea1623e2ce05926deb8e14fd1727c2cc72b9f6de15c0de8ae'
& .\scripts\same-project-upgrade-v2\operator.ps1 -Action Check -PackageSha256 $release
& .\scripts\same-project-upgrade-v2\operator.ps1 -Action Prepare -PackageSha256 $release
```

Prepare always creates a **new** private GUID attempt; retain any failed/older path. Copy only the returned path into `$capture`. Do not reuse a v1 partial attempt or invent a path.

The following Stage A command is prepared **for separate backup/sensitive-read authorization**, which this path-fix task does not grant. All original route/CA/privileged-login/private-terminal/quiescence/independent-passphrase-escrow confirmations remain required. Maintain the supported 15min operator window; a 120s wrapper is insufficient and must not be bypassed.

```powershell
$capture = 'EXACT_NEW_PRIVATE_PATH_RETURNED_BY_V2_PREPARE'
& .\scripts\same-project-upgrade-v2\operator.ps1 -Action Backup -PackageSha256 $release `
  -CaptureDirectory $capture -ConfirmCurrentProjectCA -ConfirmSessionPoolerRoute `
  -AcknowledgePostgresLogin -ConfirmPrivateTerminal -ConfirmQuiescence `
  -AuthorizeSensitiveAuthBackup -ConfirmIndependentPassphraseEscrow
```

Confirmation token, unchanged: **`SAME-PROJECT-BACKUP-V1:gllsiklbvqpxzucvkehw`**. Database password and independent backup passphrase are prompted masked; neither belongs in argv/chat/files. V2 package hash is recorded in authorization/receipts. No backup was performed here.

The existing A→B→C→D→E strategy, sensitive backup permission, private custody, TLS verify-full, current target/route/CA, exact SQL pins, Auth/data preservation, actual restoration proof and separate managed authorization remain mandatory. Export/integrity alone cannot authorize migration. SYNTHETIC_NATIVE_ACCEPTANCE_PASSED remains closed; historical 0008/0009 identity remains UNKNOWN; faithfulUpgradeAccepted=false; managedMigrationAuthorized=false. Full MVP scope and deferred commercial/legal decisions remain intact.
