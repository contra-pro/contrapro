# Stage A success review and Stage B preparation

**2026-11-28 subsequent state:** owner B1 succeeded and its actual receipt/quarantine/TOC/termination/ACL lineage is verified. Do not repeat B1. [Implemented isolated restore package, authenticated sidecar step, exact new entrypoint/hash, tests and native execution blockers](b2-isolated-restore-package-v1.md) now supersedes the earlier planning-only B2 next step. New sensitive review/native execution is separately authorized; Stage D remains blocked.

2026-11-28 UTC. **Stage A local receipt/ciphertext review PASS. GCM authentication, archive-content review and restoration remain NOT EXECUTED.** No remote connection, SQL, backup replay, decryption, restore, PostgreSQL startup, migration, deletion, commit or push in this review. D1/D2/faithful/semantic work was not reopened. Original evidence, v1/v2 packages and all sixteen managed candidates remain intact.

## Actual reviewed evidence

Capture: `C:\Users\lenovo\AppData\Local\ContratPro-SameProject-upgrade\attempt-20261128T000836Z-6921e309284844a6a70de667201fcc19`.

V2 package: `36f3dcfc08e3f31ea1623e2ce05926deb8e14fd1727c2cc72b9f6de15c0de8ae`.

Read-only review used only whitelisted small non-secret JSON receipts, directory/file ACLs, file metadata and streaming hashes of ciphertext. No encrypted file was decrypted; only the public eight-byte CPBACK01 format marker was inspected. No passphrase/password, Auth record or routine definition was requested or printed. The local review helpers are `.verification/same-project-stage-a-review.ps1` and `.verification/same-project-stage-a-review.mjs`; they have no decryption/client-launch action.

| Evidence | Verified finding |
|---|---|
| Capture protection | Ancestor/link checks, owner/SYSTEM-only protected base/attempt ACLs and private ACLs of all 14 files pass; no linked or unexpected entry. |
| Authorization/receipt binding | Exact project, V2 hash, stage/action, required operator acknowledgements, 15min authorization window and receipt/start chronology match. |
| Final status | BACKUP_EXPORTED_RECOVERY_NOT_PROVEN; completed `2026-11-28T00:14:09.694Z`; recorded run elapsed 43.983s. |
| Receipt SHA-256 | `807c48628ae701c7e921295e8e456e3de499d1b2534424becefbd0bad264f34e`. |
| Archive | `database.dump.enc`, **505,448 bytes** (493.60 KiB); actual ciphertext size/hash match both final receipt and dump-process receipt. |
| Archive SHA-256 | `28d5daf7211f2ae7e1f6e03921188a7fc6e3635154771bec71869e72381897d3`. |
| Dump | ENCRYPTED_DUMP_CAPTURED, PID 4632, exit 0, terminationConfirmed=true. |
| Four catalogue/preservation clients | All CAPTURED, exit 0, terminationConfirmed=true, recorded empty-stderr SHA-256. PIDs 15840/11388/15264/4204. None of the five recorded PIDs was currently present at review; no process was terminated. |
| Pre/post consistency | Compatibility output hashes equal each other and final receipt's compatibilitySha256. Preservation output hashes equal each other and final receipt's preservationSha256. |
| Capture freshness for B1 | No started-B/quarantine/TOC/B receipt exists; only the fourteen expected A files are present. First B1 attempt is eligible; no retry/replay is proposed. |
| Gates | recoveryProven=false, faithfulUpgradeAccepted=false, managedMigrationAuthorized=false; pinned readinessBindings=null. |

Six ciphertext files exist with valid public format markers: before/after (15,342 bytes each), preservation-before/after (7,598 bytes each), database archive (505,448) and dump diagnostic (52). Their current hashes were measured without decryption. Only the archive ciphertext hash has an original expected value in A's receipt. Sidecar receipts contain **plaintext output hashes**, not original ciphertext hashes; their authenticated linkage still needs private decryption and comparison against those recorded plaintext hashes. Fresh salts/nonces correctly make pre/post ciphertext hashes differ even though recorded plaintext hashes match.

This is recorded execution evidence plus independently verified local pins, ACLs and ciphertext hash, not a signed remote attestation. Matching ciphertext SHA-256 is not verification of an AES-GCM tag, pg_dump archive contents or recoverability. No such result is claimed.

