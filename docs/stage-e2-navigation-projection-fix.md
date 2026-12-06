# E2 — Clients and Vehicles navigation permission projection

**Live Clients follow-up PASS per owner:** new standalone build active127.0.0.1:3000/PID21244, navigation Clients=true with other8false, dashboard→Clients actual empty list0/no error/no write. [Bounded evidence and remaining work](stage-e2-clients-live-result-and-vehicles-next.md). This supersedes Clients live-pending text below, not Vehicles (still not activated) or broader per-action/role/tenant/UI acceptance. No further code/design/flag/grant change; server left running.

**Current startup recovery:** owner's real build failed because the managed preload wrote to inherited TypeScript stdout, not because of the navigation correction. [Confirmed defect/corrected preload and compile-only recovery](stage-e2-preload-stdout-recovery.md) now pass10 tests and a full synthetic production build. Previous navigation2056-test evidence retained, no real Clients result yet; server start requires new explicit authorization. No permission/flag/design change.

**Follow-up authorization:** owner now authorizes controlled stop/rebuild/standalone restart and read-only real Clients verification. [Exact operator sequence](stage-e2-managed-standalone-validation.md) supersedes approval-pending restart wording below for that window only. No new module/permission/data activation. Execution/outcomes still PENDING; no agent server stop or live API call.

2026-11-30 UTC. **AUTHORIZED LOCAL CORRECTION; MANAGED ACCEPTANCE PENDING OWNER RESTART.** Owner authorizes the minimal source correction/tests/build only. No migration, SQL execution, database grant/permission change, feature activation, design change, account/agency creation, provider send, commit, push or deployment in this batch. Existing E1/E2 evidence and complete MVP scope remain intact.

## Resulting behaviour

`apps/web/src/app/api/navigation/route.ts` retains its verified agency/canonical identity check and no-store response. One cookie-bound `componentAuthClient` uses this request's JWT for the existing navigation RPC and, only for individually enabled modules, the existing `clientPermissions` / `vehiclePermissions` adapters. The exact agency ID comes exclusively from the authorized server context; no query/body/role hint is used.

The complete nine-boolean raw navigation result is still validated. For Clients/Vehicles only, existing business permission RPCs become the authoritative **read** decision, including their established agency-scoped owner rule. A raw true navigation bit cannot override a denied permission RPC; a raw false bit no longer hides legitimately authorized owner/delegated read access. No owner privilege is synthesized in application code. The adapters' existing strict result/version/coherence validation is reused. Module off means false/no permission query; denied/malformed/error/transport result means false for that module, with no fallback to a role or raw bit. Both read queries may run concurrently, at most2 additional existing RPCs. Other seven modules, all action/write/signer/tenant controls, refresh/session handling and feature flags remain unchanged.

Only production source file changed in this batch is `apps/web/src/app/api/navigation/route.ts`; no change to SQL/navigation RPC, pure navigation model, role tables, configs/env files, UI or Auth controls. New `apps/web/src/components/navigation-permissions.test.ts` exercises the real GET implementation and existing parsing adapters with synthetic context/RPC boundaries, never live credentials.

## Tests and verification

- RED before correction: owner regression reproduced (expected true, received false); expanded30-test file had15 failures on old code. No prior migration or fixture was replayed.
- GREEN after correction:103 tests across6 targeted files passed, including30 new navigation cases and existing identity/SSR/client/vehicle/presentation boundaries. A later41-test run with corrected worker isolation also passed the30 new tests plus landing/legal-fixture checks.
- TypeScript: complete app no-emit review via the existing TypeScript API script PASS, exit0; no rejected inline `-p` command retried.
- ESLint: changed route/test PASS, exit0, max-warnings0.
- Full web suite: **2056 tests/121 files PASS**, exit0,77.42s, final corrected run. First run from the wrong cwd and without worker preload inheritance had2053 pass/3 fail: one file path ENOENT, two isolation-fixture guard rejections. These were verification-launch defects, not accepted failures or app changes. Launch cwd corrected to apps/web; supported Vitest execArgv preserves existing interpreter flags and explicitly propagates the unchanged isolation preload. No isolation marker fabricated, legal policy weakened or existing test skipped/modified. The3 formerly failing tests then passed in the41-test focused check, followed by the complete passing suite.
- Production build PASS, exit0,149093ms, webpack supported by installed Next16.4.6. Snapshot `.verification/e2b-0f871626`, receipt `result.json`, synthetic-only log `production-build.log`; no server started. The helper copies project sources without environment files, node_modules/build/cache directories or source symlinks, uses installed dependencies and the existing isolation preload to exclude real credentials/network. No dependency install. Build uses original production config in the copied source, not an isolated design preview.
- Original app `.next/BUILD_ID`, `.next/required-server-files.json`, next-env/config/tsconfig hashes unchanged before/after build. Owner listener observed at127.0.0.1:3000 PID21252 **both before and after** verification. No command targeted that server for stop/restart and its artifacts were not replaced. The copied app's own generated files remain only in its verification directory.

