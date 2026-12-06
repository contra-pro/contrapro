# B2 isolated restore package v1

Offline-prepared tooling. It grants no execution authorization and never enables
managed migrations. Original same-project v1/v2, native evidence and sixteen SQL
candidates are pinned/reused without modification.

Single entrypoint: `session.ps1`, actions Check, Review, Restore, Status, Stop.

- Check verifies B1 receipt/quarantine/TOC lineage, source/resource hashes only.
- Review (separately authorized) asks locally for the existing passphrase, GCM
  authenticates five remaining sidecars, verifies original output receipts and
  equality, extracts schema/sequence/journal metadata with pg_restore WITHOUT a
  database connection, and emits a private immutable profile/hash and blockers.
  No Auth rows or SQL definitions are printed. Owner must inspect the protected
  private schema/profile/Storage semantics. No secret is requested in chat.
- Restore requires the exact profile hash, zero blockers, private semantic and
  limited-scope approval, an offline native networking gate, free resources and a
  new fixed destination. It performs bounded initdb/TLS/SCRAM/start/full-object
  archive restoration and acceptance, then verified owned shutdown in finally.
- Status/Stop validate exact data path, executable, PID and postmaster start time;
  they cannot signal another cluster. No automatic retry/reset/cleanup.

Roles/database/schemas/extensions are explicit bootstrap transactions outside the
archive's single transaction. Schema TOC entries alone are replaced by exact
name/owner bootstrap (including default public); all ACL/comment/function/type/
constraint/index/trigger/policy/data/history entries remain. A source role,
unsupported extension/language/I/O dependency or grantor graph that cannot be
reproduced blocks initialization. Standard extension bootstrap is an explicit
native boundary: ownership of unarchived extension/provider objects is not
claimed proven. No blanket role grants, --no-owner, --clean, trigger disable,
replication-role override, migration replay or source write.

Native isolation mode is all non-loopback network interfaces down. The tool only
checks/monitors; it never disables adapters or changes firewall/security policy.
Loopback listen alone is not outbound isolation. Current connected workstations
must not run Restore. A separate approved isolated execution window is needed.

Fresh local bootstrap credential is generated in memory. A single exclusive
private initdb password file contains ONLY that new disposable credential; it is
removed immediately after initdb, not retained as evidence. No pre-existing file,
archive, receipt or cluster is deleted. All other new artifacts remain private;
cleanup needs separate approval. No source database password or provider key.

Initdb's initial local role is named postgres, preserving standard pg_monitor
grantor provenance. It creates a new private controller over the fixed local
TLS endpoint; postgres then receives its observed source NOSUPERUSER attributes
and PASSWORD NULL before archive import. No existing postgres cluster/login is
used. Builtin memberships are asserted, not replayed using fabricated ADMIN
authority. Other grants require their captured SUPERUSER/ADMIN grantor chain;
an unreproducible chain blocks the profile. Source roles may include privileged
roles, but HBA admits only the private controller and passwordless postgres;
SCRAM prevents the latter from authenticating after bootstrap. No native role
secret is copied from the managed target.

Results distinguish limited native relational restoration from managed Supabase
recovery/faithful-upgrade acceptance. Even success keeps Stage D blocked.
The native UTF8/C locale is an explicit boundary; it does not reproduce managed
en_US.UTF-8 collation or establish collation-sensitive application behavior.
Exact release hash, commands/tokens, B1 closure and limitations are documented in
`docs/b2-isolated-restore-package-v1.md`.
