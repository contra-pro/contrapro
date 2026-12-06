# Same-project upgrade package v1

Prepared offline for `gllsiklbvqpxzucvkehw`. This is not execution authorization.
See `docs/same-project-controlled-upgrade-v1.md` for the release hash, approval
stages, bindings, commands, recovery prerequisites and acceptance contract.

`operator.ps1 -Action Check` verifies only local pinned resources. `Prepare`
creates a new owner/SYSTEM-only directory; it does not connect or read a secret.
`Backup` needs separate sensitive-read/backup authorization and a quiescent
project. It performs minimal READ ONLY checks plus an encrypted custom archive,
with matching private aggregate preservation manifests before and after.
`AuthenticateArchive` decrypts to a private quarantine, authenticates the entire
archive, then runs `pg_restore --list` WITHOUT a database argument. It cannot
restore or establish recovery readiness. Failed quarantine files are retained
and must never be consumed. No operation automatically retries or overwrites.

The prepared D executor is intentionally unreachable: `readinessBindings=null`.
Neither `Execute`, supplied receipt files nor command switches can enable it.
Only a separately reviewed, re-pinned release after demonstrated recoverability
and final compatibility/readiness review can bind this stage. The immutable
managed SQL files supply atomic transaction/history/authority/preservation
checks; they are not approved by synthetic test success or by client GUCs.

The operator uses existing PowerShell execution policy. No bypass, background
process, global security change, environment-file loading or dependency install.
If policy refuses a command, stop and report it. Use a supported private operator
terminal; never remove an enforced preload/instrumentation/isolation setting.

Encryption envelope: CPBACK01, PBKDF2-HMAC-SHA256 (600000 rounds, random 16-byte
salt), AES-256-GCM (random 12-byte nonce), authenticated 36-byte header, trailing
16-byte tag. Independent minimum-24-character passphrase, escrow outside this
machine; no passphrase/password file. Native child environment contains only
fixed route/TLS/timeouts and ephemeral database password. JavaScript secret
strings cannot be reliably zeroed; only derived key buffers/BSTRs are zeroed.
Use a private non-transcribed terminal and owner-managed secure custody.

Offline tests use synthetic bytes and mocked/pure validation only. Parser
success is not native or managed execution. Complete D2 synthetic acceptance
and UNKNOWN historical 0008/0009 identities are unchanged.
