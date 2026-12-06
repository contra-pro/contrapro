# B2 fresh attempt binding V3 — 2026-11-28 UTC

**Prepared offline; conditional GO for ONE separately authorized fresh Review.
No actual Review/decryption was executed. Stage A/B1 remain closed. Stage D stays
BLOCKED.** Full MVP scope, UNKNOWN historical provenance, sixteen managed
candidates and closed synthetic native acceptance are unchanged.

The owner confirms that the preceding V2 input was the database password rather
than the original backup encryption passphrase. Existing receipt evidence remains
unchanged: `secret-input / SECRET_INPUT_MINIMUM`, zero authenticated sidecars and
no decryption. This update records the owner's explanation without editing or
reinterpreting the historical receipt. The immutable V2 attempt directory
cannot be reused.

## Minimal successor and bindings

Package: `scripts/b2-fresh-attempt-v3/package.json`.

SHA-256: `5d960aa844eec23ae11fbc0beca2985643f60f2fb805a45be0bec7750e83e738`.

Upstream V2 SHA-256:
`70e81cb3393ec8a8c2aa4f222792ff75de83a3054a9354cb341b63eb0367b471`.

The successor imports the unchanged V2 secret validation, authenticated envelope,
review/profile logic and runtime protection. Its manifest pins those components,
the upstream package, native resources and hashes of all six original V2 failure
metadata files; it also requires the exact prior-attempt entry set. Original V1,
V2, Stage A/B1/archive/sidecar bindings are retained and verified. No original file
or evidence is edited, removed, renamed or reused as a writable output.

The operator supplies a new lowercase 32-hex GUID N identifier. Only the direct
child `b2-review-v3-<AttemptId>` under the existing private capture is permitted:

`C:\Users\lenovo\AppData\Local\ContratPro-SameProject-upgrade\attempt-20261128T000836Z-6921e309284844a6a70de667201fcc19`

Before prompting, Check/Preflight verify pins/runtime and prospective absence;
PowerShell verifies private ACLs, containment and every ancestor, exclusively
creates the directory and exclusively writes `attempt-binding.json` binding both
package hashes, ID and full path. Node revalidates it before delegating the review.
Existing directories, path traversal, reparse points and unsafe/inaccessible ACLs
fail closed. Directory/binding/receipt creation never overwrites an existing
entry. Each invocation requires explicit confirmation. There is no retry loop;
failure retains its own diagnostics and requires another authorization and ID.

The launcher supports Check and Review only. It performs no native initialization,
startup, restore or SQL. Review uses the existing authenticated archive quarantine
for bounded offline extraction only, preserving the original V2 behavior and all
native isolation/profile/recoverability gates. A later restoration handoff requires
separate preparation/authorization; this package grants none.

## Actual offline verification

- 8 new Node tests PASS: canonical ID/containment; independent attempts and existing
  directory rejection; binding tamper rejection; real junction rejection; failure
  before authentication with durable receipts; all five synthetic sidecars
  authenticated in a separate attempt; unchanged guard/review reuse and native
  action rejection; complete predecessor/resource/prior-evidence integrity.
- 6 existing V2 recovery Node tests PASS, including envelope rejection, Unicode
  input, safe diagnostics and failure evidence preservation.
- 11 synthetic PowerShell filesystem checks PASS: real protected ACLs, exclusive
  creation, independent attempts, duplicate/traversal/case/junction/linked ancestor/
  missing root rejection, inaccessible/unsafe descriptor rejection and unchanged
  previous evidence. Inaccessible/unsafe descriptors use deterministic in-memory
  injection; no unsafe principal is granted on disk.
- 10 existing PowerShell-to-Node synthetic transport comparisons PASS, covering
  Unicode, Arabic, emoji, BOM, combining marks and spaces.
- Actual new PowerShell Check PASS; full package/upstream/resource/evidence hashes
  verify. Executing Check parses the production launcher; filesystem tests load
  its shared helper. The previously blocked parser-only helper was not retried or
  rerouted. No execution/security policy was changed.
- Git whitespace check PASS. Synthetic fixtures remain under `.verification`;
  nothing was deleted. No real attempt directory was created.

The synthetic authentication test intentionally omits its synthetic Stage A
receipt and stops after all five envelopes authenticate, before profile extraction.
It does not claim real sidecar authentication, a completed real Review, restoration
or managed recovery.

## Exact operator commands

Use a private, non-transcribed PowerShell terminal under existing execution policy.
Check is non-decrypting. Review below is for a **separately authorized** attempt.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$packageSha = '5d960aa844eec23ae11fbc0beca2985643f60f2fb805a45be0bec7750e83e738'
& .\scripts\b2-fresh-attempt-v3\session.ps1 -Action Check -PackageSha256 $packageSha

# Only after separate authorization for ONE Review:
$attemptId = [Guid]::NewGuid().ToString('N')
& .\scripts\b2-fresh-attempt-v3\session.ps1 -Action Review -PackageSha256 $packageSha -AttemptId $attemptId -ConfirmPrivateTerminal
```

Confirmation token: **`B2-PRIVATE-REVIEW-FRESH-V3`**.
At the masked prompt use the **original backup encryption passphrase**, not the
Supabase database password. Never put it in a command, chat, file or history. Do
not reuse an ID or automatically rerun on failure; preserve the attempt for review.

**GO:** separately authorized local fresh Review with truthful private-terminal
confirmation and unchanged pins/protections. **NO-GO:** native restoration, remote
execution, managed recovery or Stage D. Existing native network isolation and
recoverability blockers remain intact; no network configuration was changed.
