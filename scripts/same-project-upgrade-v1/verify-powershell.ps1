# Parser only: does not dot-source or invoke the operator.
$ErrorActionPreference='Stop'
$tokens=$null;$parseErrors=$null
$null=[Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'operator.ps1'),[ref]$tokens,[ref]$parseErrors)
if($parseErrors.Count){throw 'Operator PowerShell syntax failed'}
Write-Output 'POWERSHELL_SYNTAX_PASS_NO_OPERATOR_EXECUTION'
