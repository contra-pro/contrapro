# Synthetic local ACL/syntax checks only. No network, SQL, secrets, cleanup or execution-policy changes.
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required'}
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$tokens=$null;$parseErrors=$null
$null=[Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'operator.ps1'),[ref]$tokens,[ref]$parseErrors)
if($parseErrors.Count -ne 0){throw 'Operator PowerShell syntax failed'}
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
$parent=Join-Path $root '.tmp'
Assert-NoLinks $parent
if($null -eq (Get-PrivateEntry -Path $parent -AllowMissing)){$null=New-Item -ItemType Directory -Path $parent -ErrorAction Stop}
$fixture=Join-Path $parent ('stage-e-hybrid-acl-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $fixture -ErrorAction Stop
Set-PrivateAcl $fixture
Assert-PrivateAcl $fixture
$hidden=Join-Path $fixture 'hidden'
$null=New-Item -ItemType Directory -Path $hidden -ErrorAction Stop
Set-PrivateAcl $hidden
(Get-Item -LiteralPath $hidden -Force).Attributes=[IO.FileAttributes]::Directory -bor [IO.FileAttributes]::Hidden
Assert-NoLinks $hidden
Assert-PrivateAcl $hidden
if($null -ne (Get-PrivateEntry -Path (Join-Path $fixture 'missing') -AllowMissing)){throw 'Missing-path regression'}
$denied=$false
try{$null=Get-PrivateEntry -Path $fixture -AllowMissing -Inspect {param($Literal) throw [UnauthorizedAccessException]::new('SYNTHETIC-DENIED')}}catch{$denied=$true}
if(-not $denied){throw 'Inaccessible path swallowed'}
$unsafe=Join-Path $fixture 'unsafe-acl'
$null=New-Item -ItemType Directory -Path $unsafe -ErrorAction Stop
Set-PrivateAcl $unsafe
$acl=Get-Acl -LiteralPath $unsafe
$everyone=[Security.Principal.SecurityIdentifier]::new('S-1-1-0')
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($everyone,'Read','ContainerInherit,ObjectInherit','None','Allow'))
Set-Acl -LiteralPath $unsafe -AclObject $acl
$refused=$false
try{Assert-PrivateAcl $unsafe}catch{$refused=$true}
if(-not $refused){throw 'Unsafe ACL accepted'}
Write-Output (@{status='SYNTHETIC_ACL_AND_POWERSHELL_SYNTAX_PASSED';fixture=$fixture;retained=$true}|ConvertTo-Json -Compress)
