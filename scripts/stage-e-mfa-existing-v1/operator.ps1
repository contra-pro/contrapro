[CmdletBinding()]
param(
 [ValidateSet('Check','VerifyExistingTotp')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageSha256,
 [switch]$PrivateTerminal,[switch]$AccountsControlled,[switch]$RouteAndCaConfirmed,[switch]$PrivilegedSqlLoginAcknowledged,
 [switch]$AuthorizeExistingTotpVerification,[switch]$MfaSessionRevocationAcknowledged
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required before preparation'}
$probe=[Diagnostics.ProcessStartInfo]::new();$probe.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true);$probe.ArgumentList.Add('API-PROBE-NOT-EXECUTED')
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$manifestPath=Join-Path $PSScriptRoot 'manifest.json'
if((Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package mismatch'}
$manifest=Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8|ConvertFrom-Json
foreach($item in $manifest.files){$path=[IO.Path]::GetFullPath((Join-Path $root $item.path));if(-not $path.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Package containment mismatch'};if((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked package refused'};if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $item.sha256){throw 'Package drift'}}
$b=Get-Content -LiteralPath (Join-Path $root 'scripts/stage-e-provision-v2/bindings.json') -Raw -Encoding UTF8|ConvertFrom-Json
foreach($pair in @(@($b.nodeFile,$b.nodeSha256),@($b.caFile,$b.caSha256))){if((Get-FileHash -LiteralPath $pair[0] -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pair[1]){throw 'Pinned resource mismatch'}}
$options=[Environment]::GetEnvironmentVariable('NODE_OPTIONS','Process')
if($null -ne $options -and $options -cnotmatch '^[ \t\r\n]*$' -and $options -cne '--dns-result-order=ipv4first'){throw 'Runtime conflict; never clear or override'}
foreach($key in [Environment]::GetEnvironmentVariables('Process').Keys){if($key -match '^(?:PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|DATABASE_URL$|NODE_DEBUG$|NODE_TLS_REJECT_UNAUTHORIZED$|SSLKEYLOGFILE$|NODE_EXTRA_CA_CERTS$|NODE_PG_FORCE_NATIVE$|NODE_USE_ENV_PROXY$|HTTPS?_PROXY$|ALL_PROXY$|SSL_CERT_FILE$|SSL_CERT_DIR$|OPENSSL_CONF$|CP_BACKUP_PASSPHRASE$|B2_)'){throw 'Runtime conflict; never clear or override'}}
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
function Assert-PrivateEntries([string]$Directory){
 Assert-NoLinks $Directory;Assert-PrivateAcl $Directory
 foreach($entry in Get-ChildItem -LiteralPath $Directory -Force){
  if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked private evidence refused'}
  if($entry.PSIsContainer){continue}
  $acl=Get-Acl -LiteralPath $entry.FullName;$rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
  if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Private file ACL mismatch'}
  foreach($r in $rules){if($r.AccessControlType -ne 'Allow' -or $r.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $r.FileSystemRights -ne 'FullControl'){throw 'Private file ACL mismatch'}}
 }
}
$source=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'source-bindings.json') -Raw -Encoding UTF8|ConvertFrom-Json
foreach($p in $source.directories.PSObject.Properties){Assert-PrivateEntries $p.Value}
$oldCase='C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v1\case-e631a12887b84cb9aef5168b1705f306'
foreach($p in @($oldCase,(Join-Path $oldCase 'prepare'),(Join-Path $oldCase 'inspect'),(Join-Path $oldCase 'reset'))){Assert-PrivateEntries $p}
if($Action -eq 'Check'){& $b.nodeFile (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256;if($LASTEXITCODE -ne 0){throw 'Offline Check stopped'};return}
if(-not $PrivateTerminal -or -not $AccountsControlled -or -not $RouteAndCaConfirmed -or -not $PrivilegedSqlLoginAcknowledged -or -not $AuthorizeExistingTotpVerification -or -not $MfaSessionRevocationAcknowledged){throw 'Private custody/route/CA/existing-factor authorization and session-effects acknowledgement required'}
$privateRoot='C:\Users\lenovo\AppData\Local\ContratPro-MFA-existing-v1'
Assert-NoLinks $privateRoot
if($null -eq (Get-PrivateEntry -Path $privateRoot -AllowMissing)){$null=New-Item -Path $privateRoot -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $privateRoot}
Assert-PrivateAcl $privateRoot
$claimRoot=Join-Path $privateRoot 'claims'
Assert-NoLinks $claimRoot
if($null -eq (Get-PrivateEntry -Path $claimRoot -AllowMissing)){$null=New-Item -Path $claimRoot -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $claimRoot}
Assert-PrivateAcl $claimRoot
$attempt=Join-Path $privateRoot ('attempt-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -Path $attempt -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $attempt;Assert-PrivateAcl $attempt
function Write-ExclusiveJson([string]$Path,$Value){$f=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($Value|ConvertTo-Json -Compress -Depth 8));$f.Write($bytes,0,$bytes.Length);$f.Flush($true)}finally{$f.Dispose()}}
Write-ExclusiveJson (Join-Path $attempt 'operator-binding.json') @{packageHash=$PackageSha256;projectRef=$b.projectRef;ownerAclVerified=$true}
$token='E-VERIFY-ONE-EXISTING-UNVERIFIED-TOTP'
if((Read-Host ('Type exactly '+$token)) -cne $token){throw 'Confirmation refused; no child started'}
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
Write-ExclusiveJson (Join-Path $attempt 'authorization.json') @{action=$Action;packageHash=$PackageSha256;token=$token;sourceHash=(Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'source-bindings.json') -Algorithm SHA256).Hash.ToLowerInvariant();start=$now;end=($now+900000)}
$psi=[Diagnostics.ProcessStartInfo]::new();$psi.FileName=$b.nodeFile;$psi.WorkingDirectory=$root;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
$psi.RedirectStandardInput=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
foreach($arg in @((Join-Path $PSScriptRoot 'runner.mjs'),$Action,$PackageSha256,$attempt)){$psi.ArgumentList.Add($arg)}
$labels=@{dbPassword='Mot de passe SQL (gardes READ ONLY)';adminEmail='E-mail du meme Admin independant';adminPassword='Mot de passe Auth actuel de ce compte';adminOtp='Code courant Authenticator : 6 chiffres 0-9, zero initial conserve'}
$p=[Diagnostics.Process]::new();$p.StartInfo=$psi;$started=$false;$exitCode=$null;$stderrCount=0
try{
 $started=$p.Start();if(-not $started){throw 'Private child did not start'};$stderr=$p.StandardError.ReadToEndAsync()
 while($null -ne ($line=$p.StandardOutput.ReadLine())){
  if($line.Length -gt 4096){throw 'Private protocol bound'};$message=$line|ConvertFrom-Json
  if($message.kind -eq 'notice'){
   if($message.status -ceq 'QR_READY'){Write-Host ('Ouvrez seulement cette copie locale privee, puis scannez dans Authenticator : '+(Join-Path $attempt 'mfa-existing-qr.html'));Write-Host '6 chiffres 0-9, zero initial conserve ; attendez un code frais. Trois essais locaux, aucun retry distant.'}
   elseif($message.status -ceq 'TOTP_FORMAT_REENTER'){Write-Host 'Format refuse localement : ressaisissez exactement 6 chiffres 0-9. Aucun challenge envoye.'}
   else{throw 'Unexpected notice'}
  }elseif($message.kind -eq 'prompt'){
   if(-not $labels.ContainsKey($message.name)){throw 'Unexpected private prompt'};$secure=Read-Host $labels[$message.name] -AsSecureString
   $ptr=[IntPtr]::Zero;$bytes=$null;$plain=$null;$frame=$null
   try{$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr);if($plain.Length -gt 4096 -or $plain -match '[\x00\r\n]'){throw 'Private input refused'};$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);if($bytes.Length -gt 8192){throw 'Input bound'};$frame=@{name=$message.name;base64=[Convert]::ToBase64String($bytes)}|ConvertTo-Json -Compress;$p.StandardInput.WriteLine($frame);$p.StandardInput.Flush()}
   finally{if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($bytes){[Array]::Clear($bytes,0,$bytes.Length)};$plain=$null;$frame=$null;$secure.Dispose()}
  }elseif($message.kind -eq 'result'){Write-Output ($message|ConvertTo-Json -Compress -Depth 8)}else{throw 'Unexpected protocol'}
 }
 if(-not $p.WaitForExit(30000)){throw 'Termination unconfirmed'};$exitCode=$p.ExitCode;$stderrCount=$stderr.GetAwaiter().GetResult().Length
}finally{
 if($started){if(-not $p.HasExited){$p.Kill();if(-not $p.WaitForExit(10000)){throw 'Owned child termination unconfirmed'}};$exitCode=$p.ExitCode;Write-ExclusiveJson (Join-Path $attempt 'operator-exit.json') @{pid=$p.Id;exited=$p.HasExited;exitCode=$exitCode;stderrCharacters=$stderrCount;automaticRetry=$false}}
 $p.Dispose()
}
Write-Host ('Capture privee conservee : '+$attempt)
if($exitCode -ne 0 -or $stderrCount -ne 0){throw 'MFA stopped; preserve evidence; no retry'}
