[CmdletBinding()]
param(
 [ValidateSet('Check','Review')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('(?-i)^[a-f0-9]{64}$')][string]$PackageSha256,
 [ValidatePattern('(?-i)^[a-f0-9]{32}$')][string]$AttemptId,
 [switch]$ConfirmPrivateTerminal
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$node='C:\Program Files\nodejs\node.exe'
if((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash.ToLowerInvariant() -cne '3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5'){throw 'Node binding changed'}
$repository=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$package=Join-Path $PSScriptRoot 'package.json'
if((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package binding changed'}
$manifest=Get-Content -LiteralPath $package -Raw|ConvertFrom-Json
foreach($f in $manifest.files){$p=[IO.Path]::GetFullPath((Join-Path $repository $f.path));if(-not $p.StartsWith($repository+[IO.Path]::DirectorySeparatorChar) -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $f.sha256){throw 'Pinned source changed'}}
$binding=Get-Content -LiteralPath (Join-Path $PSScriptRoot '../b2-private-review-recovery-v2/bindings.json') -Raw|ConvertFrom-Json
$capture=$binding.capture
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $PSScriptRoot '../same-project-upgrade-v2/filesystem.ps1')
. (Join-Path $PSScriptRoot 'attempt.ps1')
Assert-NoLinks $capture;Assert-PrivateAcl $capture;Assert-PrivateAcl ([IO.Path]::GetDirectoryName($capture))
$source=Join-Path $capture 'b2-review-v3-70afe97b2b8d4d5eb665e844ba47bdbf';Assert-NoLinks $source;Assert-PrivateAcl $source
& $node (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256
if($LASTEXITCODE -ne 0){throw 'Bindings failed; no retry'}
if($Action -eq 'Check'){return}
if(-not $AttemptId -or -not $ConfirmPrivateTerminal){throw 'Fresh ID and private non-transcribed terminal required'}
foreach($v in Get-ChildItem Env:){if($v.Name -match '^PG|^B2_|^SUPABASE_|^NEXT_PUBLIC_SUPABASE_|^DATABASE_URL$|^NODE_PG_FORCE_NATIVE$|^NODE_DEBUG$|^NODE_TLS_REJECT_UNAUTHORIZED$|^SSLKEYLOGFILE$' -or ($v.Name -eq 'NODE_OPTIONS' -and -not [string]::IsNullOrWhiteSpace($v.Value))){throw 'Conflicting process protection/configuration; do not clear or override'}}
& $node (Join-Path $PSScriptRoot 'runner.mjs') Preflight $PackageSha256 $AttemptId
if($LASTEXITCODE -ne 0){throw 'Fresh attempt/runtime refused; no retry'}
$token='B2-V4-REVIEW-PINNED-CHECKPOINTS-LOCAL-ONLY'
if((Read-Host "Type $token for ONE fresh local Review; NO passphrase is requested") -cne $token){throw 'No owner confirmation'}
$review=New-ReviewAttempt -CaptureRoot $capture -AttemptId $AttemptId -PackageHash $PackageSha256 -UpstreamPackageHash $manifest.upstreamPackageSha256
try{
 & $node (Join-Path $PSScriptRoot 'runner.mjs') Review $PackageSha256 $AttemptId
 $exit=$LASTEXITCODE;$stream=[IO.File]::Open((Join-Path $review 'operator-node-exit.json'),[IO.FileMode]::CreateNew)
 try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes((@{packageHash=$PackageSha256;attemptId=$AttemptId;exitCode=$exit;nativeInvocationReturned=$true;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
 if($exit -ne 0){throw 'Private Review stopped; no retry'}
}catch{
 $info=@{status='OPERATOR_FAILED_NO_RETRY';packageHash=$PackageSha256;attemptId=$AttemptId;diagnosticClass=$_.Exception.GetType().Name;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json
 $stream=[IO.File]::Open((Join-Path $review 'operator-failure.json'),[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($info);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()};throw 'Retain all private evidence; no automatic retry'
}