## Compatibility findings supported now

The verified, unchanged Stage A implementation reaches its final receipt only after both private snapshots pass the pinned checks and compare equal. Thus the following are **recorded Stage A validation passes**, while independent authenticated inspection of their encrypted observations is pending:

| Gate | Evidence-supported status / remaining boundary |
|---|---|
| Target/version/history | Recorded postgres session/effective principal, database postgres, server 170011, READ ONLY/repeatable-read context; exact original thirteen-version 0000–0012 predecessor and baseline routine/expression/role/column/default-ACL guards passed. This does not identify original 0008/0009 bytes. |
| Platform shape | The validator required id=uuid and state=text; both snapshots passed. The former unobserved-type condition now has a recorded validation result, rather than remaining wholly unknown. Direct encrypted-observation review follows. |
| Supautils | Required configured storage.objects policy hook and relevant role-membership predicate passed. Configuration presence does not prove successful managed CREATE POLICY or provider hook behavior; no DDL probe ran. |
| Effective authority | The exact pinned requiredAuthority predicate and baseline role/grantor/default-ACL assertions passed. This is not blanket permission or proof that every future CREATE/ALTER/GRANT succeeds. Provider owner/ACL details remain encrypted for review; no provider-owner workaround is authorized. |
| Storage controls | The query captured bounded bucket/object trigger definitions and provider owner/ACL metadata; completeness/count guards passed. **Trigger semantics were not read here** and remain a C-readiness blocker until private authenticated review. |
| Drift/scope | Recorded original metadata/predecessor guards, no unexpected schema/dependency count under the specific scoped predicates, and equal complete pre/post compatibility outputs. This is not proof of absence of every possible dependency. |
| Auth/Storage | Receipt records exactly **two Auth users**, zero Storage buckets and zero objects. The no-byte-export branch is therefore supported for this backup snapshot, without claiming Storage is still empty at a future migration window. |
| Preservation | Exact pre/post aggregate output hashes match, and the pinned supervisor compared the table count/sorted multiset records before export success. Raw aggregate observations are still encrypted; restoration cannot be compared until those are authenticated. No Auth records were displayed. |

The dump is internally snapshot-consistent; surrounding queries use separate snapshots under owner-attested quiescence. Matching pre/post outputs detect drift but do not enforce a global write freeze or rule out arbitrary intervening ABA changes. Old backup evidence must not be presented as current-state evidence if writes resume before D.

## Stage B1: exact original V2 action

**GO for one separately authorized local B1 AuthenticateArchive attempt.** This review itself does not authorize execution/decryption. Use the supported private PowerShell process and unchanged execution policy; never clear an enforced environment hook or bypass a rejection. No database password is required. The existing passphrase is entered only at the masked local prompt, never sent in chat or placed in argv/files.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$release = '36f3dcfc08e3f31ea1623e2ce05926deb8e14fd1727c2cc72b9f6de15c0de8ae'
$capture = 'C:\Users\lenovo\AppData\Local\ContratPro-SameProject-upgrade\attempt-20261128T000836Z-6921e309284844a6a70de667201fcc19'
& .\scripts\same-project-upgrade-v2\operator.ps1 -Action AuthenticateArchive `
  -PackageSha256 $release -CaptureDirectory $capture -ConfirmPrivateTerminal
```

Confirmation token: **`SAME-PROJECT-ARCHIVE-INTEGRITY-V1`** (deliberately unchanged, bound to the V2 package hash).

The reviewed V2 action verifies original pins/private path/ACLs, requires 3 GiB free disk, matches the A receipt and encrypted archive hash, writes a new exclusive started-B marker, decrypts/authenticates the complete GCM envelope into private `authenticated-quarantine.dump`, and only after successful authentication runs pinned `pg_restore --list` with **no database argument and a minimal non-connection environment**. It checks required schemas and Auth users/identities/history TOC entries, then records hashes/process termination in a new `receipt-B-integrity.json`. Listing has 30s/4 MiB bounds; decryption is bounded by archive size (1 GiB maximum), not a claimed 30s cryptographic timeout. No PostgreSQL server or SQL is involved.

