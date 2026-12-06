[CmdletBinding()]
param([ValidateSet('Check','InstallOffice','Compile','PrepareOffice','Qualify','Complete','Revision','RevisionResume','RevisionAssets','RevisionMeasure','RevisionStaging')][string]$Action='Check',
 [string]$OfficeRoot='C:\Program Files\LibreOffice',[string]$OfficeCase,[string]$ScopeEvidence,[switch]$OwnerAuthorizedRevision)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core required; no execution-policy change.'}
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$lean='C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe'
$config='C:\Users\lenovo\.config\lean-ctx\config.toml'
$compiler='C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$source=Join-Path $PSScriptRoot 'WindowsDocxHost.Office.cs'
$sourceSha256='436df8622770d9cd21a184a0a9a69c5f416ae466695045fce768f1dc682b790c'
$build=Join-Path $root '.verification/docx-native-office-436df862'
$revisionActions=@('Revision','RevisionResume','RevisionAssets','RevisionMeasure','RevisionStaging')
if($Action -in $revisionActions){
 $source=Join-Path $PSScriptRoot 'WindowsDocxHost.Win10.cs'
 $sourceSha256='4e094d62dcec6be98f64fe43590baf97cacc4701a81624e25fc2043fa706d457'
 $build=Join-Path $root ('.verification/docx-native-win10-'+$sourceSha256.Substring(0,12))
}
if($Action -eq 'RevisionStaging'){
 $source=Join-Path $PSScriptRoot 'WindowsDocxHost.Win10.Engine.cs'
 $sourceSha256='d2b4002d5f49e51ae64dcbd371b2cc9810c3b3571bf316262f04acc63bf2a027'
 $build=Join-Path $root ('.verification/docx-native-win10-'+$sourceSha256.Substring(0,12))
}
$probeSourceSha256='58defad20ab26f13df1933f740235aac95db7e52a787691ca7fd05d3ee7d21fe'
$revisionProfileSha256='82b284c2a6418c3908c74da1dddfc15ffd76091e86c503f8e1a33d161b32cf44'
$exe=Join-Path $build 'WindowsDocxHost.exe'
$font=Join-Path $root 'resources/fonts/noto-sans-arabic-8b0a1d0f5983/NotoSansArabic[wdth,wght].ttf'
$license=Join-Path $root 'resources/fonts/noto-sans-arabic-8b0a1d0f5983/OFL.txt'
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$filesystem=Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1'
for($ancestor=$filesystem;-not [string]::IsNullOrEmpty($ancestor);$ancestor=[IO.Path]::GetDirectoryName($ancestor)){
 if((Get-Item -Force -LiteralPath $ancestor).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'FILESYSTEM_HELPER_LINK_REJECTED'}
}
if((Get-FileHash -LiteralPath $filesystem -Algorithm SHA256).Hash.ToLowerInvariant() -cne '7b93817ab7df7c4cedbb4b5e5d63b33754fbb6872d14b32acff7b755eaef4e15'){throw 'FILESYSTEM_HELPER_HASH_MISMATCH'}
. $filesystem
function Digest([string]$Path,[string]$Binding='resource'){
 if($Binding -cnotmatch '^[a-z][a-z0-9-]{0,48}$'){throw 'DOCX_HASH_BINDING_LABEL_INVALID'}
 try{$full=[IO.Path]::GetFullPath($Path)}catch{throw ('DOCX_HASH_PATH_REJECTED;binding='+$Binding+';component=path;reason=invalid')}
 try{$entry=Get-PrivateEntry -Path $full}catch{
  $reason=if($_.Exception -is [Management.Automation.ItemNotFoundException]){'missing'}else{'metadata-or-access'}
  throw ('DOCX_HASH_PATH_REJECTED;binding='+$Binding+';component=leaf;reason='+$reason)
 }
 if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw ('DOCX_HASH_PATH_REJECTED;binding='+$Binding+';component=leaf;reason=reparse')}
 if($entry.PSIsContainer){throw ('DOCX_HASH_PATH_REJECTED;binding='+$Binding+';component=leaf;reason=directory')}
 # Assert-NoLinks is intentionally DIRECTORY-only. Its invariant remains unchanged.
 $parent=[IO.Path]::GetDirectoryName($full)
 try{Assert-NoLinks $parent}catch{
  $reason=switch($_.Exception.Message){'Linked private ancestor refused'{'reparse'}'Private directory ancestor is not a directory'{'non-directory'}default{'metadata-or-access'}}
  throw ('DOCX_HASH_PATH_REJECTED;binding='+$Binding+';component=parents;reason='+$reason)
 }
 return (Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant()
}
function Require-Hash([string]$Path,[string]$Expected,[string]$Binding='resource'){
 if((Digest $Path $Binding) -cne $Expected){throw ('DOCX_RESOURCE_HASH_MISMATCH;binding='+$Binding)}
}
function Quote-Fixed([string]$Value){if($Value -match '["''`\r\n\x00;&|<>]' -or $Value.StartsWith('\\')){throw 'DOCX_UNSAFE_FIXED_ARGUMENT'};return "'"+$Value.Replace('\','/')+"'"}
function Quote-NativePath([string]$Value){$null=Quote-Fixed $Value;return '"'+[IO.Path]::GetFullPath($Value)+'"'}
function Quote-WindowsLiteral([string]$Value){$null=Quote-Fixed $Value;return "'"+$Value+"'"}
function Get-CompileReferences([string]$CompilerPath){
 $framework=[IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($CompilerPath))
 return @('mscorlib.dll','System.dll','System.Core.dll','System.Runtime.Serialization.dll','System.Xml.dll')|ForEach-Object {Join-Path $framework $_}
}
function New-CompileCommand([string]$CompilerPath,[string]$SourcePath,[string]$OutputPath){
 # csc interprets forward-slash relative file names as switches. Bind every file
 # argument to a canonical Windows absolute path, inside a shell literal.
 $arguments=@('/nologo','/noconfig','/nostdlib+','/target:exe','/platform:x64',('/out:'+([IO.Path]::GetFullPath($OutputPath))))
 foreach($reference in @(Get-CompileReferences $CompilerPath)){$arguments+=('/reference:'+$reference)}
 $arguments+=[IO.Path]::GetFullPath($SourcePath)
 return '& '+(Quote-Fixed $CompilerPath)+' '+(($arguments|ForEach-Object {Quote-WindowsLiteral $_}) -join ' ')+'; exit $LASTEXITCODE'
}
function New-HostCommand([string]$HostPath,[string[]]$Arguments){
 return '& '+(Quote-Fixed $HostPath)+' '+(($Arguments|ForEach-Object {Quote-WindowsLiteral $_}) -join ' ')+'; exit $LASTEXITCODE'
}
function Test-ResourceBudget([long]$AvailableRam,[long]$AvailableDisk,[long]$ExtraBytes=0){
 if($AvailableRam -lt 2147483648){throw 'DOCX_AVAILABLE_RAM_BELOW_2_GIB_NO_EXECUTION'}
 if($AvailableDisk -lt (10737418240+$ExtraBytes)){throw 'DOCX_AVAILABLE_DISK_BELOW_BOUNDED_REQUIREMENT_NO_EXECUTION'}
}
function Get-CompileInputs {
 Require-Hash $source $sourceSha256 'native-source'
 Assert-NoLinks $build
 $directory=Get-PrivateEntry -Path $build -AllowMissing
 if($null -eq $directory){if($Action -notin @('Revision','RevisionStaging')){throw 'COMPILE_OUTPUT_DIRECTORY_REQUIRED'};Assert-NoLinks ([IO.Path]::GetDirectoryName($build))}
 elseif(-not $directory.PSIsContainer){throw 'COMPILE_OUTPUT_DIRECTORY_REQUIRED'}
 if((Test-Path -LiteralPath $exe) -or (Test-Path -LiteralPath (Join-Path $build 'build-binding.json'))){throw 'COMPILE_OUTPUT_EXISTS_PRESERVE_NO_RETRY'}
 foreach($reference in @(Get-CompileReferences $compiler)){$null=Digest $reference 'framework-reference'}
 return New-CompileCommand $compiler $source $exe
}
function Get-CompletionPreflight {
 $reuseHost=$Action -in @('RevisionResume','RevisionAssets','RevisionMeasure') -or $resumeEngine
 $command=if($reuseHost){$null=Get-RevisionCheckpoint;'VALIDATED_COMPILED_CHECKPOINT_REUSED_NO_COMPILATION'}else{Get-CompileInputs}
 if($Action -notin @('RevisionResume','RevisionAssets','RevisionMeasure') -and (Test-Path -LiteralPath (Join-Path $build 'complete-consumed.json'))){throw 'DOCX_COMPLETE_ALREADY_CONSUMED_REVIEW_REQUIRED'}
 if(Test-Path -LiteralPath (Join-Path $build 'review-reference.json')){throw 'DOCX_PREVIOUS_REVIEW_EXISTS_PRESERVE_NO_REPLAY'}
 if($Action -in @('RevisionResume','RevisionMeasure','RevisionStaging')){
  # The pinned private tree is already complete. Conversion validates every file
  # at staging. Avoid re-enumerating the unrelated installer tree before probing.
  foreach($locale in @('fr','ar')){
   $input=Get-ConversionInput $locale;Require-Hash $input.path $input.sha256 ('document-'+$locale)
  }
  $ram=[long](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory*1024
  $disk=[long](Get-PSDrive -Name C).Free
  Test-ResourceBudget $ram $disk (3*732142159+134217728)
  return @{status='DOCX_COMPLETE_PREREQUISITES_VERIFIED_NO_EXECUTION';availableRamBytes=$ram;availableDiskBytes=$disk;compileCommand=$command;officeProfileSha256=$revisionProfileSha256}
 }
 $office=[IO.Path]::GetFullPath($OfficeRoot);Assert-NoLinks $office
 $installed=Get-PrivateEntry -Path (Join-Path $office 'program/soffice.com')
 $null=Digest $installed.FullName 'installed-office'
 if($installed.VersionInfo.ProductVersion -notmatch '^26\.8\.3(?:\.|$)'){throw 'INSTALLED_VERSION_NOT_EXPECTED_NO_QUALIFICATION'}
 # Only metadata, no Office process, network or recursive traversal through links.
 $pending=[Collections.Generic.Stack[string]]::new();$pending.Push($office)
 $files=0;$dirs=0;$total=[long]0;$clock=[Diagnostics.Stopwatch]::StartNew()
 while($pending.Count){
  $directory=$pending.Pop();$dirs++
  if($dirs -gt 20000 -or $clock.ElapsedMilliseconds -gt 120000){throw 'DOCX_OFFICE_METADATA_BOUND_EXCEEDED'}
  foreach($entry in Get-ChildItem -LiteralPath $directory -Force -ErrorAction Stop){
   if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'DOCX_OFFICE_LINK_REJECTED'}
   if($entry.PSIsContainer){$pending.Push($entry.FullName)}else{
    $files++;$total+=$entry.Length
    if($files -ge 20000 -or $entry.Length -gt 268435456 -or $total -gt 2147483648){throw 'DOCX_OFFICE_RESOURCE_BOUND_EXCEEDED'}
   }
  }
 }
 foreach($locale in @('fr','ar')){
  $input=Get-ConversionInput $locale;Require-Hash $input.path $input.sha256 ('document-'+$locale)
 }
 foreach($path in @($font,$license,'C:\Program Files\nodejs\node.exe',(Join-Path $root 'node_modules/vitest/vitest.mjs'),(Join-Path $root 'apps/web/vitest.config.ts'),(Join-Path $root 'apps/web/src/documents/native-office-acceptance.test.ts'))){$null=Digest $path 'completion-input'}
 $ram=[long](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory*1024
 $disk=[long](Get-PSDrive -Name C).Free
 Test-ResourceBudget $ram $disk (3*$total+134217728)
 return @{status='DOCX_COMPLETE_PREREQUISITES_VERIFIED_NO_EXECUTION';availableRamBytes=$ram;availableDiskBytes=$disk;officeFiles=$files;officeBytes=$total;officeVersion=$installed.VersionInfo.ProductVersion;compileCommand=$command}
}
function Get-RevisionCheckpoint {
 $binding=Get-Content -LiteralPath (Join-Path $build 'build-binding.json') -Raw -Encoding UTF8|ConvertFrom-Json
 if($binding.sourceSha256 -cne $sourceSha256){throw 'NATIVE_COMPILED_SOURCE_BINDING_MISMATCH'}
 Require-Hash $source $sourceSha256 'native-source';Require-Hash $exe $binding.hostSha256 'compiled-host'
 $path=[IO.Path]::GetFullPath($binding.operation);$parent=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations'
 if([IO.Path]::GetDirectoryName($path) -ine $parent -or [IO.Path]::GetFileName($path) -cnotmatch '^action-[a-f0-9]{32}$'){throw 'EXACT_COMPILED_CHECKPOINT_REQUIRED'}
 Assert-NoLinks $path;Assert-PrivateAcl $parent;Assert-PrivateAcl $path
 foreach($name in @('compile','self-test')){
  $receipt=Get-Content -LiteralPath (Join-Path $path ($name+'-exit.json')) -Raw -Encoding UTF8|ConvertFrom-Json
  if($receipt.exitCode -ne 0 -or $receipt.exited -ne $true -or $receipt.deadlineExpired -ne $false -or $receipt.stderrCharacters -ne 0){throw 'NATIVE_CHECKPOINT_NOT_PASSED'}
 }
 $self=(Get-Content -LiteralPath (Join-Path $path 'self-test-stdout.json') -Raw -Encoding UTF8|ConvertFrom-Json).text|ConvertFrom-Json
 if($self.status -cne 'NATIVE_PURE_SELF_TESTS_PASSED_NO_PROFILE_OR_CHILD'){throw 'NATIVE_SELF_TEST_CHECKPOINT_MISMATCH'}
 return $binding
}
function Get-ConversionInput([string]$Locale){
 switch -CaseSensitive ($Locale){
  'fr'{return @{path=(Join-Path $root '.verification/document-resources-YlGixT/filled-fr.docx');sha256='c035a0c39107d2a9453281461e4da088e9d2fa8f85f784227fc2f912ac77b0c7'}}
  'ar'{return @{path=(Join-Path $root '.verification/document-resources-hFSF0A/filled-ar.docx');sha256='b2718dc63964205925061e862b13ad0d4146ff417557e9f2cd65dd785e432cfb'}}
  default{throw 'DOCX_EXACT_CONVERSION_LOCALE_REQUIRED'}
 }
}
function New-OfficeInstallCommand([string]$Installer,[string]$Log){
 $arguments='/i '+(Quote-NativePath $Installer)+' /passive /norestart REBOOT=ReallySuppress REGISTER_NO_MSO_TYPES=1 /L*V '+(Quote-NativePath $Log)
 return '$installation = Start-Process -FilePath '+(Quote-Fixed (Join-Path $env:SystemRoot 'System32/msiexec.exe'))+' -ArgumentList '''+$arguments+''' -Verb RunAs -WindowStyle Hidden -Wait -PassThru; exit $installation.ExitCode'
}
function Get-DocxFailureDiagnostic([Exception]$Exception,[string]$ActionName){
 $code=($Exception.Message -split '[:;]')[0]
 if($code -cnotmatch '^(DOCX_|OWNED_|NATIVE_|RAM_|INSTALLED_|COMPILE_|LIBREOFFICE_|INSTALLATION_|SCOPE_|EXACT_|FILESYSTEM_|OWNER_)[A-Z0-9_]{1,120}$'){$code='LOCAL_OPERATION_ERROR'}
 $phase=$ActionName.ToLowerInvariant()
 if($Exception.Data.Contains('stage') -and [string]$Exception.Data['stage'] -cmatch '^[a-z][a-z0-9-]{0,48}$'){$phase=[string]$Exception.Data['stage']}
 $childExit=$null
 if($Exception.Data.Contains('exitCode') -and $Exception.Data['exitCode'] -is [int]){$childExit=$Exception.Data['exitCode']}
 $message='DOCX_ACTION_STOP_NO_RETRY: '+$code+';stage='+$phase
 if($null -ne $childExit){$message+=';exitCode='+$childExit}
 if($Exception.Data.Contains('compilerCodes') -and [string]$Exception.Data['compilerCodes'] -cmatch '^CS[0-9]{4}(,CS[0-9]{4}){0,7}$'){$message+=';compilerCodes='+$Exception.Data['compilerCodes']}
 if($Exception.Data.Contains('nativeStage') -and [string]$Exception.Data['nativeStage'] -cmatch '^[a-z][a-z0-9-]{0,48}$'){$message+=';nativeStage='+$Exception.Data['nativeStage']}
 foreach($field in @('nativeCode','hresult')){if($Exception.Data.Contains($field) -and $Exception.Data[$field] -is [int]){$message+=';'+$field+'='+$Exception.Data[$field]}}
 return @{diagnosticCode=$code;phase=$phase;childExitCode=$childExit;message=$message}
}
function Add-ChildFailureDetails([Exception]$Failure,[string]$Name,[string]$Output,[string]$ErrorOutput){
 if($Name -eq 'compile'){
  $codes=@([regex]::Matches($Output+"`n"+$ErrorOutput,'\b(?:error|erreur)\s+(CS[0-9]{4})\b')|ForEach-Object {$_.Groups[1].Value}|Select-Object -Unique -First 8)
  if($codes.Count){$Failure.Data['compilerCodes']=$codes -join ','}
 }
 foreach($line in ($Output -split '\r?\n')){
  if($line.StartsWith('{') -and $line.Length -le 65536){
   try{$native=$line|ConvertFrom-Json -Depth 8}catch{continue}
   if($native.PSObject.Properties['status'] -and $native.status -ceq 'DOCX_NATIVE_STOP_NO_FALLBACK'){
    if($native.PSObject.Properties['stage']){$Failure.Data['nativeStage']=[string]$native.stage}
    foreach($field in @('nativeCode','hresult')){
     if($native.PSObject.Properties[$field] -and ($native.$field -is [int] -or $native.$field -is [long]) -and $native.$field -ge [int]::MinValue -and $native.$field -le [int]::MaxValue){$Failure.Data[$field]=[int]$native.$field}
    }
   }
  }
 }
}
function Write-NewJson([string]$Path,$Value){
 $stream=[IO.File]::Open($Path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.UTF8Encoding]::new($false,$true).GetBytes(($Value|ConvertTo-Json -Depth 12 -Compress));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
}
Require-Hash $lean '4d03b77cb96f389976b10c30796b2258c0bf91eeca5cdee2cc23fe449a08a449' 'lean-cli'
Require-Hash $config '8c145c146ef756d55c7ed08f786d2ee660eb51d1c9038590f8942777d96b709c' 'lean-config'
Require-Hash $compiler 'aae1db57f898ca8bda18590c56f86ced6d0ead80c22033b76fdfe9119706f116' 'csharp-compiler'
Require-Hash $source $sourceSha256 'native-source'
if($Action -in $revisionActions){
 Require-Hash (Join-Path $PSScriptRoot 'WindowsDocxHost.Office.cs') '436df8622770d9cd21a184a0a9a69c5f416ae466695045fce768f1dc682b790c' 'original-source'
 Require-Hash (Join-Path $root '.verification/docx-native-office-436df862/WindowsDocxHost.exe') 'eb8f3ac73d91e77a5b148959d14b129afad26b3fdb4b42e3efa19c5bc12cb109' 'original-binary'
 if(-not $OwnerAuthorizedRevision){throw 'OWNER_EXPLICIT_NATIVE_REVISION_AUTHORIZATION_REQUIRED'}
 if([IO.Path]::GetFullPath($OfficeRoot) -ine 'C:\Program Files\LibreOffice'){throw 'EXACT_INSTALLED_OFFICE_ROOT_REQUIRED'}
 Require-Hash (Join-Path $OfficeRoot 'program/soffice.com') 'be068e2a4c5b1f33d8d1562e5b367938329548c13ec42aed89b916005d7b1768' 'installed-office'
}
Require-Hash $font '63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e' 'document-font'
Require-Hash $license '07fc70bfeb985cc1a87a8587d0a0c80bab11c86c9dc3fd95b6f0cb332f983e96' 'font-license'
# Existing policy inputs are never cleared/replaced. Ambiguous overrides require review.
foreach($name in @('LEAN_CTX_SHELL_ALLOWLIST','LEAN_CTX_SHELL_ALLOWLIST_OVERRIDE','LEAN_CTX_ALLOWLIST_WARN_ONLY','LEAN_CTX_SHELL_TIMEOUT_MS')){
 if(-not [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name,'Process'))){throw ('DOCX_EXISTING_POLICY_INPUT_REVIEW_REQUIRED: '+$name)}
}
$existingMode=[Environment]::GetEnvironmentVariable('LEAN_CTX_SHELL_SECURITY','Process')
if(-not [string]::IsNullOrWhiteSpace($existingMode) -and $existingMode -cne 'enforce'){throw 'EXISTING_SECURITY_MODE_REVIEW_REQUIRED; never override it.'}
if(-not [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable('LEAN_CTX_WRAPPED','Process'))){throw 'USE_FRESH_OWNER_POWERSHELL_NOT_AGENT_WRAPPED; never clear the marker.'}
function Test-ScopedAuthorization {
 $fixture='contratpro_nonexistent_scope_fixture_904bdc'
 if($null -ne (Get-Command -Name $fixture -ErrorAction SilentlyContinue)){throw 'SCOPE_FIXTURE_MUST_NOT_RESOLVE_NO_EXECUTION'}
 $results=@()
 foreach($grant in @($false,$true,$false)){
  $info=[Diagnostics.ProcessStartInfo]::new();$info.FileName=$lean;$info.WorkingDirectory=$root
  $info.UseShellExecute=$false;$info.CreateNoWindow=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
  $info.Environment['LEAN_CTX_SHELL_SECURITY']='enforce'
  $info.ArgumentList.Add('-c');$info.ArgumentList.Add($fixture)
  if($grant){$info.Environment['LEAN_CTX_SHELL_ALLOWLIST']=$fixture}
  $probe=[Diagnostics.Process]::new();$probe.StartInfo=$info
  try{
   if(-not $probe.Start()){throw 'SCOPE_PROBE_START_FAILED'}
   $out=$probe.StandardOutput.ReadToEndAsync();$err=$probe.StandardError.ReadToEndAsync()
   if(-not $probe.WaitForExit(20000)){$probe.Kill($true);throw 'SCOPE_PROBE_TIMEOUT_NO_NATIVE_EXECUTION'}
   $text=$out.GetAwaiter().GetResult()+$err.GetAwaiter().GetResult()
   $results+=@{grant=$grant;denied=($text -match 'not in the shell allowlist');failed=($probe.ExitCode -ne 0);notFound=($text.Contains($fixture) -and $text -match 'CommandNotFoundException|pas reconnu|not recognized|command not found')}
  }finally{$probe.Dispose()}
 }
 if(-not $results[0].denied -or -not $results[0].failed -or $results[1].denied -or -not $results[1].failed -or -not $results[1].notFound -or -not $results[2].denied -or -not $results[2].failed){throw 'CHILD_ONLY_ALLOWANCE_NOT_PROVEN_NO_INSTALL_OR_NATIVE_EXECUTION'}
 Require-Hash $config '8c145c146ef756d55c7ed08f786d2ee660eb51d1c9038590f8942777d96b709c'
}
function Read-ExistingScopeEvidence([string]$Path){
 if($Action -notin (@('InstallOffice','Compile','Complete')+$revisionActions)){throw 'SCOPE_EVIDENCE_ACTION_NOT_ALLOWED'}
 $Path=[IO.Path]::GetFullPath($Path);$parent=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations'
 if([IO.Path]::GetDirectoryName($Path) -ine $parent -or [IO.Path]::GetFileName($Path) -cnotmatch '^action-[a-f0-9]{32}$'){throw 'EXACT_PRIVATE_SCOPE_EVIDENCE_REQUIRED'}
 Assert-NoLinks $Path;Assert-PrivateAcl $parent;Assert-PrivateAcl $Path
 # Reviewed failed MSI attempt: reached the signed installer only after the real
 # scope triplet succeeded. Exact immutable bytes bind that evidence, never a skip flag.
 $hashes=@{
  'install-office-intent.json'='747a5785364a4760a5bdbbb37a5bc36e0cf0f700aacb1f60825a15b1816c61be'
  'install-office-exit.json'='e700a024a0a6f124f1e5b48bf0b9fb3c5fc3a60ac33c011d5a08532c5b38f15e'
  'failure.json'='0e5bbc4e945945e542e569462fddd28324b1a2d8a46af5958f85e7a9513f98f2'
  'installer.log'='e7a85d1eac88706fc68d13a3a5a6c84efb975cc0c95ce8a166b8c7d622c0c5a2'
 }
 foreach($name in $hashes.Keys){
  $file=Join-Path $Path $name;Require-Hash $file $hashes[$name] 'scope-evidence'
  $acl=Get-Acl -LiteralPath $file;$rules=@($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
  $owner=$acl.GetOwner([Security.Principal.SecurityIdentifier]).Value
  # Windows Installer wrote this exact, hash-bound diagnostic under UAC.
  # Its Administrators owner is legitimate; its DACL must STILL be current-user+SYSTEM only.
  $ownerAllowed=($owner -ceq $sid.Value) -or ($name -ceq 'installer.log' -and $owner -ceq 'S-1-5-32-544')
  if(-not $ownerAllowed -or $rules.Count -ne 2){throw 'SCOPE_EVIDENCE_FILE_ACL_MISMATCH'}
  foreach($rule in $rules){if($rule.AccessControlType -ne 'Allow' -or $rule.IdentityReference.Value -notin @($sid.Value,$system.Value) -or $rule.FileSystemRights -ne 'FullControl'){throw 'SCOPE_EVIDENCE_FILE_ACL_MISMATCH'}}
 }
 $intent=Get-Content -Raw -LiteralPath (Join-Path $Path 'install-office-intent.json') -Encoding UTF8|ConvertFrom-Json
 $exit=Get-Content -Raw -LiteralPath (Join-Path $Path 'install-office-exit.json') -Encoding UTF8|ConvertFrom-Json
 if($intent.action -cne 'InstallOffice' -or $intent.globalConfigSha256 -cne (Digest $config) -or $intent.automaticRetry -ne $false -or $exit.exited -ne $true -or $exit.deadlineExpired -ne $false -or $exit.exitCode -ne 1619){throw 'SCOPE_EVIDENCE_STATE_MISMATCH'}
 return @{source=$Path;hashes=$hashes;previousExitCode=1619;scopeTripletRepeated=$false;globalConfigSha256=(Digest $config)}
}
$reusedScope=$null
if($Action -in $revisionActions -and [string]::IsNullOrWhiteSpace($ScopeEvidence)){throw 'EXISTING_PRIVATE_SCOPE_EVIDENCE_REQUIRED'}
if($ScopeEvidence){$reusedScope=Read-ExistingScopeEvidence $ScopeEvidence}else{Test-ScopedAuthorization}
if($Action -eq 'Check'){
  @{status='DOCX_ONESHOT_SCOPE_VERIFIED_NO_EXECUTION';scope='one child lean-ctx process; additive binary allowance; fixed command only';scopeTripletPassed=$true;sourceSha256=(Digest $source);globalPolicyChanged=$false;serverTouched=$false}|ConvertTo-Json -Compress
 return
}
$preflight=$null
$measurementMarker='revision-synthetic-measurement-consumed.json'
$resumeEngine=$Action -eq 'RevisionStaging' -and (Test-Path -LiteralPath (Join-Path $build $measurementMarker))
if($resumeEngine){
 $parent=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations'
 $failed=Join-Path $parent 'action-758faff3d82a4b93893ae1d2127a4538'
 Assert-NoLinks $failed;Assert-PrivateAcl $parent;Assert-PrivateAcl $failed
 $prior=Get-Content -LiteralPath (Join-Path $build $measurementMarker) -Raw -Encoding UTF8|ConvertFrom-Json
 if($prior.operation -ine $failed -or $prior.automaticRetry -ne $false -or $prior.nativeAccepted -ne $false){throw 'DOCX_ENGINE_MEASUREMENT_ALREADY_CONSUMED'}
 Require-Hash (Join-Path $failed 'convert-fr-stdout.json') '07847be83f6d91a26f9812b8058573af399eca99c19fac7fd7502c547c3687e5' 'pre-launch-engine-evidence'
 Require-Hash (Join-Path $failed 'convert-fr-exit.json') 'bd87605a0a537b48b1115a5ec508a480b79ae32bc1d36d76960d1a6bafcc14b5' 'pre-launch-engine-exit'
 $measurementMarker='revision-engine-prelaunch-ram-continuation.json'
 if(Test-Path -LiteralPath (Join-Path $build $measurementMarker)){throw 'DOCX_ENGINE_MEASUREMENT_ALREADY_CONSUMED'}
}
if($Action -in (@('Complete')+$revisionActions)){$preflight=Get-CompletionPreflight;$preflight|ConvertTo-Json -Compress}
if($Action -eq 'Compile'){$null=Get-CompileInputs}
$token=switch($Action){'InstallOffice'{'INSTALL-LIBREOFFICE-26.8.3-ONCE'}'Compile'{'COMPILE-DOCX-OFFICE-PINNED-ONCE'}'PrepareOffice'{'PREPARE-PRIVATE-OFFICE-RESOURCES-ONCE'}'Qualify'{'QUALIFY-SYNTHETIC-DOCX-FR-AR-ONCE'}'Complete'{'COMPILE-AND-QUALIFY-DOCX-FR-AR-ONCE'}}
if($Action -notin $revisionActions -and (Read-Host ('Tapez exactement '+$token)) -cne $token){throw 'OWNER_CONFIRMATION_REFUSED_NO_EXECUTION'}
$operationRoot=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations'
Assert-NoLinks $operationRoot
if($null -eq (Get-PrivateEntry -Path $operationRoot -AllowMissing)){$null=New-Item -ItemType Directory -Path $operationRoot;Set-PrivateAcl $operationRoot}
Assert-PrivateAcl $operationRoot
$operation=Join-Path $operationRoot ('action-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $operation;Set-PrivateAcl $operation;Assert-PrivateAcl $operation
if($null -ne $reusedScope){Write-NewJson (Join-Path $operation 'scope-evidence-reused.json') $reusedScope}
function Invoke-FixedLean([string]$Command,[string]$Binary,[string]$Name,[int]$Budget=120000){
 Require-Hash $config '8c145c146ef756d55c7ed08f786d2ee660eb51d1c9038590f8942777d96b709c'
 Require-Hash $source $sourceSha256 'native-source'
 if($Binary -ceq 'WindowsDocxHost.exe'){
  $bound=Get-Content -LiteralPath (Join-Path $build 'build-binding.json') -Raw -Encoding UTF8|ConvertFrom-Json
  if($bound.sourceSha256 -cne $sourceSha256){throw 'NATIVE_COMPILED_SOURCE_BINDING_MISMATCH'}
  Require-Hash $exe $bound.hostSha256 'compiled-host'
 }
 $psi=[Diagnostics.ProcessStartInfo]::new();$psi.FileName=$lean;$psi.WorkingDirectory=$root
 $psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
 $psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true;$psi.RedirectStandardInput=$true
 $psi.ArgumentList.Add('-c');$psi.ArgumentList.Add($Command)
 $psi.Environment['LEAN_CTX_SHELL_SECURITY']='enforce'
 # Supported additive feature of lean-ctx 3.10.1. This grant exists only in this child.
 # No parent/User/Machine env or config file is changed; no arbitrary command parameter is exposed.
 $psi.Environment['LEAN_CTX_SHELL_ALLOWLIST']=$Binary
 # Installer is a separate bounded operation, not a relaxation of document conversion limits.
 if($Name -eq 'install-office' -or ($Action -in @('Revision','RevisionResume','RevisionAssets') -and $Name -eq 'prepare-office')){$psi.Environment['LEAN_CTX_SHELL_TIMEOUT_MS']='600000'}
 if($Name -eq 'pdf-admission'){$psi.Environment['CONTRATPRO_NATIVE_REVIEW_REFERENCE']=Join-Path $build 'review-reference.json'}
 Write-NewJson (Join-Path $operation ($Name+'-intent.json')) @{action=$Action;command=$Command;allowedBinary=$Binary;budgetMs=$Budget;automaticRetry=$false;globalConfigSha256=(Digest $config)}
 $process=[Diagnostics.Process]::new();$process.StartInfo=$psi
 try{
  if(-not $process.Start()){throw 'OWNED_PROCESS_START_FAILED'}
  $process.StandardInput.Close();$stdout=$process.StandardOutput.ReadToEndAsync();$stderr=$process.StandardError.ReadToEndAsync()
  $deadlineExpired=-not $process.WaitForExit($Budget+15000)
  if($deadlineExpired -and $Name -ne 'install-office'){$process.Kill($true);$process.WaitForExit(10000)|Out-Null}
  if($deadlineExpired -and $Name -eq 'install-office'){
   Write-NewJson (Join-Path $operation ($Name+'-exit.json')) @{pid=$process.Id;exited=$process.HasExited;deadlineExpired=$true;installationOutcome='UNKNOWN_MANUAL_REVIEW_REQUIRED';automaticRetry=$false}
   throw 'INSTALLATION_DEADLINE_OUTCOME_UNKNOWN_DO_NOT_REINSTALL_OR_REBOOT'
  }
  if(-not $process.HasExited){throw 'OWNED_PROCESS_TERMINATION_UNCONFIRMED'}
  $out=$stdout.GetAwaiter().GetResult();$err=$stderr.GetAwaiter().GetResult()
  Write-NewJson (Join-Path $operation ($Name+'-exit.json')) @{pid=$process.Id;exitCode=$process.ExitCode;exited=$process.HasExited;deadlineExpired=$deadlineExpired;stdoutCharacters=$out.Length;stderrCharacters=$err.Length;automaticRetry=$false}
  Write-NewJson (Join-Path $operation ($Name+'-stdout.json')) @{text=$out}
  Write-NewJson (Join-Path $operation ($Name+'-stderr.json')) @{text=$err}
  Require-Hash $config '8c145c146ef756d55c7ed08f786d2ee660eb51d1c9038590f8942777d96b709c'
  if($deadlineExpired -or $process.ExitCode -ne 0 -or $out.Length -gt 1048576 -or $err.Length -gt 65536){
   $code=if($deadlineExpired){'DOCX_CHILD_DEADLINE_EXPIRED'}elseif($out.Length -gt 1048576 -or $err.Length -gt 65536){'DOCX_CHILD_OUTPUT_BOUND_EXCEEDED'}elseif($Name -eq 'install-office' -and $process.ExitCode -eq 1619){'DOCX_MSI_PACKAGE_OPEN_FAILED'}else{'DOCX_CHILD_EXIT_NONZERO'}
   $failure=[InvalidOperationException]::new($code);$failure.Data['stage']=$Name;$failure.Data['exitCode']=[int]$process.ExitCode
   Add-ChildFailureDetails $failure $Name $out $err
   throw $failure
  }
  return $out
 }finally{$process.Dispose()}
}
function Select-NativeResult([string]$Text,[string]$Expected){
 $matchesFound=@();foreach($line in ($Text -split '\r?\n')){if($line.TrimStart().StartsWith('{')){try{$item=$line|ConvertFrom-Json -Depth 20;if($item.status -ceq $Expected){$matchesFound+=,$item}}catch{}}}
 if($matchesFound.Count -ne 1){throw 'NATIVE_RESULT_NOT_UNIQUELY_CONFIRMED_NO_RETRY'};return $matchesFound[0]
}
function Require-OfficeCase([string]$Path){
 $Path=[IO.Path]::GetFullPath($Path);$parent=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-native'
 if([IO.Path]::GetDirectoryName($Path) -ine $parent -or [IO.Path]::GetFileName($Path) -cnotmatch '^case-[a-f0-9]{32}$'){throw 'EXACT_NATIVE_CASE_REQUIRED'}
 Assert-NoLinks $Path;Assert-PrivateAcl $parent;Assert-PrivateAcl $Path;return $Path
}
function Invoke-CompileHost {
 $command=Get-CompileInputs
 $null=Invoke-FixedLean $command 'csc.exe' 'compile'
 $result=@{status='PINNED_NATIVE_HOST_COMPILED_NOT_QUALIFIED';sourceSha256=(Digest $source);hostSha256=(Digest $exe);operation=$operation}
 Write-NewJson (Join-Path $build 'build-binding.json') $result
 return $result
}
function Invoke-HostSelfTest {
 $null=Select-NativeResult (Invoke-FixedLean (New-HostCommand $exe @('--self-test')) 'WindowsDocxHost.exe' 'self-test') 'NATIVE_PURE_SELF_TESTS_PASSED_NO_PROFILE_OR_CHILD'
}
function Invoke-NativeProbeCompile {
 $vc='C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\VC\Tools\MSVC\14.29.30133'
 $sdk='C:\Program Files (x86)\Windows Kits\10'
 $cl=Join-Path $vc 'bin/Hostx64/x64/cl.exe';$link=Join-Path $vc 'bin/Hostx64/x64/link.exe'
 $probeSource=Join-Path $PSScriptRoot 'BoundaryProbe.Win10.c'
 $probeBuild=Join-Path $root ('.verification/docx-native-probe-'+$probeSourceSha256.Substring(0,12));Assert-NoLinks $probeBuild
 $probe=Join-Path $probeBuild 'BoundaryProbe.exe'
 Require-Hash $cl '8e4352b523f4ff37b429aea1d340094be1e17bbdf4f687247fc0be92d6eb9440' 'native-probe-compiler'
 Require-Hash $link '7d80b89e242e2ab4d002c3b3508361a45691a01bd1f4be4d19eb765c8d319762' 'native-probe-linker'
 Require-Hash $probeSource $probeSourceSha256 'native-probe-source'
 foreach($name in @('CL','_CL_','LINK','_LINK_','INCLUDE','LIB')){if(-not [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name,'Process'))){throw ('DOCX_EXISTING_COMPILER_OPTIONS_REVIEW_REQUIRED:'+ $name)}}
 $includes=@((Join-Path $vc 'include'),(Join-Path $sdk 'Include/10.0.19041.0/ucrt'),(Join-Path $sdk 'Include/10.0.19041.0/shared'),(Join-Path $sdk 'Include/10.0.19041.0/um'))
 $libraries=@((Join-Path $vc 'lib/x64'),(Join-Path $sdk 'Lib/10.0.19041.0/ucrt/x64'),(Join-Path $sdk 'Lib/10.0.19041.0/um/x64'))
 foreach($path in @($includes)+@($libraries)){Assert-NoLinks $path}
 if(Test-Path -LiteralPath (Join-Path $probeBuild 'probe-build-binding.json')){
  $binding=Get-Content -LiteralPath (Join-Path $probeBuild 'probe-build-binding.json') -Raw -Encoding UTF8|ConvertFrom-Json
  if($binding.sourceSha256 -cne $probeSourceSha256){throw 'NATIVE_PROBE_SOURCE_BINDING_MISMATCH'}
  Require-Hash $probe $binding.sha256 'native-probe';return $binding
 }
 if(Test-Path -LiteralPath $probe){throw 'NATIVE_PROBE_WITHOUT_CHECKPOINT_PRESERVE_NO_RETRY'}
 if($null -eq (Get-PrivateEntry -Path $probeBuild -AllowMissing)){$null=New-Item -ItemType Directory -Path $probeBuild}
 $arguments=@('/nologo','/W4','/WX','/MT','/O2','/TC',('/Fo:'+ (Join-Path $probeBuild 'BoundaryProbe.obj')),('/Fe:'+ $probe))
 foreach($path in $includes){$arguments+=('/I'+[IO.Path]::GetFullPath($path))}
 $arguments+=$probeSource;$arguments+='/link';$arguments+='/INCREMENTAL:NO';$arguments+='/MANIFEST:NO'
 foreach($path in $libraries){$arguments+=('/LIBPATH:'+[IO.Path]::GetFullPath($path))}
 $arguments+=@('kernel32.lib','advapi32.lib','ws2_32.lib','winhttp.lib')
 $command='& '+(Quote-Fixed $cl)+' '+(($arguments|ForEach-Object {Quote-WindowsLiteral $_}) -join ' ')+'; exit $LASTEXITCODE'
 $null=Invoke-FixedLean $command 'cl.exe' 'probe-compile'
 $binding=@{sourceSha256=(Digest $probeSource);sha256=(Digest $probe);path=$probe;compilerSha256=(Digest $cl);linkerSha256=(Digest $link);runtime='native-static-CRT-no-CLR';operation=$operation}
 Write-NewJson (Join-Path $probeBuild 'probe-build-binding.json') $binding
 return $binding
}
function Invoke-OfficePreparation {
 $office=[IO.Path]::GetFullPath($OfficeRoot);Assert-NoLinks $office
 $command=New-HostCommand $exe @('--prepare-office',$office,[IO.Path]::GetFullPath($font),[IO.Path]::GetFullPath($license))
 $budget=if($Action -in @('Revision','RevisionResume','RevisionAssets')){600000}else{120000}
 $native=Select-NativeResult (Invoke-FixedLean $command 'WindowsDocxHost.exe' 'prepare-office' $budget) 'PRIVATE_LIBREOFFICE_PROFILE_PREPARED_NOT_QUALIFIED'
 $case=Require-OfficeCase $native.caseDirectory;Require-Hash (Join-Path $case 'runtime-profile.json') $native.profileSha256
 return @{status=$native.status;caseDirectory=$case;profileSha256=$native.profileSha256;operation=$operation}
}
function Get-VerifiedRevisionOfficeCase {
 # Reuse only the complete, reviewed asset checkpoint of this exact host revision.
 $case=Require-OfficeCase (Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-native/case-4f08bf279c8d4825af10ab52a6c70a5a')
 $proof=Get-Content -LiteralPath (Join-Path $case 'office-preparation.json') -Raw -Encoding UTF8|ConvertFrom-Json
 $expected=$revisionProfileSha256
 if($proof.status -cne 'PRIVATE_LIBREOFFICE_PROFILE_PREPARED_NOT_QUALIFIED' -or $proof.revision -cne 'win10-resource-lpac-v1' -or $proof.caseDirectory -ine $case -or $proof.files -ne 13770 -or $proof.profileSha256 -cne $expected){throw 'DOCX_VERIFIED_OFFICE_CHECKPOINT_MISMATCH'}
 Require-Hash (Join-Path $case 'runtime-profile.json') $expected 'reviewed-office-profile'
 return @{status=$proof.status;caseDirectory=$case;profileSha256=$expected;checkpointReused=$true}
}
function Get-RevisionContinuationMarker {
 $marker='revision-continuation-'+$probeSourceSha256+'.json'
 $prior=Join-Path $build $marker
 if(-not (Test-Path -LiteralPath $prior)){return $marker}
 # A separately authorized continuation of a single pre-launch failure. Pin
 # the exact prior marker, native stdout, exit and completed fixture build.
 $parent=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations'
 $failed=Join-Path $parent 'action-dbc62d3993a04a6493140c862c4661a5'
 Assert-NoLinks $failed;Assert-PrivateAcl $parent;Assert-PrivateAcl $failed
 $previous=Get-Content -LiteralPath $prior -Raw -Encoding UTF8|ConvertFrom-Json
 if($previous.operation -ine $failed -or $previous.sourceSha256 -cne $sourceSha256 -or $previous.probeSourceSha256 -cne $probeSourceSha256 -or $previous.automaticRetry -ne $false){throw 'DOCX_REVISION_CONTINUATION_ALREADY_CONSUMED'}
 Require-Hash (Join-Path $failed 'probes-stdout.json') '8e5f21462d1ae0d1c8db6bf783924406f406c2759d8f98d7ff433c4079a1d61e' 'pre-launch-native-evidence'
 Require-Hash (Join-Path $failed 'probes-exit.json') '8d28c7fda657df37f6eaae20bb132692930a4ad7911e9c5aebc26a033948e0af' 'pre-launch-process-exit'
 Require-Hash (Join-Path $failed 'probe-compile-exit.json') '410dc499f9868debb961898d82579f1269162f577556c3604ca3efd0e3d50287' 'completed-probe-compile'
 return 'revision-prelaunch-ram-continuation-'+$probeSourceSha256+'.json'
}
function Invoke-HostProbes {
 $arguments=@('--qualify')
 if($Action -in @('Revision','RevisionResume')){
  $binding=$revisionProbeBinding
  Require-Hash $binding.path $binding.sha256 'native-probe'
  $arguments+=@([string]$binding.path,[string]$binding.sha256)
 }
 $probe=Select-NativeResult (Invoke-FixedLean (New-HostCommand $exe $arguments) 'WindowsDocxHost.exe' 'probes') 'SYNTHETIC_LPAC_PROBES_PASSED_LIBREOFFICE_NOT_QUALIFIED'
 if($probe.stopped -ne $true){throw 'PROBE_SHUTDOWN_NOT_CONFIRMED'}
 return $probe
}
function Invoke-BoundFixtureConversions([string]$Profile,[string]$ProfileHash){
 $conversions=@{}
 foreach($locale in @('fr','ar')){
  $input=Get-ConversionInput $locale;Require-Hash $input.path $input.sha256
  $command=New-HostCommand $exe @('--convert',[IO.Path]::GetFullPath($input.path),[IO.Path]::GetFullPath($Profile),$ProfileHash)
  $converted=Select-NativeResult (Invoke-FixedLean $command 'WindowsDocxHost.exe' ('convert-'+$locale)) 'CONFINED_CONVERSION_COMPLETED_APPLICATION_ADMISSION_REQUIRED'
  $conversionCase=Require-OfficeCase $converted.caseDirectory
  if($converted.stopped -ne $true){throw 'CONVERSION_SHUTDOWN_NOT_CONFIRMED'}
  Require-Hash (Join-Path $conversionCase 'job/output/contract.pdf') $converted.pdfSha256
  $conversions[$locale]=@{caseDirectory=$conversionCase;pdfSha256=$converted.pdfSha256;bytes=$converted.bytes}
 }
 return $conversions
}
function Invoke-OfficeQualification([string]$CasePath,[bool]$SelfTestRequired=$true,[bool]$ProbesRequired=$true){
 $case=Require-OfficeCase $CasePath
 $prepared=Get-Content -LiteralPath (Join-Path $case 'office-preparation.json') -Raw -Encoding UTF8|ConvertFrom-Json
 $profile=Join-Path $case 'runtime-profile.json';Require-Hash $profile $prepared.profileSha256
 Write-NewJson (Join-Path $case 'qualification-consumed.json') @{operation=$operation;automaticRetry=$false}
 if($SelfTestRequired){Invoke-HostSelfTest}
 if($ProbesRequired){$null=Invoke-HostProbes}
 $conversions=Invoke-BoundFixtureConversions $profile $prepared.profileSha256
 $result=@{status='NATIVE_OFFICE_CONVERSIONS_RECORDED_REVIEW_REQUIRED';operation=$operation;officeCase=$case;conversions=$conversions;nativeAccepted=$false;visualAccepted=$false;providersContacted=$false;trialStarted=$false;serverTouched=$false}
 Write-NewJson (Join-Path $build 'review-reference.json') $result
 return $result
}
function Invoke-PdfAdmission {
 $node='C:\Program Files\nodejs\node.exe'
 $report=Join-Path $operation 'pdf-admission.json'
 $arguments=@((Join-Path $root 'node_modules/vitest/vitest.mjs'),'run','--root',(Join-Path $root 'apps/web'),'--config',(Join-Path $root 'apps/web/vitest.config.ts'),'src/documents/native-office-acceptance.test.ts','--maxWorkers=1','--reporter=json','--outputFile',$report)
 $command='& '+(Quote-Fixed $node)+' '+(($arguments|ForEach-Object {Quote-WindowsLiteral $_}) -join ' ')+'; exit $LASTEXITCODE'
 $null=Invoke-FixedLean $command 'node.exe' 'pdf-admission'
 $checked=Get-Content -LiteralPath $report -Raw -Encoding UTF8|ConvertFrom-Json -Depth 20
 Assert-PdfAdmission $checked
 return @{passed=2;report=$report;sha256=(Digest $report)}
}
function Assert-PdfAdmission($Checked){
 if($Checked.success -ne $true -or $Checked.numTotalTests -ne 2 -or $Checked.numPassedTests -ne 2 -or $Checked.numPendingTests -ne 0 -or $Checked.numFailedTests -ne 0){throw 'DOCX_REAL_PDF_ADMISSION_NOT_CONFIRMED'}
}
try{
 if($Action -in @('RevisionMeasure','RevisionStaging')){
  # Trusted synthetic fixtures only, under the same actual LPAC and Job guards.
  # Keep experimental measurements outside the qualification/admission receipts.
  $prepared=Get-VerifiedRevisionOfficeCase
  if($Action -eq 'RevisionStaging'){
   Require-Hash (Join-Path $PSScriptRoot 'WindowsDocxHost.Win10.cs') '4e094d62dcec6be98f64fe43590baf97cacc4701a81624e25fc2043fa706d457' 'previous-win10-source'
   Require-Hash (Join-Path $root '.verification/docx-native-win10-4e094d62dcec/WindowsDocxHost.exe') '27d75524db838ed5988f61c9d0b49b596c8ddd041fa56af41b901bd33ff9bbdd' 'previous-win10-host'
   Require-Hash (Join-Path $PSScriptRoot 'WindowsDocxHost.Win10.Staging.cs') '0b59f1ace9e6ca43f647507b3b04ba6d6a8837c4fd830ef489f2acd0cac7eb03' 'reviewed-staging-source'
   Require-Hash (Join-Path $root '.verification/docx-native-win10-0b59f1ace9e6/WindowsDocxHost.exe') '01c6bc54e2c99d0499b89148f2cd9129350924b02b879f8f1a6c57fac60da782' 'reviewed-staging-host'
   if($null -eq (Get-PrivateEntry -Path $build -AllowMissing)){$null=New-Item -ItemType Directory -Path $build}
  }
  Write-NewJson (Join-Path $build $measurementMarker) @{operation=$operation;automaticRetry=$false;nativeAccepted=$false}
  if($Action -eq 'RevisionStaging' -and -not $resumeEngine){$null=Invoke-CompileHost;Invoke-HostSelfTest}
  $conversions=Invoke-BoundFixtureConversions (Join-Path $prepared.caseDirectory 'runtime-profile.json') $prepared.profileSha256
  $result=@{status='DOCX_SYNTHETIC_MEASUREMENT_ONLY_NO_ADMISSION';conversions=$conversions;nativeAccepted=$false;visualAccepted=$false}
 }elseif($Action -eq 'RevisionAssets'){
  # Independent trusted public-asset preparation only. Never runs a document,
  # bypasses a failed boundary probe or creates application admission evidence.
  $null=Get-RevisionCheckpoint
  Write-NewJson (Join-Path $build 'revision-assets-consumed.json') @{operation=$operation;sourceSha256=$sourceSha256;ownerAuthorized=$true;automaticRetry=$false}
  $result=Invoke-OfficePreparation
  $result['nativeAccepted']=$false
  $result['documentsExecuted']=$false
  Write-NewJson (Join-Path $operation 'office-checkpoint.json') $result
 }elseif($Action -in @('Revision','RevisionResume')){
  if($null -eq (Get-PrivateEntry -Path $build -AllowMissing)){$null=New-Item -ItemType Directory -Path $build}
  $marker=if($Action -eq 'RevisionResume'){Get-RevisionContinuationMarker}else{'complete-consumed.json'}
  Write-NewJson (Join-Path $build $marker) @{operation=$operation;sourceSha256=$sourceSha256;probeSourceSha256=$probeSourceSha256;ownerAuthorized=$true;automaticRetry=$false}
  if($Action -eq 'RevisionResume'){$officeCheckpoint=Get-VerifiedRevisionOfficeCase}
  if($Action -eq 'RevisionResume'){$compiled=Get-RevisionCheckpoint}else{$compiled=Invoke-CompileHost;Invoke-HostSelfTest}
  $revisionProbeBinding=Invoke-NativeProbeCompile
  $probes=Invoke-HostProbes
  Write-NewJson (Join-Path $operation 'probes-checkpoint.json') $probes
  $prepared=if($Action -eq 'RevisionResume'){$officeCheckpoint}else{Invoke-OfficePreparation}
  Write-NewJson (Join-Path $operation 'office-checkpoint.json') $prepared
  $result=Invoke-OfficeQualification $prepared.caseDirectory $false $false
  $result['pdfAdmission']=Invoke-PdfAdmission
  $result['status']='DOCX_WIN10_REVISION_FR_AR_PASSED_REVIEW_REQUIRED'
  $result['hostSha256']=$compiled.hostSha256
  $result['pendingAdmissionChecks']=@('memoryCpuBounds','interruptionChildrenStopped','visualFrAr')
 }elseif($Action -eq 'InstallOffice'){
  if(Test-Path -LiteralPath (Join-Path $OfficeRoot 'program/soffice.com')){throw 'LIBREOFFICE_ALREADY_PRESENT_NO_REINSTALL'}
  $binding=Get-Content -LiteralPath (Join-Path $build 'installer-binding.json') -Raw -Encoding UTF8|ConvertFrom-Json
  Require-Hash $binding.file '0e6918c273eabbdbbd800ee0dacbbf130a14c13c2e4cec861b06dd59e015bf94'
  $signature=Get-AuthenticodeSignature -LiteralPath $binding.file
  if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'The Document Foundation'){throw 'INSTALLER_PUBLISHER_NOT_VERIFIED_NO_INSTALL'}
  $command=New-OfficeInstallCommand $binding.file (Join-Path $operation 'installer.log')
  $null=Invoke-FixedLean $command 'Start-Process,msiexec.exe' 'install-office' 600000
  $installed=Get-Item -Force -LiteralPath (Join-Path $OfficeRoot 'program/soffice.com')
  if($installed.VersionInfo.ProductVersion -notmatch '^26\.8\.3(?:\.|$)'){throw 'INSTALLED_VERSION_NOT_EXPECTED_NO_QUALIFICATION'}
  $result=@{status='LIBREOFFICE_INSTALLED_VERSION_VERIFIED_NOT_QUALIFIED';version=$installed.VersionInfo.ProductVersion;sofficeSha256=(Digest $installed.FullName);operation=$operation;serverTouched=$false}
 }elseif($Action -eq 'Compile'){
  $result=Invoke-CompileHost
 }elseif($Action -eq 'Complete'){
  # A single reviewed owner invocation, never an automatic retry. Check every
  # static prerequisite before its confirmation/consumption and every result in order.
  Write-NewJson (Join-Path $build 'complete-consumed.json') @{operation=$operation;sourceSha256=(Digest $source);automaticRetry=$false}
  $compiled=Invoke-CompileHost
  Invoke-HostSelfTest
  $prepared=Invoke-OfficePreparation
  Write-NewJson (Join-Path $operation 'office-checkpoint.json') $prepared
  $result=Invoke-OfficeQualification $prepared.caseDirectory $false
  $result['pdfAdmission']=Invoke-PdfAdmission
  $result['status']='DOCX_FR_AR_CONVERSIONS_AND_PDF_ADMISSION_PASSED_REVIEW_REQUIRED'
  $result['hostSha256']=$compiled.hostSha256
  $result['pendingAdmissionChecks']=@('networkIpv6','networkLanExternal','memoryCpuBounds','interruptionChildrenStopped','visualFrAr')
 }else{
  $compiled=Get-Content -LiteralPath (Join-Path $build 'build-binding.json') -Raw -Encoding UTF8|ConvertFrom-Json
  Require-Hash $exe $compiled.hostSha256;Require-Hash $source $compiled.sourceSha256
  $ram=Get-CimInstance Win32_OperatingSystem;$free=(Get-PSDrive -Name C).Free
  Test-ResourceBudget ([int64]$ram.FreePhysicalMemory*1024) $free
  if($Action -eq 'PrepareOffice'){
   $result=Invoke-OfficePreparation
  }else{
   $result=Invoke-OfficeQualification $OfficeCase
  }
 }
 if($null -ne $reusedScope){$result['scopeEvidenceReused']=$true;$result['scopeTripletRepeated']=$false}
 Write-NewJson (Join-Path $operation 'receipt.json') $result
 $result|ConvertTo-Json -Depth 8 -Compress
}catch{
 $diagnostic=Get-DocxFailureDiagnostic $_.Exception $Action
 Write-NewJson (Join-Path $operation 'failure.json') @{status='DOCX_ACTION_FAILED_NO_RETRY';action=$Action;reason=$_.Exception.Message;diagnostic=$diagnostic.message;diagnosticCode=$diagnostic.diagnosticCode;phase=$diagnostic.phase;childExitCode=$diagnostic.childExitCode;scopeEvidenceReused=($null -ne $reusedScope);automaticRetry=$false;globalPolicyChanged=$false}
 throw ($diagnostic.message+'; preserve '+$operation)
}
