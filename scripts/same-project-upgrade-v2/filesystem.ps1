# Hidden-aware metadata inspection. -Force reveals hidden/system entries only;
# it does not override ACLs. Only a verified ItemNotFound may mean absence.
function Get-PrivateEntry {
 param([Parameter(Mandatory)][string]$Path,[switch]$AllowMissing,
  [scriptblock]$Inspect={param($Literal) Get-Item -LiteralPath $Literal -Force -ErrorAction Stop})
 try { return (& $Inspect $Path) }
 catch {
  if($AllowMissing -and $_.Exception -is [Management.Automation.ItemNotFoundException] -and $_.CategoryInfo.Category -eq [Management.Automation.ErrorCategory]::ObjectNotFound){return $null}
  throw
 }
}
function Assert-NoLinks([string]$Path){
 $cursor=[IO.Path]::GetFullPath($Path)
 while($cursor){
  $entry=Get-PrivateEntry -Path $cursor -AllowMissing
  if($null -ne $entry){
   if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked private ancestor refused'}
   if(-not $entry.PSIsContainer){throw 'Private directory ancestor is not a directory'}
  }
  $cursor=[IO.Path]::GetDirectoryName($cursor)
 }
}
function Set-PrivateAcl([string]$Path){
 $entry=Get-PrivateEntry -Path $Path
 if(-not $entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Unsafe private ACL target'}
 $acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false);$acl.SetOwner($sid)
 foreach($identity in @($sid,$system)){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
 Set-Acl -LiteralPath $Path -AclObject $acl -ErrorAction Stop
}
function Assert-PrivateAcl([string]$Path){
 $entry=Get-PrivateEntry -Path $Path
 if(-not $entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Unsafe private ACL target'}
 $acl=Get-Acl -LiteralPath $Path -ErrorAction Stop
 $rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
 if(-not $acl.AreAccessRulesProtected -or $acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Private ACL mismatch'}
 foreach($r in $rules){if($r.IsInherited -or $r.AccessControlType -ne 'Allow' -or $r.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $r.FileSystemRights -ne 'FullControl' -or $r.InheritanceFlags -ne 'ContainerInherit,ObjectInherit' -or $r.PropagationFlags -ne 'None'){throw 'Private ACL mismatch'}}
}
