# Synthetic values only; no process/User/Machine environment variable is changed.
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'runtime-guard.ps1')
$cases=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'runtime-cases.json') -Raw|ConvertFrom-Json
foreach($caseB2 in $cases){
 $entriesB2=@();if($null -ne $caseB2.entries){foreach($itemB2 in $caseB2.entries){$entriesB2+= [pscustomobject]@{Name=$itemB2.name;Value=$itemB2.value}}}else{$entriesB2=@([pscustomobject]@{Name='NODE_OPTIONS';Value=$caseB2.value})}
 $actualB2=$true;try{Assert-B2Runtime -Entries $entriesB2 -NodeArguments @($caseB2.argv|Where-Object {$null -ne $_}) -AllowOwnedBootstrap:([bool]$caseB2.allowBoot)}catch{$actualB2=$false}
 if($actualB2 -ne $caseB2.ok){throw "Runtime matrix mismatch: $($caseB2.id)"}
}
$failuresB2=@()
foreach($fileB2 in Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.ps1'){
 $tokensB2=$null;$errorsB2=$null
 $null=[Management.Automation.Language.Parser]::ParseFile($fileB2.FullName,[ref]$tokensB2,[ref]$errorsB2)
 $failuresB2+=@($errorsB2)
}
if($failuresB2.Count){throw 'B2 V2 PowerShell syntax failure'}
@{status='B2_V2_POWERSHELL_RUNTIME_MATRIX_AND_SYNTAX_PASSED';cases=$cases.Count;environmentModified=$false;sqlExecuted=$false}|ConvertTo-Json -Compress
