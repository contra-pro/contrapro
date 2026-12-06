[CmdletBinding()]
param(
 [ValidateSet('Check','Prepare','Provision')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$ManifestSha256,
 [string]$CaptureDirectory,
 [switch]$PrivateTerminal,[switch]$AccountsControlled,[switch]$RouteAndCaConfirmed,[switch]$PrivilegedSqlLoginAcknowledged,
 [switch]$AuthorizeOneEmailOtp,[switch]$AuthorizeTechnicalCatalogue,[switch]$AuthorizeInitialGateways
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required; no child started'}
$probe=[Diagnostics.ProcessStartInfo]::new()
$probe.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
$probe.ArgumentList.Add('API-PROBE-NOT-EXECUTED')
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$manifestPath=Join-Path $PSScriptRoot 'stage-e-provision-input.manifest.json'
if((Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $ManifestSha256){throw 'Manifest mismatch'}
$manifest=Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
foreach($item in $manifest.files){
 $path=[IO.Path]::GetFullPath((Join-Path $root $item.path))
 if(-not $path.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Source containment mismatch'}
 $entry=Get-Item -LiteralPath $path -Force -ErrorAction Stop
 if($entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Linked source refused'}
 $cursor=[IO.Path]::GetDirectoryName($path)
 while($cursor){
  $ancestor=Get-Item -LiteralPath $cursor -Force -ErrorAction Stop
  if(-not $ancestor.PSIsContainer -or ($ancestor.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Linked source ancestor refused'}
  $cursor=[IO.Path]::GetDirectoryName($cursor)
 }
 if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $item.sha256){throw 'Pinned source drift'}
}
$b=Get-Content -LiteralPath (Join-Path $root 'scripts/stage-e-provision-v2/bindings.json') -Raw -Encoding UTF8 | ConvertFrom-Json
foreach($pair in @(@($b.nodeFile,$b.nodeSha256),@($b.caFile,$b.caSha256))){if((Get-FileHash -LiteralPath $pair[0] -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pair[1]){throw 'Pinned Node/CA mismatch'}}
# Preserve inherited runtime settings exactly; never clear or override an enforced hook.
$options=[Environment]::GetEnvironmentVariable('NODE_OPTIONS','Process')
if($null -ne $options -and $options -cnotmatch '^[ \t\r\n]*$' -and $options -cne '--dns-result-order=ipv4first'){throw 'Runtime conflict; never clear or override'}
foreach($key in [Environment]::GetEnvironmentVariables('Process').Keys){
 if($key -match '^(?:PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|CONTRATPRO_|DATABASE_URL$|NODE_DEBUG$|NODE_TLS_REJECT_UNAUTHORIZED$|SSLKEYLOGFILE$|NODE_EXTRA_CA_CERTS$|NODE_PG_FORCE_NATIVE$|NODE_USE_ENV_PROXY$|HTTPS?_PROXY$|ALL_PROXY$|SSL_CERT_FILE$|SSL_CERT_DIR$|OPENSSL_CONF$|CP_BACKUP_PASSPHRASE$|B2_)'){throw 'Private runtime conflict; use a permitted private process, never remove enforced settings'}
}
$runner=Join-Path $PSScriptRoot 'stage-e-provision-input.mjs'
if($Action -eq 'Check'){
 & $b.nodeFile $runner Check $ManifestSha256
 if($LASTEXITCODE -ne 0){throw 'Offline Check stopped; no connection'}
 return
}
if(-not $PrivateTerminal -or -not $AccountsControlled){throw 'Private terminal and account custody required'}
$privateRoot='C:\Users\lenovo\AppData\Local\ContratPro-E-current'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
function Write-ExclusiveJson([string]$Path,$Value){
 $stream=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($Value|ConvertTo-Json -Depth 12 -Compress));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
}
function Assert-Attempt([string]$Directory){
 $full=[IO.Path]::GetFullPath($Directory)
 if([IO.Path]::GetDirectoryName($full) -ine [IO.Path]::GetFullPath($privateRoot) -or [IO.Path]::GetFileName($full) -cnotmatch '^attempt-[a-f0-9]{32}$'){throw 'Attempt containment mismatch'}
 Assert-NoLinks $full
 Assert-PrivateAcl $privateRoot
 Assert-PrivateAcl $full
 foreach($file in Get-ChildItem -LiteralPath $full -Force){
  if($file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Linked/nested private evidence refused'}
  $acl=Get-Acl -LiteralPath $file.FullName
  $rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
  if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sid.Value -or $rules.Count -ne 2){throw 'Private evidence ACL mismatch'}
  foreach($rule in $rules){if($rule.AccessControlType -ne 'Allow' -or $rule.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $rule.FileSystemRights -ne 'FullControl'){throw 'Private evidence ACL mismatch'}}
 }
 return $full
}
Assert-NoLinks $privateRoot
if($Action -eq 'Prepare'){
 if($CaptureDirectory){throw 'Prepare always creates a fresh unique attempt'}
 if($null -eq (Get-PrivateEntry -Path $privateRoot -AllowMissing)){$null=New-Item -ItemType Directory -Path $privateRoot -ErrorAction Stop;Set-PrivateAcl $privateRoot}
 Assert-PrivateAcl $privateRoot
 $CaptureDirectory=Join-Path $privateRoot ('attempt-'+[guid]::NewGuid().ToString('N'))
 $null=New-Item -ItemType Directory -Path $CaptureDirectory -ErrorAction Stop
 Set-PrivateAcl $CaptureDirectory
 Assert-PrivateAcl $CaptureDirectory
 Write-ExclusiveJson (Join-Path $CaptureDirectory 'operator-binding.json') @{packageHash=$ManifestSha256;projectRef=$b.projectRef;ownerAclVerified=$true}
 & $b.nodeFile $runner Prepare $ManifestSha256 $CaptureDirectory
 if($LASTEXITCODE -ne 0){throw 'Private preparation stopped; preserve evidence'}
 return
}
$CaptureDirectory=Assert-Attempt $CaptureDirectory
if(-not $RouteAndCaConfirmed -or -not $PrivilegedSqlLoginAcknowledged -or -not $AuthorizeOneEmailOtp -or -not $AuthorizeTechnicalCatalogue -or -not $AuthorizeInitialGateways){throw 'Specific authority for route/SQL/one Email OTP/catalogue/initial keys required'}
$confirmation=Read-Host 'Type exactly E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL'
if($confirmation -cne 'E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL'){throw 'Confirmation refused; no child started'}
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
Write-ExclusiveJson (Join-Path $CaptureDirectory 'authorization.json') @{action='Provision';packageHash=$ManifestSha256;token=$confirmation;start=$now;end=($now+15*60*1000);scope=@{catalogue=$true;initialGateways=$true;oneEmailOtp=$true}}
$psi=[Diagnostics.ProcessStartInfo]::new()
$psi.FileName=$b.nodeFile;$psi.WorkingDirectory=$root;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
$psi.RedirectStandardInput=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true
$psi.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
foreach($arg in @($runner,'Provision',$ManifestSha256,$CaptureDirectory)){$psi.ArgumentList.Add($arg)}
$labels=@{dbPassword='Mot de passe SQL privé';adminEmail='E-mail du compte Admin indépendant existant';adminPassword='Mot de passe Auth Admin existant : 1 à 128 unités UTF-16, saisir exactement sans ajout de guillemets';adminOtp='Code E-MAIL à 8 chiffres (zéros initiaux conservés)';vaultPassphrase='Nouvelle passphrase du coffre : 24 caractères minimum, à conserver privément';vaultConfirm='Confirmez exactement la passphrase du coffre'}
$process=[Diagnostics.Process]::new();$process.StartInfo=$psi;$started=$false;$exitCode=$null;$stderrCount=$null;$stderr=$null
try{
 $started=$process.Start();if(-not $started){throw 'Private child did not start'}
 $stderr=$process.StandardError.ReadToEndAsync()
 while($null -ne ($line=$process.StandardOutput.ReadLine())){
  if($line.Length -gt 4096){throw 'Private protocol limit'}
  $message=$line|ConvertFrom-Json
  if($message.kind -eq 'prompt'){
   if(-not $labels.ContainsKey($message.name)){throw 'Unexpected private prompt'}
   $secure=Read-Host $labels[$message.name] -AsSecureString
   $pointer=[IntPtr]::Zero;$bytes=$null;$plain=$null;$frame=$null
   try{
    $pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    if($plain.Length -eq 0){throw ('Private input refused: field='+$message.name+';condition=EMPTY')}
    if($plain.Length -gt 4096){throw ('Private input refused: field='+$message.name+';condition=TOO_LONG')}
    if($plain -match '[\x00\r\n]'){throw ('Private input refused: field='+$message.name+';condition=CONTROL')}
    $bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);if($bytes.Length -gt 8192){throw ('Private input refused: field='+$message.name+';condition=FRAME_BYTES')}
    $frame=@{name=$message.name;base64=[Convert]::ToBase64String($bytes)}|ConvertTo-Json -Compress
    $process.StandardInput.WriteLine($frame);$process.StandardInput.Flush()
   }finally{if($pointer -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)};if($bytes){[Array]::Clear($bytes,0,$bytes.Length)};$plain=$null;$frame=$null;$secure.Dispose()}
  }elseif($message.kind -eq 'notice'){
   if($message.code -eq 'INPUT_REJECTED'){
    $fieldLabels=@{dbPassword='Mot de passe SQL';adminEmail='E-mail Admin';adminPassword='Mot de passe Admin';vaultPassphrase='Passphrase du coffre';vaultConfirm='Confirmation du coffre'}
    $conditionLabels=@{TYPE='type invalide';EMPTY='saisie vide';TOO_LONG='limite de longueur dépassée';FORMAT='format e-mail invalide';CONTROL='caractère de contrôle interdit';FRAME_BYTES='limite UTF-8 dépassée';TOO_SHORT='24 caractères minimum';MISMATCH='confirmation différente'}
    if(-not $fieldLabels.ContainsKey([string]$message.field) -or -not $conditionLabels.ContainsKey([string]$message.condition) -or $message.remoteAttempted -ne $false -or $message.remaining -notin @(0,1,2)){throw 'Unexpected local input diagnostic'}
    Write-Host ('Saisie locale refusée : '+$fieldLabels[[string]$message.field]+' — '+$conditionLabels[[string]$message.condition]+'. Corrections restantes : '+$message.remaining+'. Aucune connexion distante.')
   }elseif($message.code -eq 'EMAIL_CODE_8_DIGITS'){Write-Host 'Format attendu : exactement 8 chiffres, conserver les zéros initiaux.'}
   elseif($message.code -eq 'VAULT_REQUIREMENTS'){Write-Host 'Passphrase : 24 caractères minimum et confirmation identique.'}
   else{throw 'Unexpected private notice'}
  }elseif($message.kind -eq 'result'){Write-Output ($message|ConvertTo-Json -Depth 8 -Compress)}else{throw 'Unexpected private protocol'}
 }
 if(-not $process.WaitForExit(30000)){throw 'Private termination unconfirmed'}
 $exitCode=$process.ExitCode;$stderrCount=$stderr.GetAwaiter().GetResult().Length
}finally{
 if($started){
  if(-not $process.HasExited){$process.Kill();if(-not $process.WaitForExit(10000)){throw 'Owned child termination unconfirmed'}}
  $exitCode=$process.ExitCode
  if($null -ne $stderr){$stderrCount=$stderr.GetAwaiter().GetResult().Length}
  Write-ExclusiveJson (Join-Path $CaptureDirectory 'operator-exit.json') @{pid=$process.Id;exited=$process.HasExited;exitCode=$exitCode;stderrCharacters=$stderrCount;automaticRetry=$false}
 }
 $process.Dispose()
}
if($exitCode -ne 0 -or $stderrCount -ne 0){throw 'Provisioning stopped; preserve evidence; no automatic retry'}
