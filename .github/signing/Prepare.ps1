#Requires -Version 7.2
param(
    [Parameter(Mandatory)][ValidateSet('Prepare','Repack')][string]$Stage,
    [Parameter(Mandatory)][string]$Version,
    [Parameter(Mandatory)][string]$Work
)
. "$PSScriptRoot/Common.ps1"
. "$PSScriptRoot/NSIS.ps1"
Assert-Version $Version
if ($Stage -eq 'Repack') {
    Get-DirectoryFiles "$Work/signed-app" @($Project.app)
    New-Installer "$Work/signed-app/$($Project.app)" $Version "$Work/installer"
    return
}

# The initial NSIS pass sets the Tauri bundle marker before Authenticode.
$raw = "$Root/target/release/$($Project.app)"
$nsis = "$Root/target/release/bundle/nsis/$($Project.name)_${Version}_x64-setup.exe"
Assert-PE $raw $Version -Unsigned
Assert-PE $nsis $Version -Unsigned
$app = Expand-Program $nsis "$Work/app"
Assert-PE $app $Version -Unsigned
$source = [IO.File]::ReadAllBytes($raw)
$embedded = [IO.File]::ReadAllBytes($app)
if ((Get-Digest $raw) -cne (Get-Digest $app)) {
    # Permit only Tauri's documented UNK -> NSS marker change, in memory.
    $text = [Text.Encoding]::Latin1.GetString($source)
    $index = $text.IndexOf('__TAURI_BUNDLE_TYPE_VAR_UNK',[StringComparison]::Ordinal)
    if ($index -lt 0) { throw 'Unexpected NSIS binary difference' }
    [Text.Encoding]::ASCII.GetBytes('__TAURI_BUNDLE_TYPE_VAR_NSS').CopyTo($source,$index)
    if (![Linq.Enumerable]::SequenceEqual[byte]($source,$embedded)) { throw 'Unexpected NSIS binary difference' }
}
Write-Host "NSIS input SHA-256 $(Get-Digest $app)"
