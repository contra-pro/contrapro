[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9_-]{21}$')][string]$ExpectedBuildId,
    [Parameter(Mandatory)][string]$PrivateRuntimeFile,
    [Parameter(Mandatory)][string]$PrivateSecretsFile,
    [Parameter(Mandatory)][string]$ActivationAttestation,
    [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'PowerShell 7 requis.' }
$e4Root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
foreach ($e4File in @($PrivateRuntimeFile, $PrivateSecretsFile, $ActivationAttestation)) {
    $e4Item = Get-Item -Force -LiteralPath $e4File
    if ($e4Item.PSIsContainer -or ($e4Item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Fichier prive invalide.' }
}
$e4IdPath = Join-Path $e4Root 'apps\web\.next-srs-e4-dev\BUILD_ID'
if ([IO.File]::ReadAllText($e4IdPath).Trim() -cne $ExpectedBuildId) { throw 'Build E4 different.' }
$e4PreviousGate = $env:CONTRATPRO_E4_ACTIVATION_ATTESTATION
try {
    $env:CONTRATPRO_E4_ACTIVATION_ATTESTATION = (Resolve-Path -LiteralPath $ActivationAttestation).Path
    $e4Node = 'C:\Program Files\nodejs\node.exe'
    & $e4Node "--env-file=$PrivateRuntimeFile" "--env-file=$PrivateSecretsFile" (Join-Path $PSScriptRoot 'e4-dev-operations.mjs') check-local
    if ($LASTEXITCODE -ne 0) { throw 'Prerequis E4 non satisfaits. Aucun demarrage.' }
    if ($CheckOnly) { return }
    # No process is killed here. The old recognized server must already have
    # been manually stopped before migration, with the tunnel left running.
    if (@(Get-NetTCPConnection -State Listen | Where-Object LocalPort -In 3000,3001,3010).Count -ne 0) { throw 'Ports occupes. Aucun processus arrete.' }
    & $e4Node "--env-file=$PrivateRuntimeFile" "--env-file=$PrivateSecretsFile" (Join-Path $PSScriptRoot 'cloudflare-start.mjs') StartE4AfterAccessProof
    if ($LASTEXITCODE -ne 0) { throw 'Demarrage E4 interrompu. Pas de retry ou rollback E3 automatique.' }
} finally { $env:CONTRATPRO_E4_ACTIVATION_ATTESTATION = $e4PreviousGate }
