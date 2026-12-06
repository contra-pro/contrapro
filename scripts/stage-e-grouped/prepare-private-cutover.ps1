[CmdletBinding()]
param([switch]$PrivateTerminal, [switch]$InspectOnly)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'PowerShell 7 est requis.'
}
if (!$PrivateTerminal -and !$InspectOnly) { throw 'Utilisez un terminal PowerShell 7 privé.' }

$repository = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$profile = Get-Content -Raw -LiteralPath (Join-Path $repository 'docs/stage-e-resource-activation-profile.json') | ConvertFrom-Json
$binding = Get-Content -Raw -LiteralPath (Join-Path $repository 'scripts/stage-e-provision-v2/bindings.json') | ConvertFrom-Json
$node = $binding.nodeFile
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $node).Hash -ine $binding.nodeSha256) { throw 'Empreinte Node inattendue.' }

$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. (Join-Path $repository 'scripts/same-project-upgrade-v2/filesystem.ps1')

function Assert-PrivateCutoverFile([string]$Path) {
    $item = Get-Item -Force -LiteralPath $Path
    if ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Fichier privé redirigé ou non ordinaire.'
    }
    $acl = Get-Acl -LiteralPath $Path
    $rules = @($acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))
    if ($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $sid.Value -or $rules.Count -ne 2) {
        throw 'Droits du fichier privé inattendus.'
    }
    foreach ($rule in $rules) {
        if ($rule.IdentityReference.Value -notin @($sid.Value, $system.Value) -or
            $rule.AccessControlType -ne 'Allow' -or $rule.FileSystemRights -ne 'FullControl') {
            throw 'Droits du fichier privé inattendus.'
        }
    }
}

$prepared = [IO.Path]::GetFullPath($profile.runtimeProfile)
$directory = Split-Path -Parent $prepared
$privateRoot = Join-Path $env:LOCALAPPDATA 'ContratPro-E-runtime'
if ((Split-Path -Parent $directory) -ine $privateRoot -or
    (Split-Path -Leaf $directory) -cnotmatch '^prepared-[a-f0-9]{32}$' -or
    (Split-Path -Leaf $prepared) -cne 'runtime-prepared.json') {
    throw 'Référence de préparation inattendue.'
}
Assert-NoLinks $directory
Assert-PrivateAcl $directory
Assert-PrivateCutoverFile $prepared
$receipt = Get-Content -Raw -LiteralPath $prepared | ConvertFrom-Json
$runtimeFile = [IO.Path]::GetFullPath($receipt.runtimeFile)
$source = Split-Path -Parent $runtimeFile
if ((Split-Path -Parent $source) -ine (Join-Path $env:LOCALAPPDATA 'ContratPro-E-current') -or
    (Split-Path -Leaf $source) -cnotmatch '^attempt-[a-f0-9]{32}$' -or
    (Split-Path -Leaf $runtimeFile) -cne 'runtime.env') {
    throw 'Référence du runtime inattendue.'
}
Assert-NoLinks $source
Assert-PrivateAcl $source
Assert-PrivateCutoverFile $runtimeFile
$target = Join-Path $directory 'smartrentsign-private.env'
if ($null -ne (Get-PrivateEntry -Path $target -AllowMissing)) { Assert-PrivateCutoverFile $target }

function Invoke-PrivateCutoverNode([string[]]$NodeArguments, [string]$PrivateJson = '') {
    $psi = [Diagnostics.ProcessStartInfo]::new()
    $psi.FileName = $node
    $psi.WorkingDirectory = $repository
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardInputEncoding = [Text.UTF8Encoding]::new($false, $true)
    foreach ($argument in $NodeArguments) { $psi.ArgumentList.Add($argument) }
    $child = [Diagnostics.Process]::Start($psi)
    try {
        $stdout = $child.StandardOutput.ReadToEndAsync()
        $stderr = $child.StandardError.ReadToEndAsync()
        if ($PrivateJson.Length -gt 0) { $child.StandardInput.Write($PrivateJson) }
        $child.StandardInput.Close()
        if (!$child.WaitForExit(30000)) { throw 'Le contrôle local a dépassé son délai.' }
        $result = $stdout.GetAwaiter().GetResult().Trim()
        $diagnostic = $stderr.GetAwaiter().GetResult().Trim()
        if ($child.ExitCode -ne 0 -or $diagnostic) {
            if ($diagnostic -cmatch '\A(?:PRIVATE|CUTOVER)_[A-Z_]+(?: (?:CONTRATPRO|NEXT_PUBLIC)_[A-Z_]+)?\z') {
                throw $diagnostic
            }
            throw 'Contrôle local interrompu. Aucun diagnostic brut affiché.'
        }
        return $result
    } finally {
        if (!$child.HasExited) { $child.Kill(); $null = $child.WaitForExit(5000) }
        $child.Dispose()
    }
}

