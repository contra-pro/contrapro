[CmdletBinding()]
param(
 [ValidateSet('Check','Review','Restore','Status','Stop')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageSha256,
 [ValidatePattern('^[a-f0-9]{64}$')][string]$ReviewedProfileSha256,
 [switch]$ConfirmPrivateTerminal,[switch]$ConfirmPrivateSemanticReview,[switch]$AcceptLimitedRelationalProof
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$node='C:\Program Files\nodejs\node.exe'
if((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash.ToLowerInvariant() -cne '3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5'){throw 'Node binding changed'}
$repository=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$package=Join-Path $PSScriptRoot 'package.json'
if((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package binding changed'}
foreach($f in (Get-Content -LiteralPath $package -Raw|ConvertFrom-Json).files){$p=[IO.Path]::GetFullPath((Join-Path $repository $f.path));if(-not $p.StartsWith($repository+[IO.Path]::DirectorySeparatorChar) -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $f.sha256){throw 'Pinned source changed'}}
& $node (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256
if($LASTEXITCODE -ne 0){throw 'Bindings failed; no retry'}
if($Action -eq 'Check'){return}
$binding=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'bindings.json') -Raw|ConvertFrom-Json
$capture=$binding.capture;$session=$binding.destination;$data=Join-Path $session 'data';$review=Join-Path $capture $binding.reviewDirectoryName
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $PSScriptRoot '../same-project-upgrade-v2/filesystem.ps1')
Assert-NoLinks $capture;Assert-PrivateAcl $capture;Assert-PrivateAcl ([IO.Path]::GetDirectoryName($capture))
function Hash([string]$Path){(Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()}
function Confirm([string]$Token){if((Read-Host "Type $Token") -cne $Token){throw 'No owner confirmation'}}
function New-Private([string]$Path){Assert-NoLinks $Path;if($null -ne (Get-PrivateEntry -Path $Path -AllowMissing)){throw 'Existing directory refused; no reuse/reset/retry'};New-Item -ItemType Directory -Path $Path -ErrorAction Stop|Out-Null;Set-PrivateAcl $Path;Assert-PrivateAcl $Path}
function Save-State($s){[IO.File]::WriteAllText((Join-Path $session 'state.json'),($s|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))}
function Read-State {Assert-NoLinks $session;Assert-PrivateAcl $session;$s=Get-Content -LiteralPath (Join-Path $session 'state.json') -Raw|ConvertFrom-Json;if($s.packageHash -cne $PackageSha256 -or $s.dataDirectory -cne [IO.Path]::GetFullPath($data) -or $s.port -ne 54339){throw 'Owned session mismatch'};return $s}
function Owned-Server {
 $pidFile=Join-Path $data 'postmaster.pid';if($null -eq (Get-PrivateEntry -Path $pidFile -AllowMissing)){return $null}
 $lines=@(Get-Content -LiteralPath $pidFile);if($lines.Count -lt 4 -or [IO.Path]::GetFullPath($lines[1]) -cne [IO.Path]::GetFullPath($data) -or $lines[3] -cne '54339'){throw 'Postmaster identity mismatch; do not signal'}
 $ownedPid=[int]$lines[0];$process=Get-CimInstance Win32_Process -Filter "ProcessId = $ownedPid"
 if(-not $process -or [IO.Path]::GetFullPath($process.ExecutablePath) -ine (Join-Path $binding.resourceRoot 'bin/postgres.exe')){throw 'Server executable/PID mismatch'}
 $pattern='(?:^|\s)-D\s+"?'+[regex]::Escape($data.Replace('\','/'))+'"?(?:\s|$)'
 if(-not [regex]::IsMatch($process.CommandLine.Replace('\','/'),$pattern,[Text.RegularExpressions.RegexOptions]::IgnoreCase)){throw 'Server data argument mismatch'}
 return [pscustomobject]@{pid=$ownedPid;startedUnix=[string]$lines[2]}
}
function PgCtl([string[]]$Arguments){
 # Fixed bounded lifecycle child with SystemRoot-only environment. Ambient
 # credentials and the new controller password never reach the server process.
 if($Arguments[0] -eq 'start'){$operation='PgCtlStart'}elseif($Arguments[0] -eq 'stop'){$operation='PgCtlStop'}else{throw 'Unsupported lifecycle operation'}
 & $node (Join-Path $PSScriptRoot 'runner.mjs') $operation $PackageSha256
 if($LASTEXITCODE -ne 0){throw 'Owned pg_ctl action failed; no retry or kill fallback'}
}
function Stop-Owned {
 $s=Read-State;$owned=Owned-Server
 if($null -eq $owned){if($s.pid -ne 0){throw 'Unexpected server exit/PID-file state requires review; no signal or false shutdown claim'};return}
 if($s.pid -ne $owned.pid -or $s.startedUnix -cne $owned.startedUnix){throw 'Server creation/PID binding mismatch; no signal'}
 $children=@(Get-CimInstance Win32_Process -Filter "ParentProcessId = $($owned.pid)"|Select-Object -ExpandProperty ProcessId)
 PgCtl -Arguments @('stop','-D',$data,'-m','fast','-w','-t','30')
 if((Get-Process -Id $owned.pid -ErrorAction SilentlyContinue) -or @(Get-NetTCPConnection -State Listen -ErrorAction Stop|Where-Object {$_.LocalPort -eq 54339}).Count){throw 'Server shutdown/listener unconfirmed'}
 foreach($childId in $children){if(Get-Process -Id $childId -ErrorAction SilentlyContinue){throw 'Recorded child termination unconfirmed; no unrelated kill'}}
 if($null -ne (Get-PrivateEntry -Path (Join-Path $data 'postmaster.pid') -AllowMissing)){throw 'Postmaster PID file remains'}
 $s.pid=0;$s.status='STOPPED';Save-State $s
 $receipt=Join-Path $review 'shutdown.json';$stream=[IO.File]::Open($receipt,[IO.FileMode]::CreateNew)
 try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes((@{status='OWNED_SERVER_AND_CHILDREN_STOPPED';packageHash=$PackageSha256;port=54339;pid=$owned.pid;childCount=$children.Count;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
}
if($Action -eq 'Status'){$s=Read-State;$owned=Owned-Server;[pscustomobject]@{status=$s.status;recordedPid=$s.pid;owned=$owned;port=54339};return}
if($Action -eq 'Stop'){Confirm 'B2-STOP-OWNED-54339';Stop-Owned;return}
foreach($v in Get-ChildItem Env:){if($v.Name -match '^PG|^B2_|^SUPABASE_|^NEXT_PUBLIC_SUPABASE_|^DATABASE_URL$|^NODE_PG_FORCE_NATIVE$|^NODE_DEBUG$|^NODE_TLS_REJECT_UNAUTHORIZED$|^SSLKEYLOGFILE$' -or ($v.Name -eq 'NODE_OPTIONS' -and -not [string]::IsNullOrWhiteSpace($v.Value))){throw 'Conflicting process protection/configuration; do not clear or override'}}
if(-not $ConfirmPrivateTerminal){throw 'Private non-transcribed terminal required'}
& $node (Join-Path $PSScriptRoot 'runner.mjs') RuntimeCheck $PackageSha256
if($LASTEXITCODE -ne 0){throw 'Private runtime refused before any prompt/directory creation; do not clear enforced policy'}
if($Action -eq 'Review'){
 Confirm 'B2-PRIVATE-REVIEW-RECOVERY-V2';New-Private $review
 $secret=$null;$ptr=[IntPtr]::Zero;$utf8=$null;$plain=$null;$transportStage='powershell-secret-input'
 try{
  $secret=Read-Host 'Existing backup passphrase (masked; never send to chat)' -AsSecureString
  $transportStage='powershell-secret-encode';$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $utf8=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);$env:B2_REVIEW_SECRET_UTF8_B64=[Convert]::ToBase64String($utf8);$plain=$null
  $transportStage='node-review';& $node (Join-Path $PSScriptRoot 'runner.mjs') Review $PackageSha256
  $exit=$LASTEXITCODE;$stream=[IO.File]::Open((Join-Path $review 'operator-node-exit.json'),[IO.FileMode]::CreateNew)
  try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes((@{packageHash=$PackageSha256;exitCode=$exit;nativeInvocationReturned=$true;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
  if($exit -ne 0){throw 'Private recovery stopped; inspect stage receipt; no retry'}
 }catch{
  $info=@{status='OPERATOR_FAILED_NO_RETRY';packageHash=$PackageSha256;stage=$transportStage;diagnosticClass=$_.Exception.GetType().Name;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json
  $stream=[IO.File]::Open((Join-Path $review 'operator-failure.json'),[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($info);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()};throw 'Recovery stopped; retain all evidence; no automatic retry'
 }finally{
  Remove-Item Env:B2_REVIEW_SECRET_UTF8_B64 -ErrorAction SilentlyContinue
  if($null -ne $utf8){[Array]::Clear($utf8,0,$utf8.Length)};$plain=$null
  if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($null -ne $secret){$secret.Dispose()}
 };return
}
if(-not($ReviewedProfileSha256 -and $ConfirmPrivateSemanticReview -and $AcceptLimitedRelationalProof)){throw 'Exact private reviewed profile and limited-scope approval required'}
Assert-NoLinks $review;Assert-PrivateAcl $review
& $node (Join-Path $PSScriptRoot 'runner.mjs') Preflight $PackageSha256 $ReviewedProfileSha256
if($LASTEXITCODE -ne 0){throw 'Pre-initialization profile/isolation gate refused'}
$os=Get-CimInstance Win32_OperatingSystem -ErrorAction Stop
if([long]$os.FreePhysicalMemory*1024 -lt $binding.requiredFreeRamBytes -or [IO.DriveInfo]::new('C:\').AvailableFreeSpace -lt $binding.requiredFreeDiskBytes){throw 'Require 2 GiB available RAM and 10 GiB disk'}
if(@(Get-NetTCPConnection -State Listen -ErrorAction Stop|Where-Object {$_.LocalPort -eq 54339}).Count){throw 'Port54339 occupied; no adoption/alternate port'}
Confirm 'B2-RESTORE-LOCAL-ONLY-54339'
$parent=[IO.Path]::GetDirectoryName($session);Assert-NoLinks $parent
if($null -eq (Get-PrivateEntry -Path $parent -AllowMissing)){New-Private $parent}else{Assert-PrivateAcl $parent}
New-Private $session
$state=@{packageHash=$PackageSha256;profileSha256=$ReviewedProfileSha256;dataDirectory=[IO.Path]::GetFullPath($data);port=54339;status='PREPARING';pid=0;startedUnix='0'};Save-State $state
$caKey=[Security.Cryptography.RSA]::Create(3072);$serverKey=[Security.Cryptography.RSA]::Create(3072);$ca=$null;$leaf=$null
try{
 $caReq=[Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=ContratPro B2 private restore CA',$caKey,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
 $caReq.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($true,$false,0,$true));$caReq.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new([Security.Cryptography.X509Certificates.X509KeyUsageFlags]::KeyCertSign,$true))
 $ca=$caReq.CreateSelfSigned([DateTimeOffset]::UtcNow.AddMinutes(-5),[DateTimeOffset]::UtcNow.AddDays(2))
 $leafReq=[Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=localhost',$serverKey,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
 $san=[Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new();$san.AddDnsName('localhost');$san.AddIpAddress([Net.IPAddress]::Loopback);$leafReq.CertificateExtensions.Add($san.Build());$leafReq.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false,$false,0,$true))
 $leaf=$leafReq.Create($ca,[DateTimeOffset]::UtcNow.AddMinutes(-5),[DateTimeOffset]::UtcNow.AddDays(1),[Security.Cryptography.RandomNumberGenerator]::GetBytes(16))
 [IO.File]::WriteAllText((Join-Path $session 'root-ca.crt'),$ca.ExportCertificatePem());[IO.File]::WriteAllText((Join-Path $session 'server.crt'),$leaf.ExportCertificatePem());[IO.File]::WriteAllText((Join-Path $session 'server.key'),$serverKey.ExportPkcs8PrivateKeyPem())
 $env:B2_BOOTSTRAP_PASSWORD=[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).ToLowerInvariant()
 & $node (Join-Path $PSScriptRoot 'runner.mjs') Initialize $PackageSha256 $ReviewedProfileSha256
 if($LASTEXITCODE -ne 0){throw 'Initialization failed; no retry/reset'}
 Set-PrivateAcl $data
 $config=@"
listen_addresses='127.0.0.1'
port=54339
ssl=on
ssl_min_protocol_version='TLSv1.2'
ssl_cert_file='$($session.Replace('\','/'))/server.crt'
ssl_key_file='$($session.Replace('\','/'))/server.key'
password_encryption='scram-sha-256'
shared_buffers='128MB'
work_mem='4MB'
maintenance_work_mem='64MB'
max_connections=8
max_worker_processes=2
max_parallel_workers=2
max_wal_size='128MB'
min_wal_size='32MB'
temp_file_limit=65536
statement_timeout='30s'
lock_timeout='2s'
idle_in_transaction_session_timeout='10s'
log_statement='none'
log_min_error_statement='panic'
log_parameter_max_length=0
log_parameter_max_length_on_error=0
log_error_verbosity='terse'
"@
 [IO.File]::WriteAllText((Join-Path $data 'postgresql.conf'),$config,[Text.UTF8Encoding]::new($false))
 [IO.File]::WriteAllText((Join-Path $data 'pg_hba.conf'),"hostssl all postgres,contratpro_b2_bootstrap 127.0.0.1/32 scram-sha-256`nhost all all 0.0.0.0/0 reject`nhost all all ::/0 reject`n",[Text.UTF8Encoding]::new($false))
 $state.configHash=Hash (Join-Path $data 'postgresql.conf');$state.hbaHash=Hash (Join-Path $data 'pg_hba.conf');$state.autoHash=Hash (Join-Path $data 'postgresql.auto.conf');$state.caHash=Hash (Join-Path $session 'root-ca.crt')
 $state.status='INITIALIZED';Save-State $state
 try{PgCtl -Arguments @('start','-D',$data,'-l',(Join-Path $session 'startup.private.log'),'-w','-t','30')}finally{$owned=Owned-Server;if($null -ne $owned){$state.pid=$owned.pid;$state.startedUnix=$owned.startedUnix;$state.status='RUNNING';Save-State $state}}
 $listeners=@(Get-NetTCPConnection -State Listen -ErrorAction Stop|Where-Object {$_.LocalPort -eq 54339})
 if($state.pid -le 0 -or $listeners.Count -ne 1 -or $listeners[0].LocalAddress -ne '127.0.0.1' -or $listeners[0].OwningProcess -ne $state.pid){throw 'Owned loopback listener mismatch'}
 & $node (Join-Path $PSScriptRoot 'runner.mjs') Restore $PackageSha256 $ReviewedProfileSha256
 if($LASTEXITCODE -ne 0){throw 'Restore failed; preserve private evidence; no retry'}
}finally{
 Remove-Item Env:B2_BOOTSTRAP_PASSWORD -ErrorAction SilentlyContinue
 $caKey.Dispose();$serverKey.Dispose();if($null -ne $ca){$ca.Dispose()};if($null -ne $leaf){$leaf.Dispose()}
 Stop-Owned
}
$result=Get-Content -LiteralPath (Join-Path $review 'restore-result.json') -Raw|ConvertFrom-Json
$shutdown=Get-Content -LiteralPath (Join-Path $review 'shutdown.json') -Raw|ConvertFrom-Json
if($result.packageHash -cne $PackageSha256 -or $result.profileSha256 -cne $ReviewedProfileSha256 -or $shutdown.status -cne 'OWNED_SERVER_AND_CHILDREN_STOPPED' -or $shutdown.packageHash -cne $PackageSha256){throw 'Consolidated evidence mismatch; no success claim'}
$final=@{status='LIMITED_NATIVE_RELATIONAL_RESTORE_PASSED';packageHash=$PackageSha256;profileSha256=$ReviewedProfileSha256;restoreResultSha256=(Hash (Join-Path $review 'restore-result.json'));shutdownSha256=(Hash (Join-Path $review 'shutdown.json'));managedRecoveryProven=$false;faithfulUpgradeAccepted=$false;stageD='BLOCKED'}|ConvertTo-Json
$stream=[IO.File]::Open((Join-Path $review 'final-receipt.json'),[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($final);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
Write-Output $final
