[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$BindingPath,
    [Parameter(Mandatory)][string]$ExpectedBindingSha256,
    [string]$OutputDirectory
)
$ErrorActionPreference = 'Stop'
$srsStage = 'INPUT'

function Stop-Srs([string]$Code) { throw [InvalidOperationException]::new($Code) }
function Get-SrsSha([byte[]]$Bytes) {
    $srsHasher = [Security.Cryptography.SHA256]::Create()
    try { [BitConverter]::ToString($srsHasher.ComputeHash($Bytes)).Replace('-', '') }
    finally { $srsHasher.Dispose() }
}
function Assert-SrsOutsideRepo([string]$Path) {
    $srsFull = [IO.Path]::GetFullPath($Path)
    if ($srsFull.Equals($srsRoot, [StringComparison]::OrdinalIgnoreCase) -or
        $srsFull.StartsWith($srsRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        Stop-Srs 'A04_PRIVATE_PATH_MUST_BE_OUTSIDE_REPOSITORY'
    }
    $srsFull
}
function Assert-SrsNoLinks([string]$Path) {
    $srsItem = Get-Item -Force -LiteralPath $Path
    while ($null -ne $srsItem) {
        if ($srsItem.Attributes -band [IO.FileAttributes]::ReparsePoint) { Stop-Srs 'A04_PRIVATE_PATH_REDIRECTED' }
        $srsItem = if ($srsItem -is [IO.FileInfo]) { $srsItem.Directory } else { $srsItem.Parent }
    }
}
function Assert-SrsPrivateAccess([string]$Path, [Security.Principal.SecurityIdentifier]$Sid) {
    $srsObservedAcl = Get-Acl -LiteralPath $Path
    if (!$srsObservedAcl.AreAccessRulesProtected -or
        $srsObservedAcl.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $Sid.Value) {
        Stop-Srs 'A04_PRIVATE_OUTPUT_ACL_INVALID'
    }
    foreach ($srsRule in $srsObservedAcl.Access) {
        if ($srsRule.AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow -and
            $srsRule.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -cne $Sid.Value) {
            Stop-Srs 'A04_PRIVATE_OUTPUT_ACL_INVALID'
        }
    }
}

try {
    if ($PSVersionTable.PSVersion.Major -lt 7) { Stop-Srs 'A04_POWERSHELL_7_REQUIRED' }
    $srsRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path.TrimEnd([IO.Path]::DirectorySeparatorChar)
    if ($ExpectedBindingSha256 -notmatch '\A[0-9a-fA-F]{64}\z') { Stop-Srs 'A04_BINDING_EXPECTED_SHA256_INVALID' }
    $srsInput = Assert-SrsOutsideRepo $BindingPath
    Assert-SrsNoLinks $srsInput
    $srsInputItem = Get-Item -Force -LiteralPath $srsInput
    if ($srsInputItem.PSIsContainer -or $srsInputItem.Length -lt 1 -or $srsInputItem.Length -gt 4096) {
        Stop-Srs 'A04_BINDING_FILE_INVALID'
    }
    $srsBytes = [IO.File]::ReadAllBytes($srsInput)
    if ((Get-SrsSha $srsBytes) -ine $ExpectedBindingSha256) { Stop-Srs 'A04_BINDING_FILE_SHA256_MISMATCH' }
    $srsText = [Text.UTF8Encoding]::new($false, $true).GetString($srsBytes)
    $srsDocument = $null
    try {
        $srsDocument = [System.Text.Json.JsonDocument]::Parse($srsText)
        $srsJson = $srsDocument.RootElement
        if ($srsJson.ValueKind -ne [System.Text.Json.JsonValueKind]::Object) { Stop-Srs 'A04_BINDING_FILE_INVALID' }
        $srsProperties = @($srsJson.EnumerateObject())
        if ($srsProperties.Count -ne 2) { Stop-Srs 'A04_BINDING_FILE_INVALID' }
        $srsNames = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
        foreach ($srsProperty in $srsProperties) {
            if (($srsProperty.Name -cne 'id' -and $srsProperty.Name -cne 'requestId') -or
                !$srsNames.Add($srsProperty.Name) -or $srsProperty.Value.ValueKind -ne [System.Text.Json.JsonValueKind]::String) {
                Stop-Srs 'A04_BINDING_FILE_INVALID'
            }
        }
        $srsId = $srsJson.GetProperty('id').GetString()
        $srsKey = $srsJson.GetProperty('requestId').GetString()
        $srsUuid = '\A[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\z'
        if ($srsId -notmatch $srsUuid -or $srsKey -notmatch $srsUuid) { Stop-Srs 'A04_BINDING_UUID_INVALID' }
    } catch {
        if ($_.Exception.Message -match '^A04_[A-Z0-9_]+$') { throw }
        Stop-Srs 'A04_BINDING_FILE_INVALID'
    } finally { if ($null -ne $srsDocument) { $srsDocument.Dispose() } }

    $srsTemplate = Join-Path $srsRoot 'supabase\verification\stage-e-vehicle-a04-case-postcheck.readonly.sql'
    $srsStage = 'TEMPLATE'
    Assert-SrsNoLinks $srsTemplate
    $srsTemplateBytes = [IO.File]::ReadAllBytes($srsTemplate)
    if ((Get-SrsSha $srsTemplateBytes) -cne '9710B03E1D83A1CDEDB39CC8E78DC2B87FD0AA7C9A87C5D2436C1A8AC798ED30') {
        Stop-Srs 'A04_SQL_TEMPLATE_SHA256_MISMATCH'
    }
    $srsSql = [Text.UTF8Encoding]::new($false, $true).GetString($srsTemplateBytes)
    if ([regex]::Matches($srsSql, '__A04_ID__').Count -ne 1 -or [regex]::Matches($srsSql, '__A04_KEY__').Count -ne 1) {
        Stop-Srs 'A04_SQL_TEMPLATE_PLACEHOLDERS_INVALID'
    }
    $srsSql = $srsSql.Replace('__A04_ID__', $srsId).Replace('__A04_KEY__', $srsKey)
    $srsOutputBytes = [Text.UTF8Encoding]::new($false).GetBytes($srsSql)

    if (!$OutputDirectory) { $OutputDirectory = Join-Path $env:LOCALAPPDATA 'SmartRentSign-A04-private' }
    $srsOutputDirectory = Assert-SrsOutsideRepo $OutputDirectory
    if ([IO.Path]::GetFileName($srsOutputDirectory) -notmatch '^SmartRentSign-A04-private(?:-[A-Za-z0-9_-]+)?$') {
        Stop-Srs 'A04_DEDICATED_PRIVATE_OUTPUT_REQUIRED'
    }
    $srsStage = 'PRIVATE_DIRECTORY'
    $srsNewDirectory = $false
    if (!(Test-Path -LiteralPath $srsOutputDirectory)) {
        $srsParent = [IO.Path]::GetDirectoryName($srsOutputDirectory)
        Assert-SrsNoLinks $srsParent
        $null = New-Item -ItemType Directory -Path $srsOutputDirectory
        $srsNewDirectory = $true
    }
    Assert-SrsNoLinks $srsOutputDirectory
    if (!(Get-Item -Force -LiteralPath $srsOutputDirectory).PSIsContainer) { Stop-Srs 'A04_PRIVATE_OUTPUT_INVALID' }
    # Dedicated local output directory: disable inherited access and grant only the current user.
    $srsSid = [Security.Principal.WindowsIdentity]::GetCurrent().User
    if ($srsNewDirectory) {
        $srsAcl = [Security.AccessControl.DirectorySecurity]::new()
        $srsAcl.SetOwner($srsSid)
        $srsAcl.SetAccessRuleProtection($true, $false)
        $srsAcl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($srsSid,
            [Security.AccessControl.FileSystemRights]::FullControl,
            [Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit',
            [Security.AccessControl.PropagationFlags]::None, [Security.AccessControl.AccessControlType]::Allow))
        Set-Acl -LiteralPath $srsOutputDirectory -AclObject $srsAcl
    }
    Assert-SrsPrivateAccess $srsOutputDirectory $srsSid
    $srsOutput = Join-Path $srsOutputDirectory 'a04-postcheck.private.sql'
    $srsStage = 'EXISTING_OUTPUT'
    $srsNewFile = $false
    if (Test-Path -LiteralPath $srsOutput) {
        Assert-SrsNoLinks $srsOutput
        Assert-SrsPrivateAccess $srsOutput $srsSid
        if ((Get-SrsSha ([IO.File]::ReadAllBytes($srsOutput))) -cne (Get-SrsSha $srsOutputBytes)) {
            Stop-Srs 'A04_PRIVATE_OUTPUT_ALREADY_EXISTS_DIFFERENT'
        }
    } else {
        $srsStream = [IO.File]::Open($srsOutput, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        try { $srsStream.Write($srsOutputBytes, 0, $srsOutputBytes.Length) }
        finally { $srsStream.Dispose() }
        $srsNewFile = $true
    }
    $srsStage = 'FILE_ACL'
    if ($srsNewFile) {
        $srsFileAcl = [Security.AccessControl.FileSecurity]::new()
        $srsFileAcl.SetOwner($srsSid)
        $srsFileAcl.SetAccessRuleProtection($true, $false)
        $srsFileAcl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($srsSid,
            [Security.AccessControl.FileSystemRights]::FullControl, [Security.AccessControl.AccessControlType]::Allow))
        Set-Acl -LiteralPath $srsOutput -AclObject $srsFileAcl
    }
    $srsStage = 'ACL_READBACK'
    foreach ($srsPrivatePath in @($srsOutputDirectory, $srsOutput)) {
        Assert-SrsPrivateAccess $srsPrivatePath $srsSid
    }
    $srsStage = 'SQL_READBACK'
    if ((Get-SrsSha ([IO.File]::ReadAllBytes($srsOutput))) -cne (Get-SrsSha $srsOutputBytes)) {
        Stop-Srs 'A04_PRIVATE_OUTPUT_READBACK_MISMATCH'
    }
    [pscustomobject]@{ status = 'A04_PRIVATE_POSTCHECK_READY'; bindingSha256Verified = $true;
        sqlTemplateSha256Verified = $true; privateOutputProtected = $true;
        outputPath = $srsOutput; sqlSha256 = (Get-SrsSha $srsOutputBytes) }
} catch {
    $srsSafeCode = if ($_.Exception.Message -match '^A04_[A-Z0-9_]+$') { $_.Exception.Message } else { "A04_PRIVATE_POSTCHECK_FAILED_${srsStage}_LINE_$($_.InvocationInfo.ScriptLineNumber)" }
    throw [InvalidOperationException]::new($srsSafeCode)
}
