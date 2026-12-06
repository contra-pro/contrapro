# Parse only; never dot-source the operator or run an action.
$ErrorActionPreference='Stop'
foreach($name in @('operator.ps1','filesystem.ps1','filesystem.test.ps1')){
 $tokens=$null;$parseErrors=$null
 $null=[Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot $name),[ref]$tokens,[ref]$parseErrors)
 if($parseErrors.Count){throw "PowerShell syntax failed: $name"}
}
Write-Output 'V2_POWERSHELL_SYNTAX_PASS_NO_OPERATOR_EXECUTION'
