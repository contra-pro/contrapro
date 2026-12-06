# B2 private review failure: diagnosis and pinned recovery v2

2026-11-28 UTC. **Local read-only diagnosis/offline implementation only. No owner passphrase requested, real sidecar decryption, remote connection, SQL, initialization/startup, restore, migration, deletion, policy change, VM provisioning, commit or push.** Stage A/B1 success and all sixteen managed candidates remain intact. Stage D stays blocked.

## Evidence-supported diagnosis

Original package: `4dedcf6e2fae9f9ef8e4781ac8051cfee4a41f55686392966c6388f938e2e2b3`.

Original private child: `capture/b2-review-v1`, where capture is the existing `attempt-20261128T000836Z-6921e309284844a6a70de667201fcc19` under ContratPro-SameProject-upgrade.

The directory has **exactly one file**: started.json, 127 bytes, created `2026-11-28T15:56:09.4828209Z`, SHA-256 `2a6ae8eee9604c94da45993da2c257177571374d2c7d73156fd3a034b64e6a21`. It contains the expected package hash and REVIEW_STARTED_NO_RETRY marker. Ancestor/reparse checks and owner/SYSTEM-only directory/file ACLs pass. No diagnostic, exit receipt, compatibility/preservation plaintext, command marker, schema SQL, sequence/journal output, profile or review receipt exists.

Original package/source/native-resource/A/B1/archive/quarantine/TOC pins verify. All five sidecar ciphertext hashes still match the values measured after Stage A. Their public CPBACK01 headers/size boundaries pass; **no GCM authentication was repeated**. No demonstrated integrity failure warrants reopening A/B1 or completed evidence collection.

**The precise original exception is not recoverable from V1 evidence.** V1 caught every error in its CLI and emitted one generic line, with no phase/error receipt. That diagnostic defect is confirmed. The failed operation is bounded to the code after the started marker and before the first durable compatibility output:

| Stage | What the evidence establishes |
|---|---|
| Package/runtime/archive binding and review directory check | Reached/passed before V1 wrote started.json. Current independent pins/ACLs also pass. |
| Passphrase presence/minimum or transport | Not recorded; possible failure point. No inference that the owner's passphrase was wrong. |
| Sidecar reads, GCM authentication, wrapper/hash validation, UTF8/pre-post/receipt comparisons and JSON decoding | Not recorded; any could have failed before output persistence. |
| First plaintext write | Also possible; no successful write is present. No specific access/I/O error was retained. |
| Schema/sequence/journal extraction and profile generation | Not reached by the verified V1 code order: these require earlier private files/command markers that are absent, and V1 does not delete them. |
| PostgreSQL/native restore | Not entered. No destination exists and port54339 has zero listeners. |

Zero **durable authenticated sidecar outputs** are proven. V1 may have authenticated anywhere from zero to five sidecars in memory before stopping; the marker cannot resolve that. There is nothing trustworthy to reuse as a completed private review. Existing B1 quarantine remains private and unchanged; there are no additional sensitive partial files in the failed child. Do not call this a proven cryptographic/encoding/password failure.

The owner terminal shows the synchronous Node invocation returned failure; V1 did not retain its numeric PID/exit receipt. A current local process check finds **zero matching V1 Review Node processes**. No pg_restore command marker exists and the review code could not launch it before the absent output files. No server was initialized or requires shutdown. The original PID cannot be reconstructed from missing metadata.

## Implemented recovery, without rewriting V1

New immutable directory: `scripts/b2-private-review-recovery-v2`.

New package SHA-256: **`70e81cb3393ec8a8c2aa4f222792ff75de83a3054a9354cb341b63eb0367b471`**.

The new package pins the complete original package and all original files/resources, the exact failed marker and unchanged sidecar ciphertexts. Original directory remains untouched. New execution uses **capture/b2-review-recovery-v2**, exclusively created; no reuse, overwrite or automatic retry.

Production changes:

