[CmdletBinding()]
param(
 [ValidateSet('Check','Prepare','Catalog','Gateways','Trial','Signer')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageSha256,
 [string]$CaptureDirectory,[string]$GatewayDirectory,
 [switch]$PrivateTerminal,[switch]$AccountsControlled,[switch]$RouteAndCaConfirmed,[switch]$PrivilegedSqlLoginAcknowledged,
 [switch]$AuthorizeCatalog,[switch]$AuthorizeInitialGateways,[switch]$AuthorizeTrial,[switch]$ResourcesReady,[switch]$AuthorizeSigner
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required before preparation'}
$probe=[Diagnostics.ProcessStartInfo]::new()
$probe.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
$probe.ArgumentList.Add('API-PROBE-NOT-EXECUTED')
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$manifestPath=Join-Path $PSScriptRoot 'manifest.json'
if((Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package mismatch'}
$manifest=Get-Content -LiteralPath $manifestPath -Encoding UTF8 -Raw | ConvertFrom-Json
foreach($item in $manifest.files){
 $path=[IO.Path]::GetFullPath((Join-Path $root $item.path))
 if(-not $path.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Package containment mismatch'}
 if((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked package file refused'}
 if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $item.sha256){throw 'Package drift'}
}
$b=Get-Content -LiteralPath (Join-Path $root 'scripts/stage-e-provision-v2/bindings.json') -Encoding UTF8 -Raw | ConvertFrom-Json
foreach($pair in @(@($b.nodeFile,$b.nodeSha256),@($b.caFile,$b.caSha256))){if((Get-FileHash -LiteralPath $pair[0] -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pair[1]){throw 'Pinned resource mismatch'}}
# Never clear, replace or remove inherited runtime settings.
$options=[Environment]::GetEnvironmentVariable('NODE_OPTIONS','Process')
if($null -ne $options -and $options -cnotmatch '^[ \t\r\n]*$' -and $options -cne '--dns-result-order=ipv4first'){throw 'Runtime conflict; never clear or override'}
foreach($key in [Environment]::GetEnvironmentVariables('Process').Keys){if($key -match '^(?:PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|DATABASE_URL$|NODE_DEBUG$|NODE_TLS_REJECT_UNAUTHORIZED$|SSLKEYLOGFILE$|NODE_EXTRA_CA_CERTS$|NODE_PG_FORCE_NATIVE$|NODE_USE_ENV_PROXY$|HTTPS?_PROXY$|ALL_PROXY$|SSL_CERT_FILE$|SSL_CERT_DIR$|OPENSSL_CONF$|CP_BACKUP_PASSPHRASE$|B2_)'){throw 'Runtime conflict; never clear or override'}}
if($Action -eq 'Check'){& $b.nodeFile (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256;if($LASTEXITCODE -ne 0){throw 'Check stopped'};return}
if(-not $PrivateTerminal -or -not $AccountsControlled){throw 'Private terminal and account custody required'}
$privateRoot='C:\Users\lenovo\AppData\Local\ContratPro-E-hybrid-v1'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
function Write-ExclusiveJson([string]$Path,$Value){
 $f=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($Value|ConvertTo-Json -Depth 12 -Compress));$f.Write($bytes,0,$bytes.Length);$f.Flush($true)}finally{$f.Dispose()}
}
function Assert-Attempt([string]$Directory){
 $full=[IO.Path]::GetFullPath($Directory)
 if([IO.Path]::GetDirectoryName($full) -ine [IO.Path]::GetFullPath($privateRoot) -or [IO.Path]::GetFileName($full) -cnotmatch '^attempt-[a-f0-9]{32}$'){throw 'Attempt containment mismatch'}
 Assert-NoLinks $full
 Assert-PrivateAcl $privateRoot
 Assert-PrivateAcl $full
 foreach($entry in Get-ChildItem -LiteralPath $full -Force){
  if($entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Nested or linked artifact refused'}
  $acl=Get-Acl -LiteralPath $entry.FullName
  $rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
  if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Private file ACL mismatch'}
  foreach($r in $rules){if($r.AccessControlType -ne 'Allow' -or $r.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $r.FileSystemRights -ne 'FullControl'){throw 'Private file ACL mismatch'}}
 }
 return $full
}
Assert-NoLinks $privateRoot
if($Action -eq 'Prepare'){
 if($CaptureDirectory -or $GatewayDirectory){throw 'Prepare creates a new independent attempt'}
 if($null -eq (Get-PrivateEntry -Path $privateRoot -AllowMissing)){$null=New-Item -ItemType Directory -Path $privateRoot -ErrorAction Stop;Set-PrivateAcl $privateRoot}
 Assert-PrivateAcl $privateRoot
 $CaptureDirectory=Join-Path $privateRoot ('attempt-'+[guid]::NewGuid().ToString('N'))
 $null=New-Item -ItemType Directory -Path $CaptureDirectory -ErrorAction Stop
 Set-PrivateAcl $CaptureDirectory
 Assert-PrivateAcl $CaptureDirectory
 Write-ExclusiveJson (Join-Path $CaptureDirectory 'operator-binding.json') @{packageHash=$PackageSha256;projectRef=$b.projectRef;ownerAclVerified=$true}
 Write-ExclusiveJson (Join-Path $CaptureDirectory 'readiness.json') (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'readiness.template.json') -Raw -Encoding UTF8 | ConvertFrom-Json)
 & $b.nodeFile (Join-Path $PSScriptRoot 'runner.mjs') Prepare $PackageSha256 $CaptureDirectory
 if($LASTEXITCODE -ne 0){throw 'Preparation stopped; preserve attempt'}
 return
}
$CaptureDirectory=Assert-Attempt $CaptureDirectory
if(-not $RouteAndCaConfirmed -or -not $PrivilegedSqlLoginAcknowledged){throw 'Exact route/CA and administrative SQL login acknowledgement required'}
if(($Action -eq 'Catalog' -and -not $AuthorizeCatalog) -or ($Action -eq 'Gateways' -and -not $AuthorizeInitialGateways) -or ($Action -eq 'Trial' -and (-not $AuthorizeTrial -or -not $ResourcesReady)) -or ($Action -eq 'Signer' -and -not $AuthorizeSigner)){throw 'Separate stage authorization missing'}
if($Action -in @('Trial','Signer')){$GatewayDirectory=Assert-Attempt $GatewayDirectory;if($GatewayDirectory -ieq $CaptureDirectory){throw 'Gateway source must be a previous distinct successful attempt'}}elseif($GatewayDirectory){throw 'Unexpected gateway source'}
$tokens=@{Catalog='E-HYBRID-CATALOG-NO-TRIAL';Gateways='E-HYBRID-INITIAL-SEVEN-GATEWAYS';Trial='E-HYBRID-START-ONE-14-DAY-TRIAL';Signer='E-HYBRID-DESIGNATE-FOUNDER-SIGNER'}
$confirmation=Read-Host ('Type exactly '+$tokens[$Action])
if($confirmation -cne $tokens[$Action]){throw 'Owner confirmation refused; no child started'}
$readinessHash=$null
if($Action -eq 'Trial'){$readinessHash=(Get-FileHash -LiteralPath (Join-Path $CaptureDirectory 'readiness.json') -Algorithm SHA256).Hash.ToLowerInvariant()}
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
Write-ExclusiveJson (Join-Path $CaptureDirectory 'authorization.json') @{action=$Action;packageHash=$PackageSha256;token=$confirmation;start=$now;end=($now+15*60*1000);gatewayDirectory=$GatewayDirectory;readinessHash=$readinessHash}
$psi=[Diagnostics.ProcessStartInfo]::new()
$psi.FileName=$b.nodeFile;$psi.WorkingDirectory=$root;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
$psi.RedirectStandardInput=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true
$psi.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
foreach($arg in @((Join-Path $PSScriptRoot 'runner.mjs'),$Action,$PackageSha256,$CaptureDirectory)){$psi.ArgumentList.Add($arg)}
$labels=@{dbPassword='Mot de passe SQL, prive';adminEmail='E-mail Auth Admin independant';adminPassword='Mot de passe Auth Admin';adminOtp='Code TOTP Admin';founderEmail='E-mail Auth fondateur';founderPassword='Mot de passe Auth fondateur';vaultPassphrase='Passphrase du coffre (nouvelle pour Gateways, existante pour Trial/Signer)';vaultConfirm='Confirmez la nouvelle passphrase du coffre'}
$process=[Diagnostics.Process]::new();$process.StartInfo=$psi;$started=$false;$exitCode=$null;$stderrCount=0
try{
 $started=$process.Start();if(-not $started){throw 'Private child did not start'}
 $stderr=$process.StandardError.ReadToEndAsync()
 while($null -ne ($line=$process.StandardOutput.ReadLine())){
  if($line.Length -gt 4096){throw 'Private protocol size refused'}
  $message=$line|ConvertFrom-Json
  if($message.kind -eq 'prompt'){
   if(-not $labels.ContainsKey($message.name)){throw 'Unexpected private prompt'}
   $secure=Read-Host $labels[$message.name] -AsSecureString
   $ptr=[IntPtr]::Zero;$bytes=$null;$plain=$null;$frame=$null
   try{
    $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    if($plain.Length -eq 0 -or $plain.Length -gt 4096 -or $plain -match '[\x00\r\n]'){throw 'Private input refused'}
    $bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);if($bytes.Length -gt 8192){throw 'Private input size refused'}
    $frame=@{name=$message.name;base64=[Convert]::ToBase64String($bytes)}|ConvertTo-Json -Compress
    $process.StandardInput.WriteLine($frame);$process.StandardInput.Flush()
   }finally{if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($bytes){[Array]::Clear($bytes,0,$bytes.Length)};$plain=$null;$frame=$null;$secure.Dispose()}
  }elseif($message.kind -eq 'result'){Write-Output ($message|ConvertTo-Json -Depth 8 -Compress)}else{throw 'Unexpected private protocol'}
 }
 if(-not $process.WaitForExit(30000)){throw 'Private termination unconfirmed'}
 $exitCode=$process.ExitCode;$stderrCount=$stderr.GetAwaiter().GetResult().Length
}finally{
 if($started){
  if(-not $process.HasExited){$process.Kill();if(-not $process.WaitForExit(10000)){throw 'Owned child termination unconfirmed'}}
  $exitCode=$process.ExitCode
  Write-ExclusiveJson (Join-Path $CaptureDirectory 'operator-exit.json') @{pid=$process.Id;exited=$process.HasExited;exitCode=$exitCode;stderrCharacters=$stderrCount;automaticRetry=$false}
 }
 $process.Dispose()
}
if($exitCode -ne 0 -or $stderrCount -ne 0){throw 'Stage stopped; preserve evidence; no automatic retry'}
