[CmdletBinding()]
param(
 [ValidateSet('Check','Prepare','Backup','AuthenticateArchive','Execute')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageSha256,
 [string]$CaptureDirectory,
 [switch]$ConfirmCurrentProjectCA,[switch]$ConfirmSessionPoolerRoute,
 [switch]$AcknowledgePostgresLogin,
 [switch]$ConfirmPrivateTerminal,[switch]$ConfirmQuiescence,
 [switch]$AuthorizeSensitiveAuthBackup,[switch]$ConfirmIndependentPassphraseEscrow
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$node='C:\Program Files\nodejs\node.exe'
if((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash.ToLowerInvariant() -cne '3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5'){throw 'Node binding changed'}
$repository=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$package=Join-Path $PSScriptRoot 'package.json'
if((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package binding changed'}
foreach($f in (Get-Content -LiteralPath $package -Raw | ConvertFrom-Json).files){
 $path=[IO.Path]::GetFullPath((Join-Path $repository $f.path))
 if(-not $path.StartsWith($repository+[IO.Path]::DirectorySeparatorChar) -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $f.sha256){throw 'Pinned source changed'}
}
& $node (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256
if($LASTEXITCODE -ne 0){throw 'Offline bindings refused; no connection'}
if($Action -eq 'Check'){return}
if($Action -eq 'Execute'){throw 'STAGE_D_BLOCKED: no verified recovery/readiness binding in this pinned release; no password read or connection'}
$base='C:\Users\lenovo\AppData\Local\ContratPro-SameProject-upgrade'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
function Assert-NoLinks([string]$Path){
 $cursor=[IO.Path]::GetFullPath($Path)
 while($cursor){if((Test-Path -LiteralPath $cursor) -and ((Get-Item -LiteralPath $cursor).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Linked private ancestor refused'};$cursor=[IO.Path]::GetDirectoryName($cursor)}
}
function Set-PrivateAcl([string]$Path){
 $acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false);$acl.SetOwner($sid)
 foreach($identity in @($sid,$system)){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
 Set-Acl -LiteralPath $Path -AclObject $acl
}
function Assert-PrivateAcl([string]$Path){
 $acl=Get-Acl -LiteralPath $Path;$rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
 if(-not $acl.AreAccessRulesProtected -or $acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Private ACL mismatch'}
 foreach($r in $rules){if($r.IsInherited -or $r.AccessControlType -ne 'Allow' -or $r.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $r.FileSystemRights -ne 'FullControl' -or $r.InheritanceFlags -ne 'ContainerInherit,ObjectInherit' -or $r.PropagationFlags -ne 'None'){throw 'Private ACL mismatch'}}
}
Assert-NoLinks $base
if($Action -eq 'Prepare'){
 if($CaptureDirectory){throw 'Prepare creates a fresh private path only'}
 if(-not(Test-Path -LiteralPath $base)){New-Item -ItemType Directory -Path $base | Out-Null;Set-PrivateAcl $base}
 Assert-PrivateAcl $base
 $CaptureDirectory=Join-Path $base ('attempt-'+[DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ')+'-'+[Guid]::NewGuid().ToString('N'))
 New-Item -ItemType Directory -Path $CaptureDirectory | Out-Null;Set-PrivateAcl $CaptureDirectory
 Write-Host "Private capture: $CaptureDirectory";Write-Host 'PREPARED ONLY; no secret read or connection';return
}
if(-not $CaptureDirectory){throw 'Supply the prepared private capture path'}
$full=[IO.Path]::GetFullPath($CaptureDirectory)
if([IO.Path]::GetDirectoryName($full) -cne $base -or [IO.Path]::GetFileName($full) -notmatch '^attempt-[0-9TZ]+-[a-f0-9]{32}$'){throw 'Private path mismatch'}
Assert-NoLinks $full;Assert-PrivateAcl $base;Assert-PrivateAcl $full
if([IO.DriveInfo]::new([IO.Path]::GetPathRoot($full)).AvailableFreeSpace -lt 3GB){throw 'At least 3 GiB free private capture disk is required'}
foreach($name in @('absent-passfile','absent-service','absent-cert','absent-key')){if(Test-Path -LiteralPath (Join-Path $full $name)){throw 'Unexpected libpq configuration file'}}
foreach($v in Get-ChildItem Env:){if($v.Name -match '^PG|^CP_BACKUP_PASSPHRASE$|^NODE_DEBUG$|^NODE_TLS_REJECT_UNAUTHORIZED$|^SSLKEYLOGFILE$|^DATABASE_URL$|^SUPABASE_|^NEXT_PUBLIC_SUPABASE_' -or ($v.Name -eq 'NODE_OPTIONS' -and -not [string]::IsNullOrWhiteSpace($v.Value))){throw 'Conflicting process setting; do not clear or override enforced policy'}}
if(-not $ConfirmPrivateTerminal){throw 'Private operator terminal confirmation required'}
if($Action -eq 'Backup'){
 if(-not($ConfirmCurrentProjectCA -and $ConfirmSessionPoolerRoute -and $AcknowledgePostgresLogin -and $ConfirmQuiescence -and $AuthorizeSensitiveAuthBackup -and $ConfirmIndependentPassphraseEscrow)){throw 'Backup sensitive-read/CA/route/privileged-login/quiescence/escrow bindings required'}
 if((Read-Host 'Type SAME-PROJECT-BACKUP-V1:gllsiklbvqpxzucvkehw') -cne 'SAME-PROJECT-BACKUP-V1:gllsiklbvqpxzucvkehw'){throw 'No confirmation'}
 $auth=Join-Path $full 'authorization.json';$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
 $json=@{action='Backup';packageHash=$PackageSha256;projectRef='gllsiklbvqpxzucvkehw';start=$now;end=$now+900000;caConfirmed=$true;routeConfirmed=$true;postgresAcknowledged=$true;privateTerminal=$true;quiescent=$true;sensitiveAuthBackupAuthorized=$true;escrowConfirmed=$true}|ConvertTo-Json
 $stream=[IO.File]::Open($auth,[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($json);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
}else{
 if((Read-Host 'Type SAME-PROJECT-ARCHIVE-INTEGRITY-V1') -cne 'SAME-PROJECT-ARCHIVE-INTEGRITY-V1'){throw 'No confirmation'}
}
$password=$null;$passphrase=$null;$passwordPtr=[IntPtr]::Zero;$phrasePtr=[IntPtr]::Zero
try{
 if($Action -eq 'Backup'){$password=Read-Host 'Database password (masked; never paste into chat)' -AsSecureString;$passwordPtr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($password);$env:PGPASSWORD=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPtr)}
 $passphrase=Read-Host 'Independent escrowed backup passphrase (masked; minimum 24 characters)' -AsSecureString
 $phrasePtr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($passphrase);$env:CP_BACKUP_PASSPHRASE=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($phrasePtr)
 & $node (Join-Path $PSScriptRoot 'runner.mjs') $Action $full $PackageSha256
 if($LASTEXITCODE -ne 0){throw 'Stopped; retain private artifacts; no automatic retry'}
}finally{
 if($passwordPtr -ne [IntPtr]::Zero){Remove-Item -LiteralPath Env:PGPASSWORD -ErrorAction SilentlyContinue;[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPtr)}
 if($phrasePtr -ne [IntPtr]::Zero){Remove-Item -LiteralPath Env:CP_BACKUP_PASSPHRASE -ErrorAction SilentlyContinue;[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($phrasePtr)}
 if($password){$password.Dispose()};if($passphrase){$passphrase.Dispose()}
}
