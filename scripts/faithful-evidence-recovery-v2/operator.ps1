[CmdletBinding()]
param([Parameter(Mandatory)][string]$PackageSha256)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$node='C:\Program Files\nodejs\node.exe'
if((Get-FileHash -LiteralPath $node -Algorithm SHA256).Hash.ToLowerInvariant() -cne '3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5'){throw 'Node binding changed'}
$package=Join-Path $PSScriptRoot 'package.json'
if((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Exact local recovery package required'}
$m=Get-Content -LiteralPath $package -Raw | ConvertFrom-Json
$repository=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
foreach($f in $m.files){$p=[IO.Path]::GetFullPath((Join-Path $repository $f.path));if(-not $p.StartsWith($repository+[IO.Path]::DirectorySeparatorChar) -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $f.sha256){throw 'Recovery source binding changed'}}
if((Test-Path Env:NODE_OPTIONS) -and -not [string]::IsNullOrWhiteSpace($env:NODE_OPTIONS)){throw 'Enforced runtime options; do not clear or override'}
foreach($n in @('NODE_DEBUG','NODE_TLS_REJECT_UNAUTHORIZED','SSLKEYLOGFILE')){if(Test-Path -LiteralPath "Env:$n"){throw 'Enforced runtime setting; use approved private process'}}
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$capture=$m.captureDirectory
foreach($p in @($capture,(Split-Path -Parent $capture))){if((Get-Item -LiteralPath $p).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked evidence path refused'}}
$acl=Get-Acl -LiteralPath $capture;$rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]));if(-not $acl.AreAccessRulesProtected -or $acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Private ACL mismatch'}
foreach($r in $rules){if($r.IsInherited -or $r.AccessControlType -ne 'Allow' -or $r.IdentityReference.Value -notin @($sid.Value,'S-1-5-18') -or $r.FileSystemRights -ne 'FullControl'){throw 'Private ACL mismatch'}}
if((Read-Host 'Type FAITHFUL-LOCAL-REVIEW-V2 (local files only; no database connection)') -cne 'FAITHFUL-LOCAL-REVIEW-V2'){throw 'No confirmation'}
& $node (Join-Path $PSScriptRoot 'review-local.mjs') --verify-local $PackageSha256
if($LASTEXITCODE -ne 0){throw 'Local review failed; preserve evidence; no retry'}
