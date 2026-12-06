# Isolated filesystem regression only. No operator entrypoint, process, network or native action.
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User
$system=[Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$helper=Join-Path $root 'scripts/same-project-upgrade-v2/filesystem.ps1'
if((Get-FileHash -LiteralPath $helper -Algorithm SHA256).Hash.ToLowerInvariant() -cne '7b93817ab7df7c4cedbb4b5e5d63b33754fbb6872d14b32acff7b755eaef4e15'){throw 'HISTORICAL_HELPER_CHANGED'}
. $helper
# Load only the two production function definitions, never the operator top-level code.
$tokens=$null;$errors=$null
$ast=[Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'operator.ps1'),[ref]$tokens,[ref]$errors)
if($errors.Count){throw 'OPERATOR_SYNTAX_FAILED'}
foreach($name in @('Digest','Require-Hash')){
 $definition=$ast.Find({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -ceq $name},$true)
 if($null -eq $definition){throw 'TEST_FUNCTION_NOT_FOUND'}
 . ([scriptblock]::Create($definition.Extent.Text))
}
$fixture=Join-Path $root ('.verification/docx-fileguard-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $fixture
$parent=Join-Path $fixture 'espace accent é العربية'
$null=New-Item -ItemType Directory -Path $parent
$file=Join-Path $parent 'synthetic.txt'
[IO.File]::WriteAllText($file,'SYNTHETIC-ONLY',[Text.UTF8Encoding]::new($false))
$expected=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
$script:passed=0;$script:failed=0
function Case([string]$Name,[scriptblock]$Body){try{& $Body;$script:passed++;Write-Output ('PASS '+$Name)}catch{$script:failed++;Write-Output ('FAIL '+$Name+' :: '+$_.Exception.Message)}}
function Equal($Actual,$Expected){if($Actual -cne $Expected){throw 'TEST_EXPECTATION_MISMATCH'}}
function Reject([scriptblock]$Body,[string]$Pattern){$caught=$null;try{& $Body|Out-Null}catch{$caught=$_.Exception.Message};if($null -eq $caught -or $caught -notmatch $Pattern){throw ('EXPECTED_REJECTION_NOT_OBSERVED: '+$Pattern)};if($caught -match 'SYNTHETIC-PRIVATE-DIAGNOSTIC'){throw 'PRIVATE_ERROR_TEXT_LEAKED'}}
Case 'original directory-only guard reproduces the file-leaf failure' {
 Reject {Assert-NoLinks $file} '^Private directory ancestor is not a directory$'
}
Case 'regular file with Windows spaces and Unicode is hashed' {Equal (Digest $file 'synthetic-file') $expected}
Case 'actual lean executable is a file, not a directory; no execution' {
 $lean='C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe'
 Equal (Get-Item -Force -LiteralPath $lean).PSIsContainer $false
 Equal (Digest $lean 'lean-cli') '4d03b77cb96f389976b10c30796b2258c0bf91eeca5cdee2cc23fe449a08a449'
}
Case 'hidden ancestor remains allowed and file bytes stay unchanged' {
 [IO.File]::SetAttributes($parent,([IO.File]::GetAttributes($parent) -bor [IO.FileAttributes]::Hidden))
 Equal (Digest $file 'synthetic-file') $expected
}
Case 'Windows slash normalization retains the same regular file' {Equal (Digest ($file.Replace('\','/')) 'synthetic-file') $expected}
Case 'drive-root directory parent remains valid' {Assert-NoLinks ([IO.Path]::GetDirectoryName('C:\synthetic-not-created.bin'))}
Case 'directory supplied as a file is rejected precisely' {Reject {Digest $parent 'synthetic-file'} 'binding=synthetic-file;component=leaf;reason=directory'}
Case 'missing file is rejected precisely' {Reject {Digest (Join-Path $parent 'missing.bin') 'synthetic-file'} 'binding=synthetic-file;component=leaf;reason=missing'}
Case 'hash mismatch retains the binding label' {Reject {Require-Hash $file ('0'*64) 'synthetic-file'} '^DOCX_RESOURCE_HASH_MISMATCH;binding=synthetic-file$'}
# Metadata fault injection is limited to this test scope and never changes disk links/ACLs.
$script:originalEntry=(Get-Command Get-PrivateEntry).ScriptBlock
$script:overridePath=$null;$script:overrideEntry=$null;$script:accessDenied=$false
function Get-PrivateEntry {
 param([Parameter(Mandatory)][string]$Path,[switch]$AllowMissing,[scriptblock]$Inspect)
 if($script:overridePath -and [IO.Path]::GetFullPath($Path) -ieq [IO.Path]::GetFullPath($script:overridePath)){
  if($script:accessDenied){throw [UnauthorizedAccessException]::new('SYNTHETIC-PRIVATE-DIAGNOSTIC')}
  return $script:overrideEntry
 }
 return (& $script:originalEntry @PSBoundParameters)
}
Case 'file reparse point rejected before hashing' {
 $script:overridePath=$file;$script:overrideEntry=[pscustomobject]@{PSIsContainer=$false;Attributes=[IO.FileAttributes]::ReparsePoint}
 Reject {Digest $file 'synthetic-file'} 'binding=synthetic-file;component=leaf;reason=reparse'
}
Case 'directory junction ancestor remains rejected' {
 $script:overridePath=$parent;$script:overrideEntry=[pscustomobject]@{PSIsContainer=$true;Attributes=([IO.FileAttributes]::Directory -bor [IO.FileAttributes]::ReparsePoint)}
 Reject {Digest $file 'synthetic-file'} 'binding=synthetic-file;component=parents;reason=reparse'
}
Case 'regular file in the parent chain remains rejected' {
 $script:overridePath=$parent;$script:overrideEntry=[pscustomobject]@{PSIsContainer=$false;Attributes=[IO.FileAttributes]::Archive}
 Reject {Digest $file 'synthetic-file'} 'binding=synthetic-file;component=parents;reason=non-directory'
}
Case 'access denial stays fail-closed without raw exception contents' {
 $script:overridePath=$file;$script:accessDenied=$true
 Reject {Digest $file 'synthetic-file'} 'binding=synthetic-file;component=leaf;reason=metadata-or-access'
 $script:accessDenied=$false;$script:overridePath=$null
}
Case 'private ACL guards are unchanged and reject inherited unsafe ACL' {
 Reject {Assert-PrivateAcl $parent} '^Private ACL mismatch$'
}
Case 'real NTFS junction inside the synthetic fixture is rejected' {
 $junction=Join-Path $fixture 'real-junction'
 $null=New-Item -ItemType Junction -Path $junction -Target $parent
 Reject {Digest (Join-Path $junction 'synthetic.txt') 'synthetic-file'} 'binding=synthetic-file;component=parents;reason=reparse'
}
Equal (Get-FileHash -LiteralPath $helper -Algorithm SHA256).Hash.ToLowerInvariant() '7b93817ab7df7c4cedbb4b5e5d63b33754fbb6872d14b32acff7b755eaef4e15'
@{status='DOCX_FILE_GUARD_REGRESSIONS';passed=$script:passed;failed=$script:failed;fixture=$fixture;psVersion=$PSVersionTable.PSVersion.ToString();psEdition=$PSVersionTable.PSEdition;nativeActionsExecuted=$false}|ConvertTo-Json -Compress
if($script:failed){throw 'DOCX_FILE_GUARD_REGRESSION_FAILED'}
