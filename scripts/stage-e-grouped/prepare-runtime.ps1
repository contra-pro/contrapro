[CmdletBinding()]
param([Parameter(Mandatory)][string]$SourceCapture,[switch]$PrivateTerminal,
 [string]$FontFile,[string]$FontLicenseFile,[string]$LibreOfficeRoot)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required'}
if(-not $PrivateTerminal){throw 'Use a separate private terminal, never the active server terminal'}
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$b=Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'scripts/stage-e-provision-v2/bindings.json') | ConvertFrom-Json
if((Get-FileHash -Algorithm SHA256 -LiteralPath $b.nodeFile).Hash.ToLowerInvariant() -cne $b.nodeSha256){throw 'Pinned Node mismatch'}
$runner=Join-Path $PSScriptRoot 'operational-next.mjs'
& $b.nodeFile $runner Check
if($LASTEXITCODE -ne 0){throw 'Offline operational Check failed; no capture or runtime changed'}
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
$SourceCapture=[IO.Path]::GetFullPath($SourceCapture)
$sourceRoot=[IO.Path]::GetFullPath('C:\Users\lenovo\AppData\Local\ContratPro-E-current')
if([IO.Path]::GetDirectoryName($SourceCapture) -ine $sourceRoot -or [IO.Path]::GetFileName($SourceCapture) -cnotmatch '^attempt-[a-f0-9]{32}$'){throw 'Exact existing success-capture path required'}
Assert-NoLinks $SourceCapture
Assert-PrivateAcl $sourceRoot
Assert-PrivateAcl $SourceCapture
foreach($file in Get-ChildItem -Force -LiteralPath $SourceCapture){
 if($file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $file.Name -in @('failure.json','deadline.json')){throw 'Failed/linked/nested source capture refused; retain it'}
 $acl=Get-Acl -LiteralPath $file.FullName
 $rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
 if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Source file ACL mismatch'}
 foreach($rule in $rules){if($rule.AccessControlType -ne 'Allow' -or $rule.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $rule.FileSystemRights -ne 'FullControl'){throw 'Source file ACL mismatch'}}
}
if([bool]$FontFile -ne [bool]$FontLicenseFile){throw 'Provide font and license paths together, or neither'}
$loVersion=$null
if($LibreOfficeRoot){
 $LibreOfficeRoot=[IO.Path]::GetFullPath($LibreOfficeRoot)
 Assert-NoLinks $LibreOfficeRoot
 $exe=Get-Item -Force -ErrorAction Stop -LiteralPath (Join-Path $LibreOfficeRoot 'program/soffice.com')
 if($exe.PSIsContainer -or ($exe.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Unsafe LibreOffice executable'}
 $loVersion=$exe.VersionInfo.ProductVersion
 if([string]::IsNullOrWhiteSpace($loVersion)){throw 'LibreOffice version not established'}
}
$destinationRoot='C:\Users\lenovo\AppData\Local\ContratPro-E-runtime'
Assert-NoLinks $destinationRoot
if($null -eq (Get-PrivateEntry -Path $destinationRoot -AllowMissing)){$null=New-Item -ItemType Directory -Path $destinationRoot -ErrorAction Stop;Set-PrivateAcl $destinationRoot}
Assert-PrivateAcl $destinationRoot
$destination=Join-Path $destinationRoot ('prepared-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $destination -ErrorAction Stop
Set-PrivateAcl $destination
Assert-PrivateAcl $destination
$data=@{sourceCapture=$SourceCapture;projectRef='gllsiklbvqpxzucvkehw';ownerAclVerified=$true;fontFile=$FontFile;fontLicenseFile=$FontLicenseFile;libreOfficeRoot=$LibreOfficeRoot;libreOfficeVersion=$loVersion}
$stream=[IO.File]::Open((Join-Path $destination 'operator-binding.json'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($data | ConvertTo-Json -Compress));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
& $b.nodeFile $runner Prepare $SourceCapture $destination
if($LASTEXITCODE -ne 0){throw 'Local runtime preparation stopped; retain evidence; no automatic retry'}