1. Exact original-failure/ciphertext checks before any secret prompt. Changed old evidence stops recovery rather than being adopted.
2. Explicit strict UTF8→base64 transport from the private masked PowerShell BSTR to Node. Base64 is **credential-equivalent, not encryption**; never logged, persisted, passed in argv or inherited by pg_restore. No trimming, normalization, case folding or BOM removal. The original KDF/cipher/format/limits are unchanged. UTF8 buffers/BSTRs are cleared; managed strings cannot be reliably erased. Existing enforced environment/runtime protections are never cleared.
3. Exclusive per-stage progress records before/after input validation, reads, authentication, unwrap/hash binding, UTF8 decoding, persistence and profile phases. No key hash/length, raw error message, SQL definition or Auth row is recorded in diagnostic metadata.
4. Every successfully authenticated **and output-bound** sidecar has a private durable stdout artifact and receipt with original process/ciphertext/output bindings. Later failure retains completed results for a specifically reviewed future continuation. Authentication alone is distinguished from durable accepted output.
5. New failure receipt records the precise stage and safe code, completed sidecar names/counts, timestamp and no-retry status. It explicitly does not assume an incorrect owner passphrase. Node prints only that sanitized stage/code. PowerShell separately records encoding/launch/returned exit metadata without the exception's secret-bearing message.
6. Private source extraction/profile generation continues using the already prepared algorithms once authentication succeeds. Native profile/restore code is byte-identical to V1; target/TLS/SCRAM/path/ACL/PID/isolation/resource/transaction/preservation/grantor safeguards remain unchanged. A/ B1 are not replayed.

These are repairs to the demonstrated diagnostic gap and tested transport hardening, **not a claim that Unicode transport caused the original failure or that cryptographic acceptance has now passed**. Another authorized run is needed to establish the exact input/authentication/profile outcome. Reauthentication of sidecars is necessary because V1 left no accepted outputs; original archive authentication is not repeated.

## Offline tests and actual checks

- **22 Node tests PASS:** sixteen preserved safety/restore-contract tests plus six recovery tests. Synthetic cases cover Unicode/BOM/whitespace/combining marks, no normalization, malformed base64/UTF8/NUL/minimum rejection, envelope tampering/wrong synthetic key, safe phase diagnostics, exact private hash binding, durable progress before later I/O failure, exclusive retry rejection, old-checkpoint drift/unverified-file rejection and original artifact/native guard integrity.
- **Ten real PowerShell→Node synthetic comparisons PASS**, using PowerShell7.7.0/64-bit on this agent environment: five public ASCII/accent/Arabic/emoji/BOM/combining/space fixtures through both V1 raw BSTR/env transport and new encoded transport. No owner input or secret was used. This demonstrates the mechanisms locally; it does not establish the owner's earlier Read-Host input or terminal behavior.
- Approved **Check** action on the recovery entrypoint passes and parses/runs the production PowerShell file, verifies original evidence/source/resource bindings and leaves nativeNetworkIsolated=false/Stage D blocked. No Review, decryption, CLI extraction or native action executed.
- Package/new-file whitespace and original source/candidate hashes verify. Synthetic test artifacts are retained separately in workspace .verification; no partial owner evidence was deleted.
- **Parser-helper limitation:** lean-ctx rejected `& ./scripts/b2-private-review-recovery-v2/verify-powershell.ps1` as not allowlisted. The entire initial five-command batch was rejected before execution. That helper was not retried or rerouted; no allowlist/execution/security policy was changed. Subsequent independent permitted Node tests, synthetic transport tests and the actual production Check ran successfully. No parser-helper PASS is claimed.

## Native isolation: observed blocker and minimum supported preparation

Read-only local observations:

