[CmdletBinding()]
param(
 [ValidateSet('Check','Reset','VerifyLogin')][string]$Action='Check',
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$PackageSha256,
 [string]$ResetAttemptDirectory,
 [switch]$PrivateTerminal,[switch]$AccountsControlled,[switch]$RouteAndCaConfirmed,[switch]$PrivilegedSqlLoginAcknowledged,
 [switch]$AuthorizePasswordUpdate,[switch]$ProviderEffectsReviewed,[switch]$AuthorizeLogin
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required before preparation'}
$probe=[Diagnostics.ProcessStartInfo]::new();$probe.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true);$probe.ArgumentList.Add('NOT-EXECUTED')
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$manifestPath=Join-Path $PSScriptRoot 'manifest.json'
if((Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $PackageSha256){throw 'Package mismatch'}
$manifest=Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8|ConvertFrom-Json
foreach($item in $manifest.files){$file=[IO.Path]::GetFullPath((Join-Path $root $item.path));if(-not $file.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Package containment mismatch'};if((Get-Item -LiteralPath $file -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked package refused'};if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() -cne $item.sha256){throw 'Package drift'}}
$b=Get-Content -LiteralPath (Join-Path $root 'scripts/stage-e-provision-v2/bindings.json') -Raw -Encoding UTF8|ConvertFrom-Json
foreach($pair in @(@($b.nodeFile,$b.nodeSha256),@($b.caFile,$b.caSha256))){if((Get-FileHash -LiteralPath $pair[0] -Algorithm SHA256).Hash.ToLowerInvariant() -cne $pair[1]){throw 'Pinned resource mismatch'}}
$options=[Environment]::GetEnvironmentVariable('NODE_OPTIONS','Process')
if($null -ne $options -and $options -cnotmatch '^[ \t\r\n]*$' -and $options -cne '--dns-result-order=ipv4first'){throw 'Runtime conflict; never clear or override'}
foreach($key in [Environment]::GetEnvironmentVariables('Process').Keys){if($key -match '^(?:PG|SUPABASE_|NEXT_PUBLIC_SUPABASE_|DATABASE_URL$|NODE_DEBUG$|NODE_TLS_REJECT_UNAUTHORIZED$|SSLKEYLOGFILE$|NODE_EXTRA_CA_CERTS$|NODE_PG_FORCE_NATIVE$|NODE_USE_ENV_PROXY$|HTTPS?_PROXY$|ALL_PROXY$|SSL_CERT_FILE$|SSL_CERT_DIR$|OPENSSL_CONF$|CP_BACKUP_PASSPHRASE$|B2_)'){throw 'Runtime conflict; never clear or override'}}
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
$source='C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v1\case-e631a12887b84cb9aef5168b1705f306'
foreach($dir in @($source,(Join-Path $source 'prepare'),(Join-Path $source 'inspect'),(Join-Path $source 'reset'))){Assert-NoLinks $dir;Assert-PrivateAcl $dir;foreach($entry in Get-ChildItem -LiteralPath $dir -Force){if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked source evidence refused'}}}
if($Action -eq 'Check'){& $b.nodeFile (Join-Path $PSScriptRoot 'runner.mjs') Check $PackageSha256;if($LASTEXITCODE -ne 0){throw 'Offline check stopped'};return}
if(-not $PrivateTerminal -or -not $AccountsControlled -or -not $RouteAndCaConfirmed -or -not $PrivilegedSqlLoginAcknowledged){throw 'Private custody/route/CA/administrative SQL acknowledgement required'}
if($Action -eq 'Reset' -and (-not $AuthorizePasswordUpdate -or -not $ProviderEffectsReviewed)){throw 'Password-only update and provider-effects authorization required'}
if($Action -eq 'VerifyLogin' -and -not $AuthorizeLogin){throw 'Separate one-login authorization required'}
$privateRoot='C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v2'
Assert-NoLinks $privateRoot
if($null -eq (Get-PrivateEntry -Path $privateRoot -AllowMissing)){$null=New-Item -Path $privateRoot -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $privateRoot}
Assert-PrivateAcl $privateRoot
$claimRoot=Join-Path $privateRoot 'claims'
Assert-NoLinks $claimRoot
if($null -eq (Get-PrivateEntry -Path $claimRoot -AllowMissing)){$null=New-Item -Path $claimRoot -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $claimRoot}
Assert-PrivateAcl $claimRoot
if($Action -eq 'VerifyLogin'){
 $ResetAttemptDirectory=[IO.Path]::GetFullPath($ResetAttemptDirectory)
 if([IO.Path]::GetDirectoryName($ResetAttemptDirectory) -ine $privateRoot -or [IO.Path]::GetFileName($ResetAttemptDirectory) -cnotmatch '^attempt-[a-f0-9]{32}$'){throw 'Reset evidence containment mismatch'}
 Assert-NoLinks $ResetAttemptDirectory;Assert-PrivateAcl $ResetAttemptDirectory
 foreach($entry in Get-ChildItem -LiteralPath $ResetAttemptDirectory -Force){if($entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Unexpected reset artifact'}}
}elseif($ResetAttemptDirectory){throw 'Unexpected reset source'}
$attempt=Join-Path $privateRoot ('attempt-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -Path $attempt -ItemType Directory -ErrorAction Stop;Set-PrivateAcl $attempt;Assert-PrivateAcl $attempt
function Write-ExclusiveJson([string]$Path,$Value){$f=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($Value|ConvertTo-Json -Compress -Depth 8));$f.Write($bytes,0,$bytes.Length);$f.Flush($true)}finally{$f.Dispose()}}
Write-ExclusiveJson (Join-Path $attempt 'operator-binding.json') @{packageHash=$PackageSha256;projectRef='gllsiklbvqpxzucvkehw';ownerAclVerified=$true}
$tokens=@{Reset='AUTH-PASSWORD-V2-RECOVER-ONE-NO-PUT-ATTEMPT';VerifyLogin='AUTH-PASSWORD-V2-VERIFY-LOGIN-NO-MFA'}
if((Read-Host ('Type exactly '+$tokens[$Action])) -cne $tokens[$Action]){throw 'Confirmation refused; no child started'}
$now=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
Write-ExclusiveJson (Join-Path $attempt 'authorization.json') @{packageHash=$PackageSha256;action=$Action;token=$tokens[$Action];start=$now;end=($now+900000);resetAttemptDirectory=$ResetAttemptDirectory;sourceEvidenceSha256=(Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'recovery.json') -Algorithm SHA256).Hash.ToLowerInvariant()}
$psi=[Diagnostics.ProcessStartInfo]::new();$psi.FileName=$b.nodeFile;$psi.WorkingDirectory=$root;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
$psi.RedirectStandardInput=$true;$psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.StandardInputEncoding=[Text.UTF8Encoding]::new($false,$true)
foreach($arg in @((Join-Path $PSScriptRoot 'runner.mjs'),$Action,$PackageSha256,$attempt)){$psi.ArgumentList.Add($arg)}
$labels=@{targetUuid='UUID exact du compte Auth Admin existant';targetEmail='E-mail exact du meme compte';sqlPassword='Mot de passe SQL';adminKey='Cle API Auth Admin backend existante du projet';newPassword='Nouveau mot de passe (16 a 128 caracteres, recommande 24+)';confirmPassword='Confirmez exactement ce nouveau mot de passe';writeConfirmation='Prechecks passes : saisir UPDATE-PASSWORD-ONLY';loginPassword='Mot de passe du compte pour une seule connexion separee'}
$notices=@{PASSWORD_REQUIREMENTS='Mot de passe : 16 a 128 caracteres, confirmation identique, aucun NUL/retour ligne, distinct des secrets operateur. Recommande : 24+. Trois essais locaux par groupe (deux corrections), avant toute connexion.';ADMIN_KEY_REQUIREMENTS='Cle backend Auth Admin du meme projet : pas une cle publique/anon, pas un mot de passe SQL. Validation locale du format seulement.';TARGET_REENTER='UUID/e-mail invalide ou different du binding : ressaisissez le meme compte existant, sans partager ses valeurs.';SQL_PASSWORD_REENTER='Saisie SQL locale vide ou invalide : corrigez-la. Aucune connexion tentee.';ADMIN_KEY_REENTER='Format de cle API refuse localement : corrigez la saisie. Aucun appel Auth tente.';PASSWORD_POLICY_REENTER='Mot de passe/confirmation refuses : 16-128 caracteres, identiques, sans NUL/retour ligne, distincts des secrets operateur. Ressaisissez les deux.';LOGIN_PASSWORD_REENTER='Saisie locale vide/invalide : corrigez-la avant toute connexion.';TARGET_PRECHECK_PASSED_NO_MUTATION='Prechecks cibles passes. Aucun mot de passe modifie. Confirmez uniquement si la cible est certaine.'}
$p=[Diagnostics.Process]::new();$p.StartInfo=$psi;$started=$false;$exitCode=$null;$stderrCount=0
try{
 $started=$p.Start();if(-not $started){throw 'Private child did not start'};$stderr=$p.StandardError.ReadToEndAsync()
 while($null -ne ($line=$p.StandardOutput.ReadLine())){
  if($line.Length -gt 4096){throw 'Protocol size refused'};$message=$line|ConvertFrom-Json
  if($message.kind -eq 'notice'){if(-not $notices.ContainsKey($message.status)){throw 'Unexpected notice'};Write-Host $notices[$message.status]}
  elseif($message.kind -eq 'prompt'){
   if(-not $labels.ContainsKey($message.name)){throw 'Unexpected prompt'};$secure=Read-Host $labels[$message.name] -AsSecureString
   $ptr=[IntPtr]::Zero;$bytes=$null;$plain=$null;$frame=$null
   try{$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr);if($plain.Length -gt 4096 -or $plain -match '[\x00\r\n]'){throw 'Malformed private input'};$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);if($bytes.Length -gt 8192){throw 'Input size refused'};$frame=@{name=$message.name;base64=[Convert]::ToBase64String($bytes)}|ConvertTo-Json -Compress;$p.StandardInput.WriteLine($frame);$p.StandardInput.Flush()}
   finally{if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};if($bytes){[Array]::Clear($bytes,0,$bytes.Length)};$plain=$null;$frame=$null;$secure.Dispose()}
  }elseif($message.kind -eq 'result'){Write-Output ($message|ConvertTo-Json -Compress -Depth 6)}else{throw 'Unexpected protocol'}
 }
 if(-not $p.WaitForExit(30000)){throw 'Termination unconfirmed'};$exitCode=$p.ExitCode;$stderrCount=$stderr.GetAwaiter().GetResult().Length
}finally{
 if($started){if(-not $p.HasExited){$p.Kill();if(-not $p.WaitForExit(10000)){throw 'Owned child termination unconfirmed'}};$exitCode=$p.ExitCode;Write-ExclusiveJson (Join-Path $attempt 'operator-exit.json') @{pid=$p.Id;exited=$p.HasExited;exitCode=$exitCode;stderrCharacters=$stderrCount;automaticRetry=$false}}
 $p.Dispose()
}
Write-Host ('Capture privee conservee : '+$attempt)
if($exitCode -ne 0 -or $stderrCount -ne 0){throw 'Operation stopped; preserve evidence; no automatic retry'}
