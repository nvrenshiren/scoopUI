#Requires -Version 7.2
param(
    [Parameter(Mandatory)][ValidateSet('Sign','Verify')][string]$Stage,
    [Parameter(Mandatory)][string]$Version,
    [Parameter(Mandatory)][ValidatePattern('^[0-9a-f]{40}$')][string]$Commit,
    [Parameter(Mandatory)][string]$Directory
)
. "$PSScriptRoot/Common.ps1"
$keys = Read-SigningKeys
Assert-Version $Version
if ((git -C $Root rev-parse HEAD) -cne $Commit -or $LASTEXITCODE) { throw 'Untrusted source revision' }
$baseVersion = if ($Project.setup) {
    (Get-Content "$Root/frontend/package.json" -Raw | ConvertFrom-Json).version
} else {
    (Get-Content "$Root/crates/desktop/tauri.conf.json" -Raw | ConvertFrom-Json).version
}
if ($Version.Split('-')[0] -cne $baseVersion) { throw 'Source version mismatch' }
if ($Project.setup) { . "$PSScriptRoot/NSIS.ps1" }
$files = @($Project.bin -f $Version)
if ($Project.setup) { $files += ($Project.setup -f $Version) }
if ($Project.zip) { $files += ($Project.zip -f $Version) }
$app = Join-Path $Directory $files[0]
if ($Stage -eq 'Sign') {
    if (Test-Path -LiteralPath $Directory) { throw 'Expected a fresh output directory' }
    $work = Split-Path -Parent $Directory
    Get-DirectoryFiles "$work/signed-app" @($Project.app)
    $null = [IO.Directory]::CreateDirectory($Directory)
    [IO.File]::Copy("$work/signed-app/$($Project.app)",$app)
    if ($Project.setup) {
        Get-DirectoryFiles "$work/signed-installer" @('setup.exe')
        [IO.File]::Copy("$work/signed-installer/setup.exe","$Directory/$($files[1])")
    }
    if ($Project.zip) {
        Compress-Archive -LiteralPath "$work/signed-app/$($Project.app)" -DestinationPath "$Directory/$($files[2])"
    }
}

Assert-PE $app $Version
if ($Project.setup) {
    $setup = Join-Path $Directory $files[1]
    Assert-PE $setup $Version
    Assert-Embedded $setup $app $Version
}
if ($Project.zip) {
    $path = Join-Path $Directory $files[2]
    $archive = [IO.Compression.ZipFile]::OpenRead($path)
    try {
        if ($archive.Entries.Count -ne 1 -or $archive.Entries[0].FullName -cne $Project.app) {
            throw 'Unexpected portable ZIP contents'
        }
    } finally { $archive.Dispose() }
    Assert-Embedded $path $app $Version
}

# Preserve the published manifest contract and recompute it from signed binaries.
if ($Project.preview) {
    $pre = $Version.Contains('-')
    $assets = foreach ($name in $files) {
        $file = Get-Item -LiteralPath "$Directory/$name"
        [ordered]@{ filename=$name; size=$file.Length; sha256=(Get-Digest $file.FullName) }
    }
    $metadata = [ordered]@{
        schemaVersion=1; version=$Version; tag="v$Version"; channel=$(if ($pre) {'dev'} else {'stable'})
        publish=$true; prerelease=$pre; sourceSha=$Commit; platform='windows'; architecture='x64'
        signed=$true; webView2Required=$true; includesFrpc=$false
        credentialStorage='plaintext-in-application-data-directory'; assets=@($assets)
    } | ConvertTo-Json -Compress -Depth 5
    $path = Join-Path $Directory 'release.json'
    if ($Stage -eq 'Sign') { [IO.File]::WriteAllText($path,$metadata) }
    if ([IO.File]::ReadAllText($path) -cne $metadata) { throw 'Signed metadata mismatch' }
    $files += 'release.json'
}

$expected = @('SHA256SUMS.txt')
$checks = foreach ($name in $files) {
    $file = Join-Path $Directory $name
    if ($Stage -eq 'Sign') { New-Detached $file $Version $keys }
    else { Assert-Detached $file $Version }
    $expected += @($name,"$name.sig")
    "$(Get-Digest $file)  $name"
    "$(Get-Digest "$file.sig")  $name.sig"
}
$keys.Clear()
$manifest = Join-Path $Directory 'SHA256SUMS.txt'
$canonical = ($checks -join "`n") + "`n"
if ($Stage -eq 'Sign') { [IO.File]::WriteAllText($manifest,$canonical) }
Get-DirectoryFiles $Directory $expected
if ([IO.File]::ReadAllText($manifest) -cne $canonical) { throw 'Unexpected SHA-256 manifest' }
Write-Host "Release payload verified: $Version $Commit"
