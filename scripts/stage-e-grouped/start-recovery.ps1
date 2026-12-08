[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^[A-Za-z0-9_-]{21}$')]
    [string]$ExpectedBuildId,
    [switch]$Previous,
    [switch]$RestartExisting,
    [switch]$TeamRoles,
    [switch]$E3Feedback,
    [switch]$RollbackE3,
    [switch]$E3Lists,
    [switch]$RollbackE3Lists,
    [switch]$E3Concurrency,
    [switch]$RollbackE3Concurrency
)

$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Utiliser PowerShell 7.' }
if (@($Previous, $RestartExisting, $TeamRoles, $E3Feedback, $RollbackE3, $E3Lists, $RollbackE3Lists, $E3Concurrency, $RollbackE3Concurrency).Where({ $_.IsPresent }).Count -gt 1) { throw 'Modes incompatibles.' }
if ($RollbackE3Concurrency -and $ExpectedBuildId -cne 'AHJTM3A3g8jTU7jaMXIB1') { throw 'Build de retour concurrence E3 inattendu.' }
if ($RollbackE3 -and $ExpectedBuildId -cne 'etoXCqd-JKQhVpB35aQW8') { throw 'Build de retour arrière E3 inattendu.' }
if ($RollbackE3Lists -and $ExpectedBuildId -cne '23rFb1lDeC3v2QTqeJgIx') { throw 'Build de retour arrière des listes E3 inattendu.' }
$srsRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$srsNode = 'C:\Program Files\nodejs\node.exe'
$srsProfile = Get-Content -Raw -LiteralPath (Join-Path $srsRoot 'docs\stage-e-resource-activation-profile.json') | ConvertFrom-Json
$srsRuntimeProfile = Get-Item -Force -LiteralPath $srsProfile.runtimeProfile
$srsPrivate = Get-Item -Force -LiteralPath (Join-Path $srsRuntimeProfile.DirectoryName 'smartrentsign-private.env')