$helper = Join-Path $PSScriptRoot 'prepare-private-cutover.mjs'
$inspectJson = Invoke-PrivateCutoverNode -NodeArguments @($helper, 'Inspect')
try { $inspect = $inspectJson | ConvertFrom-Json } catch { throw 'État local inattendu.' }
if ($inspect.status -cne 'PRIVATE_INPUTS_INSPECTED' -or !$inspect.runtimeHashVerified) { throw 'État local inattendu.' }

$labels = @{
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'Clé PUBLIQUE Supabase existante'
    CONTRATPRO_AUTH_FLOW_SECRET = 'Secret Auth Flow ContratPro existant'
    CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY = 'Clé serveur Supabase déjà utilisée par Platform Admin'
    CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY = 'Clé serveur Supabase existante autorisée pour le Storage invité'
    CONTRATPRO_RESEND_API_KEY = 'Clé Resend SmartRentSign existante'
    CONTRATPRO_RESEND_WEBHOOK_SECRETS = 'Signing Secret Resend du webhook SmartRentSign'
    CONTRATPRO_GOOGLE_CLIENT_ID = 'Client ID OAuth Web Google Sheets existant'
    CONTRATPRO_GOOGLE_CLIENT_SECRET = 'Secret OAuth Web Google Sheets existant'
}
foreach ($field in $inspect.missing) {
    if (!$labels.ContainsKey([string]$field)) { throw 'Champ de saisie inattendu.' }
}
if ($InspectOnly) {
    [pscustomobject]@{
        runtimeHashVerified = $true
        privateFilePresent = $inspect.privateFilePresent
        missing = @($inspect.missing)
    } | ConvertTo-Json -Compress
    return
}
if (@(Get-ChildItem Env: | Where-Object Name -Match '^(CONTRATPRO_|NEXT_PUBLIC_SUPABASE_|NODE_ENV$|NEXT_TELEMETRY_DISABLED$|A6_ISOLATED_REVIEW$)').Count -gt 0) {
    throw 'Variables de runtime héritées. Ouvrez un terminal privé distinct et relancez cette procédure.'
}

if (!$inspect.privateFilePresent) {
    $values = @{}
    $json = $null
    try {
        foreach ($field in $inspect.missing) {
            $secured = Read-Host ($labels[[string]$field]) -AsSecureString
            $pointer = [IntPtr]::Zero
            try {
                if ($secured.Length -lt 1 -or $secured.Length -gt 8192) { throw "Longueur refusée pour $field." }
                $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secured)
                $values[[string]$field] = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
            } finally {
                if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
                $secured.Dispose()
            }
        }
        $json = $values | ConvertTo-Json -Compress
        if ((Invoke-PrivateCutoverNode -NodeArguments @($helper, 'Prepare') -PrivateJson $json) -cne 'SMARTRENTSIGN_PRIVATE_FILE_PREPARED') {
            throw 'Résultat de préparation inattendu.'
        }
    } finally {
        $values.Clear()
        $json = $null
    }
}

Assert-PrivateCutoverFile $target
$start = Join-Path $PSScriptRoot 'cloudflare-start.mjs'
$result = Invoke-PrivateCutoverNode -NodeArguments @("--env-file=$runtimeFile", "--env-file=$target", $start, 'Check')
if ($result -cne 'SMARTRENTSIGN_CUTOVER_ENV_PRESENT_NO_START') { throw 'Résultat de Check inattendu.' }
Write-Output $result
