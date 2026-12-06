[CmdletBinding()]
param(
 [ValidateSet('Check','Prepare','Assess','EnrollAdminTotp','BootstrapAdmin','Run')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageSha256,
 [string]$CaptureDirectory,
 [switch]$PrivateTerminal,[switch]$RouteAndCaConfirmed,[switch]$PrivilegedSqlLoginAcknowledged,
 [switch]$AccountsControlled,[switch]$AuthorizeRemoteRead,[switch]$AuthorizeMfaEnrollment,
 [switch]$MfaSessionRevocationAcknowledged,[switch]$AuthorizePlatformAdminBootstrap,[switch]$AuthorizeProvisioning
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$manifestPath=Join-Path $PSScriptRoot 'manifest.json'
if((Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package hash mismatch'}
$manifest=Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
foreach($item in $manifest.files){
 $path=[IO.Path]::GetFullPath((Join-Path $root $item.path))
 if(-not $path.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Package containment mismatch'}
 if((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked package file refused'}
 if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $item.sha256){throw 'Package file hash mismatch'}
}
$b=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'bindings.json') -Raw | ConvertFrom-Json
foreach($pair in @(@($b.nodeFile,$b.nodeSha256),@($b.caFile,$b.caSha256))){if((Get-FileHash -LiteralPath $pair[0] -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pair[1]){throw 'Resource hash mismatch'}}
# Never clear, replace or remove an inherited runtime setting.
$options=[Environment]::GetEnvironmentVariable('NODE_OPTIONS','Process')
if($null -ne $options -and $options -cnotmatch '^[ \t\r\n]*$' -and $options -cne '--dns-result-order=ipv4first'){throw 'Conflicting NODE_OPTIONS; never clear or override'}
foreach($key in [Environment]::GetEnvironmentVariables('Process').Keys){
 if($key -match '^(?:PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|DATABASE_URL$|NODE_DEBUG$|NODE_TLS_REJECT_UNAUTHORIZED$|SSLKEYLOGFILE$|NODE_EXTRA_CA_CERTS$|NODE_PG_FORCE_NATIVE$|NODE_USE_ENV_PROXY$|HTTPS?_PROXY$|ALL_PROXY$|SSL_CERT_FILE$|SSL_CERT_DIR$|OPENSSL_CONF$|CP_BACKUP_PASSPHRASE$|B2_)'){throw 'Conflicting private runtime setting; never clear or override'}
}
if($Action -eq 'Check'){
 & $b.nodeFile (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256
 if($LASTEXITCODE -ne 0){throw 'Offline check stopped'}
 return
}
if(-not $PrivateTerminal){throw 'Owner private terminal confirmation required'}
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
function Write-ExclusiveJson([string]$Path,$Value){
 $file=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($Value | ConvertTo-Json -Depth 8 -Compress));$file.Write($bytes,0,$bytes.Length);$file.Flush($true)}finally{$file.Dispose()}
}
Assert-NoLinks $b.privateRoot
if($Action -eq 'Prepare'){
 if($CaptureDirectory){throw 'Prepare selects a fresh immutable attempt; supplied directory refused'}
 if($null -eq (Get-PrivateEntry -Path $b.privateRoot -AllowMissing)){
  $null=New-Item -ItemType Directory -Path $b.privateRoot -ErrorAction Stop
  Set-PrivateAcl $b.privateRoot
 }
 Assert-PrivateAcl $b.privateRoot
 $CaptureDirectory=Join-Path $b.privateRoot ('attempt-'+[guid]::NewGuid().ToString('N'))
 $null=New-Item -ItemType Directory -Path $CaptureDirectory -ErrorAction Stop
 Set-PrivateAcl $CaptureDirectory
 Assert-PrivateAcl $CaptureDirectory
 Write-ExclusiveJson (Join-Path $CaptureDirectory 'operator-binding.json') @{packageHash=$PackageSha256;projectRef=$b.projectRef;ownerAclVerified=$true}
 & $b.nodeFile (Join-Path $PSScriptRoot 'runner.mjs') Prepare $PackageSha256 $CaptureDirectory
 if($LASTEXITCODE -ne 0){throw 'Private preparation stopped; retain attempt'}
 return
}
$CaptureDirectory=[IO.Path]::GetFullPath($CaptureDirectory)
if([IO.Path]::GetDirectoryName($CaptureDirectory) -ine [IO.Path]::GetFullPath($b.privateRoot) -or [IO.Path]::GetFileName($CaptureDirectory) -cnotmatch '^attempt-[a-f0-9]{32}$'){throw 'Attempt containment mismatch'}
Assert-NoLinks $CaptureDirectory
Assert-PrivateAcl $b.privateRoot
Assert-PrivateAcl $CaptureDirectory
foreach($file in Get-ChildItem -LiteralPath $CaptureDirectory -Force){if($file.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked private artifact refused'}}
if(-not $RouteAndCaConfirmed -or -not $PrivilegedSqlLoginAcknowledged){throw 'Exact session route/CA and privileged login acknowledgement required'}
if($Action -eq 'Assess' -and -not $AuthorizeRemoteRead){throw 'Separate read-only connection authorization required'}
if($Action -ne 'Assess' -and -not $AccountsControlled){throw 'Independent and founder account custody confirmation required'}
if($Action -eq 'EnrollAdminTotp' -and (-not $AuthorizeMfaEnrollment -or -not $MfaSessionRevocationAcknowledged)){throw 'Separate TOTP enrollment/session revocation approval required'}
if($Action -eq 'BootstrapAdmin' -and -not $AuthorizePlatformAdminBootstrap){throw 'Separate independent platform admin bootstrap authorization required'}
if($Action -eq 'Run' -and -not $AuthorizeProvisioning){throw 'Separate keys/tenant bootstrap/plan/trial/signer mutation authorization required'}
$tokens=@{Assess='E2-ASSESS-REAL-AUTHORITY-READONLY';EnrollAdminTotp='E2-ENROLL-TOTP-INDEPENDENT-EXISTING-ACCOUNT';BootstrapAdmin='E2-BOOTSTRAP-ONE-INDEPENDENT-AAL2-ADMIN';Run='E2-PROVISION-TEST-AGENCY-KEYS-PLAN-SIGNER'}
$confirmation=Read-Host ('Type exactly '+$tokens[$Action])
if($confirmation -cne $tokens[$Action]){throw 'Owner confirmation refused; no process started'}
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
Write-ExclusiveJson (Join-Path $CaptureDirectory 'authorization.json') @{action=$Action;packageHash=$PackageSha256;token=$confirmation;start=$now;end=($now+15*60*1000)}
$psi=[Diagnostics.ProcessStartInfo]::new()
$psi.FileName=$b.nodeFile;$psi.WorkingDirectory=$root;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
$psi.RedirectStandardInput=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true
$psi.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
foreach($arg in @((Join-Path $PSScriptRoot 'runner.mjs'),$Action,$PackageSha256,$CaptureDirectory)){$psi.ArgumentList.Add($arg)}
$labels=@{dbPassword='Mot de passe SQL, privé';adminEmail='E-mail du compte Auth indépendant, privé';adminPassword='Mot de passe de ce compte, privé';adminOtp='Code TOTP de ce compte, privé';founderEmail='E-mail Auth du fondateur, privé';founderPassword='Mot de passe Auth du fondateur, privé';vaultPassphrase='Nouvelle passphrase du coffre, au moins 24 caractères';vaultConfirm='Confirmez cette nouvelle passphrase'}
$process=[Diagnostics.Process]::new();$process.StartInfo=$psi;$started=$false;$exitCode=$null;$stderrCount=0
try{
 $started=$process.Start();if(-not $started){throw 'Private child did not start'}
 $stderr=$process.StandardError.ReadToEndAsync()
 while($null -ne ($line=$process.StandardOutput.ReadLine())){
  if($line.Length -gt 4096){throw 'Private protocol size refused'}
  $message=$line | ConvertFrom-Json
  if($message.kind -eq 'prompt'){
   if(-not $labels.ContainsKey($message.name)){throw 'Unknown private prompt'}
   $secure=Read-Host $labels[$message.name] -AsSecureString
   $ptr=[IntPtr]::Zero;$bytes=$null;$plain=$null;$frame=$null
   try{
    $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    $plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    if($plain.Length -eq 0 -or $plain.Length -gt 4096 -or $plain -match '[\x00\r\n]'){throw 'Private input length/format refused'}
    $bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain)
    if($bytes.Length -gt 8192){throw 'Private UTF-8 input size refused'}
    $frame=@{name=$message.name;base64=[Convert]::ToBase64String($bytes)} | ConvertTo-Json -Compress
    $process.StandardInput.WriteLine($frame);$process.StandardInput.Flush()
   }catch{throw 'Private input transport stopped; retain evidence; no retry'}finally{if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($bytes){[Array]::Clear($bytes,0,$bytes.Length)};$plain=$null;$frame=$null;$secure.Dispose()}
  }elseif($message.kind -eq 'notice'){
   # Only a fixed local filename is disclosed, never secret QR/URI contents.
   if($message.message -cne 'Open mfa-enrollment.html privately; scan it locally. Never send the QR to chat.'){throw 'Unexpected notice'}
   Write-Host (Join-Path $CaptureDirectory 'mfa-enrollment.html')
  }elseif($message.kind -eq 'result'){
   Write-Output ($message | ConvertTo-Json -Compress -Depth 6)
  }else{throw 'Private protocol refused'}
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
if($exitCode -ne 0){throw 'Provisioning stopped; preserve evidence; no automatic retry'}
