# B2 V3 schema-extraction diagnosis and V4 recovery — 2026-11-28 UTC

**Conditional GO for one separately authorized, local checkpoint Review. Stage A
and B1 remain closed. Stage D, actual restoration and managed recovery remain
blocked. No real Review, additional sensitive decryption, SQL, startup, migration,
remote connection, deletion or network/policy change occurred in this batch.**

## Evidenced failure and authentication state

Original V3 package:
`5d960aa844eec23ae11fbc0beca2985643f60f2fb805a45be0bec7750e83e738`.
Failed attempt: `b2-review-v3-70afe97b2b8d4d5eb665e844ba47bdbf` under the existing
private SameProject capture. All 62 entries are now pinned read-only in V4.

The failure is a CLI tooling defect. The existing Review called
`pg_restore --schema-only <authenticated-quarantine.dump>` without `--file` or
`--dbname`. Its private stderr is exactly the 71-byte missing-output-destination
diagnostic: `pg_restore: error: one of -d/--dbname and -f/--file must be specified`.
Process receipt: PROCESS_FAILED, exit1, stdout0 bytes, terminationConfirmed=true;
stderr/stdout hashes match their receipt. Operator Node exit1 returned. Original
Node8212 and pg_restore9136 were absent at inspection; no listener54339 was found.
No SQLSTATE applies: there was no database operation. There is no evidence of an
encoding, timeout, output-bound, archive, ACL or database-authentication failure.

The durable 42-event journal confirms secret validation, four successful GCM
authentications/unwraps/decodes/durable output checkpoints, the authenticated empty
dump diagnostic, equal before/after snapshots, and decoded/private manifests.
All four verified-output hashes match their receipts, original sidecar ciphertexts
and successful source process receipts. The empty diagnostic's ciphertext hash
also matches. Snapshot hashes match Stage A. Thus all five authentications are
demonstrated, not inferred from the phase label. The archive was not reauthenticated
in this failed attempt; its previously authenticated B1 quarantine remains pinned.

Existing authenticated metadata records Auth2, Storage0/0, history13, 15 relevant
roles, 23 memberships, eight hash-valid Storage trigger definitions and 54
preservation relations. These are preserved private evidence, not newly collected
remote results or restoration proof. No raw routine, Auth row or private manifest
content is included in this report.

## Corrections and reuse boundary

New package: `scripts/b2-review-pipeline-v4/package.json`.

SHA-256: `fe0dd29efdad2370008f4516be24895e6cf849c66fefde1cff2bebba4b47ed94`.

1. All schema, sequence and journal text extractions explicitly use `--file=-`.
   No `--dbname`, connection argument or SQL execution is introduced.
2. A second defect was reproduced with an actual synthetic custom archive:
   `--table=migration_control.journal` exits0 but emits no journal COPY. Use
   `--schema=migration_control --table=journal --strict-names` together. Missing
   matches now fail instead of silently producing a later journal assertion.
3. New extraction wrapper retains fixed30s/4MiB limits, trusted pinned reader,
   SystemRoot-only child environment, exclusive private output/receipt creation
   and confirmed termination. It records arguments/limits/hashes/exit/signal and
   distinguishes process, deadline, output-limit, termination and invalid-UTF8
   failures. It neither increases limits nor accepts stderr warnings as success.
4. Every remaining Review stage gets a specific safe diagnostic code, a durable
   private bounded error diagnostic, progress events and isolated failure receipt.
   Public output never includes the private error message or extracted SQL.
5. Reuse only the exact already authenticated V3 checkpoints. Check verifies the
   V3 package/attempt binding, exact62-file entry set/hashes, source authentication
   events, original process/output/ciphertext hashes, empty diagnostic, A snapshot
   hashes, before/after equality and source exit/termination receipts. PowerShell
   checks the capture/source private ACLs and linked ancestors. Each fresh V4
   attempt exclusively copies verified outputs into its own protected directory
   with source-package/file lineage. No passphrase or further decryption is needed.
   Any drift fails closed; there is no fallback to unbound plaintext or automatic
   decryption/retry.

V1/V2/V3, all previous attempts and all sixteen managed candidates remain unchanged.
The V2 secret validation/cryptography/profile builder remain pinned and unchanged.
Synthetic tests execute the original validation and GCM logic before exercising
the corrected downstream pipeline. Unsupported roles/grantors/extensions/provider
dependencies/identifiers/sequence forms remain blockers. A valid blocked profile
is an honest Review result; profile production does not approve restoration.

