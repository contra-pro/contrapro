# Real command construction + diagnostics + read-only reviewed evidence. Never runs MSI/compiler/lean probes.
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$config='C:\Users\lenovo\.config\lean-ctx\config.toml'
$compiler='C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$source=Join-Path $PSScriptRoot 'WindowsDocxHost.Office.cs'
$sourceSha256='436df8622770d9cd21a184a0a9a69c5f416ae466695045fce768f1dc682b790c'
$build=Join-Path $root '.verification/docx-native-office-436df862'
$exe=Join-Path $build 'WindowsDocxHost.exe'
$OfficeRoot='C:\Program Files\LibreOffice'
$font=Join-Path $root 'resources/fonts/noto-sans-arabic-8b0a1d0f5983/NotoSansArabic[wdth,wght].ttf'
$license=Join-Path $root 'resources/fonts/noto-sans-arabic-8b0a1d0f5983/OFL.txt'
$Action='InstallOffice'
$resumeEngine=$false
$revisionActions=@('Revision','RevisionResume','RevisionAssets','RevisionMeasure','RevisionStaging')
. (Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1')
$tokens=$null;$errors=$null
$ast=[Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'operator.ps1'),[ref]$tokens,[ref]$errors)
if($errors.Count){throw 'OPERATOR_SYNTAX_FAILED'}
foreach($name in @('Digest','Require-Hash','Quote-Fixed','Quote-NativePath','Quote-WindowsLiteral','Get-CompileReferences','New-CompileCommand','New-HostCommand','New-OfficeInstallCommand','Get-DocxFailureDiagnostic','Add-ChildFailureDetails','Read-ExistingScopeEvidence','Test-ResourceBudget','Get-CompileInputs','Get-CompletionPreflight','Get-ConversionInput','Assert-PdfAdmission','Write-NewJson')){
 $definition=$ast.Find({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -ceq $name},$true)
 if($null -eq $definition){throw 'TEST_FUNCTION_NOT_FOUND'}
 . ([scriptblock]::Create($definition.Extent.Text))
}
$script:operatorSource=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'operator.ps1') -Raw
$script:passed=0
function Case([string]$Name,[scriptblock]$Body){& $Body;$script:passed++;Write-Output ('PASS '+$Name)}
function Equal($Actual,$Expected){if($Actual -cne $Expected){throw 'TEST_EXPECTATION_MISMATCH'}}
function Reject([scriptblock]$Body,[string]$Pattern){$caught=$null;try{& $Body|Out-Null}catch{$caught=$_.Exception.Message};if($null -eq $caught -or $caught -notmatch $Pattern){throw 'EXPECTED_REJECTION_NOT_OBSERVED'}}
Case 'native MSI argument preserves the Windows drive and backslashes' {
 Equal (Quote-NativePath 'C:\ContratPro test é العربية\office.msi') '"C:\ContratPro test é العربية\office.msi"'
 Equal (Quote-NativePath 'C:/ContratPro test/office.msi') '"C:\ContratPro test\office.msi"'
}
Case 'shell executable path remains slash-normalized separately' {
 Equal (Quote-Fixed 'C:\Windows\System32\msiexec.exe') "'C:/Windows/System32/msiexec.exe'"
}
Case 'actual command builder produces a single literal native argument list; no execution' {
 $command=New-OfficeInstallCommand 'C:\ContratPro test é\office.msi' 'C:\ContratPro test é\installer.log'
 $t=$null;$e=$null;$parsed=[Management.Automation.Language.Parser]::ParseInput($command,[ref]$t,[ref]$e)
 Equal $e.Count 0
 $start=$parsed.Find({param($node) $node -is [Management.Automation.Language.CommandAst] -and $node.GetCommandName() -ceq 'Start-Process'},$true)
 $argument=$null
 for($i=0;$i -lt $start.CommandElements.Count;$i++){
  $element=$start.CommandElements[$i]
  if($element -is [Management.Automation.Language.CommandParameterAst] -and $element.ParameterName -ceq 'ArgumentList'){$argument=$start.CommandElements[$i+1].Value}
 }
 Equal $argument '/i "C:\ContratPro test é\office.msi" /passive /norestart REBOOT=ReallySuppress REGISTER_NO_MSO_TYPES=1 /L*V "C:\ContratPro test é\installer.log"'
 if($command -notmatch '-Wait -PassThru; exit \$installation.ExitCode'){throw 'MSI_EXIT_PROPAGATION_LOST'}
}
Case 'unsafe quoting and UNC paths remain rejected' {
 Reject {Quote-NativePath 'C:\file"injection.msi'} '^DOCX_UNSAFE_FIXED_ARGUMENT$'
 Reject {Quote-NativePath '\\server\share\file.msi'} '^DOCX_UNSAFE_FIXED_ARGUMENT$'
}
Case 'MSI1619 diagnostic retains phase and original numeric result' {
 $failure=[InvalidOperationException]::new('DOCX_MSI_PACKAGE_OPEN_FAILED');$failure.Data['stage']='install-office';$failure.Data['exitCode']=[int]1619
 $diagnostic=Get-DocxFailureDiagnostic $failure 'InstallOffice'
 Equal $diagnostic.diagnosticCode 'DOCX_MSI_PACKAGE_OPEN_FAILED';Equal $diagnostic.childExitCode 1619
 Equal $diagnostic.message 'DOCX_ACTION_STOP_NO_RETRY: DOCX_MSI_PACKAGE_OPEN_FAILED;stage=install-office;exitCode=1619'
}
Case 'compiler errors retain their own phase and exit' {
 $failure=[InvalidOperationException]::new('DOCX_CHILD_EXIT_NONZERO');$failure.Data['stage']='compile';$failure.Data['exitCode']=[int]1
 Equal (Get-DocxFailureDiagnostic $failure 'Compile').message 'DOCX_ACTION_STOP_NO_RETRY: DOCX_CHILD_EXIT_NONZERO;stage=compile;exitCode=1'
}
Case 'PowerShell throw/catch across a function preserves child diagnostic data' {
 function Throw-SyntheticChild {
  $failure=[InvalidOperationException]::new('DOCX_MSI_PACKAGE_OPEN_FAILED');$failure.Data['stage']='install-office';$failure.Data['exitCode']=[int]1619
  throw $failure
 }
 $caught=$false
 try{Throw-SyntheticChild}catch{
  $caught=$true;$diagnostic=Get-DocxFailureDiagnostic $_.Exception 'InstallOffice'
  Equal $diagnostic.childExitCode 1619;Equal $diagnostic.phase 'install-office'
 }
 Equal $caught $true
}
Case 'unexpected exception text is not exposed as a public diagnostic' {
 $failure=[Exception]::new('SYNTHETIC-PRIVATE-PASSWORD-MARKER')
 $diagnostic=Get-DocxFailureDiagnostic $failure 'Compile'
 Equal $diagnostic.diagnosticCode 'LOCAL_OPERATION_ERROR'
 if($diagnostic.message -match 'PRIVATE|PASSWORD|MARKER'){throw 'PUBLIC_DIAGNOSTIC_LEAK'}
}
Case 'reviewed private capture is reusable without repeating the scope triplet' {
 $evidence=Read-ExistingScopeEvidence 'C:\Users\lenovo\AppData\Local\ContratPro-Docx-operations\action-185a9b95e9e4499cbbd0d2836017f1f4'
 Equal $evidence.scopeTripletRepeated $false;Equal $evidence.previousExitCode 1619;Equal $evidence.hashes.Count 4
}
Case 'unrelated paths cannot substitute for reviewed private evidence' {
 Reject {Read-ExistingScopeEvidence $PSScriptRoot} '^EXACT_PRIVATE_SCOPE_EVIDENCE_REQUIRED$'
}
Case 'scope evidence cannot bypass qualification actions' {
 $script:Action='Qualify'
 try{Reject {Read-ExistingScopeEvidence 'C:\Users\lenovo\AppData\Local\ContratPro-Docx-operations\action-185a9b95e9e4499cbbd0d2836017f1f4'} '^SCOPE_EVIDENCE_ACTION_NOT_ALLOWED$'}finally{$script:Action='InstallOffice'}
}
Case 'compile has no relative forward-slash source or output arguments (actual CS1504 regression)' {
 if($script:operatorSource.Contains('/out:.verification/') -or $script:operatorSource.Contains(' /reference:System.dll') -or $script:operatorSource.Contains('dll scripts/docx-native/WindowsDocxHost.Office.cs')){throw 'CS1504_RELATIVE_NATIVE_PATH_REGRESSION'}
}
Case 'compiler argument vector is absolute Windows paths and complete .NET reference closure' {
 $command=New-CompileCommand $compiler 'C:\ContratPro é العربية\WindowsDocxHost.Office.cs' 'C:\ContratPro é العربية\WindowsDocxHost.exe'
 $t=$null;$e=$null;$parsed=[Management.Automation.Language.Parser]::ParseInput($command,[ref]$t,[ref]$e)
 Equal $e.Count 0
 $call=$parsed.Find({param($node) $node -is [Management.Automation.Language.CommandAst]},$true)
 $arguments=@($call.CommandElements|Select-Object -Skip 1|ForEach-Object {$_.Value})
 Equal $arguments[5] '/out:C:\ContratPro é العربية\WindowsDocxHost.exe'
 Equal $arguments[-1] 'C:\ContratPro é العربية\WindowsDocxHost.Office.cs'
 Equal @($arguments|Where-Object {$_ -like '/reference:*'}).Count 5
 Equal ($arguments -contains '/nostdlib+') $true
 if($command -notmatch '; exit \$LASTEXITCODE$'){throw 'COMPILER_EXIT_PROPAGATION_LOST'}
}
Case 'real PowerShell argument transport round-trips spaces and Unicode without executing csc' {
 $command=New-CompileCommand $compiler 'C:\ContratPro é العربية\WindowsDocxHost.Office.cs' 'C:\ContratPro é العربية\WindowsDocxHost.exe'
 $prefix='& '+(Quote-Fixed $compiler)+' '
 $capture='& { param([Parameter(ValueFromRemainingArguments=$true)][string[]]$Values) $Values } '
 $safe=$capture+$command.Substring($prefix.Length).Replace('; exit $LASTEXITCODE','')
 $values=@(& ([scriptblock]::Create($safe)))
 Equal $values[-1] 'C:\ContratPro é العربية\WindowsDocxHost.Office.cs'
 Equal $values[5] '/out:C:\ContratPro é العربية\WindowsDocxHost.exe'
}
Case 'installed .NET references exist and their assembly identities match Framework4' {
 foreach($file in @(Get-CompileReferences $compiler)){
  Equal ([IO.Path]::IsPathFullyQualified($file)) $true
  $null=Digest $file 'framework-reference'
  Equal ([Reflection.AssemblyName]::GetAssemblyName($file)).Version.ToString() '4.0.0.0'
 }
}
Case 'actual captured compiler error is extracted without emitting its private path or text' {
 $capture=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations/action-b1f86d18becf40f9b0f436554816dc10'
 $output=(Get-Content -LiteralPath (Join-Path $capture 'compile-stdout.json') -Raw|ConvertFrom-Json).text
 $failure=[InvalidOperationException]::new('DOCX_CHILD_EXIT_NONZERO');$failure.Data['stage']='compile';$failure.Data['exitCode']=[int]1
 Add-ChildFailureDetails $failure 'compile' $output ''
 $diagnostic=Get-DocxFailureDiagnostic $failure 'Compile'
 Equal $diagnostic.message 'DOCX_ACTION_STOP_NO_RETRY: DOCX_CHILD_EXIT_NONZERO;stage=compile;exitCode=1;compilerCodes=CS1504'
}
Case 'native phase and Win32 error survive while arbitrary private output is excluded' {
 $failure=[InvalidOperationException]::new('DOCX_CHILD_EXIT_NONZERO')
 Add-ChildFailureDetails $failure 'probes' '{"status":"DOCX_NATIVE_STOP_NO_FALLBACK","stage":"token-verification","nativeCode":5,"hresult":-2147467259,"private":"SYNTHETIC_SECRET"}' ''
 $diagnostic=Get-DocxFailureDiagnostic $failure 'Complete'
 Equal ($diagnostic.message.Contains(';nativeStage=token-verification;nativeCode=5;hresult=-2147467259')) $true
 Equal ($diagnostic.message.Contains('SYNTHETIC_SECRET')) $false
}
Case 'untrusted native stage text cannot leak into the public diagnostic' {
 $failure=[InvalidOperationException]::new('DOCX_CHILD_EXIT_NONZERO')
 Add-ChildFailureDetails $failure 'probes' '{"status":"DOCX_NATIVE_STOP_NO_FALLBACK","stage":"SYNTHETIC SECRET /private/path","nativeCode":"SYNTHETIC_SECRET"}' ''
 Equal (Get-DocxFailureDiagnostic $failure 'Complete').message 'DOCX_ACTION_STOP_NO_RETRY: DOCX_CHILD_EXIT_NONZERO;stage=complete'
}
Case 'all host arguments preserve Windows paths, font brackets, spaces and Unicode' {
 $command=New-HostCommand 'C:\ContratPro test\WindowsDocxHost.exe' @('--prepare-office','C:\Program Files\LibreOffice','C:\é العربية\Noto[wdth,wght].ttf','C:\é العربية\OFL.txt')
 $t=$null;$e=$null;$parsed=[Management.Automation.Language.Parser]::ParseInput($command,[ref]$t,[ref]$e)
 Equal $e.Count 0
 $call=$parsed.Find({param($node) $node -is [Management.Automation.Language.CommandAst]},$true)
 Equal $call.CommandElements[2].Value 'C:\Program Files\LibreOffice'
 Equal $call.CommandElements[3].Value 'C:\é العربية\Noto[wdth,wght].ttf'
 Reject {New-HostCommand $exe @('--convert',"bad`nargument")} '^DOCX_UNSAFE_FIXED_ARGUMENT$'
}
Case 'resource limits retain exact minimums and additional staged-runtime space' {
 Test-ResourceBudget 2147483648 10737418240
 Reject {Test-ResourceBudget 2147483647 10737418240} '^DOCX_AVAILABLE_RAM_BELOW_2_GIB_NO_EXECUTION$'
 Reject {Test-ResourceBudget 2147483648 10737418239} '^DOCX_AVAILABLE_DISK_BELOW_BOUNDED_REQUIREMENT_NO_EXECUTION$'
 Reject {Test-ResourceBudget 2147483648 10737418240 1} '^DOCX_AVAILABLE_DISK_BELOW_BOUNDED_REQUIREMENT_NO_EXECUTION$'
}
Case 'both real synthetic input DOCX files retain their existing hash bindings' {
 foreach($locale in @('fr','ar')){$input=Get-ConversionInput $locale;Require-Hash $input.path $input.sha256}
 Reject {Get-ConversionInput 'en'} '^DOCX_EXACT_CONVERSION_LOCALE_REQUIRED$'
}
Case 'actual output directory permits exclusive synthetic writes without changing or deleting previous artifacts' {
 $probe=Join-Path $build ('write-probe-'+[guid]::NewGuid().ToString('N')+'.json')
 Write-NewJson $probe @{synthetic=$true;nativeExecuted=$false}
 Reject {Write-NewJson $probe @{synthetic=$true}} 'already exists|existe|already being used'
 Equal (Get-Content -LiteralPath $probe -Raw|ConvertFrom-Json).nativeExecuted $false
 $null=Digest $probe 'synthetic-output'
}
Case 'complete prerequisites are checked before owner confirmation or any consumed marker' {
 $preflight=$script:operatorSource.IndexOf("if(`$Action -in (@('Complete')+`$revisionActions)){`$preflight=Get-CompletionPreflight")
 Equal ($preflight -ge 0 -and $preflight -lt $script:operatorSource.IndexOf('$token=switch')) $true
 Equal ($script:operatorSource.IndexOf("Write-NewJson (Join-Path `$build 'complete-consumed.json')") -gt $script:operatorSource.IndexOf('OWNER_CONFIRMATION_REFUSED_NO_EXECUTION')) $true
}
Case 'PDF admission rejects skipped, failed or empty tests' {
 $accepted=@{success=$true;numTotalTests=2;numPassedTests=2;numPendingTests=0;numFailedTests=0}
 Assert-PdfAdmission $accepted
 foreach($field in @('success','numTotalTests','numPassedTests','numPendingTests','numFailedTests')){
  $bad=$accepted.Clone();$bad[$field]=if($field -ceq 'success'){$false}else{99}
  Reject {Assert-PdfAdmission $bad} '^DOCX_REAL_PDF_ADMISSION_NOT_CONFIRMED$'
 }
}
Case 'single Complete action reuses exact prior scope evidence without broadening standalone Qualify' {
 $script:Action='Complete'
 try{Equal (Read-ExistingScopeEvidence 'C:\Users\lenovo\AppData\Local\ContratPro-Docx-operations\action-185a9b95e9e4499cbbd0d2836017f1f4').scopeTripletRepeated $false}finally{$script:Action='InstallOffice'}
}
Case 'real installed-office metadata and all completion inputs pass or report the actual RAM gate; no child execution' {
 if(Test-Path -LiteralPath (Join-Path $build 'build-binding.json')){
  $binding=Get-Content -LiteralPath (Join-Path $build 'build-binding.json') -Raw|ConvertFrom-Json
  Require-Hash $exe $binding.hostSha256
  Require-Hash $source $binding.sourceSha256
  Reject {Get-CompileInputs} '^COMPILE_OUTPUT_EXISTS_PRESERVE_NO_RETRY$'
  Write-Output 'READONLY_PREFLIGHT: real compiled checkpoint preserved; no repeated compile/preflight/native self-test'
  return
 }
 try{
  $checked=Get-CompletionPreflight
  Equal $checked.status 'DOCX_COMPLETE_PREREQUISITES_VERIFIED_NO_EXECUTION'
  Equal ($checked.officeFiles -gt 0) $true
  Write-Output ('READONLY_PREFLIGHT: inputs verified; RAM='+$checked.availableRamBytes+'; disk='+$checked.availableDiskBytes+'; files='+$checked.officeFiles)
 }catch{
  if($_.Exception.Message -cne 'DOCX_AVAILABLE_RAM_BELOW_2_GIB_NO_EXECUTION'){throw}
  Write-Output 'READONLY_PREFLIGHT: installed tree, references, inputs and test entrypoints verified; actual RAM below2GiB; NO EXECUTION'
 }
}
Case 'actual compile and pure self-test checkpoints are committed and hash-bound' {
 $captured=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations/action-7eba58407d744d5b94990462206c7856'
 foreach($name in @('compile','self-test')){
  $receipt=Get-Content -LiteralPath (Join-Path $captured ($name+'-exit.json')) -Raw|ConvertFrom-Json
  Equal $receipt.exitCode 0;Equal $receipt.exited $true;Equal $receipt.deadlineExpired $false
 }
 Equal ((Get-Content -LiteralPath (Join-Path $captured 'self-test-stdout.json') -Raw|ConvertFrom-Json).text|ConvertFrom-Json).status 'NATIVE_PURE_SELF_TESTS_PASSED_NO_PROFILE_OR_CHILD'
 Require-Hash $exe 'eb8f3ac73d91e77a5b148959d14b129afad26b3fdb4b42e3efa19c5bc12cb109'
}
Case 'actual preparation passed RAM and disk; stale native stage cannot classify this as a resource rejection' {
 $captured=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations/action-7eba58407d744d5b94990462206c7856'
 $text=(Get-Content -LiteralPath (Join-Path $captured 'prepare-office-stdout.json') -Raw|ConvertFrom-Json).text
 $events=@($text.Trim() -split '\r?\n'|ForEach-Object {$_|ConvertFrom-Json})
 Equal $events.Count 2
 Equal $events[0].availableRamBytes 2371399680
 Equal $events[0].availableDiskBytes 29552615424
 Test-ResourceBudget $events[0].availableRamBytes $events[0].availableDiskBytes
 Equal $events[1].stage 'resource-gates'
 Equal ([string]::IsNullOrWhiteSpace($events[1].caseDirectory)) $false
 Equal (Test-Path -LiteralPath $events[1].caseDirectory) $true
 # MakeCase is reached only after the entire native ResourceGate returned.
 $native=Get-Content -LiteralPath $source -Raw
 $start=$native.IndexOf(' static void PrepareOffice(');$end=$native.IndexOf(' static void ConvertDocument(',$start)
 $preparation=$native.Substring($start,$end-$start)
 Equal ($preparation.IndexOf('ResourceGate(parent,total+WriteLimit);') -lt $preparation.IndexOf('string caseRoot=MakeCase()')) $true
 Equal $preparation.Contains('stage=') $true
 Equal ([regex]::Matches($preparation,'stage=').Count) 1
 Equal $preparation.Contains('Require(clock.ElapsedMilliseconds<120000);string rel=') $true
}
Case 'PowerShell and native disk formulas both accept the actual captured measurement' {
 $installed=Get-ChildItem -LiteralPath $OfficeRoot -Recurse -File -Force|Measure-Object Length -Sum
 $fontBytes=(Get-Item -LiteralPath $font).Length;$licenseBytes=(Get-Item -LiteralPath $license).Length
 $sourceBytes=[long]$installed.Sum
 $nativeRequired=10737418240+$sourceBytes+$fontBytes+$licenseBytes+134217728
 $shellRequired=10737418240+3*$sourceBytes+134217728
 Equal (29552615424 -ge $nativeRequired) $true
 Equal (29552615424 -ge $shellRequired) $true
 Test-ResourceBudget 2371399680 29552615424 (3*$sourceBytes+134217728)
 Write-Output ('READONLY_RESOURCE_FORMULAS: nativeDiskRequired='+$nativeRequired+'; shellDiskRequired='+$shellRequired+'; sourceBytes='+$sourceBytes)
}
Case 'partial native tree and elapsed120s prove preparation did not publish a usable profile' {
 $captured=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-operations/action-7eba58407d744d5b94990462206c7856'
 $case=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ContratPro-Docx-native/case-597fe06e0b5d43a68fb91ddd16deff05'
 $partial=Join-Path $case 'office-runtime'
 Assert-NoLinks $case;Assert-PrivateAcl $case
 $items=@(Get-ChildItem -LiteralPath $partial -Recurse -File -Force)
 Equal $items.Count 8168
 Equal ([long](($items|Measure-Object Length -Sum).Sum)) 593580261
 Equal (Test-Path -LiteralPath (Join-Path $case 'runtime-profile.json')) $false
 Equal (Test-Path -LiteralPath (Join-Path $case 'office-preparation.json')) $false
 $started=(Get-Item -LiteralPath (Join-Path $captured 'prepare-office-intent.json')).CreationTimeUtc
 $stopped=(Get-Item -LiteralPath (Join-Path $captured 'prepare-office-exit.json')).CreationTimeUtc
 Equal (($stopped-$started).TotalSeconds -ge 120) $true
 foreach($item in @($items|Sort-Object CreationTimeUtc -Descending|Select-Object -First 2)){
  $relative=[IO.Path]::GetRelativePath($partial,$item.FullName)
  Equal (Digest $item.FullName) (Digest (Join-Path $OfficeRoot $relative))
 }
}
Case 'read-only API diagnostic uses the already hash-verified host; never calls Main or starts a child' {
 Require-Hash $exe 'eb8f3ac73d91e77a5b148959d14b129afad26b3fdb4b42e3efa19c5bc12cb109'
 $diagnosticAssembly=[Reflection.Assembly]::LoadFile([IO.Path]::GetFullPath($exe))
 $query=$diagnosticAssembly.GetType('WindowsDocxHost').GetMethod('TokenNumber',[Reflection.BindingFlags]'NonPublic,Static')
 $identity=[Security.Principal.WindowsIdentity]::GetCurrent()
 try{
  Equal ($query.Invoke($null,@($identity.Token,[int]29))) 0
  $outcome=$null
  try{$null=$query.Invoke($null,@($identity.Token,[int]46));$outcome='SUPPORTED_ON_CURRENT_TOKEN'}catch{
   $failure=$_.Exception
   while($null -ne $failure.InnerException){$failure=$failure.InnerException}
   if($failure -isnot [System.ComponentModel.Win32Exception]){throw}
   Equal $failure.NativeErrorCode 87
   $outcome='CLASS46_ERROR87_ON_THIS_WINDOWS_BUILD'
  }
  Write-Output ('READONLY_TOKEN_DIAGNOSTIC: class29 succeeds; '+$outcome)
 }finally{$identity.Dispose()}
}
foreach($stopAt in @('none','compile','self-test','prepare-office','qualify','pdf-admission')){
 Case ('simulated Complete orchestration stops exactly at '+$stopAt+'; no real native execution') {
  $events=[Collections.Generic.List[string]]::new();$operation='synthetic';$preflight=@{};$reusedScope=$null
  function Write-NewJson([string]$Path,$Value){}
  function Digest([string]$Path){return 'synthetic-hash'}
  function Step([string]$Name){$events.Add($Name);if($Name -ceq $stopAt){throw 'SYNTHETIC_EXPECTED_STOP'}}
  function Invoke-CompileHost {Step 'compile';return @{hostSha256='synthetic-hash'}}
  function Invoke-HostSelfTest {Step 'self-test'}
  function Invoke-OfficePreparation {Step 'prepare-office';return @{caseDirectory='synthetic'}}
  function Invoke-OfficeQualification([string]$Path,[bool]$SelfTestRequired){Equal $SelfTestRequired $false;Step 'qualify';return @{nativeAccepted=$false}}
  function Invoke-PdfAdmission {Step 'pdf-admission';return @{passed=2}}
  $main=$ast.Find({param($node) $node -is [Management.Automation.Language.IfStatementAst] -and $node.Extent.Text.Contains("Write-NewJson (Join-Path `$build `$marker)") -and $node.Extent.Text.Contains("elseif(`$Action -eq 'Complete')")},$true)
  $clause=@($main.Clauses|Where-Object {$_.Item1.Extent.Text -ceq "`$Action -eq 'Complete'"})[0]
  $body=$clause.Item2.Extent.Text;$body=$body.Substring(1,$body.Length-2)
  $caught=$false;try{. ([scriptblock]::Create($body))}catch{if($_.Exception.Message -cne 'SYNTHETIC_EXPECTED_STOP'){throw};$caught=$true}
  $expected=@('compile','self-test','prepare-office','qualify','pdf-admission')
  if($stopAt -cne 'none'){$expected=$expected[0..([Array]::IndexOf($expected,$stopAt))];Equal $caught $true}else{Equal $result.nativeAccepted $false}
  Equal ($events -join ',') ($expected -join ',')
 }
}
@{status='DOCX_CHECKPOINT_REVIEW_PASSED_NATIVE_QUALIFICATION_BLOCKED';passed=$script:passed;installerStarted=$false;compilerStarted=$false;scopeTripletRepeated=$false;nativeAccepted=$false}|ConvertTo-Json -Compress
