$ErrorActionPreference='Stop'
$tokens=$null;$parseErrors=$null
$null=[Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'session.ps1'),[ref]$tokens,[ref]$parseErrors)
if($parseErrors.Count){throw 'B2 PowerShell syntax failed'}
Write-Output 'B2_POWERSHELL_SYNTAX_PASS_NO_ACTION_EXECUTED'