## Actual end-to-end offline verification

The new synthetic builder writes a real, uncompressed PostgreSQL custom-format
v1.14 archive accepted by the **exact pinned**
`C:\Program Files\PostgreSQL\17\bin\pg_restore.exe` (17.11). The archive is
handcrafted test data, not a pg_dump export or a managed-database reproduction.
No server, pg_dump connection, initdb, local/remote SQL or installation is used.

Two complete synthetic flows use actual subprocesses: archive TOC listing,
original failing extraction, corrected schema extraction, sequence list extraction
and strict journal COPY extraction. They execute real synthetic GCM authentication,
source-lineage validation, fatal UTF8 decoding, actual SQL AST parsing, existing
role/bootstrap validation, profile generation/hash, restore TOC and final receipt.

Coverage includes ten schemas, provider Auth/Storage definitions, pgcrypto and
uuid-ossp references, roles/owners/default ACLs, grants/revokes, RLS/policy/trigger,
quoted/escaped identifiers, French/Arabic Unicode, multiline security-definer
routines/search paths, sequence42 and the exact foundation-journal contract.
The compatible fixture produces AUTHENTICATED_PROFILE_REQUIRES_OPERATOR_APPROVAL;
the event-trigger/network-provider fixture produces AUTHENTICATED_REVIEW_BLOCKED
with both provider/network blockers retained and the original definitions present.

Actual results:

- **9 new Node tests PASS**, including the two real full flows, original selector
  failures, exact real source/package/resource pin verification and independent
  failure receipts. One test covers all ten remaining stage failures.
- **16 existing B2 safety/profile tests PASS**, including wrong-key/corrupt-envelope
  rejection, role/grantor authority, provider/unknown-role classification, catalogue
  AST drift, RLS/grants, journal checksum and offline SQL-generation parsing.
- **11 new PowerShell filesystem checks PASS**: unique creation, protected ACLs,
  duplicate/traversal/case/junction/linked-ancestor/missing/inaccessible/unsafe ACL
  rejection and previous-evidence preservation. Unsafe/inaccessible descriptors
  are injected in memory; real junction/private ACL behavior is exercised.
- Actual V4 PowerShell **Check PASS**, including private source/capture ACLs and all
  upstream/candidate/tool/resource/evidence hashes, with no decryption or SQL.
- Whitespace PASS for new files and updated documentation. No previously rejected
  parser-only helper was retried or rerouted; running Check parses the production
  launcher, and filesystem tests load its helper under unchanged execution policy.

Mocked/fault-injected coverage is explicitly separate: all ten stage failures,
deadline/output-bound/termination/invalid-UTF8 classifications and unsafe ACL
descriptors. Passing mocked cases do not count as native restore acceptance. No
PL/pgSQL body compilation, row restoration, managed Auth/Storage fidelity, database
permission execution or network isolation has been demonstrated by this batch.
Synthetic fixtures/diagnostics are retained under `.verification`; no evidence
was deleted. The actual V4 Review was not run and no real V4 attempt was created.

## Exact next operator action

Use the existing private, non-transcribed terminal under its current policy.
Check is read-only. Review requires separate authorization for one new attempt:

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$packageSha = 'fe0dd29efdad2370008f4516be24895e6cf849c66fefde1cff2bebba4b47ed94'
& .\scripts\b2-review-pipeline-v4\session.ps1 -Action Check -PackageSha256 $packageSha

# Only after separate authorization for ONE local checkpoint Review:
$attemptId = [Guid]::NewGuid().ToString('N')
& .\scripts\b2-review-pipeline-v4\session.ps1 -Action Review -PackageSha256 $packageSha -AttemptId $attemptId -ConfirmPrivateTerminal
```

Token: **`B2-V4-REVIEW-PINNED-CHECKPOINTS-LOCAL-ONLY`**.
No passphrase/database credential is requested. Output goes only into the new
`b2-review-v4-<AttemptId>` private directory. Never reuse an ID or rerun a failed
attempt automatically. Retain every original and new receipt for review.

**GO:** one separately authorized local checkpoint Review; an actual target
profile may still identify legitimate compatibility blockers. **NO-GO:** native
restoration or Stage D. A privately reviewed exact profile, resolved provider/
authority/extension blockers, supported offline native network isolation, fresh
resource gates, separately authorized restore acceptance and a demonstrated
supported managed recovery route are still required. No firewall, adapter, VM,
hosted project, network configuration or native environment was changed here.
