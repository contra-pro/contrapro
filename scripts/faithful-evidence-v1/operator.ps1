[CmdletBinding()]
param([switch]$PrepareOnly,[switch]$Execute,[Parameter(Mandatory)][string]$PackageSha256,[string]$CaptureDirectory,[switch]$ConfirmCurrentProjectCA,[switch]$ConfirmTargetRoute,[switch]$AcknowledgePostgresLogin,[switch]$AcceptUnknownHistoricalProvenance,[switch]$ConfirmPrivateTerminal)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PrepareOnly -and $Execute){throw 'Choose one mode'}
$node='C:\Program Files\nodejs\node.exe'
if((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash.ToLowerInvariant() -cne '3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5'){throw 'Node binding changed'}
$repository=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$package=Join-Path $PSScriptRoot 'package.json'
if((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package binding changed'}
foreach($f in (Get-Content -LiteralPath $package -Raw | ConvertFrom-Json).files){$p=[IO.Path]::GetFullPath((Join-Path $repository $f.path));if(-not $p.StartsWith($repository+[IO.Path]::DirectorySeparatorChar) -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $f.sha256){throw 'Pinned source changed'}}
& $node (Join-Path $PSScriptRoot 'runner.mjs') --check $PackageSha256
if($LASTEXITCODE -ne 0){throw 'Local bindings refused; no connection'}
$base='C:\Users\lenovo\AppData\Local\ContratPro-Faithful-evidence'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
if(-not $Execute){if($CaptureDirectory){throw 'Prepare requires a new path'};$CaptureDirectory=Join-Path $base ('capture-'+[DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ')+'-'+[Guid]::NewGuid().ToString('N'));New-Item -ItemType Directory -Path $CaptureDirectory | Out-Null;$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false);$acl.SetOwner($sid);foreach($identity in @($sid,$system)){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};Set-Acl -LiteralPath $CaptureDirectory -AclObject $acl}
if(-not $CaptureDirectory){throw 'Supply prepared private path'}
$full=[IO.Path]::GetFullPath($CaptureDirectory)
if([IO.Path]::GetDirectoryName($full) -cne $base -or [IO.Path]::GetFileName($full) -notmatch '^capture-[0-9TZ-]+-[a-f0-9-]+$'){throw 'Private path mismatch'}
foreach($p in @($full,$base)){if((Get-Item -LiteralPath $p).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked private path refused'}}
$acl=Get-Acl -LiteralPath $full;$rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]));if(-not $acl.AreAccessRulesProtected -or $acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Private ACL mismatch'}
foreach($r in $rules){if($r.IsInherited -or $r.AccessControlType -ne 'Allow' -or $r.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $r.FileSystemRights -ne 'FullControl'){throw 'Private ACL mismatch'}}
Write-Host "Private capture: $full"
if(-not $Execute){Write-Host 'PREPARED ONLY; no password read or connection';return}
if(-not($ConfirmCurrentProjectCA -and $ConfirmTargetRoute -and $AcknowledgePostgresLogin -and $AcceptUnknownHistoricalProvenance -and $ConfirmPrivateTerminal)){throw 'All reviewed target/privacy/baseline bindings required'}
foreach($v in Get-ChildItem Env:){if($v.Name -match '^PG|^NODE_DEBUG$|^NODE_TLS_REJECT_UNAUTHORIZED$|^SSLKEYLOGFILE$|^DATABASE_URL$|^SUPABASE_|^NEXT_PUBLIC_SUPABASE_' -or ($v.Name -eq 'NODE_OPTIONS' -and -not [string]::IsNullOrWhiteSpace($v.Value))){throw 'Conflicting private process setting; do not clear enforced policy'}}
if((Read-Host 'Type FAITHFUL-READONLY-V1 for gllsiklbvqpxzucvkehw only') -cne 'FAITHFUL-READONLY-V1'){throw 'No confirmation'}
$auth=Join-Path $full 'authorization.json';if(Test-Path -LiteralPath $auth){throw 'Capture already used; no retry'}
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$json=@{projectRef='gllsiklbvqpxzucvkehw';packageHash=$PackageSha256;start=$now;end=$now+600000;caConfirmed=$true;routeConfirmed=$true;postgresAcknowledged=$true;semanticBaselineAccepted=$true;privateTerminalConfirmed=$true}|ConvertTo-Json
$stream=[IO.File]::Open($auth,[IO.FileMode]::CreateNew);try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($json);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
$secure=Read-Host 'Database password (masked; never paste into chat)' -AsSecureString
$ptr=[IntPtr]::Zero
try{$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$env:PGPASSWORD=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr);& $node (Join-Path $PSScriptRoot 'runner.mjs') --execute $full $PackageSha256;if($LASTEXITCODE -ne 0){throw 'Capture stopped; inspect private receipt; no retry'}}finally{Remove-Item -LiteralPath Env:PGPASSWORD -ErrorAction SilentlyContinue;if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};$secure.Dispose()}
