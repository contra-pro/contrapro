# Pure recovery policy. Importing this file never reads or changes the live network.
function Assert-B2NetworkModel($Plan) {
 if($Plan.Version -ne 3 -or $Plan.Id -cnotmatch '^[a-f0-9]{32}$' -or $Plan.DeadlineMs -ne 120000 -or $Plan.PollMs -ne 2000 -or $Plan.MaxPolls -ne 61){throw 'INVALID_PLAN_LIMITS'}
 $targets=@($Plan.Targets)
 if($targets.Count -lt 1 -or $targets.Count -gt 64){throw 'INVALID_TARGET_COUNT'}
 $guids=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 $devices=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 foreach($target in $targets){
  if(([guid]$target.Guid).ToString('D') -cne $target.Guid -or -not $guids.Add($target.Guid) -or [string]::IsNullOrWhiteSpace($target.PnpInstanceId) -or -not $devices.Add($target.PnpInstanceId) -or [string]::IsNullOrWhiteSpace($target.Description) -or $target.AdminInitial -ne 1 -or $target.Physical -isnot [bool] -or $target.Virtual -isnot [bool]){throw 'INVALID_TARGET_IDENTITY'}
 }
}
function Find-B2NetworkIdentity($Target,$Snapshot) {
 $matches=@($Snapshot.Adapters|Where-Object {([guid]$_.Guid).ToString('D') -ceq $Target.Guid})
 $sameDevice=@($Snapshot.Adapters|Where-Object {[string]::Equals($_.PnpInstanceId,$Target.PnpInstanceId,[StringComparison]::OrdinalIgnoreCase)})
 if($matches.Count -gt 1 -or $sameDevice.Count -gt 1){throw 'AMBIGUOUS_IDENTITY'}
 if($sameDevice.Count -eq 1 -and ([guid]$sameDevice[0].Guid).ToString('D') -cne $Target.Guid){throw 'REPLACEMENT_GUID'}
 if($matches.Count -eq 0){return [pscustomobject]@{State='ABSENT';Adapter=$null;Problem=$null}}
 $adapter=$matches[0]
 if(-not [string]::Equals($adapter.PnpInstanceId,$Target.PnpInstanceId,[StringComparison]::OrdinalIgnoreCase) -or $adapter.Description -cne $Target.Description -or $adapter.Physical -ne $Target.Physical -or $adapter.Virtual -ne $Target.Virtual){throw 'IDENTITY_MISMATCH'}
 $devices=@($Snapshot.Devices|Where-Object {[string]::Equals($_.InstanceId,$Target.PnpInstanceId,[StringComparison]::OrdinalIgnoreCase)})
 if($devices.Count -gt 1){throw 'AMBIGUOUS_IDENTITY'}
 if($devices.Count -eq 0 -or -not $devices[0].Present){return [pscustomobject]@{State='PNP_PENDING';Adapter=$adapter;Problem=$null}}
 if($null -eq $devices[0].Problem){throw 'UNEXPECTED_PNP_PROBLEM'}
 $problem=[int]$devices[0].Problem
 if($problem -notin @(0,22)){throw 'UNEXPECTED_PNP_PROBLEM'}
 if([int]$adapter.AdminStatus -notin @(1,2)){throw 'UNEXPECTED_ADMIN_STATE'}
 $state='TRANSITION_PENDING'
 if([int]$adapter.AdminStatus -eq 1 -and $problem -eq 0){$state='UP'}
 elseif([int]$adapter.AdminStatus -eq 2){$state='DISABLED'}
 return [pscustomobject]@{State=$state;Adapter=$adapter;Problem=$problem}
}
function New-B2NetworkRecoveryResult($Plan,[string]$Code,$Recovered,$Attempted,[int]$Reads) {
 $complete=$Code -ceq 'ALL_TARGETS_VERIFIED'
 [pscustomobject]@{
  Status=$(if($complete){'ADMINISTRATIVE_RECOVERY_COMPLETE_FUNCTIONAL_UNVERIFIED'}else{'RECOVERY_INCOMPLETE'})
  PlanId=$Plan.Id;AdministrativeRecovery=$(if($complete){'COMPLETE'}else{'INCOMPLETE'})
  Connectivity='NOT_TESTED';FunctionalRecovery='NOT_TESTED';Code=$Code
  RecoveredCount=$Recovered.Count;TargetCount=@($Plan.Targets).Count;Recovered=@($Recovered)
  Pending=@($Plan.Targets|Where-Object {$_.Guid -notin @($Recovered)}|Select-Object -ExpandProperty Guid)
  EnableAttempted=@($Attempted);InventoryReads=$Reads;StageD='BLOCKED'
 }
}
function Invoke-B2NetworkRecoveryCore {
 param($Plan,[Parameter(Mandatory)][scriptblock]$Read,[Parameter(Mandatory)][scriptblock]$Enable,
  [Parameter(Mandatory)][scriptblock]$Confirm,[Parameter(Mandatory)][scriptblock]$Now,[Parameter(Mandatory)][scriptblock]$Wait)
 Assert-B2NetworkModel $Plan
 $start=[long](& $Now);$reads=0
 $recovered=[Collections.Generic.List[string]]::new();$attempted=[Collections.Generic.List[string]]::new()
 $code='ALL_TARGETS_VERIFIED'
 foreach($target in @($Plan.Targets|Sort-Object @{Expression='Physical';Descending=$true},Guid)){
  while($true){
   if([long](& $Now)-$start -ge $Plan.DeadlineMs){$code='RECOVERY_DEADLINE_EXPIRED';break}
   if($reads -ge $Plan.MaxPolls){$code='POLL_LIMIT_EXPIRED';break}
   try{$snapshot=& $Read;$reads++}catch{$code='INVENTORY_READ_FAILED';break}
   # No action is allowed after a slow read has exhausted the global deadline.
   if([long](& $Now)-$start -ge $Plan.DeadlineMs){$code='RECOVERY_DEADLINE_EXPIRED';break}
   try{$found=Find-B2NetworkIdentity $target $snapshot}catch{$code=$_.Exception.Message;if($code -notin @('AMBIGUOUS_IDENTITY','REPLACEMENT_GUID','IDENTITY_MISMATCH','UNEXPECTED_PNP_PROBLEM','UNEXPECTED_ADMIN_STATE')){$code='IDENTITY_VALIDATION_FAILED'};break}
   if($found.State -ceq 'UP'){$recovered.Add($target.Guid);break}
   if($found.State -ceq 'DISABLED' -and -not $attempted.Contains($target.Guid)){
    try{$approved=& $Confirm ('RECONNECTER-B2-V3-'+$Plan.Id+'-'+$target.Guid)}catch{$approved=$false}
    if($approved -isnot [bool] -or -not $approved){$code='OWNER_CONFIRMATION_REFUSED';break}
    # Re-read identity after the operator prompt. No stale adapter object is used.
    if([long](& $Now)-$start -ge $Plan.DeadlineMs){$code='RECOVERY_DEADLINE_EXPIRED';break}
    if($reads -ge $Plan.MaxPolls){$code='POLL_LIMIT_EXPIRED';break}
    try{$snapshot=& $Read;$reads++;$current=Find-B2NetworkIdentity $target $snapshot}catch{$code='IDENTITY_CHANGED_BEFORE_ENABLE';break}
    if([long](& $Now)-$start -ge $Plan.DeadlineMs){$code='RECOVERY_DEADLINE_EXPIRED';break}
    if($current.State -ceq 'UP'){$recovered.Add($target.Guid);break}
    if($current.State -ceq 'DISABLED'){
     $attempted.Add($target.Guid)
     try{$null=& $Enable $target}catch{$code='ENABLE_FAILED';break}
     # Never retry Enable. Any propagation delay is handled only by read polling.
     continue
    }
   }
   $remaining=$Plan.DeadlineMs-([long](& $Now)-$start)
   if($remaining -le 0){$code='RECOVERY_DEADLINE_EXPIRED';break}
   try{$null=& $Wait ([Math]::Min($Plan.PollMs,$remaining))}catch{$code='POLL_WAIT_FAILED';break}
  }
  if($code -cne 'ALL_TARGETS_VERIFIED'){break}
 }
 if($code -ceq 'ALL_TARGETS_VERIFIED'){
  if([long](& $Now)-$start -ge $Plan.DeadlineMs){$code='RECOVERY_DEADLINE_EXPIRED'}
  elseif($reads -ge $Plan.MaxPolls){$code='POLL_LIMIT_EXPIRED'}
  else{
   try{
    $final=& $Read;$reads++;$recovered.Clear()
    if([long](& $Now)-$start -ge $Plan.DeadlineMs){throw 'Deadline'}
    foreach($target in $Plan.Targets){$found=Find-B2NetworkIdentity $target $final;if($found.State -cne 'UP'){throw 'Final state drift'};$recovered.Add($target.Guid)}
   }catch{$code='FINAL_SNAPSHOT_NOT_CONFORMANT'}
  }
 }
 New-B2NetworkRecoveryResult $Plan $code $recovered $attempted $reads
}
