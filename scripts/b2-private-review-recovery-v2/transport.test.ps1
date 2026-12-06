Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$node='C:\Program Files\nodejs\node.exe'
foreach($name in @('B2_SYNTHETIC_RAW','B2_SYNTHETIC_ENCODED')){if(Test-Path -LiteralPath "Env:$name"){throw 'Synthetic variable collision; do not overwrite'}}
# Public literal fixtures only. Never read a user secret in this test.
$samples=@('SYNTHETIC-ASCII-ONLY-1234567890','SYNTHETIC-éàç-مرحبا-1234567890','  SYNTHETIC-space-and-emoji-😀-1234567890  ',([char]0xFEFF+'SYNTHETIC-BOM-12345678901234567890'),('SYNTHETIC-combining-e'+[char]0x0301+'-12345678901234567890'))
$count=0
foreach($sample in $samples){
 $secure=ConvertTo-SecureString -String $sample -AsPlainText -Force;$ptr=[IntPtr]::Zero;$utf8=$null;$plain=$null
 try{
  $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure);$plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $utf8=[Text.UTF8Encoding]::new($false,$true).GetBytes($plain);$hasher=[Security.Cryptography.SHA256]::Create();try{$expected=[Convert]::ToHexString($hasher.ComputeHash($utf8)).ToLowerInvariant()}finally{$hasher.Dispose()}
  # Exact old raw environment path remains under test: passing proves only the
  # local synthetic mechanism, not the owner's unrecorded earlier input.
  $env:B2_SYNTHETIC_RAW=$plain;& $node (Join-Path $PSScriptRoot 'transport-probe.mjs') raw $expected;if($LASTEXITCODE -ne 0){throw 'Synthetic v1 transport mismatch'}
  $env:B2_SYNTHETIC_ENCODED=[Convert]::ToBase64String($utf8);& $node (Join-Path $PSScriptRoot 'transport-probe.mjs') encoded $expected;if($LASTEXITCODE -ne 0){throw 'Synthetic v2 transport mismatch'}
  $count+=2
 }finally{
  Remove-Item Env:B2_SYNTHETIC_RAW,Env:B2_SYNTHETIC_ENCODED -ErrorAction SilentlyContinue
  if($null -ne $utf8){[Array]::Clear($utf8,0,$utf8.Length)};$plain=$null
  if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)};$secure.Dispose()
 }
}
Write-Output ([pscustomobject]@{status='SYNTHETIC_POWERSHELL_NODE_TRANSPORT_PASS';comparisons=$count;powerShellVersion=$PSVersionTable.PSVersion.ToString();ownerSecretRequested=$false;policyChanged=$false}|ConvertTo-Json -Compress)