Coverage includes owner read access via actual permission decision, explicitly permitted delegated user, denied reader even when raw/owner-like bits are true, foreign URL agency ignored/server agency retained, permission42501 rejection, missing/invalid/unmapped/forbidden/onboarding context denial, canonical mismatch, context exception, module-disabled/incorrect-case flag, independent sibling failure, malformed/extra/coherence/version-invalid RPC data, transport exception, complete raw shape validation, unchanged seven capabilities and no-store. These are isolated tests of application boundaries, **not managed RLS or real multi-user cross-tenant acceptance**.

Verification helpers (local ignored artifacts): `.verification/stage-e2-navigation-vitest.config.mts`, `stage-e2-web-vitest.config.mts`, `stage-e2-navigation-build.mjs`; existing `.verification/stage-e1-diagnostic-typecheck.mjs` reused. No global execution policy/NODE_OPTIONS was cleared, overridden or changed. Worker guard is passed through supported CLI/Vitest process arguments.

Exact checks used (all through lean-ctx CLI):

```powershell
# From C:\Users\lenovo\contratpro (RED/GREEN focused run):
node --require ./scripts/ui-review/isolate.cjs ./node_modules/vitest/vitest.mjs run --config .verification/stage-e2-navigation-vitest.config.mts
node .verification/stage-e1-diagnostic-typecheck.mjs
node --require ./scripts/ui-review/isolate.cjs .verification/stage-e2-navigation-build.mjs
# From apps\web (ESLint and final full suite):
node ../../node_modules/eslint/bin/eslint.js src/app/api/navigation/route.ts src/components/navigation-permissions.test.ts --max-warnings=0
node --require ../../scripts/ui-review/isolate.cjs ../../node_modules/vitest/vitest.mjs run --config ../../.verification/stage-e2-web-vitest.config.mts
```

Do not rerun completed checks merely for reassurance; a repeat build creates another retained source-copy artifact. These commands are an evidence record, not an instruction to restart the owner's live server or activate any flag.

## Current live server and next controlled window

The owner server still runs its previous compiled build. It cannot demonstrate this correction until an owner-authorized stop/build/restart using the approved managed environment. Do not overwrite active `.next` or interpret an unchanged all-false endpoint on that old build as a failed new-code test. This task does not authorize stopping that session. Do not start the isolated verification snapshot against real Supabase or copy its credential-free artifacts into the live environment.

After a later approved restart with the corrected normal managed build, recheck same-account `/api/navigation` and actual read-only Clients page. With CLIENTS exactly true and its real permission RPC returning read=true, Clients should be true; a disabled Vehicles flag must keep Vehicles false. Verify delegated/nonreader/foreign/revoked cases with separately scoped available accounts/fixtures, not a service-role shortcut. No additional record creation is needed to verify this navigation correction.

Before any later module activation, bind exact module/flag, running process configuration, permitted actions/test records, time budget and end state. Existing local CLIENTS=true is not independent running-process proof. For Vehicles, verify deployed v2 permission contract plus its real same-agency permission and role/tenant negative checks; then only separately authorize VEHICLES activation. Locations/documents/A1/signing require their own confirmed schema/RPC bindings and relevant assets, Storage/renderer/gateway/worker/entitlement/signer prerequisites. A1 operations secret and signing designation are not supplied by navigation access. DELIVERY/SHEETS/payment providers stay off without separate authorization; no blanket VERIFIED setting.

Remaining E1 logout/real expiry/revocation/second-account/locale and current-user managed permission checks stay open. Remaining E2 actual negative multi-agency/role access, concurrency/idempotency, draft/resume and broader onboarding/team journeys stay open. Existing single-agency/creator-owner/receipt/uniqueness evidence is not reopened or relabelled from these local tests. Full clients/drivers/vehicles/rental/accounting/document/Storage/signature/delivery/Sheets/archive/billing/worker/FR-AR/accessibility requirements retained. Public legal-release gate, deferred commercial/legal decisions and mandatory production recovery qualification retained.

UI audit items remain pending: onboarding redesign discrepancy and recap other→Autre, fr→Français. No design or visual acceptance in this change.
