[CmdletBinding()]
param(
    [ValidateSet('Check', 'CopyCapture', 'CopyReplay', 'CopyPostcheck')]
    [string]$Action = 'Check'
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Utiliser PowerShell 7.' }
$srsRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$srsFiles = @{
    Capture = @('scripts\stage-e-grouped\a04-capture-v2.browser.js', 'F6E024D29F3DAE12E02188C69B26866CD3BDD115195FD87F12EF4ED58FE44B72')
    Replay = @('scripts\stage-e-grouped\a04-replay-v2.browser.js', '111F82AB58005D51F0710DF648D8B117FD4732602A4FA813E005500AD412E291')
    Postcheck = @('supabase\verification\stage-e-vehicle-a04-postcheck.readonly.sql', '8B44A1F361E58743E909EBA8A20190F537E067718963E5E9A20239491C84CC43')
}
function Get-SrsVerifiedText([string]$Name) {
    $srsSpec = $srsFiles[$Name]
    $srsPath = Join-Path $srsRoot $srsSpec[0]
    $srsItem = Get-Item -Force -LiteralPath $srsPath
    if ($srsItem.PSIsContainer -or ($srsItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Fichier operateur invalide ou redirige.'
    }
    $srsBytes = [IO.File]::ReadAllBytes($srsPath)
    $srsHasher = [Security.Cryptography.SHA256]::Create()
    try { $srsActual = [BitConverter]::ToString($srsHasher.ComputeHash($srsBytes)).Replace('-', '') }
    finally { $srsHasher.Dispose() }
    if ($srsActual -cne $srsSpec[1]) { throw "SHA-256 incorrect : $Name. Copie annulee." }
    [Text.Encoding]::UTF8.GetString($srsBytes)
}
if ($Action -eq 'Check') {
    foreach ($srsName in @('Capture', 'Replay', 'Postcheck')) { $null = Get-SrsVerifiedText $srsName }
    Write-Output 'A04_V2_OPERATOR_FILES_SHA256_VERIFIED_NO_REQUEST'
    return
}
if ($Action -eq 'CopyPostcheck') {
    $srsSql = Get-SrsVerifiedText 'Postcheck'
    $srsBinding = Get-Clipboard -Raw | ConvertFrom-Json
    $srsUuid = '^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$'
    if ($srsBinding.id -isnot [string] -or $srsBinding.requestId -isnot [string] -or
        $srsBinding.id -notmatch $srsUuid -or $srsBinding.requestId -notmatch $srsUuid) {
        throw 'Liaison privee A04 invalide. Copie SQL annulee.'
    }
    Set-Clipboard -Value ($srsSql.Replace('__A04_ID__', $srsBinding.id).Replace('__A04_KEY__', $srsBinding.requestId))
    Write-Output 'A04_V2_POSTCHECK_COPIED_SHA256_VERIFIED'
    return
}
$srsName = if ($Action -eq 'CopyCapture') { 'Capture' } else { 'Replay' }
Set-Clipboard -Value (Get-SrsVerifiedText $srsName)
Write-Output "A04_V2_${srsName}_COPIED_SHA256_VERIFIED_NO_REQUEST"
