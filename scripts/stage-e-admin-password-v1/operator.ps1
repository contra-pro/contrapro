[CmdletBinding()]
param(
 [ValidateSet('Check','Prepare','Inspect','Reset','VerifyLogin')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageSha256,[string]$CaseDirectory,
 [switch]$PrivateTerminal,[switch]$AccountsControlled,[switch]$RouteAndCaConfirmed,[switch]$PrivilegedSqlLoginAcknowledged,
 [switch]$AuthorizeAdminRead,[switch]$AuthorizePasswordUpdate,[switch]$ProviderEffectsReviewed,[switch]$AuthorizeLogin
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
# Early host guard: before directory creation, confirmation or any private input.
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required; stop before preparation'}
$apiProbe=[Diagnostics.ProcessStartInfo]::new()
$apiProbe.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
$apiProbe.ArgumentList.Add('LOCAL-API-PROBE-NOT-EXECUTED')
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$manifestPath=Join-Path $PSScriptRoot 'manifest.json'
if((Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package mismatch'}
$manifest=Get-Content -LiteralPath $manifestPath -Encoding UTF8 -Raw | ConvertFrom-Json
foreach($item in $manifest.files){$path=[IO.Path]::GetFullPath((Join-Path $root $item.path));if(-not $path.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Package containment mismatch'};if((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked package file refused'};if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $item.sha256){throw 'Package file mismatch'}}
$b=Get-Content -LiteralPath (Join-Path $root 'scripts/stage-e-provision-v2/bindings.json') -Encoding UTF8 -Raw | ConvertFrom-Json
if((Get-FileHash -LiteralPath $b.nodeFile -Algorithm SHA256).Hash.ToLowerInvariant() -cne $b.nodeSha256){throw 'Node mismatch'}
$options=[Environment]::GetEnvironmentVariable('NODE_OPTIONS','Process')
if($null -ne $options -and $options -cnotmatch '^[ \t\r\n]*$' -and $options -cne '--dns-result-order=ipv4first'){throw 'Runtime conflict; never clear or override'}
foreach($key in [Environment]::GetEnvironmentVariables('Process').Keys){if($key -match '^(?:PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|DATABASE_URL$|NODE_DEBUG$|NODE_TLS_REJECT_UNAUTHORIZED$|SSLKEYLOGFILE$|NODE_EXTRA_CA_CERTS$|NODE_PG_FORCE_NATIVE$|NODE_USE_ENV_PROXY$|HTTPS?_PROXY$|ALL_PROXY$|SSL_CERT_FILE$|SSL_CERT_DIR$|OPENSSL_CONF$|CP_BACKUP_PASSPHRASE$|B2_)'){throw 'Runtime conflict; never clear or override'}}
if($Action -eq 'Check'){& $b.nodeFile (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256;if($LASTEXITCODE -ne 0){throw 'Check stopped'};return}
if(-not $PrivateTerminal -or -not $AccountsControlled){throw 'Private terminal and account custody required'}
if($Action -ne 'Prepare' -and (-not $RouteAndCaConfirmed -or -not $PrivilegedSqlLoginAcknowledged)){throw 'Read-only SQL route/CA and privileged login acknowledgement required'}
if($Action -eq 'Inspect' -and -not $AuthorizeAdminRead){throw 'Admin read authorization required'}
if($Action -eq 'Reset' -and (-not $AuthorizePasswordUpdate -or -not $ProviderEffectsReviewed)){throw 'Password-only update and provider-effects review authorization required'}
if($Action -eq 'VerifyLogin' -and -not $AuthorizeLogin){throw 'Separate one-login authorization required'}
$privateRoot='C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v1'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
function Write-PrivateJson([string]$Path,$Value){$f=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($Value|ConvertTo-Json -Compress -Depth 6));$f.Write($bytes,0,$bytes.Length);$f.Flush($true)}finally{$f.Dispose()}}
Assert-NoLinks $privateRoot
if($Action -eq 'Prepare'){
 if($CaseDirectory){throw 'Prepare creates a fresh case; supplied path refused'}
 if($null -eq (Get-PrivateEntry -Path $privateRoot -AllowMissing)){$null=New-Item -Path $privateRoot -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $privateRoot}
 Assert-PrivateAcl $privateRoot;$CaseDirectory=Join-Path $privateRoot ('case-'+[guid]::NewGuid().ToString('N'))
 $null=New-Item -Path $CaseDirectory -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $CaseDirectory
 Write-PrivateJson (Join-Path $CaseDirectory 'operator-binding.json') @{packageHash=$PackageSha256;projectRef=$b.projectRef;ownerAclVerified=$true}
}
$CaseDirectory=[IO.Path]::GetFullPath($CaseDirectory)
if([IO.Path]::GetDirectoryName($CaseDirectory) -ine $privateRoot -or [IO.Path]::GetFileName($CaseDirectory) -cnotmatch '^case-[a-f0-9]{32}$'){throw 'Case containment mismatch'}
Assert-NoLinks $CaseDirectory;Assert-PrivateAcl $privateRoot;Assert-PrivateAcl $CaseDirectory
foreach($entry in Get-ChildItem -LiteralPath $CaseDirectory -Force){if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked evidence refused'}}
$operationDir=Join-Path $CaseDirectory ($Action.ToLowerInvariant())
$null=New-Item -Path $operationDir -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $operationDir;Assert-PrivateAcl $operationDir
$tokens=@{Prepare='AUTH-PASSWORD-BIND-EXISTING-TARGET';Inspect='AUTH-PASSWORD-INSPECT-ONLY';Reset='AUTH-ADMIN-UPDATE-PASSWORD-ONE-ACCOUNT';VerifyLogin='AUTH-PASSWORD-VERIFY-LOGIN-NO-MFA'}
if((Read-Host ('Type exactly '+$tokens[$Action])) -cne $tokens[$Action]){throw 'Confirmation refused; retain case; no retry'}
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds();Write-PrivateJson (Join-Path $operationDir 'authorization.json') @{action=$Action;packageHash=$PackageSha256;token=$tokens[$Action];start=$now;end=($now+900000)}
$psi=[Diagnostics.ProcessStartInfo]::new();$psi.FileName=$b.nodeFile;$psi.WorkingDirectory=$root;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
$psi.RedirectStandardInput=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
foreach($arg in @((Join-Path $PSScriptRoot 'runner.mjs'),$Action,$PackageSha256,$CaseDirectory,$operationDir)){$psi.ArgumentList.Add($arg)}
$labels=@{targetUuid='UUID Auth exact du seul compte admin cible';targetUuidConfirm='Confirmer exactement cet UUID Auth';targetEmail='E-mail exact de ce compte, prive';sqlPassword='Mot de passe SQL, prive';adminKey='Cle API Auth Admin existante du projet, privee';newPassword='Nouveau mot de passe uniquement pour la cible (16-128 caracteres)';confirmPassword='Confirmer le nouveau mot de passe';loginPassword='Mot de passe du compte cible pour une connexion separee';writeConfirmation='Prechecks passes; saisir UPDATE-PASSWORD-ONLY pour autoriser uniquement cette ecriture'}
$p=[Diagnostics.Process]::new();$p.StartInfo=$psi;$started=$false;$exitCode=$null;$stderrCount=0
try{
 $started=$p.Start();if(-not $started){throw 'Private child not started'};$stderr=$p.StandardError.ReadToEndAsync()
 while($null -ne ($line=$p.StandardOutput.ReadLine())){
  if($line.Length -gt 4096){throw 'Protocol bound exceeded'};$message=$line|ConvertFrom-Json
  if($message.kind -eq 'prompt'){
   if(-not $labels.ContainsKey($message.name)){throw 'Unknown private field'}
   $secure=Read-Host $labels[$message.name] -AsSecureString;$ptr=[IntPtr]::Zero;$bytes=$null;$plain=$null;$frame=$null
   try{$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr);if($plain.Length -eq 0 -or $plain.Length -gt 4096 -or $plain -match '[\x00\r\n]'){throw 'Input refused'};$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);if($bytes.Length -gt 8192){throw 'Input bound exceeded'};$frame=@{name=$message.name;base64=[Convert]::ToBase64String($bytes)}|ConvertTo-Json -Compress;$p.StandardInput.WriteLine($frame);$p.StandardInput.Flush()}
   catch{throw 'Private input stopped; no retry'}finally{if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($bytes){[Array]::Clear($bytes,0,$bytes.Length)};$plain=$null;$frame=$null;$secure.Dispose()}
  }elseif($message.kind -eq 'notice'){
   if($message.status -cne 'TARGET_PRECHECK_PASSED_NO_MUTATION'){throw 'Unknown notice'};Write-Host 'Target prechecks passed; no mutation yet.'
  }elseif($message.kind -eq 'result'){Write-Output ($message|ConvertTo-Json -Compress -Depth 5)}else{throw 'Unexpected protocol'}
 }
 if(-not $p.WaitForExit(30000)){throw 'Child termination unconfirmed'};$exitCode=$p.ExitCode;$stderrCount=$stderr.GetAwaiter().GetResult().Length
}finally{
 if($started){if(-not $p.HasExited){$p.Kill();if(-not $p.WaitForExit(10000)){throw 'Owned child termination unconfirmed'}};$exitCode=$p.ExitCode;Write-PrivateJson (Join-Path $operationDir 'operator-exit.json') @{pid=$p.Id;exited=$p.HasExited;exitCode=$exitCode;stderrCharacters=$stderrCount;automaticRetry=$false}}
 $p.Dispose()
}
Write-Host ('Case prive : '+$CaseDirectory)
if($exitCode -ne 0){throw 'Password operation stopped; preserve evidence; no retry'}
