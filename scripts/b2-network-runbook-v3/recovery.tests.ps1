# Synthetic inventories/clock/confirmation/actions only. No live adapter cmdlet.
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'recovery.ps1')
$passedB2=0
function Assert-TestB2($Value,[string]$Label){if(-not $Value){throw "TEST_FAILED: $Label"}}
function New-CaseB2 {
 $physical=[pscustomobject]@{Guid='11111111-1111-4111-8111-111111111111';Description='Synthetic physical';PnpInstanceId='TEST\PHYSICAL\1';Physical=$true;Virtual=$false;AdminInitial=1}
 $virtual=[pscustomobject]@{Guid='22222222-2222-4222-8222-222222222222';Description='Synthetic virtual';PnpInstanceId='TEST\VIRTUAL\2';Physical=$false;Virtual=$true;AdminInitial=1}
 $plan=[pscustomobject]@{Version=3;Id='0123456789abcdef0123456789abcdef';Targets=@($virtual,$physical);DeadlineMs=120000;PollMs=2000;MaxPolls=61}
 $state=[pscustomobject]@{Ticks=0;Reads=0;Changes=[Collections.Generic.List[string]]::new();Confirms=0;Delay=0;Absent=$false;Mismatch=$false;Replacement=$false;Duplicate=$false;FailEnable=$false;Reject=$false;NoDevice=$false;PnpUpDisabled=$false;ExpireRead=$false;StallClock=$false;FinalDrift=$false;Up=@{};Plan=$plan}
 return $state
}
function Run-CaseB2($Case) {
 $read={
  $Case.Reads++
  if($Case.ExpireRead){$Case.Ticks=120000}
  $adapters=@();$devices=@()
  foreach($target in $Case.Plan.Targets){
   if(-not $target.Physical -and ($Case.Absent -or $Case.Reads -le $Case.Delay)){continue}
   if($Case.FinalDrift -and $Case.Changes.Count -eq 2 -and $Case.Reads -gt 4 -and -not $target.Physical){continue}
   $guid=$target.Guid;$pnp=$target.PnpInstanceId
   if(-not $target.Physical -and $Case.Mismatch){$pnp='TEST\WRONG\IDENTITY'}
   if(-not $target.Physical -and $Case.Replacement){$guid='33333333-3333-4333-8333-333333333333'}
   $up=$Case.Up.ContainsKey($target.Guid)
   $adapter=[pscustomobject]@{Guid=$guid;Description=$target.Description;PnpInstanceId=$pnp;Physical=$target.Physical;Virtual=$target.Virtual;AdminStatus=$(if($up){1}else{2})}
   $adapters+= $adapter
   if(-not $target.Physical -and $Case.Duplicate){$adapters+= $adapter}
   if(-not ($Case.NoDevice -and -not $target.Physical)){$devices+=[pscustomobject]@{InstanceId=$pnp;Present=$true;Problem=$(if($up -and -not $Case.PnpUpDisabled){0}else{22})}}
  }
  [pscustomobject]@{Adapters=$adapters;Devices=$devices}
 }.GetNewClosure()
 $enable={param($target) $Case.Changes.Add($target.Guid);if($Case.FailEnable -and -not $target.Physical){throw 'Synthetic failure'};$Case.Up[$target.Guid]=$true}.GetNewClosure()
 $confirm={param($token) $Case.Confirms++;return -not $Case.Reject}.GetNewClosure()
 $clock={return $Case.Ticks}.GetNewClosure()
 $wait={param($ms) if(-not $Case.StallClock){$Case.Ticks+=$ms}}.GetNewClosure()
 Invoke-B2NetworkRecoveryCore -Plan $Case.Plan -Read $read -Enable $enable -Confirm $confirm -Now $clock -Wait $wait
}
function Test-CaseB2([string]$Name,[scriptblock]$Body){& $Body;$script:passedB2++;Write-Output "PASS $Name"}
Test-CaseB2 'delayed reappearance, physical first, original identity' {
 $c=New-CaseB2;$c.Delay=3;$r=Run-CaseB2 $c
 Assert-TestB2 ($r.AdministrativeRecovery -eq 'COMPLETE') 'delayed completion'
 Assert-TestB2 ($c.Reads -ge 4 -and $c.Changes[0] -eq $c.Plan.Targets[1].Guid -and $c.Changes[1] -eq $c.Plan.Targets[0].Guid) 'physical before virtual'
 Assert-TestB2 ($r.FunctionalRecovery -eq 'NOT_TESTED' -and $r.Connectivity -eq 'NOT_TESTED') 'no functional overclaim'
}
Test-CaseB2 'permanent absence expires, never recovered' {
 $c=New-CaseB2;$c.Absent=$true;$r=Run-CaseB2 $c
 Assert-TestB2 ($r.AdministrativeRecovery -eq 'INCOMPLETE' -and $r.Code -in @('RECOVERY_DEADLINE_EXPIRED','POLL_LIMIT_EXPIRED')) 'absence not success'
 Assert-TestB2 ($c.Changes.Count -eq 1 -and $c.Reads -le 62) 'bounded reads and no missing enable'
}
Test-CaseB2 'same GUID wrong PnP identity stops' {$c=New-CaseB2;$c.Mismatch=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -eq 'IDENTITY_MISMATCH' -and $c.Changes.Count -eq 1) 'PnP mismatch'}
Test-CaseB2 'replacement GUID never enabled' {$c=New-CaseB2;$c.Replacement=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -eq 'REPLACEMENT_GUID' -and $c.Changes.Count -eq 1) 'replacement rejected'}
Test-CaseB2 'ambiguous GUID stops' {$c=New-CaseB2;$c.Duplicate=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -eq 'AMBIGUOUS_IDENTITY' -and $c.Changes.Count -eq 1) 'duplicates rejected'}
Test-CaseB2 'partial enable failure, no automatic retry' {$c=New-CaseB2;$c.FailEnable=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -eq 'ENABLE_FAILED' -and $c.Changes.Count -eq 2 -and $r.RecoveredCount -eq 1) 'partial failure retained'}
Test-CaseB2 'successful recovery has explicit per-interface confirmation' {$c=New-CaseB2;$r=Run-CaseB2 $c;Assert-TestB2 ($r.RecoveredCount -eq 2 -and $c.Confirms -eq 2 -and $c.Changes.Count -eq 2) 'confirmed changes'}
Test-CaseB2 'already restored needs no enable' {$c=New-CaseB2;foreach($t in $c.Plan.Targets){$c.Up[$t.Guid]=$true};$r=Run-CaseB2 $c;Assert-TestB2 ($r.AdministrativeRecovery -eq 'COMPLETE' -and $c.Changes.Count -eq 0 -and $c.Confirms -eq 0) 'idempotent read-only observation'}
Test-CaseB2 'owner refusal stops without change' {$c=New-CaseB2;$c.Reject=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -eq 'OWNER_CONFIRMATION_REFUSED' -and $c.Changes.Count -eq 0) 'no approval bypass'}
Test-CaseB2 'PnP absent remains pending' {$c=New-CaseB2;$c.NoDevice=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -in @('RECOVERY_DEADLINE_EXPIRED','POLL_LIMIT_EXPIRED') -and $c.Changes.Count -eq 1) 'PnP required'}
Test-CaseB2 'Admin Up with PnP disabled is not success' {$c=New-CaseB2;$c.PnpUpDisabled=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.AdministrativeRecovery -eq 'INCOMPLETE') 'PnP consistency'}
Test-CaseB2 'deadline rechecked after inventory read' {$c=New-CaseB2;$c.ExpireRead=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -eq 'RECOVERY_DEADLINE_EXPIRED' -and $c.Changes.Count -eq 0) 'no late mutation'}
Test-CaseB2 'stalled clock also bounded by read count' {$c=New-CaseB2;$c.Absent=$true;$c.StallClock=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.Code -eq 'POLL_LIMIT_EXPIRED' -and $c.Reads -le 62) 'iteration cap'}
Test-CaseB2 'final snapshot drift cannot yield success' {$c=New-CaseB2;$c.FinalDrift=$true;$r=Run-CaseB2 $c;Assert-TestB2 ($r.AdministrativeRecovery -eq 'INCOMPLETE') 'final consistency'}
Test-CaseB2 'initially disabled targets rejected' {$c=New-CaseB2;$c.Plan.Targets[0].AdminInitial=2;$failed=$false;try{$null=Run-CaseB2 $c}catch{$failed=$true};Assert-TestB2 ($failed -and $c.Changes.Count -eq 0) 'never enable originally disabled'}
Test-CaseB2 'unbounded polling configuration rejected' {$c=New-CaseB2;$c.Plan.DeadlineMs=999999;$failed=$false;try{$null=Run-CaseB2 $c}catch{$failed=$true};Assert-TestB2 $failed 'immutable limits'}
Test-CaseB2 'seven original targets recovered with all physical interfaces first' {
 $c=New-CaseB2;$c.Plan.Targets=@()
 for($i=1;$i -le 7;$i++){$c.Plan.Targets+=[pscustomobject]@{Guid=('00000000-0000-4000-8000-'+$i.ToString('D12'));Description="Synthetic adapter $i";PnpInstanceId="TEST\DEVICE\$i";Physical=($i -le 2);Virtual=($i -gt 2);AdminInitial=1}}
 $r=Run-CaseB2 $c
 Assert-TestB2 ($r.RecoveredCount -eq 7 -and $r.AdministrativeRecovery -eq 'COMPLETE' -and $c.Changes.Count -eq 7 -and $c.Confirms -eq 7) 'seven exact identities'
 Assert-TestB2 ($c.Changes[0] -eq $c.Plan.Targets[0].Guid -and $c.Changes[1] -eq $c.Plan.Targets[1].Guid) 'two physical first'
}
Test-CaseB2 'PnP comparison is exact ordinal ignoring Windows casing only' {
 $c=New-CaseB2;$t=$c.Plan.Targets[0]
 $a=[pscustomobject]@{Guid=$t.Guid;PnpInstanceId=$t.PnpInstanceId.ToLowerInvariant();Description=$t.Description;Physical=$false;Virtual=$true;AdminStatus=1}
 $d=[pscustomobject]@{InstanceId=$t.PnpInstanceId.ToLowerInvariant();Present=$true;Problem=0}
 Assert-TestB2 ((Find-B2NetworkIdentity $t ([pscustomobject]@{Adapters=@($a);Devices=@($d)})).State -eq 'UP') 'Windows PnP casing'
 $a.Description='Different device';$failed=$false;try{$null=Find-B2NetworkIdentity $t ([pscustomobject]@{Adapters=@($a);Devices=@($d)})}catch{$failed=$true};Assert-TestB2 $failed 'description mismatch'
}
Test-CaseB2 'unknown or ambiguous PnP state fails closed' {
 $c=New-CaseB2;$t=$c.Plan.Targets[0]
 $a=[pscustomobject]@{Guid=$t.Guid;PnpInstanceId=$t.PnpInstanceId;Description=$t.Description;Physical=$false;Virtual=$true;AdminStatus=1}
 $d=[pscustomobject]@{InstanceId=$t.PnpInstanceId;Present=$true;Problem=$null}
 $failed=$false;try{$null=Find-B2NetworkIdentity $t ([pscustomobject]@{Adapters=@($a);Devices=@($d)})}catch{$failed=$true};Assert-TestB2 $failed 'unknown PnP problem'
 $d.Problem=0;$failed=$false;try{$null=Find-B2NetworkIdentity $t ([pscustomobject]@{Adapters=@($a);Devices=@($d,$d)})}catch{$failed=$true};Assert-TestB2 $failed 'ambiguous PnP instance'
}
$syntaxFilesB2=@(Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.ps1')
foreach($fileB2 in $syntaxFilesB2){$tok=$null;$err=$null;$null=[Management.Automation.Language.Parser]::ParseFile($fileB2.FullName,[ref]$tok,[ref]$err);Assert-TestB2 ($err.Count -eq 0) 'PowerShell syntax'}
@{status='B2_NETWORK_V3_OFFLINE_TESTS_PASSED';tests=$passedB2;syntaxFiles=$syntaxFilesB2.Count;liveNetworkCommandsExecuted=$false;sqlExecuted=$false}|ConvertTo-Json -Compress
