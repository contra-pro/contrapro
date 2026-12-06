# B2 V2: exact DNS-only runtime compatibility

Offline-prepared successor to integrated-restore-v1. No upstream file is edited.
Both runtime guards allow absent/whitespace-only NODE_OPTIONS or the exact ordinal
value `--dns-result-order=ipv4first`. Neither trims, filters, resets nor writes it.
PowerShell validates before the first Node invocation; the Node dispatcher guards
every action and the native entrypoint retains its second guard. Extra Node
arguments and all previously rejected credential/debug/TLS environments remain
rejected. Only the internally generated B2 bootstrap credential is permitted in
the Initialize/PgCtlStart/Restore child phases; teardown retains its old contract.

`build.mjs` verifies the frozen V1 package before copying its unchanged SQL driver,
profile model and resource/isolation/approval guards. All generated files belong
to this new directory. New profile/runtime directories are fixed unique bindings;
private output creation remains exclusive. No old directory can be reused.

The new profile is deterministically derived from existing authenticated inputs.
`assertSemanticEquivalent` fails closed on any semantic difference from the
hash-bound previous profile. Only packageHash and the two named provenance links
may differ. All six previous profile files and all seven metadata files are pinned.
The compiled SQL, TOC and schema bytes must remain identical. No decryption occurs.

Tests use synthetic environment *data*, never environment overrides. Shared JSON
cases exercise both languages. The real-evidence test is read-only derivation;
no PostgreSQL connection, startup, SQL, restore or native acceptance occurs.
The owner guide is `docs/b2-session-proprietaire-hors-ligne-v2.md`.

Stage A/B1/V4 and synthetic D2 remain closed. Managed recovery is unproven.
Stage D remains BLOCKED. Preparation is not native execution authorization.
