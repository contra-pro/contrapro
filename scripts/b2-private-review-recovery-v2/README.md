# B2 private review recovery v2

Original v1 and failed marker are immutable inputs. Exact legacy cause is not
recoverable from v1's single started marker: it stored no stage/error receipt.
Do not label the owner's key incorrect or claim no authentication occurred in
memory. No durable authenticated output exists to reuse.

This package uses a NEW b2-review-recovery-v2 capture child. It pins the original
failure marker and unchanged sidecar ciphertexts, preserves all native guards,
and retains V1/profile/restore algorithms. New strict UTF8/base64 secret transport
preserves Unicode, whitespace and BOM without normalization. Base64 is sensitive
and is not encryption: never log/persist it. Only a masked local operator prompt
is used; no owner passphrase is requested by Codex.

Each stage and authenticated/bound sidecar has exclusive durable evidence. Failure
receipts contain only safe codes/phase/completed counts, never exception messages,
keys, lengths, reversible key hashes, SQL definitions or Auth records. No automatic
retry; original evidence is never overwritten. Future bounded recovery can bind
durable verified outputs rather than replay successful stages blindly.

Current batch did not decrypt any real sidecar. A new Review execution needs
separate authorization. It does not replay Stage A/B1, start a database or execute
SQL. Native lifecycle/isolation/managed recovery remain separately gated.
