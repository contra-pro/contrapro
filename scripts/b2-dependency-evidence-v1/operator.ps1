[CmdletBinding()]
param(
 [ValidateSet('Check','Capture')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('(?-i)^[a-f0-9]{64}$')][string]$PackageSha256,
 [ValidatePattern('(?-i)^[a-f0-9]{32}$')][string]$CaptureId,
 [switch]$ConfirmBindings,[switch]$AcknowledgePostgresLogin,[switch]$ConfirmSourceContinuity,[switch]$ConfirmPrivateTerminal
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$node='C:\Program Files\nodejs\node.exe'
if((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash.ToLowerInvariant() -cne '3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5'){throw 'Node binding changed'}
$repository=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'));$package=Join-Path $PSScriptRoot 'package.json'
if((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package binding changed'}
foreach($f in (Get-Content -LiteralPath $package -Raw|ConvertFrom-Json).files){$p=[IO.Path]::GetFullPath((Join-Path $repository $f.path));if(-not $p.StartsWith($repository+[IO.Path]::DirectorySeparatorChar) -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $f.sha256){throw 'Pinned source changed'}}
$m=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'manifest.json') -Raw|ConvertFrom-Json
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $PSScriptRoot '../same-project-upgrade-v2/filesystem.ps1')
Assert-NoLinks $m.privateParent;Assert-PrivateAcl $m.privateParent;Assert-PrivateAcl ([IO.Path]::GetDirectoryName($m.privateParent))
$source=Join-Path $m.privateParent $m.reviewDirectory;Assert-NoLinks $source;Assert-PrivateAcl $source
& $node (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256
if($LASTEXITCODE -ne 0){throw 'Offline bindings refused; no connection'}
if($Action -eq 'Check'){return}
if(-not($CaptureId -and $ConfirmBindings -and $AcknowledgePostgresLogin -and $ConfirmSourceContinuity -and $ConfirmPrivateTerminal)){throw 'Fresh ID, unchanged exact route/CA/project, privileged-login acknowledgment, source-continuity and private-terminal confirmations required'}
foreach($v in Get-ChildItem Env:){if($v.Name -match '^PG|^B2_|^NODE_DEBUG$|^NODE_TLS_REJECT_UNAUTHORIZED$|^SSLKEYLOGFILE$|^DATABASE_URL$|^SUPABASE_|^NEXT_PUBLIC_SUPABASE_' -or ($v.Name -eq 'NODE_OPTIONS' -and -not [string]::IsNullOrWhiteSpace($v.Value))){throw 'Conflicting environment; do not clear or override protection'}}
$path=[IO.Path]::GetFullPath((Join-Path $m.privateParent ('b2-dependency-capture-v1-'+$CaptureId)))
if([IO.Path]::GetDirectoryName($path) -cne [IO.Path]::GetFullPath($m.privateParent)){throw 'Containment failed'}
Assert-NoLinks $path;if($null -ne (Get-PrivateEntry -Path $path -AllowMissing)){throw 'Capture already exists; no reuse/retry'}
$token='B2-MISSING-ROLES-METADATA-ONLY-gllsiklbvqpxzucvkehw'
if((Read-Host "Type $token for ONE separately authorized read-only capture") -cne $token){throw 'No owner confirmation'}
New-Item -ItemType Directory -Path $path -ErrorAction Stop|Out-Null;Set-PrivateAcl $path;Assert-NoLinks $path;Assert-PrivateAcl $path
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$auth=@{captureId=$CaptureId;projectRef=$m.projectRef;packageHash=$PackageSha256;start=$now;end=$now+$m.limits.authorizationMs;privateTerminal=$true;sameProjectRoute=$true;postgresAcknowledged=$true;sourceContinuity=$true}|ConvertTo-Json
$stream=[IO.File]::Open((Join-Path $path 'authorization.json'),[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($auth);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
$secure=$null;$ptr=[IntPtr]::Zero
try{
 $secure=Read-Host 'Supabase DATABASE password (masked; NOT the backup passphrase; never send to chat)' -AsSecureString
 $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$env:PGPASSWORD=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
 & $node (Join-Path $PSScriptRoot 'runner.mjs') Capture $PackageSha256 $path
 if($LASTEXITCODE -ne 0){throw 'Capture stopped; no automatic retry'}
}catch{
 $info=@{status='OPERATOR_FAILED_NO_RETRY';packageHash=$PackageSha256;diagnosticClass=$_.Exception.GetType().Name;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json
 $stream=[IO.File]::Open((Join-Path $path 'operator-failure.json'),[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($info);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()};throw 'Retain private receipt; no retry; no raw diagnostic emitted'
}finally{
 Remove-Item -LiteralPath Env:PGPASSWORD -ErrorAction SilentlyContinue
 if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($null -ne $secure){$secure.Dispose()}
}
