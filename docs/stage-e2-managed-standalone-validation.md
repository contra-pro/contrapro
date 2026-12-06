# E2 — owner-operated standalone restart and read-only Clients validation

**LATEST:** owner corrected managed compilation succeeded, then separately authorized startup from the existing build. Use [start-only procedure](stage-e2-managed-start-only.md), NOT the historical rebuild block below. No recompilation/new flag/permission/business data; real startup and Clients acceptance still pending. Earlier no-start permission statements are historical after this explicit narrow approval.

**CURRENT — compilation failed / start authorization superseded:** owner reports the preload stdout line contaminated inherited TypeScript --showConfig JSON; no standalone start occurred. [Confirmed root cause, corrected stderr preload and COMPILE-ONLY recovery](stage-e2-preload-stdout-recovery.md). Current instruction explicitly requires fresh authorization before any server start. The historical combined block below is now compile/asset-preparation only; do not infer startup permission from its earlier description. No feature flag/DB/UI change.

The corrected real preload subsequently passed10 regressions and an actual full production build in a credential-excluded synthetic source copy. Owner managed compilation and all real post-restart observations remain pending; the earlier6-test-only status below is historical. No server started, initial/final port3000 listener absent. Use the current compile-only recovery block in the linked report first; it performs no asset copy/start. Original automatic-start lines are removed from the historical block below.

2026-11-30 UTC. **CONTROLLED STOP/REBUILD/RESTART AUTHORIZED; OWNER EXECUTION AND REAL RESULTS PENDING.** Scope: existing localhost:3000 application and current test account on development project gllsiklbvqpxzucvkehw, existing Clients configuration, no new flags/grants/migrations/design/business records/provider sends. No server stop/build/start or authenticated request by agent in this preparation. All original MVP/E1/E2/UI audit requirements retained.

## Why this standalone entry is needed

Original production config selects output: standalone. Verified existing generated path is `apps/web/.next/standalone/apps/web/server.js`, not top-level standalone/server.js. Installed Next16.4.6 generation changes cwd to that generated directory, defaults HOSTNAME to0.0.0.0 unless supplied, and copies only .env/.env.production from loaded environment files, not .env.local. Do not use next start or copy private .env.local into the output.

New small `scripts/stage-e2-managed-env.cjs` uses the installed @next/env production loader on the original apps/web directory before running the normal Next build/generated standalone entry. It preserves existing environment precedence and NODE_OPTIONS, rejects isolated-review modes, checks the exact approved project/origin/production/loopback port, requires the already-existing Clients flag true without setting it, and requires temporary E1 diagnostics explicitly0. Only sanitized verification booleans/origin are logged. Loader errors are sanitized/fail-closed. It creates no connection/subprocess itself. Public-key/JWT/business security validation remains in the existing application. No secret is copied or requested in chat.

Six synthetic bootstrap tests PASS; Node syntax check PASS. Tests exercise production loading/location, process precedence, preserving enforced NODE_OPTIONS, no secret output, no flag activation, review-mode rejection, target/origin/diagnostic/host/port/mode validation and sanitized loader failure. These are not an actual real-environment launch, remote Auth or Clients acceptance.

**Verification limitation:** lean-ctx permanently rejected `pwsh -File .verification/stage-e2-managed-runbook-parse.ps1` because pwsh is not in its shell allowlist. That parser would inspect the2 Markdown PowerShell blocks without running their commands; it was **not executed**. No reroute, retry, allowlist addition, execution-policy or security-setting change. PowerShell block syntax has been source-reviewed but not automatically parser-validated here. Owner-operated instructions below remain subject to the owner's applicable policy; stop/report a policy rejection rather than bypass it. No managed startup result is claimed.

## PowerShell A — existing owner server terminal