Expected success is **ARCHIVE_AUTHENTICATED_LISTED_RESTORE_NOT_PROVEN**. A plaintext quarantine remains private and sensitive; do not copy/display it. On any failure, preserve all artifacts, do not consume an unauthenticated/partial quarantine, and do not retry automatically. Original A files are never overwritten.

### What B1 does not do

V2 AuthenticateArchive authenticates **only database.dump.enc**. It does not authenticate/decrypt the other five encrypted files or independently review provider semantics. Before B2/C, separately authorize a bounded, local-only sidecar review, with a pinned procedure/tool, to:

1. Authenticate before.enc/after.enc and compare recovered stdout hashes against the matching process receipts/A receipt; verify recorded stderr and private equality without printing raw definitions.
2. Privately review actual Storage handler definitions, owners, ACLs, roles/memberships/extensions and restore dependency facts; confirm the narrow 0021 PNG delta is compatible with controls. No remote query/DDL is needed for these captured observations.
3. Authenticate preservation-before/after, verify recorded hashes/equality, and retain the private count/multiset manifest for later restored-data comparison. Do not display record hashes alongside personal records.
4. Authenticate dump-diagnostic.enc and privately confirm empty diagnostics; do not expose raw diagnostics.
5. Privately inspect the authenticated archive TOC and required schema definitions with bounded, non-executing tooling to select a recovery profile and required extension/provider resources. TOC presence is not table contents, an Auth count check or a restoration test.

That sidecar/recovery-profile action is **not an existing V2 action**. No nonexistent command is supplied and no unpinned decryption snippet should be improvised. It can be prepared offline and bundled with the next local Stage B authorization; it does not require recollecting D1/F evidence or replaying the backup.

## Stage B2: minimum practical isolated restoration

No second hosted project, retained D2 cluster or other application's database is needed or permitted. The minimum useful destination is a **new disposable local PostgreSQL17.11 cluster** after archive/sidecar/dependency review and separate provisioning/SQL authorization.

| Binding | Proposed minimal profile; not created |
|---|---|
| Resources | Read-only bin/share/lib from `C:\Program Files\PostgreSQL\17-EtsyHunter-Test`; matching V2-pinned pg_restore/psql from PG17. No existing installation/data/service modification. |
| New private root | `C:\Users\lenovo\AppData\Local\ContratPro-B2-restore\pg17-54339`, currently absent; must refuse any pre-existing path/adoption and recheck ancestry/ACLs at execution. |
| Server/database | New owner-controlled cluster; loopback IPv4 127.0.0.1:54339 only; database contratpro_b2_restore, dedicated bootstrap login and independent disposable SCRAM credential; local TLS CA/leaf with exact SAN/verify-full, no global trust change. |
| Outbound isolation | Bind a supported isolation mechanism for the native PostgreSQL process and privately review restore-time hooks/defaults/extensions. Loopback listening and a Node socket guard do not prevent a PostgreSQL routine from making an outbound connection. If native egress isolation cannot be established, B2 stays blocked; no firewall/policy changes are made here. |
| Memory/concurrency | shared_buffers 128 MiB, work_mem 4 MiB, maintenance_work_mem 64 MiB, max_connections 8, bounded parallelism; two or three local connections sufficient for restore/verification, no rerun of D2 concurrency scenarios. |
| Execution | One controlled lifecycle with exact data-path/PID/port identity, new exclusive receipts, bounded restore/verification and verified shutdown on failure/success. No Windows service, unrelated process termination or automatic retry. |
| Data scope | Restore the **actual backup's 0000–0012 prefix**, histories, application data, two Auth users and required associated rows, ownership/grants and zero Storage metadata baseline. Do not run 0013–0028 or reseed the synthetic D2 baseline in B2. Real development Auth verifiers/session material in the archive remain sensitive, even in a disposable local cluster. |
| Recovery profile | Authenticated TOC/schema review first; exact roles/non-password attributes/memberships/owners/default ACLs/extensions and dependency plan. Do not flatten ownership or disable triggers/RLS, alter replication_role, restore over the source, or silently omit unsupported objects. Any filtered/translated provider artifact needs explicit lineage and scope limitations. |
| Comparison | Against authenticated source manifests: every covered table count and sorted multiset including duplicates, two user IDs/canonical relationships privately, associated Auth records, application rows, histories/journal, sequence values, constraints/indexes, triggers/RLS/grants/owners. No record/credential output. |
| Finish | Record actual restore results/profile/archive/tool hashes, constraints/ownership/preservation and shutdown. Retain original evidence and cluster until separate cleanup approval. A successful data load alone does not prove managed recovery. |

