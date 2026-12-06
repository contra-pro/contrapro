Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $PSScriptRoot '../same-project-upgrade-v2/filesystem.ps1')
. (Join-Path $PSScriptRoot 'attempt.ps1')
$root=Join-Path ([IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../.verification'))) ('b2-v4-filesystem-'+[Guid]::NewGuid().ToString('N'))
Assert-NoLinks $root;New-Item -ItemType Directory -Path $root -ErrorAction Stop|Out-Null;Set-PrivateAcl $root;Assert-PrivateAcl $root
function Reject([scriptblock]$Operation){$rejected=$false;try{& $Operation|Out-Null}catch{$rejected=$true};if(-not $rejected){throw 'Expected rejection absent'}}
function Create([string]$Id,[string]$Capture=$root){New-ReviewAttempt -CaptureRoot $Capture -AttemptId $Id -PackageHash ('4'*64) -UpstreamPackageHash ('3'*64)}
$first=Create ('1'*32);$binding=Join-Path $first 'attempt-binding.json';$original=(Get-FileHash -LiteralPath $binding).Hash
Assert-PrivateAcl $first
$v=Get-Content -LiteralPath $binding -Raw|ConvertFrom-Json;if($v.version -ne 4 -or $v.attemptDirectory -cne $first){throw 'Binding mismatch'}
$second=Create ('2'*32);Assert-PrivateAcl $second;if($first -ceq $second){throw 'Not independent'}
Reject {Create ('1'*32)};Reject {Create ('../'+('3'*32))};Reject {Create ('A'*32)}
$target=Join-Path $root 'target';New-Item -ItemType Directory -Path $target -ErrorAction Stop|Out-Null
$link=Join-Path $root ('b2-review-v4-'+('4'*32));New-Item -ItemType Junction -Path $link -Target $target -ErrorAction Stop|Out-Null
Reject {Create ('4'*32)}
$ancestor=Join-Path $root 'linked-ancestor';New-Item -ItemType Junction -Path $ancestor -Target $target -ErrorAction Stop|Out-Null
Reject {Create ('5'*32) $ancestor};Reject {Create ('6'*32) (Join-Path $root 'missing')}
& {function Get-Acl {throw [UnauthorizedAccessException]::new('Synthetic inaccessible ACL')};Reject {Create ('7'*32)}}
& {function Get-Acl {$unsafe=[Security.AccessControl.DirectorySecurity]::new();$unsafe.SetOwner($sid);return $unsafe};Reject {Create ('8'*32)}}
if((Get-FileHash -LiteralPath $binding).Hash -cne $original -or @(Get-ChildItem -LiteralPath $first -Force).Count -ne 1){throw 'Prior evidence changed'}
@{status='V4_SYNTHETIC_FILESYSTEM_TESTS_PASSED';checks=11;fixtures=$root;deleted=$false;realCaptureTouched=$false}|ConvertTo-Json -Compress
