# B2 V4: complete offline Review from authenticated V3 checkpoints

V1/V2/V3 and all prior attempts remain immutable inputs. This release fixes
pg_restore text generation (--file=- on all three extractions) and strict journal
selection (--schema=migration_control --table=journal --strict-names).

Only the exact V3 source attempt 70afe97b2b8d4d5eb665e844ba47bdbf is eligible.
Its five successful authentications, four output/ciphertext/process-receipt hashes,
empty diagnostic authentication, before/after equality, Stage A snapshot hashes,
durable stage sequence, exit/termination and every source-file hash are mandatory.
The source is read only. New independent v4 GUID attempts receive exclusive copies
of those already authenticated checkpoints. No passphrase or additional sensitive
decryption is needed. Original passphrase validation/GCM logic remains unchanged
and pinned; synthetic tests execute it before the real extraction pipeline.

Check verifies package, tool, upstream, source lineage and private ACLs without
decryption. Review requires a fresh lowercase 32-hex AttemptId, private terminal,
and B2-V4-REVIEW-PINNED-CHECKPOINTS-LOCAL-ONLY confirmation. No directory reuse,
automatic retry, native startup, SQL execution or restoration action is exposed.

Every remaining Review stage has a specific safe error code and durable private
diagnostics. All extractions are stdout-only/no connection switches, fixed trusted
pg_restore, SystemRoot-only child environment, 30s/4MiB limits and confirmed child
termination. UTF8 decoding is fatal. Provider/extension/role/grantor/identifier/
sequence incompatibilities remain blockers. Profile generation is not semantic
approval or recovery proof. Stage A/B1 stay closed and Stage D stays blocked.

Synthetic custom archives are handcrafted, uncompressed PostgreSQL archive v1.14
readable by pinned pg_restore17.11. No PostgreSQL server/pg_dump connection is used.
They exercise actual TOC/schema/sequence/COPY extraction, Unicode, quoted objects,
multiline routines, provider dependencies, extension/role/owner/grant/RLS/trigger
classification and final profile receipts. Synthetic fault-injection tests are
separately identified; they never count as native restoration/provider proof.