- Windows10 Enterprise build19045; seven non-loopback addresses; four up adapters (one hardware, three virtual). No IP/MAC/SSID values were exposed.
- Hyper-V management/compute services are present. Get-VM, New-VM, Get-VMNetworkAdapter, Remove-VMNetworkAdapter and Start-VM cmdlets are available; none was used to create/start/alter a VM.
- No WindowsSandbox executable at the standard path. PowerShell7 is available in the tested environment despite absence from the default Program Files path.
- Observed free RAM **1,874,366,464 bytes (1.75GiB)**, below the unchanged 2GiB native gate. Port54339 is free and the proposed native destination is absent. Capacity/port observations need a fresh check later.

**Current host Native Restore remains NO-GO.** Virtual adapters count under the existing gate; physical cable disconnection alone is not guaranteed to satisfy it. No adapter is ignored/whitelisted and the gate is not replaced by a mere claim that the server listens on loopback. No firewall, network setting, service, feature or policy was changed.

Prepared supported path: an **owner-approved local Hyper-V Windows guest with zero virtual network adapter devices**, created from an approved clean existing Windows image, with no host adapter/firewall changes. This is a disposable local isolation environment, not another hosted Supabase project. A disconnected virtual switch alone is insufficient if the guest still has assigned non-loopback addresses. The unchanged B2 gate must actually pass inside the guest.

The versioned `offline-handoff-plan.json` records required inputs, whitelist and acceptance conditions. It was not executed. Before any guest/handoff:

1. Bind approved clean VHDX path/SHA, guest/output location, existing image entitlement and explicit local VM provisioning authorization. Do not reuse another application's VM/database disk.
2. Provide at least4GiB guest RAM with sufficient host reserve; require the original minimum2GiB free **inside the guest** and10GiB free disk before native startup. Current host free memory is insufficient to claim this ready.
3. Stage only exact pinned code/dependency/resource files, specifically pinned Node/client tools/DLLs/public CA and a compatible PowerShell7 runtime. Never map the whole repository/user profile/install root; exclude .env/.env.local, credentials and all other application/D2 data.
4. Separately authorize transfer of the accepted private quarantine/evidence using owner-controlled encrypted custody. Preserve source byte hashes and fixed paths or prepare a reviewed rebinding. Create guest-owned/SYSTEM-only ACLs on copied private evidence; do not weaken host ACLs or copy the owner's secret environment.
5. Verify zero guest NICs, unchanged network gate, paths/pins/private ACLs/resources and fresh destination before requesting the native rehearsal. No A/B1 replay is needed when accepted bytes transfer intact and hashes verify.

If no approved clean image/capacity/isolated guest exists, that is the exact remaining isolation prerequisite. This batch does not provision it, install Windows features/software, use Docker/paid infrastructure or change host networking. Review recovery itself is local-only and does **not** require disabling the host network; native execution remains separately gated.

## Exact next owner action

**Conditional GO for one separately authorized private recovery Review**. No actual root cause requiring key correction is proven, and no sensitive decryption is authorized by this preparation. Use a private non-transcribed supported PowerShell process; never send the passphrase to Codex/chat or clear enforced policies.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$package = '70e81cb3393ec8a8c2aa4f222792ff75de83a3054a9354cb341b63eb0367b471'
& .\scripts\b2-private-review-recovery-v2\session.ps1 -Action Check -PackageSha256 $package
& .\scripts\b2-private-review-recovery-v2\session.ps1 -Action Review `
  -PackageSha256 $package -ConfirmPrivateTerminal
```

Confirmation: **`B2-PRIVATE-REVIEW-RECOVERY-V2`**. Passphrase is entered only at the masked local prompt. New attempt is bound to the preserved V1 marker and the current ciphertext hashes. On failure, stop; share only sanitized stage/code or receipt metadata, never secret/SQL/data contents. Do not retry an existing recovery directory.

Native Restore is **NO-GO** until a completed authenticated profile has zero blockers/private approval, adequate isolation/resources and separate initialization/SQL/restore authorization. Managed recoverability/readiness are still unproven; Stage D remains blocked. No historical source identity is invented. Entire original MVP, closed synthetic acceptance, A6/provider/infrastructure work and deferred payment/pricing/legal decisions remain intact.