First press Ctrl+C in the terminal currently running the ContratPro server. Do not terminate unrelated processes or use Stop-Process on a guessed PID. Then execute this whole block in that same owner PowerShell terminal; it stops if port3000 is still listening or any operation fails. It modifies only process-local telemetry/diagnostic/listener/mode variables, not feature flags, NODE_OPTIONS, execution policies or Windows environment settings. Keep the terminal open for the foreground server.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $cpRoot = 'C:\Users\lenovo\contratpro'
    $cpApp = Join-Path $cpRoot 'apps\web'
    $cpNode = 'C:\Program Files\nodejs\node.exe'
    $cpNext = Join-Path $cpRoot 'node_modules\next\dist\bin\next'
    $cpPreload = Join-Path $cpRoot 'scripts\stage-e2-managed-env.cjs'
    Set-Location -LiteralPath $cpApp

    $cpListeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object { $_.LocalPort -eq 3000 })
    if ($cpListeners.Count -ne 0) { throw 'Port 3000 encore utilisé : arrêter ici, sans compiler.' }

    $env:NODE_ENV = 'production'
    $env:NEXT_TELEMETRY_DISABLED = '1'
    $env:CONTRATPRO_E1_SESSION_DIAGNOSTICS = '0'
    $env:HOSTNAME = '127.0.0.1'
    $env:PORT = '3000'

    & $cpNode --require $cpPreload $cpNext build --webpack
    if ($LASTEXITCODE -ne 0) { throw 'Compilation échouée : ne pas démarrer ni réessayer automatiquement.' }

    $cpStandalone = Join-Path $cpApp '.next\standalone\apps\web'
    $cpServer = Join-Path $cpStandalone 'server.js'
    if (-not (Test-Path -LiteralPath $cpServer -PathType Leaf)) { throw 'Entrée standalone attendue absente : arrêter ici.' }
    foreach ($cpPath in @($cpApp, (Join-Path $cpApp '.next'), (Join-Path $cpApp '.next\standalone'), (Join-Path $cpApp '.next\standalone\apps'), $cpStandalone)) {
        if (((Get-Item -LiteralPath $cpPath -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'Chemin de sortie inattendu : arrêter ici.' }
    }
    Copy-Item -LiteralPath (Join-Path $cpApp 'public') -Destination $cpStandalone -Recurse -Force
    $cpStandaloneNext = Join-Path $cpStandalone '.next'
    New-Item -ItemType Directory -Path $cpStandaloneNext -Force | Out-Null
    if (((Get-Item -LiteralPath $cpStandaloneNext -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'Répertoire statique inattendu : arrêter ici.' }
    Copy-Item -LiteralPath (Join-Path $cpApp '.next\static') -Destination $cpStandaloneNext -Recurse -Force

    'E2_BUILD_AND_ASSETS_PREPARED_SERVER_NOT_STARTED_NEW_AUTHORIZATION_REQUIRED'
}
```

The commands above are for the owner terminal subject to its existing execution policy. If an enforced preload/policy rejects the reviewed launch, stop and report its sanitized code; never remove NODE_OPTIONS, disable isolation or change policy. A disabled existing CLIENTS flag is a stop condition, not permission to enable it. Build's normal generated-artifact refresh happens only after the owner has stopped the old server. Do not copy the isolated verification build into this live runtime.

## PowerShell B — status only

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction Stop |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

Expect127.0.0.1:3000 only for this launch, with the new owner server PID; no0.0.0.0 or non-loopback listener. Foreground startup should show the sanitized E2_MANAGED_ENV_VERIFIED_NO_CONNECTION line (clientsEnabled=true, e1DiagnosticsEnabled=false) then successful server readiness. That preload message alone is not Auth/API acceptance. Shutdown is Ctrl+C in PowerShell A. Do not kill any unrelated process, detach or use Start-Process.

## Same browser — real acceptance without writes

**Pending a later freshly authorized startup only; not instructions to start or run this now.**

1. Keep the existing authenticated same-profile `http://localhost:3000` session. Reload `/fr/app`; expect current synthetic agency unchanged. Stop if signed out/error; do not edit cookies or reset passwords to force the test.
2. Open `http://localhost:3000/api/navigation` in a separate tab; report only ok/capabilities booleans or sanitized HTTP status/code. Expected Clients=true if the existing read permission RPC succeeds. Vehicles and all other disabled modules must not become enabled. Do not infer a grant/flag change from the new Clients result: it projects already-existing business owner rights.
3. Return to the dashboard, click its Clients navigation link, expect `/fr/app/clients`, title Clients and a real list/empty state. Expected fresh-fixture empty text is Aucun client pour le moment, usually Résultats0; report actual title/count/empty/error, not private rows. Do not click Ajouter un client or submit business forms. Navigation visibility and successful list read are separate acceptance results.
4. Report build success, readiness/listener, E1 diagnostics disabled confirmation, API booleans and dashboard→Clients final path/title/count/error. Do not send credentials/tokens/raw headers/HTML/HAR/screenshots containing private rows. No SQL is required in this window and no external sends are authorized. Any error stops before another mutation/retry; do not turn on a flag or grant permission to obtain PASS.

Remaining other-account/foreign-tenant/revocation/write permission, expiry/logout and full module/provider/UI/production acceptance remain open. This window creates no business fixture or new account/agency. E2 creation/structural postcheck evidence retained without replay. Actual results remain PENDING until owner reports them.
