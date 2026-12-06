# Same-project package v2: hidden path preparation correction

Derivative of immutable v1 `6d1c3cb83ef4cb562f8b12af41763b5e52411b46b383615ef9c975d19f810e84`.
Only production behavior change: hidden-aware, fail-closed filesystem metadata
inspection shared by preparation, link/ACL validation and libpq sentinel probes.
`Get-Item -LiteralPath -Force -ErrorAction Stop` reveals hidden entries, without
overriding permissions. Access/I/O failures propagate; only explicit verified
ItemNotFound may mean absence. Existing links, junctions, symlinks, wrong ACLs,
out-of-root captures and existing authorization/receipt files remain rejected.

All SQL, policy, runtime, encryption and existing tests are byte-identical copies.
The new manifest pins original v1 and its sources, so old artifacts/evidence stay
intact. No migration candidate, target, TLS setting, credential channel, output or
time limit, token, backup permission or recovery requirement changes. Stage D
remains unbound and refuses execution before credentials/connection.

Run the parser and isolated filesystem regressions under the existing execution
policy. They create synthetic workspace fixtures only; fixtures are retained.
Access-denied and symlink cases include deterministic metadata injection; an
actual hidden directory, AppData and an NTFS junction are also exercised. No
permission enabling, symbolic-link policy change, real capture reuse or cleanup.

Exact release hash, Check/Prepare/conditional Backup commands and confirmed
diagnosis: `docs/same-project-prepare-path-recovery-v2.md`.
