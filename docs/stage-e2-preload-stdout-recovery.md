# E2 — managed preload stdout contamination recovery

**Subsequent owner result/authorization:** owner reports E2_BUILD_COMPLETED_SERVER_NOT_STARTED (managed compilation PASS), then explicitly authorizes starting that existing build, no rebuild. [Current start-only procedure and pending real Clients acceptance](stage-e2-managed-start-only.md) supersede the startup-prohibited status below only for the new scoped window. Local path/hash/no-listener checks passed, no actual start by agent. All evidence and guards preserved.

2026-11-30 UTC. **TOOLING DEFECT CONFIRMED / MINIMAL CORRECTION APPLIED; NO SERVER START AUTHORIZED.** Owner stopped the former server and reports a failed real managed compilation. Its environment preload succeeded repeatedly; Next16.4.6 webpack then reported Could not parse output from TypeScript's --showConfig. PowerShell stopped before the standalone server. Local listener check found no3000 listener. No real compile retry/start by agent; only the separately authorized synthetic reproduction/build below. Managed Clients validation remains PENDING.

## Exact cause and reproduction

The preload's console.info success line wrote JSON to stdout in every process in which it ran. Installed Next `server/lib/utils.js` merges process.execArgv (including --require) with NODE_OPTIONS; `lib/worker.js` forwards the formatted options in worker NODE_OPTIONS. The worker's TypeScript child inherits that environment. `lib/typescript/runTypeScriptCli.js` captures `tsc --showConfig` stdout and calls JSON.parse(result.stdout) without removing arbitrary prelude lines. Thus the extra status JSON precedes TypeScript's own JSON and breaks parsing even when tsc exits0. Repeated messages are expected worker inheritance, not evidence of repeated connection attempts. This is a launcher/preload protocol defect, not an Auth/JWT/SQL/TypeScript-source failure.

Real reproduction used the installed Next Worker/runTypeScriptCli/getTypeScriptConfigurationCli and actual TypeScript CLI with a tiny synthetic tsconfig. Before correction, durable `.verification/e2p-53552d2c/subprocess-result.json` records tsc exit0, jsonOnly=false, stdoutDiagnostic=true, stderrDiagnostic=false, frameworkAccepted=false, offlineGuard=true. The fixture retains a copy of the original preload. The worker handler verifies the specific original Next parse-error text rather than accepting any arbitrary failure. No production environment values or records captured.

## Minimal production correction

Only the success diagnostic changes from console.info to console.error (stderr), plus an explanatory comment. **All environment assertions and loading behaviour are identical**: project/origin, existing Clients flag (never activated by the preload), review-mode rejection, production/loopback/port, E1 diagnostic0 and NODE_OPTIONS preservation. No error swallowed, output-parser workaround, compiler flag/skip setting, application/design/permission or migration change.

Original preload SHA256: f59d5c7645fbce884620ddcc66c7d5d179abd1955424da45ff234e5019cc4564.

Corrected preload SHA256: a9215945e2cc15d941245b4341aa419cac96a2b7469427527316c3d214a987ee.

`.verification/stage-e2-preload-diff-check.mjs` verifies the preserved original checksum and exact source equality after undoing only the diagnostic stream change/comment (normalizing line endings). This is not a new pinned migration package; all original migration candidates/history/evidence remain unchanged. The expected status may still appear multiple times **on stderr**; it is metadata, not a failed validation. Normal target-command stdout is untouched.

## Regression and real build verification

10 tests PASS:6 retained environment guard tests plus4 actual subprocess cases. Real Next worker→actual TypeScript now yields jsonOnly=true, stdoutDiagnostic=false, stderrDiagnostic=true and frameworkAccepted=true. Direct process stdout contains only its own JSON payload; process NODE_OPTIONS unchanged; an invalid existing Clients flag prevents entrypoint execution with empty stdout. Guard tests retain all target/origin/mode/port/diagnostic assertions, private-error sanitization and no secret output. No main application guard is changed.

Portable versioned test support is in `scripts/stage-e2-managed-env-test-support.mjs` and `stage-e2-managed-env-offline-guard.cjs`. It uses exclusive fresh synthetic source fixtures under .verification and unchanged installed dependencies. Synthetic child environment removes application/provider secrets in the test child only and supplies fixed nonfunctional publishable config; no real feature flag/environment file is written. Existing NODE_OPTIONS and any enforced policy are inherited, never cleared. The additive guard denies dotenv reads and nonloopback sockets and requires exact synthetic bindings. It has its own immutable verification marker, not the legacy UI-review marker: the real managed preload still rejects that old review runtime, and the old guard/marker are untouched. No marker is removed/forged to permit the managed preload. A test-harness guard prototype initially missed Node's normalized array form of Socket.connect; the new test-only guard now handles it, and the negative test includes a native-connect sentinel so a future regression cannot reach DNS/native networking. That first negative child failed after initiating a connection to the synthetic invalid-domain target; its raw stderr was not retained, so the exact failed DNS/socket stage is not independently established. No successful provider connection is evidenced. Do not characterize that initial negative probe as zero attempted I/O. Final guard checks and build use the corrected normalized-argument guard.

