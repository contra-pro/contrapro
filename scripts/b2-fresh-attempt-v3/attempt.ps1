# Filesystem-only helper; caller has verified package/runtime and confirmed action.
function New-ReviewAttempt {
 param(
  [Parameter(Mandatory)][string]$CaptureRoot,
  [Parameter(Mandatory)][ValidatePattern('(?-i)^[a-f0-9]{32}$')][string]$AttemptId,
  [Parameter(Mandatory)][ValidatePattern('(?-i)^[a-f0-9]{64}$')][string]$PackageHash,
  [Parameter(Mandatory)][ValidatePattern('(?-i)^[a-f0-9]{64}$')][string]$UpstreamPackageHash
 )
 $capture=[IO.Path]::GetFullPath($CaptureRoot).TrimEnd([char[]]@('\','/'))
 Assert-NoLinks $capture;Assert-PrivateAcl $capture
 $path=[IO.Path]::GetFullPath((Join-Path $capture ('b2-review-v3-'+$AttemptId)))
 if([IO.Path]::GetDirectoryName($path) -cne $capture){throw 'Attempt containment failed'}
 Assert-NoLinks $path
 if($null -ne (Get-PrivateEntry -Path $path -AllowMissing)){throw 'Attempt ID already exists; no reuse/reset/retry'}
 New-Item -ItemType Directory -Path $path -ErrorAction Stop|Out-Null
 Set-PrivateAcl $path;Assert-NoLinks $path;Assert-PrivateAcl $path
 $record=@{version=3;action='Review';attemptId=$AttemptId;packageHash=$PackageHash;upstreamPackageSha256=$UpstreamPackageHash;captureDirectory=$capture;attemptDirectory=$path;createdAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json
 $file=Join-Path $path 'attempt-binding.json';$stream=[IO.File]::Open($file,[IO.FileMode]::CreateNew)
 try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($record);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
 return $path
}