### Actual local measurements and requirements

Read-only measurement at `2026-11-28T00:17:32.826Z`:

- Available RAM **2,541,494,272 bytes (2.37 GiB)**; total visible RAM 8,458,571,776 bytes; four logical processors.
- Free C: disk **33,075,789,824 bytes (30.81 GiB)**. Proposed port54339 had zero listeners; this is an observation, not a reservation.
- Existing postgres/initdb/pg_ctl/psql file versions all **17.11**. Rechecked **1,535** previously pinned bin/lib/share resource files (40,695,411 bytes), all hashes match. Bootstrap catalogue major17. No installed program was executed and no existing data directory or retained D2 cluster was accessed.
- Reused resource manifest SHA-256: `48b3b18de9228ce9071064eab7ffe4506e2c027272503c78c2a1a96484682848`.
- Native extension controls include plpgsql, pgcrypto, uuid-ossp and pg_stat_statements. Supautils, pg_graphql, pg_net and supabase_vault controls are absent. Their necessity for this archive is not assumed; the actual TOC/schema dependency review must decide.

Keep a fresh gate of **at least 2 GiB available RAM and 10 GiB free disk**, plus a free port and unchanged resources before B2 initialization/start. Current measurements meet that planning floor, with limited RAM headroom; do not stop other applications automatically. Estimated use for a small scoped native restore is roughly 0.5–1 GiB RAM and an initial 0.1–0.5 GiB cluster, with a planned 2 GiB session-artifact check, 64 MiB per-session temp-file cap and bounded WAL/logs. These are planning estimates/checks, not measured restore peaks, OS quotas or a decompressed archive-size guarantee. B1 adds approximately 505,396 expected quarantine bytes if authentication passes, plus bounded TOC output. Compression means ciphertext size alone cannot prove restored disk requirements.

Native PostgreSQL resources are adequate for a **conditional relational/data restoration rehearsal**, subject to the authenticated profile. They cannot reproduce all managed Supabase services/hooks. If required provider extensions/DDL cannot be represented faithfully with installed resources, stop and choose a separately approved compatible **local** Supabase environment or an explicitly scoped relational-only adaptation; no software install/Docker provisioning is authorized or assumed. No second hosted project is proposed.

## Remaining managed recoverability/readiness blockers

1. B1 GCM/archive authentication and TOC validation are unexecuted; sidecar authentication/private semantics review is unexecuted.
2. Destination/profile, extension/role/provider compatibility and reviewed restore ordering are not yet bound; no actual restoration or preservation comparison exists.
3. A local bootstrap/superuser restore cannot prove a supported non-superuser recovery path into the existing managed project. Provider-owned Auth/Storage objects, Supautils, required permissions, conflicts/order and selective forward-repair/recovery need explicit supported procedures. Do not test restore over the source.
4. Database logical backup does not establish recovery of managed Auth configuration/signing keys/session behavior or Storage service/object bytes. Storage byte export is unnecessary only for this recorded 0/0 snapshot. Auth continuity/reauthentication and managed recovery coverage remain to be demonstrated without requesting secret keys here.
5. Independent/off-machine encrypted custody and passphrase escrow were operator-attested, not independently demonstrated by the available receipts. Verify owner-controlled custody without requesting its secret contents.
6. D requires fresh current-state/preservation/quiescence evidence, provider compatibility review, adequate recovery, final readiness and separate exact-package authorization. Historical 0008/0009 source identity remains UNKNOWN under the approved observed-state strategy; no new historical search is needed.

**Next action:** separately authorize the exact existing V2 B1 local archive authentication/listing command above. **B2 execution remains NO-GO until B1/sidecar/profile gates are satisfied and a disposable lifecycle is separately authorized. Stage D remains BLOCKED_RECOVERABILITY_UNBOUND.** No additional target query or backup replay is needed for this next step. Full original MVP, A6/manual/browser/provider/infrastructure and deferred payment/pricing/legal scope remain intact.