function Assert-SrsPlainFile($Item) {
    if ($Item.PSIsContainer -or ($Item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Une liaison attendue est redirigée ou ne désigne pas un fichier.'
    }
}

Assert-SrsPlainFile $srsRuntimeProfile
Assert-SrsPlainFile $srsPrivate
$srsRuntime = Get-Content -Raw -LiteralPath $srsRuntimeProfile.FullName | ConvertFrom-Json
$srsRuntimeFile = Get-Item -Force -LiteralPath $srsRuntime.runtimeFile
Assert-SrsPlainFile $srsRuntimeFile
if ($srsRuntime.projectRef -cne 'gllsiklbvqpxzucvkehw' -or
    (Get-FileHash -Algorithm SHA256 -LiteralPath $srsRuntimeFile.FullName).Hash -ne $srsRuntime.runtimeSha256) {
    throw 'La liaison au runtime privé validé a changé.'
}

$srsDistName = if ($Previous) { '.next-srs-dev' } elseif ($TeamRoles -or $RollbackE3) { '.next-srs-team-roles-dev' } `
    elseif ($E3Feedback -or $RollbackE3Lists) { '.next-srs-e3-feedback-dev' } elseif ($E3Lists -or $RollbackE3Concurrency) { '.next-srs-e3-lists-dev' } elseif ($E3Concurrency) { '.next-srs-e3-concurrency-dev' } else { '.next-srs-recovery-dev' }
$srsApp = Join-Path $srsRoot 'apps\web'
$srsOut = Join-Path $srsApp $srsDistName
$srsStandaloneRoot = Join-Path $srsOut 'standalone'
$srsStandalone = Join-Path $srsStandaloneRoot 'apps\web'
$srsDist = Join-Path $srsStandalone $srsDistName
$srsPublicSource = Join-Path $srsApp 'public'
$srsStaticSource = Join-Path $srsOut 'static'
$srsPublicTarget = Join-Path $srsStandalone 'public'
$srsStaticTarget = Join-Path $srsDist 'static'
foreach ($srsPath in @($srsRoot, (Join-Path $srsRoot 'apps'), $srsApp, $srsOut, $srsStandaloneRoot,
        (Join-Path $srsStandaloneRoot 'apps'), $srsStandalone, $srsDist, $srsPublicSource, $srsStaticSource,
        $srsPublicTarget, $srsStaticTarget)) {
    if (Test-Path -LiteralPath $srsPath) {
        $srsItem = Get-Item -Force -LiteralPath $srsPath
        if (!$srsItem.PSIsContainer -or ($srsItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Un répertoire de ressources est invalide ou redirigé.'
        }
    }
}
foreach ($srsPath in @((Join-Path $srsOut 'BUILD_ID'), (Join-Path $srsDist 'BUILD_ID'))) {
    Assert-SrsPlainFile (Get-Item -Force -LiteralPath $srsPath)
    if ((Get-Content -Raw -LiteralPath $srsPath).Trim() -cne $ExpectedBuildId) {
        throw "Le build ne correspond pas à l'identifiant attendu."
    }
}
Assert-SrsPlainFile (Get-Item -Force -LiteralPath (Join-Path $srsStandalone 'server.js'))

function Get-SrsListeners {
    Get-NetTCPConnection -State Listen | Where-Object LocalPort -In 3000,3001,3010
}
$srsLauncher = Join-Path $PSScriptRoot 'cloudflare-start.mjs'
$srsBoundTransition = $E3Feedback -or $RollbackE3 -or $E3Lists -or $RollbackE3Lists -or $E3Concurrency -or $RollbackE3Concurrency
if ($srsBoundTransition) {
    & $srsNode "--env-file=$($srsRuntimeFile.FullName)" "--env-file=$($srsPrivate.FullName)" $srsLauncher Check
    if ($LASTEXITCODE -ne 0) { throw 'Le contrôle privé a échoué avant la bascule.' }
}
$srsLiveProcesses = @()
if (!$Previous) {
    $srsActive = @(Get-SrsListeners)
    if ($srsActive.Count -gt 0) {
        $srsGateway = $srsActive | Where-Object LocalPort -eq 3000
        $srsOperator = $srsActive | Where-Object LocalPort -eq 3001
        $srsBackend = $srsActive | Where-Object LocalPort -eq 3010
        if ($srsActive.Count -ne 3 -or @($srsGateway).Count -ne 1 -or @($srsOperator).Count -ne 1 -or
            @($srsBackend).Count -ne 1 -or ($srsActive | Where-Object LocalAddress -ne '127.0.0.1') -or
            $srsGateway.OwningProcess -ne $srsOperator.OwningProcess) {
            throw "Les ports ne correspondent pas à l'ancien SmartRentSign."
        }
        $srsRelayProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($srsGateway.OwningProcess)"
        $srsBackendProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($srsBackend.OwningProcess)"
        $srsActiveAction = if ($RestartExisting -or $TeamRoles) { 'StartRecoveryAfterAccessProof' } elseif ($E3Feedback) { 'StartTeamRolesAfterAccessProof' } `
            elseif ($RollbackE3 -or $E3Lists) { 'StartE3FeedbackAfterAccessProof' } elseif ($RollbackE3Lists -or $E3Concurrency) { 'StartE3ListsAfterAccessProof' } elseif ($RollbackE3Concurrency) { 'StartE3ConcurrencyAfterAccessProof' } else { 'StartAfterAccessProof' }
        $srsLauncherPattern = if ($srsBoundTransition) { [regex]::Escape($srsLauncher) } else { 'cloudflare-start\.mjs' }
        if ($srsRelayProcess.Name -ne 'node.exe' -or $srsBackendProcess.Name -ne 'node.exe' -or
            $srsRelayProcess.CommandLine -notmatch ($srsLauncherPattern + '[" ]+' + $srsActiveAction + '\s*$') -or
            $srsBackendProcess.ParentProcessId -ne $srsRelayProcess.ProcessId) {
            throw 'Une session active différente empêche la bascule.'
        }
        $srsActiveDist = if ($TeamRoles) { '.next-srs-recovery-dev' } elseif ($E3Feedback) { '.next-srs-team-roles-dev' } `
            elseif ($RollbackE3 -or $E3Lists) { '.next-srs-e3-feedback-dev' } elseif ($RollbackE3Lists -or $E3Concurrency) { '.next-srs-e3-lists-dev' } elseif ($RollbackE3Concurrency) { '.next-srs-e3-concurrency-dev' } else { $srsDistName }
        $srsExpectedActiveApp = Join-Path $srsApp "$srsActiveDist\standalone\apps\web"
        if (($RestartExisting -or $TeamRoles -or $srsBoundTransition) -and $srsBackendProcess.CommandLine -notmatch ([regex]::Escape((Join-Path $srsExpectedActiveApp 'server.js')) + '"?\s*$')) {
            throw 'Le processus Next actif ne sert pas le build attendu.'
        }
        if ($E3Lists) {
            foreach ($srsOldIdPath in @((Join-Path $srsApp "$srsActiveDist\BUILD_ID"), (Join-Path $srsExpectedActiveApp "$srsActiveDist\BUILD_ID"))) {
                Assert-SrsPlainFile (Get-Item -Force -LiteralPath $srsOldIdPath)
                if ((Get-Content -Raw -LiteralPath $srsOldIdPath).Trim() -cne '23rFb1lDeC3v2QTqeJgIx') { throw 'Le build de retour E3 ne correspond plus.' }
            }
        }
        if ($E3Concurrency) {
            foreach ($srsOldIdPath in @((Join-Path $srsApp "$srsActiveDist\BUILD_ID"), (Join-Path $srsExpectedActiveApp "$srsActiveDist\BUILD_ID"))) {
                Assert-SrsPlainFile (Get-Item -Force -LiteralPath $srsOldIdPath)
                if ((Get-Content -Raw -LiteralPath $srsOldIdPath).Trim() -cne 'AHJTM3A3g8jTU7jaMXIB1') { throw 'Le build de retour concurrence E3 ne correspond plus.' }
            }
        }
        $srsLiveProcesses = @(Get-Process -Id $srsRelayProcess.ProcessId,$srsBackendProcess.ProcessId)
    }
    if (!$RestartExisting -and !$RollbackE3 -and !$RollbackE3Lists -and !$RollbackE3Concurrency) {
        foreach ($srsPath in @($srsPublicSource, $srsStaticSource, $srsPublicTarget, $srsStaticTarget)) {
            if ((Test-Path -LiteralPath $srsPath) -and (Get-ChildItem -Force -Recurse -LiteralPath $srsPath -Attributes ReparsePoint)) {
                throw 'Une ressource statique ou sa destination contient un lien.'
            }
        }
        Copy-Item -LiteralPath $srsPublicSource -Destination $srsStandalone -Recurse -Force
        Copy-Item -LiteralPath $srsStaticSource -Destination $srsDist -Recurse -Force
        if ($TeamRoles -or $E3Feedback -or $E3Lists -or $E3Concurrency) {
            $srsExtensions = if ($E3Feedback -or $E3Lists -or $E3Concurrency) { @('.js', '.css', '.woff', '.woff2') } else { @('.js') }
            $srsSourceAssets = @(Get-ChildItem -LiteralPath $srsStaticSource -File -Recurse | Where-Object Extension -In $srsExtensions)
            $srsTargetAssets = @(Get-ChildItem -LiteralPath $srsStaticTarget -File -Recurse | Where-Object Extension -In $srsExtensions)
            if ($srsSourceAssets.Count -eq 0 -or $srsSourceAssets.Count -ne $srsTargetAssets.Count) {
                throw 'Le nombre de ressources statiques standalone ne correspond pas.'
            }
            foreach ($srsAsset in $srsSourceAssets) {
                $srsRelative = [IO.Path]::GetRelativePath($srsStaticSource, $srsAsset.FullName)
                $srsCopied = Join-Path $srsStaticTarget $srsRelative
                Assert-SrsPlainFile (Get-Item -Force -LiteralPath $srsCopied)
                if ((Get-FileHash -Algorithm SHA256 -LiteralPath $srsAsset.FullName).Hash -cne
                    (Get-FileHash -Algorithm SHA256 -LiteralPath $srsCopied).Hash) {
                    throw 'Une ressource statique standalone diffère de la source.'
                }
            }
            if ($E3Concurrency) { Write-Output "E3_CONCURRENCY_STATIC_COPY_VERIFIED assets=$($srsSourceAssets.Count)" }
            elseif ($E3Lists) { Write-Output "E3_LISTS_STATIC_COPY_VERIFIED assets=$($srsSourceAssets.Count)" }
            elseif ($E3Feedback) { Write-Output "E3_FEEDBACK_STATIC_COPY_VERIFIED assets=$($srsSourceAssets.Count)" }
            else { Write-Output "TEAM_ROLES_STATIC_COPY_VERIFIED JavaScript=$($srsSourceAssets.Count)" }
        }
    } elseif (!(Test-Path -LiteralPath $srsPublicTarget -PathType Container) -or
        !(Test-Path -LiteralPath $srsStaticTarget -PathType Container)) {
        throw 'Les ressources standalone attendues sont absentes.'
    }
}

if ($srsLiveProcesses.Count -gt 0) {
    $null = Read-Host "Dans le terminal SmartRentSign vérifié, faites Ctrl+C. Revenez ici et appuyez sur Entrée"
    Wait-Process -InputObject $srsLiveProcesses -Timeout 15
}
if (@(Get-SrsListeners).Count -gt 0) {
    throw "Un port de bascule est toujours occupé. Le lanceur n'a arrêté aucun processus."
}

$srsPriorRecovery = $env:CONTRATPRO_RECOVERY_DIAGNOSTICS
$srsPriorTelemetry = $env:NEXT_TELEMETRY_DISABLED
try {
    $env:CONTRATPRO_RECOVERY_DIAGNOSTICS = if ($Previous -or $TeamRoles -or $srsBoundTransition) { '0' } else { '1' }
    $env:NEXT_TELEMETRY_DISABLED = '1'
    $srsAction = if ($Previous) { 'StartAfterAccessProof' } elseif ($TeamRoles -or $RollbackE3) { 'StartTeamRolesAfterAccessProof' } `
        elseif ($E3Feedback -or $RollbackE3Lists) { 'StartE3FeedbackAfterAccessProof' } elseif ($E3Lists -or $RollbackE3Concurrency) { 'StartE3ListsAfterAccessProof' } elseif ($E3Concurrency) { 'StartE3ConcurrencyAfterAccessProof' } else { 'StartRecoveryAfterAccessProof' }
    & $srsNode "--env-file=$($srsRuntimeFile.FullName)" "--env-file=$($srsPrivate.FullName)" $srsLauncher $srsAction
    if ($LASTEXITCODE -ne 0) { throw 'Démarrage interrompu. Conserver le diagnostic assaini avant toute reprise.' }
} finally {
    $env:CONTRATPRO_RECOVERY_DIAGNOSTICS = $srsPriorRecovery
    $env:NEXT_TELEMETRY_DISABLED = $srsPriorTelemetry
}
