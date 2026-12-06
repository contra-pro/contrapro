[CmdletBinding()]
param(
 [ValidateSet('Check','Plan','Inspect','Isolate','Recover')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$NetworkManifestSha256,
 [string]$PlanDirectory,[ValidatePattern('^[a-f0-9]{64}$')][string]$PlanSha256,
 [switch]$ServerNeverStarted,[switch]$VerifiedStopped
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell7 required; do not bypass execution policy'}
$repositoryB2=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
function Hash-NetworkB2([string]$Path){(Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()}
$manifestPathB2=Join-Path $PSScriptRoot 'manifest.json'
if((Hash-NetworkB2 $manifestPathB2) -cne $NetworkManifestSha256){throw 'Network manifest binding changed'}
$manifestB2=Get-Content -LiteralPath $manifestPathB2 -Raw|ConvertFrom-Json
foreach($fileB2 in $manifestB2.files){
 $sourceB2=[IO.Path]::GetFullPath((Join-Path $repositoryB2 $fileB2.path))
 if(-not $sourceB2.StartsWith($repositoryB2+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase) -or (Hash-NetworkB2 $sourceB2) -cne $fileB2.sha256){throw 'Pinned network source changed'}
}
if($manifestB2.b2PackageSha256 -cne '9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1' -or $manifestB2.b2ProfileSha256 -cne '80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4' -or $manifestB2.stageD -cne 'BLOCKED'){throw 'Restore bindings changed'}
if((Hash-NetworkB2 (Join-Path $repositoryB2 'scripts/b2-integrated-restore-v2/package.json')) -cne $manifestB2.b2PackageSha256){throw 'Restore package changed'}
. (Join-Path $PSScriptRoot 'recovery.ps1')
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $repositoryB2 'scripts/same-project-upgrade-v2/filesystem.ps1')
$networkRootB2='C:\Users\lenovo\AppData\Local\ContratPro-B2-offline-session-v3'
function Confirm-NetworkB2([string]$Token){if((Read-Host "Autorisation explicite : taper $Token") -cne $Token){throw 'Owner confirmation refused'}}
function New-NetworkPrivateB2([string]$Path){Assert-NoLinks $Path;if($null -ne (Get-PrivateEntry -Path $Path -AllowMissing)){throw 'Existing directory refused'};New-Item -ItemType Directory -Path $Path -ErrorAction Stop|Out-Null;Set-PrivateAcl $Path;Assert-PrivateAcl $Path}
function Save-NetworkNewB2([string]$Path,$Value){
 $streamB2=[IO.File]::Open($Path,[IO.FileMode]::CreateNew)
 try{$bytesB2=[Text.UTF8Encoding]::new($false).GetBytes(($Value|ConvertTo-Json -Depth 12));$streamB2.Write($bytesB2,0,$bytesB2.Length)}finally{$streamB2.Dispose()}
}
function Read-NetworkLiveB2 {
 $adaptersB2=@(Get-NetAdapter -IncludeHidden -ErrorAction Stop|ForEach-Object {
  [pscustomobject]@{Guid=([guid]$_.InterfaceGuid).ToString('D');Name=$_.Name;Description=$_.InterfaceDescription;PnpInstanceId=$_.PnPDeviceID;Physical=[bool]$_.HardwareInterface;Virtual=[bool]$_.Virtual;AdminStatus=[int]$_.AdminStatus;Type=[int]$_.InterfaceType;Index=$_.ifIndex}
 })
 $devicesB2=@(Get-PnpDevice -Class Net -ErrorAction Stop|ForEach-Object {[pscustomobject]@{InstanceId=$_.InstanceId;Present=[bool]$_.Present;Problem=$(if($null -eq $_.Problem){-1}else{[int]$_.Problem})}})
 [pscustomobject]@{Adapters=$adaptersB2;Devices=$devicesB2}
}
function Load-NetworkPlanB2 {
 if(-not $PlanDirectory -or -not $PlanSha256){throw 'Exact private plan path and separately retained SHA256 required'}
 $fullB2=[IO.Path]::GetFullPath($PlanDirectory)
 if([IO.Path]::GetDirectoryName($fullB2) -cne $networkRootB2 -or [IO.Path]::GetFileName($fullB2) -cnotmatch '^[a-f0-9]{32}$'){throw 'Plan outside V3 boundary; never reuse V2 plan'}
 Assert-NoLinks $fullB2;Assert-PrivateAcl $fullB2;Assert-PrivateAcl $networkRootB2
 foreach($nameB2 in @('avant.json','avant.sha256')){$entryB2=Get-PrivateEntry -Path (Join-Path $fullB2 $nameB2);if($entryB2.PSIsContainer -or ($entryB2.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Linked/non-regular evidence refused'}}
 $fileB2=Join-Path $fullB2 'avant.json'
 if((Hash-NetworkB2 $fileB2) -cne $PlanSha256 -or (Get-Content -LiteralPath (Join-Path $fullB2 'avant.sha256') -Raw).Trim() -cne $PlanSha256){throw 'Network plan hash mismatch'}
 $planB2=Get-Content -LiteralPath $fileB2 -Raw|ConvertFrom-Json
 Assert-B2NetworkModel $planB2
 if($planB2.Id -cne [IO.Path]::GetFileName($fullB2) -or $planB2.Machine -cne $env:COMPUTERNAME -or $planB2.Sid -cne $sid.Value -or $planB2.NetworkManifest -cne $NetworkManifestSha256 -or $planB2.B2Package -cne $manifestB2.b2PackageSha256 -or $planB2.B2Profile -cne $manifestB2.b2ProfileSha256){throw 'Plan identity/bindings mismatch'}
 foreach($targetB2 in $planB2.Targets){$originalB2=@($planB2.OriginalInventory|Where-Object Guid -CEQ $targetB2.Guid);if($originalB2.Count -ne 1 -or $originalB2[0].AdminStatus -ne 1 -or -not [string]::Equals($originalB2[0].PnpInstanceId,$targetB2.PnpInstanceId,[StringComparison]::OrdinalIgnoreCase) -or $originalB2[0].Description -cne $targetB2.Description -or $originalB2[0].Physical -ne $targetB2.Physical -or $originalB2[0].Virtual -ne $targetB2.Virtual){throw 'Target differs from immutable before-state'}}
 return $planB2
}
function Assert-B2StoppedForNetwork {
 if(@(Get-NetTCPConnection -State Listen -ErrorAction Stop|Where-Object LocalPort -EQ 54339).Count){throw 'Listener54339 present: do not reconnect'}
 $destinationB2='C:\Users\lenovo\AppData\Local\ContratPro-B2-restore\pg17-54339'
 $dataB2=(Join-Path $destinationB2 'data').Replace('\','/')
 $patternB2='(?:^|\s)-D\s+"?'+[regex]::Escape($dataB2)+'"?(?:\s|$)'
 if(@(Get-CimInstance Win32_Process -Filter "Name = 'postgres.exe'" -ErrorAction Stop|Where-Object {$_.CommandLine -and [regex]::IsMatch($_.CommandLine.Replace('\','/'),$patternB2,[Text.RegularExpressions.RegexOptions]::IgnoreCase)}).Count){throw 'Owned B2 process remains: do not reconnect'}
 if($ServerNeverStarted -eq $VerifiedStopped){throw 'Select exactly one truthful shutdown boundary'}
 if($ServerNeverStarted){if($null -ne (Get-PrivateEntry -Path $destinationB2 -AllowMissing)){throw 'Unexpected native artifacts: never-started assertion refused'};return}
 $bindingB2=Get-Content -LiteralPath (Join-Path $repositoryB2 'scripts/b2-integrated-restore-v2/bindings.json') -Raw|ConvertFrom-Json
 $runtimeB2=Join-Path $bindingB2.capture $bindingB2.reviewDirectoryName
 Assert-NoLinks $runtimeB2;Assert-PrivateAcl $runtimeB2
 $entryB2=Get-PrivateEntry -Path (Join-Path $runtimeB2 'shutdown.json')
 if($entryB2.PSIsContainer -or ($entryB2.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Unsafe shutdown receipt'}
 $receiptB2=Get-Content -LiteralPath $entryB2.FullName -Raw|ConvertFrom-Json
 if($receiptB2.status -cne 'OWNED_SERVER_AND_CHILDREN_STOPPED' -or $receiptB2.packageHash -cne $manifestB2.b2PackageSha256 -or $receiptB2.port -ne 54339){throw 'Verified B2 shutdown required before connectivity'}
}
if($Action -ceq 'Check'){@{status='NETWORK_V3_CODE_BINDINGS_VERIFIED_NO_NETWORK_CHANGE';stageD='BLOCKED'}|ConvertTo-Json -Compress;return}
if($Action -ceq 'Plan'){
 Confirm-NetworkB2 'PREPARER-PLAN-RESEAU-B2-V3'
 $snapshotB2=Read-NetworkLiveB2
 $ipsB2=@(Get-NetIPAddress -ErrorAction Stop|Where-Object {-not [Net.IPAddress]::IsLoopback([Net.IPAddress]$_.IPAddress)})
 if(@($ipsB2|Where-Object {$_.InterfaceIndex -notin @($snapshotB2.Adapters.Index)}).Count){throw 'Unmapped address/interface; no guessed target'}
 $targetsB2=@($snapshotB2.Adapters|Where-Object {$_.AdminStatus -eq 1 -and $_.Type -ne 24 -and ($_.Physical -or $_.Index -in @($ipsB2.InterfaceIndex))}|ForEach-Object {[pscustomobject]@{Guid=$_.Guid;Description=$_.Description;PnpInstanceId=$_.PnpInstanceId;Physical=$_.Physical;Virtual=$_.Virtual;AdminInitial=1}})
 $newPlanB2=[pscustomobject]@{Version=3;Id=[guid]::NewGuid().ToString('N');Machine=$env:COMPUTERNAME;Sid=$sid.Value;NetworkManifest=$NetworkManifestSha256;B2Package=$manifestB2.b2PackageSha256;B2Profile=$manifestB2.b2ProfileSha256;DeadlineMs=120000;PollMs=2000;MaxPolls=61;OriginalInventory=$snapshotB2.Adapters;Targets=$targetsB2;At=[DateTime]::UtcNow.ToString('o')}
 Assert-B2NetworkModel $newPlanB2
 foreach($targetB2 in $targetsB2){if((Find-B2NetworkIdentity $targetB2 $snapshotB2).State -cne 'UP'){throw 'Every selected identity must be present and healthy before plan creation'}}
 Assert-NoLinks $networkRootB2
 if($null -eq (Get-PrivateEntry -Path $networkRootB2 -AllowMissing)){New-NetworkPrivateB2 $networkRootB2}else{Assert-PrivateAcl $networkRootB2}
 $createdB2=Join-Path $networkRootB2 $newPlanB2.Id;New-NetworkPrivateB2 $createdB2
 Save-NetworkNewB2 (Join-Path $createdB2 'avant.json') $newPlanB2
 $hashB2=Hash-NetworkB2 (Join-Path $createdB2 'avant.json')
 $streamB2=[IO.File]::Open((Join-Path $createdB2 'avant.sha256'),[IO.FileMode]::CreateNew);try{$bytesB2=[Text.Encoding]::ASCII.GetBytes($hashB2);$streamB2.Write($bytesB2,0,$bytesB2.Length)}finally{$streamB2.Dispose()}
 $targetsB2|Format-Table Guid,Description,PnpInstanceId,Physical,AdminInitial
 @{status='V3_PRIVATE_PLAN_CREATED_NO_NETWORK_CHANGE';directory=$createdB2;planSha256=$hashB2;targets=$targetsB2.Count;stageD='BLOCKED'}|ConvertTo-Json -Compress;return
}
$planB2=Load-NetworkPlanB2
if($Action -ceq 'Inspect'){
 $snapshotB2=Read-NetworkLiveB2
 foreach($targetB2 in $planB2.Targets){try{$foundB2=Find-B2NetworkIdentity $targetB2 $snapshotB2;$stateB2=$foundB2.State}catch{$stateB2='IDENTITY_REVIEW_REQUIRED'};[pscustomobject]@{Guid=$targetB2.Guid;State=$stateB2;Conforme=($stateB2 -ceq 'UP')}}
 return
}
if(-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Same-owner elevated PowerShell A required; do not alter ACLs'}
if($Action -ceq 'Isolate'){
 # A fixed exclusive marker prevents any automatic/repeated isolation of this plan.
 $intentB2=Join-Path $PlanDirectory 'isolation-started.json'
 if($null -ne (Get-PrivateEntry -Path $intentB2 -AllowMissing)){throw 'Isolation already attempted; no retry'}
 Assert-B2StoppedForNetwork
 $snapshotB2=Read-NetworkLiveB2
 foreach($targetB2 in $planB2.Targets){if((Find-B2NetworkIdentity $targetB2 $snapshotB2).State -cne 'UP'){throw 'Before-state drift: do not isolate'}}
 Confirm-NetworkB2 ('ISOLER-B2-V3-'+$planB2.Id)
 Save-NetworkNewB2 $intentB2 @{status='ISOLATION_STARTED';manifest=$NetworkManifestSha256;plan=$PlanSha256;at=[DateTime]::UtcNow.ToString('o')}
 foreach($targetB2 in @($planB2.Targets|Sort-Object Physical,Guid)){
  $foundB2=Find-B2NetworkIdentity $targetB2 (Read-NetworkLiveB2)
  if($foundB2.State -cne 'UP'){throw 'Identity/state drift: stop isolation and use recovery; never pick a replacement'}
  # Cmdlet confirmation is explicit for each disable. The operation uses the
  # GUID/PnP-bound CIM object, never a name/wildcard or a replacement adapter.
  $adapterB2=@(Get-NetAdapter -IncludeHidden -ErrorAction Stop|Where-Object {([guid]$_.InterfaceGuid).ToString('D') -ceq $targetB2.Guid})
  if($adapterB2.Count -ne 1 -or -not [string]::Equals($adapterB2[0].PnPDeviceID,$targetB2.PnpInstanceId,[StringComparison]::OrdinalIgnoreCase) -or $adapterB2[0].InterfaceDescription -cne $targetB2.Description){throw 'Identity drift before disable'}
  Save-NetworkNewB2 (Join-Path $PlanDirectory ('disable-'+$targetB2.Guid+'.json')) @{status='DISABLE_REQUESTED';guid=$targetB2.Guid;at=[DateTime]::UtcNow.ToString('o')}
  $adapterB2[0]|Disable-NetAdapter -Confirm:$true -ErrorAction Stop
 }
 @{status='ISOLATION_REQUESTS_COMPLETED_REQUIRE_UNCHANGED_B2_PREFLIGHT';stageD='BLOCKED'}|ConvertTo-Json -Compress;return
}
if($Action -ceq 'Recover'){
 Assert-B2StoppedForNetwork
 Confirm-NetworkB2 ('RECONNECTER-B2-V3-'+$planB2.Id)
 # Each owner-authorized recovery invocation has a fresh private journal. Existing
 # attempts are retained; this action is never called automatically on a failure.
 $journalB2=Join-Path $PlanDirectory ('recovery-'+[guid]::NewGuid().ToString('N'));New-NetworkPrivateB2 $journalB2
 Save-NetworkNewB2 (Join-Path $journalB2 'started.json') @{status='RECOVERY_STARTED';manifest=$NetworkManifestSha256;plan=$PlanSha256;serverNeverStarted=[bool]$ServerNeverStarted;verifiedStopped=[bool]$VerifiedStopped;at=[DateTime]::UtcNow.ToString('o')}
 $watchB2=[Diagnostics.Stopwatch]::StartNew()
 $readB2={Read-NetworkLiveB2}
 $confirmB2={param($tokenB2) return ((Read-Host "Réactiver uniquement l'identité $tokenB2 ? Taper OUI") -ceq 'OUI')}
 $enableB2={param($targetB2)
  Assert-B2StoppedForNetwork
  if($watchB2.ElapsedMilliseconds -ge $planB2.DeadlineMs){throw 'Deadline before network change'}
  $foundB2=Find-B2NetworkIdentity $targetB2 (Read-NetworkLiveB2)
  if($foundB2.State -cne 'DISABLED'){throw 'Identity/state changed before activation'}
  $adapterB2=@(Get-NetAdapter -IncludeHidden -ErrorAction Stop|Where-Object {([guid]$_.InterfaceGuid).ToString('D') -ceq $targetB2.Guid})
  if($adapterB2.Count -ne 1 -or -not [string]::Equals($adapterB2[0].PnPDeviceID,$targetB2.PnpInstanceId,[StringComparison]::OrdinalIgnoreCase) -or $adapterB2[0].InterfaceDescription -cne $targetB2.Description -or [int]$adapterB2[0].AdminStatus -ne 2 -or $watchB2.ElapsedMilliseconds -ge $planB2.DeadlineMs){throw 'Identity/state/deadline changed before enable'}
  Save-NetworkNewB2 (Join-Path $journalB2 ('enable-'+$targetB2.Guid+'.json')) @{status='ENABLE_REQUESTED_ONCE';guid=$targetB2.Guid;at=[DateTime]::UtcNow.ToString('o')}
  # The mandatory exact-plan + per-interface OUI prompts already completed. There
  # is no second unbounded prompt between final identity/deadline check and action.
  $adapterB2[0]|Enable-NetAdapter -Confirm:$false -ErrorAction Stop
 }
 $clockB2={return $watchB2.ElapsedMilliseconds}
 $waitB2={param($msB2) Start-Sleep -Milliseconds $msB2}
 $resultB2=Invoke-B2NetworkRecoveryCore -Plan $planB2 -Read $readB2 -Enable $enableB2 -Confirm $confirmB2 -Now $clockB2 -Wait $waitB2
 Save-NetworkNewB2 (Join-Path $journalB2 'result.json') $resultB2
 $resultB2|ConvertTo-Json -Depth 5
 Write-Output "Journal privé à conserver : $journalB2"
 if($resultB2.AdministrativeRecovery -cne 'COMPLETE'){throw 'Recovery incomplete: preserve evidence; no automatic retry or network reset'}
}
