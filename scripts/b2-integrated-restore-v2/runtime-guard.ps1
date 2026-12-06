# B2 V2 only: pure validation. Never clear/replace an environment variable.
function Assert-B2Runtime {
 param([object[]]$Entries=@(Get-ChildItem Env:),[object[]]$NodeArguments=@(),[switch]$AllowOwnedBootstrap)
 if($NodeArguments.Count -ne 0){throw 'B2 accepts no extra Node runtime arguments'}
 $namesB2=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 foreach($entryB2 in $Entries){
  if($entryB2.Name -isnot [string] -or -not $namesB2.Add($entryB2.Name)){throw 'Ambiguous runtime variable'}
  $keyB2=$entryB2.Name.ToUpperInvariant()
  if($keyB2 -ceq 'NODE_OPTIONS'){
   if($entryB2.Value -isnot [string] -or -not ([string]::IsNullOrWhiteSpace($entryB2.Value) -or [string]::Equals($entryB2.Value,'--dns-result-order=ipv4first',[StringComparison]::Ordinal))){throw 'Unapproved NODE_OPTIONS; never clear or override'}
   continue
  }
  if($keyB2 -cin @('NODE_DEBUG','NODE_TLS_REJECT_UNAUTHORIZED','SSLKEYLOGFILE')){throw 'Unapproved instrumentation/TLS/logging runtime'}
  if($keyB2 -cmatch '^PG|^DATABASE_URL|^SUPABASE_|^NEXT_PUBLIC_SUPABASE_|^B2_|^NODE_PG_FORCE_NATIVE$'){
   if(-not ($AllowOwnedBootstrap -and $keyB2 -ceq 'B2_BOOTSTRAP_PASSWORD')){throw 'Conflicting credential/runtime environment'}
  }
 }
}
