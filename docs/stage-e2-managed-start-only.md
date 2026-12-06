# E2 — start existing standalone build, then read-only Clients acceptance

**Actual completed result:** owner reports standalone Ready,127.0.0.1:3000/PID21244 (local listener corroborated), navigation Clients=true/other8false and actual Clients page0/Aucun client pour le moment/no error/no new client. Record bounded live correction/list-read PASS, superseding pending outcome below. [Evidence/header cause/next Vehicles proposal](stage-e2-clients-live-result-and-vehicles-next.md). Leave server active; no further activation/restart or data/UI change authorized. E1/E2/MVP/UI pending cases retained.

2026-11-30 UTC. **OWNER MANAGED COMPILATION PASS per owner / START NOW AUTHORIZED / ACTUAL START AND CLIENTS RESULTS PENDING.** Owner reports E2_BUILD_COMPLETED_SERVER_NOT_STARTED after the corrected preload. Do not compile again. Current authorization is static/public asset preparation and foreground startup of this existing build, followed by read-only same-account navigation/Clients checks. No flag activation, grant/schema/Supabase change, business-data creation, UI change, migration, provider send, commit/push/deployment.

Local preparation verified: original generated `apps/web/.next/standalone/apps/web/server.js`, source `.next/static` and `public` exist as ordinary file/directories; no3000 listener. Corrected preload SHA256 exactly a9215945e2cc15d941245b4341aa419cac96a2b7469427527316c3d214a987ee. No asset copy or server start by agent. These read-only checks are not startup/HTTP/managed access PASS.

## PowerShell A — preparation and startup ONLY

Use the owner terminal and leave it open. This block contains no build command. It verifies port freedom and pinned preload, checks expected paths/reparse points, copies only public/static assets, disables temporary E1 diagnostics and starts the generated entry in the foreground. The existing preload privately loads the original app environment with @next/env, verifies exact project/origin/production/loopback3000 and existing Clients=true, and preserves NODE_OPTIONS/other flags. Its repeated successful status is now on stderr and is expected; no raw config/secret output. Do not copy .env.local or use the synthetic verification build.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $cpRoot = 'C:\Users\lenovo\contratpro'
    $cpApp = Join-Path $cpRoot 'apps\web'
    $cpNode = 'C:\Program Files\nodejs\node.exe'
    $cpPreload = Join-Path $cpRoot 'scripts\stage-e2-managed-env.cjs'
    $cpStandalone = Join-Path $cpApp '.next\standalone\apps\web'
    $cpServer = Join-Path $cpStandalone 'server.js'
    Set-Location -LiteralPath $cpApp

    $cpListeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object { $_.LocalPort -eq 3000 })
    if ($cpListeners.Count -ne 0) { throw 'Port 3000 occupé : arrêter ici, sans terminer de processus.' }
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $cpPreload).Hash -ne 'a9215945e2cc15d941245b4341aa419cac96a2b7469427527316c3d214a987ee') { throw 'Préchargement inattendu : arrêter ici.' }
    if (-not (Test-Path -LiteralPath $cpServer -PathType Leaf)) { throw 'Serveur standalone compilé absent : arrêter ici.' }

    foreach ($cpPath in @($cpApp, (Join-Path $cpApp '.next'), (Join-Path $cpApp '.next\standalone'), (Join-Path $cpApp '.next\standalone\apps'), $cpStandalone, (Join-Path $cpApp 'public'), (Join-Path $cpApp '.next\static'))) {
        if (((Get-Item -LiteralPath $cpPath -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw 'Chemin inattendu : arrêter ici.' }
    }
    foreach ($cpPath in @((Join-Path $cpStandalone 'public'), (Join-Path $cpStandalone '.next'), (Join-Path $cpStandalone '.next\static'))) {
        if ((Test-Path -LiteralPath $cpPath) -and (((Get-Item -LiteralPath $cpPath -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0)) { throw 'Destination inattendue : arrêter ici.' }
    }
    Copy-Item -LiteralPath (Join-Path $cpApp 'public') -Destination $cpStandalone -Recurse -Force
    $cpStandaloneNext = Join-Path $cpStandalone '.next'
    New-Item -ItemType Directory -Path $cpStandaloneNext -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $cpApp '.next\static') -Destination $cpStandaloneNext -Recurse -Force

    $env:NODE_ENV = 'production'
    $env:NEXT_TELEMETRY_DISABLED = '1'
    $env:CONTRATPRO_E1_SESSION_DIAGNOSTICS = '0'
    $env:HOSTNAME = '127.0.0.1'
    $env:PORT = '3000'
    & $cpNode --require $cpPreload $cpServer
}
```

Stop on any command/preload/startup error, do not change policy/NODE_OPTIONS or retry automatically. Do not enable Clients if the existing-value check fails. No detached process/Start-Process and no next start. Shutdown: Ctrl+C in this same foreground terminal; no unrelated PID termination.

## PowerShell B — listener status

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction Stop |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

Expect127.0.0.1:3000, record new PID. No0.0.0.0/nonloopback listener. No new compilation expected; generated entry starts from existing artifacts. PowerShell blocks source-reviewed; automated pwsh AST invocation remains unexecuted after the earlier lean-ctx allowlist rejection, no retry/reroute/security change. Prior preload10 tests/diff check/isolated production build remain their actual scope, not a new owner startup result.

## Current browser — no business writes

1. Same authenticated profile, origin `http://localhost:3000`: reload `/fr/app`, expect ContratPro E2 TEST 01 unchanged. Do not sign in again, edit cookies, reset a password or create another fixture to remedy an unexpected denial; report it first.
2. Separate same-profile tab: `http://localhost:3000/api/navigation`. Report only ok/capabilities booleans or HTTP status/error code. Expect Clients=true under existing flag and actual owner read permission; Vehicles/other previously disabled capabilities remain false. Existing new implementation fails closed if its permission RPC denies/errors; no grant or flag workaround.
3. Return to dashboard and click Clients in navigation. Record final `/fr/app/clients`, title Clients, visible result count and empty/success/error message. Expected fresh fixture list is0 / Aucun client pour le moment, but record actual result. Do not click Ajouter un client, open private rows or submit any business form. If Clients link missing, stop/report API result rather than force a route or change settings. Direct-route negative tests remain separate.

Report owner startup readiness, listener address/PID, API boolean map and actual dashboard→Clients route/title/count/error. No tokens, credentials, raw headers/HTML/HAR or private row screenshots. Only actual observed results update PASS/FAIL; no full module/role or visual acceptance inferred. A legitimate expired session is a separate E1 observation, not permission to weaken Auth.

All remaining E1 logout/expiry/revocation/other-account/locale, E2 real per-action/tenant/role negative/idempotency/draft/resume, Clients creation and all other original MVP modules stay open. E2 agency/creator-owner/structural uniqueness evidence retained without replay. Onboarding redesign discrepancy and other/fr label audit pending; no design change. Provider/worker/legal/commercial/production recovery requirements unchanged. Managed start/current Clients evidence still PENDING until owner reply.
