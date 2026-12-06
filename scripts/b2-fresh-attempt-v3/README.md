# B2 V3: fresh immutable Review attempts

Minimal Review-only successor to pinned B2 Recovery V2. The V2 review, secret
decoder, cryptographic envelope, profile generator, runtime guard and hidden-aware
private filesystem helper are imported unchanged and hash-pinned. V1/V2 packages
and six existing V2 failure metadata files are verified and never edited.

Check verifies all package/resource/upstream/evidence bindings without decryption.
Each separately authorized Review requires a freshly generated lowercase GUID N
AttemptId and the token `B2-PRIVATE-REVIEW-FRESH-V3`. Only a direct child named
`b2-review-v3-<AttemptId>` may be created under the existing bound capture root.
No caller path, existing directory, junction, symlink, reset, overwrite or automatic
retry is accepted. Before the prompt, exclusive directory creation, private ACLs
and an exclusive immutable attempt-binding.json bind that ID, full path and both
package hashes. Failures leave the entire directory intact. Never reuse an ID.

Use session.ps1 -Action Check -PackageSha256 <reported-V3-hash>. For an approved
Review, generate `$attemptId=[Guid]::NewGuid().ToString('N')`, then invoke the same
session.ps1 with -Action Review, -PackageSha256, -AttemptId $attemptId and
-ConfirmPrivateTerminal. Use a private non-transcribed terminal. Enter the ORIGINAL
BACKUP ENCRYPTION PASSPHRASE at the masked prompt; the Supabase database password
is a different credential. Never send either credential to chat.

V3 does not authorize or expose native restoration actions. Stage A/B1 remain
closed. Native network isolation, reviewed-profile approval, restoration proof,
managed recovery and Stage D remain blocked. Review authenticates sidecars only;
it reuses the already authenticated archive quarantine for bounded offline
pg_restore extraction without a database connection. Each new attempt must
authenticate its own sidecars. Previous attempts are evidence, never input caches.

Offline tests retain synthetic filesystem/envelope fixtures under .verification.
No real Review or secret is used. The successful authentication test deliberately
stops after all five synthetic sidecars, before profile/native extraction.