Node syntax checks for production preload and test guard PASS. No PowerShell parser retry: the previously blocked pwsh invocation remains a documented limitation, no allowlist or policy changes. Application TypeScript/UI code unchanged; previous2056-web-test result remains its prior evidence, not rerun or claimed a real managed result.

Actual full production build with **this real corrected preload**: **PASS, exit0,150212ms**. Receipt `.verification/e2pb-275880e4/result.json`: corrected SHA matches a9215945…987ee, showConfigParseError=false, preloadDiagnosticsOnStdout=false, preloadDiagnosticsOnStderr=true, originalArtifactsUnchanged=true, applicationServerStarted=false. It used a fresh source copy, original production config/webpack, no TypeScript skip, additive offline guard and synthetic-only environment with all real .env files excluded. The corrected preload file was copied unchanged into the source copy's scripts directory and its checksum bound. Next child propagation remained enabled (the interaction under test). No application server started and no original failed build artifacts overwritten; source/partial-artifact hashes compared. Separate stdout/stderr logs are retained alongside the receipt. Initial/final read-only3000 listener checks both found none. No fixture, source copy, original failed build or receipt deleted.

Final portable subprocess GREEN receipt `.verification/e2p-9d5aaa86/subprocess-result.json` confirms jsonOnly=true, frameworkAccepted=true, stdoutDiagnostic=false, stderrDiagnostic=true with tsc exit0; earlier GREEN fixtures14dc725f/16ff6214 retained as well. The original RED receipt53552d2c remains unchanged. This closes the specific preload protocol defect locally; it does not mark the owner's real compilation/restart or managed Clients acceptance passed.

Changed production tooling: `scripts/stage-e2-managed-env.cjs` (diagnostic stream only). Tests: `stage-e2-managed-env.test.mjs`, new `stage-e2-managed-env-subprocess.test.mjs`; portable synthetic support/guard listed above. New report and tracker/completion/runbook updates record the failed owner build, verified correction and prohibition on server start. Ignored verification build/diff/fixture helpers and evidence are retained under .verification. Git whitespace check PASS for tracked documentation edits; new helper/test syntax and behavioural coverage pass as described. No new PowerShell parser run attempted after the existing allowlist rejection.

## Owner recovery — compile only, no startup

The prior combined build/start block is superseded. Server startup now requires a **new explicit authorization**. Do not reexecute the old full block or its final server command. The existing server is reported stopped; this block verifies port3000 remains free, performs only compilation, and cannot start the application server.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    Set-Location -LiteralPath 'C:\Users\lenovo\contratpro\apps\web'
    $cpListeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object { $_.LocalPort -eq 3000 })
    if ($cpListeners.Count -ne 0) { throw 'Port 3000 occupé : arrêter ici, sans terminer de processus.' }
    $env:NODE_ENV = 'production'
    $env:NEXT_TELEMETRY_DISABLED = '1'
    $env:CONTRATPRO_E1_SESSION_DIAGNOSTICS = '0'
    $env:HOSTNAME = '127.0.0.1'
    $env:PORT = '3000'
    & 'C:\Program Files\nodejs\node.exe' --require 'C:\Users\lenovo\contratpro\scripts\stage-e2-managed-env.cjs' 'C:\Users\lenovo\contratpro\node_modules\next\dist\bin\next' build --webpack
    if ($LASTEXITCODE -ne 0) { throw 'Compilation échouée : conserver le diagnostic, sans relance automatique.' }
    'E2_BUILD_COMPLETED_SERVER_NOT_STARTED'
}
```

No new flag, permission, account, business data, provider or Supabase setting is authorized. Do not clear NODE_OPTIONS or change policy if an enforced runtime refuses. Report build completion/exit or sanitized error only, no raw config/tokens/log bundles. After owner build success and separately renewed start authorization, prepare static/public assets in the generated standalone app and launch it in the owner foreground terminal with this corrected preload. Real API Clients/dashboard→Clients checks occur only after that authorized startup, in the same account/profile and without creating data.

## Status preserved

E2 single synthetic agency/owner/uniqueness/postcheck evidence remains accepted in its owner-reported scope; no replay. Local navigation correction remains verified, managed Clients read result still pending. E1 logout/genuine expiry/revocation/other-account/locale, E2 tenant/role negative/idempotency/draft/resume and all original clients/drivers/vehicles/rentals/accounting/documents/Storage/signatures/evidence/final PDF/delivery/Sheets/archive/billing/worker/FR-AR/accessibility acceptance remain open. UI redesign discrepancy and other/fr localization audit remain pending. Recovery cancelled, production recovery/legal/commercial prerequisites unchanged. No server startup, SQL, migration, new live flag, DB grant, UI change, commit, push or deployment.
