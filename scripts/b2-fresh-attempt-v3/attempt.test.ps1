# Isolated synthetic filesystem tests only. All fixtures are retained; no deletion.
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $PSScriptRoot '../same-project-upgrade-v2/filesystem.ps1')
. (Join-Path $PSScriptRoot 'attempt.ps1')
$testRoot=Join-Path ([IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../.verification'))) ('b2-fresh-filesystem-'+[Guid]::NewGuid().ToString('N'))
Assert-NoLinks $testRoot
New-Item -ItemType Directory -Path $testRoot -ErrorAction Stop|Out-Null
Set-PrivateAcl $testRoot;Assert-PrivateAcl $testRoot
$hash='a'*64;$upstream='b'*64;$count=0
function Expect-Rejection([scriptblock]$Operation){$rejected=$false;try{& $Operation|Out-Null}catch{$rejected=$true};if(-not $rejected){throw 'Expected rejection absent'}}
function New-Synthetic([string]$Id,[string]$Capture=$testRoot){New-ReviewAttempt -CaptureRoot $Capture -AttemptId $Id -PackageHash $hash -UpstreamPackageHash $upstream}
$first=New-Synthetic ('1'*32);Assert-PrivateAcl $first
$original=(Get-FileHash -LiteralPath (Join-Path $first 'attempt-binding.json') -Algorithm SHA256).Hash
$binding=Get-Content -LiteralPath (Join-Path $first 'attempt-binding.json') -Raw|ConvertFrom-Json
if($binding.packageHash -cne $hash -or $binding.attemptId -cne ('1'*32) -or $binding.attemptDirectory -cne $first){throw 'Binding mismatch'};$count++
$second=New-Synthetic ('2'*32);Assert-PrivateAcl $second;if($second -ceq $first){throw 'Independent IDs collided'};$count++
Expect-Rejection {New-Synthetic ('1'*32)};$count++
Expect-Rejection {New-Synthetic ('../'+('3'*32))};$count++
Expect-Rejection {New-Synthetic ('A'*32)};$count++
$target=Join-Path $testRoot 'junction-target';New-Item -ItemType Directory -Path $target -ErrorAction Stop|Out-Null
$link=Join-Path $testRoot ('b2-review-v3-'+('4'*32));New-Item -ItemType Junction -Path $link -Target $target -ErrorAction Stop|Out-Null
Expect-Rejection {New-Synthetic ('4'*32)};$count++
$ancestor=Join-Path $testRoot 'linked-ancestor';New-Item -ItemType Junction -Path $ancestor -Target $target -ErrorAction Stop|Out-Null
Expect-Rejection {New-Synthetic ('5'*32) $ancestor};$count++
Expect-Rejection {New-Synthetic ('6'*32) (Join-Path $testRoot 'missing')};$count++
# Simulate a rejected descriptor without granting an unsafe principal on disk.
& {function Get-Acl {throw [UnauthorizedAccessException]::new('Synthetic inaccessible ACL')};Expect-Rejection {New-Synthetic ('7'*32)}};$count++
& {function Get-Acl {$unsafe=[Security.AccessControl.DirectorySecurity]::new();$unsafe.SetOwner($sid);return $unsafe};Expect-Rejection {New-Synthetic ('8'*32)}};$count++
if((Get-FileHash -LiteralPath (Join-Path $first 'attempt-binding.json') -Algorithm SHA256).Hash -cne $original -or @(Get-ChildItem -LiteralPath $first -Force).Count -ne 1){throw 'Prior evidence changed'};$count++
[pscustomobject]@{status='SYNTHETIC_FILESYSTEM_TESTS_PASSED';tests=$count;fixtures=$testRoot;deleted=$false;realCaptureTouched=$false}|ConvertTo-Json -Compress
