[CmdletBinding()]
param(
    [ValidateSet('Check', 'CopyResume', 'CopyReplay', 'CopyPostcheck')]
    [string]$Action = 'Check'
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Utiliser PowerShell 7.' }
$srsRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$srsFiles = @{
    Resume = @('scripts\stage-e-grouped\a04-case-resume.browser.js', 'BA4EE08DDE2051ABE0DBA64E840214B88A9B360E925984380436D5F36EBDD60A')
    Replay = @('scripts\stage-e-grouped\a04-case-replay.browser.js', '830C8F5025891F2956BE5B843DCF1EFD80EAE8863E813B1887D34C4E22240FFA')
    Postcheck = @('supabase\verification\stage-e-vehicle-a04-case-postcheck.readonly.sql', '9710B03E1D83A1CDEDB39CC8E78DC2B87FD0AA7C9A87C5D2436C1A8AC798ED30')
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
    if ($srsActual -cne $srsSpec[1]) { throw "SHA-256 incorrect : $Name. Arret." }
    [Text.Encoding]::UTF8.GetString($srsBytes)
}
if ($Action -eq 'Check') {
    foreach ($srsName in @('Resume', 'Replay', 'Postcheck')) { $null = Get-SrsVerifiedText $srsName }
    Write-Output 'A04_CASE_FILES_SHA256_VERIFIED_NO_REQUEST'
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
    Write-Output 'A04_CASE_POSTCHECK_COPIED_SHA256_VERIFIED'
    return
}
$srsName = if ($Action -eq 'CopyResume') { 'Resume' } else { 'Replay' }
Set-Clipboard -Value (Get-SrsVerifiedText $srsName)
Write-Output "A04_CASE_${srsName}_COPIED_SHA256_VERIFIED_NO_REQUEST"
