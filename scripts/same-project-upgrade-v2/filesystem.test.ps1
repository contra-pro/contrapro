# Isolated filesystem tests only. No operator action, credentials, SQL or network.
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'filesystem.ps1')
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$script:passed=0
function Check([string]$Name,[scriptblock]$Test){& $Test;$script:passed++;Write-Output "PASS $Name"}
function Must-Reject([scriptblock]$Test){$refused=$false;try{& $Test | Out-Null}catch{$refused=$true};if(-not $refused){throw 'Expected fail-closed rejection'}}
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$fixture=Join-Path $workspace ('.verification\same-project-fs-'+[Guid]::NewGuid().ToString('N'))
if(-not $fixture.StartsWith($workspace+[IO.Path]::DirectorySeparatorChar)){throw 'Fixture containment failed'}
New-Item -ItemType Directory -Path $fixture -ErrorAction Stop | Out-Null;Set-PrivateAcl $fixture
Check 'actual AppData reproduction; hidden visibility differs, not access control' {
 $path='C:\Users\lenovo\AppData';if(-not(Test-Path -LiteralPath $path -ErrorAction Stop)){throw 'Expected AppData exists'}
 Must-Reject {Get-Item -LiteralPath $path -ErrorAction Stop}
 $entry=Get-PrivateEntry -Path $path
 if(-not($entry.Attributes -band [IO.FileAttributes]::Hidden) -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'AppData fixture premise changed'}
}
$hidden=Join-Path $fixture 'hidden';New-Item -ItemType Directory -Path $hidden | Out-Null;Set-PrivateAcl $hidden
[IO.File]::SetAttributes($hidden,([IO.File]::GetAttributes($hidden) -bor [IO.FileAttributes]::Hidden))
$leaf=Join-Path $hidden 'leaf';New-Item -ItemType Directory -Path $leaf | Out-Null;Set-PrivateAcl $leaf
Check 'regression: pinned v1 guard fails on a genuine hidden ancestor' {
 $old=Join-Path $PSScriptRoot '../same-project-upgrade-v1/operator.ps1';$t=$null;$e=$null
 $ast=[Management.Automation.Language.Parser]::ParseFile($old,[ref]$t,[ref]$e)
 $function=$ast.Find({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Assert-NoLinks'},$true)
 if(-not $function){throw 'Original function missing'}
 # Extract only that trusted pinned function body, never invoke the old operator.
 $failure=$null
 try{& {param($definition,$path) . ([scriptblock]::Create($definition));Assert-NoLinks $path} $function.Extent.Text $leaf}catch{$failure=$_}
 if($null -eq $failure -or $failure.CategoryInfo.Category -ne [Management.Automation.ErrorCategory]::ObjectNotFound){throw 'Original failure was not reproduced at hidden metadata lookup'}
}
Check 'hidden ancestors and hidden private ACL targets supported' {Assert-NoLinks $leaf;Assert-PrivateAcl $hidden;Assert-PrivateAcl $leaf}
Check 'missing leaf/ancestors accepted only by explicit existence probe; mandatory inspection rejects' {
 $missing=Join-Path $fixture 'missing\leaf'
 if($null -ne (Get-PrivateEntry -Path $missing -AllowMissing)){throw 'Missing path not classified absent'}
 Assert-NoLinks $missing;Must-Reject {Get-PrivateEntry -Path $missing};Must-Reject {Assert-PrivateAcl $missing}
}
Check 'inaccessible and ambiguous inspection errors never classified as missing' {
 Must-Reject {Get-PrivateEntry -Path $fixture -AllowMissing -Inspect {param($p) throw [UnauthorizedAccessException]::new('Synthetic access denied')}}
 Must-Reject {Get-PrivateEntry -Path $fixture -AllowMissing -Inspect {param($p) throw [IO.IOException]::new('Synthetic unverified I/O failure')}}
}
$junction=Join-Path $fixture 'junction';New-Item -ItemType Junction -Path $junction -Target $hidden | Out-Null
Check 'actual junction rejected at link and descendant; ACL path cannot follow it' {Must-Reject {Assert-NoLinks $junction};Must-Reject {Assert-NoLinks (Join-Path $junction 'leaf')};Must-Reject {Assert-PrivateAcl $junction};Must-Reject {Set-PrivateAcl $junction}}
Check 'shared reparse-point branch covers symbolic links; inaccessible guard propagates' {
 # Deterministic metadata injection avoids enabling symlink privileges or changing
 # policies. Both Windows link classes have the SAME ReparsePoint safety flag.
 $guard=(Get-Command Assert-NoLinks).ScriptBlock
 foreach($kind in @('SymbolicLink','Junction')){
  & {
   param($guard,$kind,$fixture)
   function Get-PrivateEntry {param($Path,[switch]$AllowMissing) [pscustomobject]@{Attributes=[IO.FileAttributes]::ReparsePoint;PSIsContainer=$true;LinkType=$kind}}
   Must-Reject {& $guard $fixture}
  } $guard $kind $fixture
 }
 & {param($guard,$fixture) function Get-PrivateEntry {param($Path,[switch]$AllowMissing) throw [UnauthorizedAccessException]::new('Synthetic denied ancestor')};Must-Reject {& $guard $fixture}} $guard $fixture
}
$unsafe=Join-Path $fixture 'unsafe-acl';New-Item -ItemType Directory -Path $unsafe | Out-Null
Check 'inherited ACL is rejected, exact owner/SYSTEM ACL accepted' {Must-Reject {Assert-PrivateAcl $unsafe};Set-PrivateAcl $unsafe;Assert-PrivateAcl $unsafe}
Check 'additional/world-readable ACL descriptor is rejected without applying unsafe permissions' {
 # Construct only the test DACL/owner, without copying audit sections that would
 # require SeSecurityPrivilege. No privilege/policy change is requested.
 $acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false);$acl.SetOwner($sid)
 foreach($identity in @($sid,$system)){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
 $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'Read','ContainerInherit,ObjectInherit','None','Allow'))
 $guard=(Get-Command Assert-PrivateAcl).ScriptBlock
 & {
  param($guard,$path,$descriptor)
  function Get-Acl {param($LiteralPath,$ErrorAction) $descriptor}
  Must-Reject {& $guard $path}
 } $guard $unsafe $acl
 Assert-PrivateAcl $unsafe
}
Check 'hidden sentinel is present; directory collisions retain exclusive creation' {
 $sentinel=Join-Path $hidden 'absent-passfile';[IO.File]::WriteAllText($sentinel,'SYNTHETIC ONLY')
 [IO.File]::SetAttributes($sentinel,[IO.FileAttributes]::Hidden)
 if($null -eq (Get-PrivateEntry -Path $sentinel -AllowMissing)){throw 'Hidden sentinel missed'}
 Must-Reject {New-Item -ItemType Directory -Path $leaf -ErrorAction Stop}
}
Check 'ordinary file cannot stand in for a directory ancestor' {Must-Reject {Assert-NoLinks (Join-Path $hidden 'absent-passfile')}}
Check 'Prepare flow creates a fresh empty private attempt below hidden ancestors, without reuse' {
 $base=Join-Path $hidden 'private-root';Assert-NoLinks $base
 if($null -eq (Get-PrivateEntry -Path $base -AllowMissing)){New-Item -ItemType Directory -Path $base | Out-Null;Set-PrivateAcl $base}
 Assert-PrivateAcl $base
 $attempt=Join-Path $base ('attempt-'+[DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ')+'-'+[Guid]::NewGuid().ToString('N'))
 New-Item -ItemType Directory -Path $attempt | Out-Null;Set-PrivateAcl $attempt
 Assert-NoLinks $attempt;Assert-PrivateAcl $attempt
 if(@(Get-ChildItem -LiteralPath $attempt -Force -ErrorAction Stop).Count -ne 0){throw 'Fresh attempt is not empty'}
 Must-Reject {New-Item -ItemType Directory -Path $attempt -ErrorAction Stop}
}
Write-Output ([pscustomobject]@{status='FILESYSTEM_REGRESSION_PASS';passed=$script:passed;fixture=$fixture;retained=$true;noPrivateCaptureTouched=$true;remoteConnections=0}|ConvertTo-Json -Compress)
