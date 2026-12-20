#Requires -Version 7.2
function Expand-Program([string]$Package, [string]$To) {
    if (Test-Path -LiteralPath $To) { throw 'Expected a fresh extraction directory' }
    $seven = Join-Path $env:ProgramFiles '7-Zip/7z.exe'
    if (!(Test-Path -LiteralPath $seven)) {
        $seven = (Get-Command 7z.exe -CommandType Application | Select-Object -First 1).Source
    }
    & $seven e "-o$To" -y $Package $Project.app | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Extraction failed' }
    Get-DirectoryFiles $To @($Project.app)
    Join-Path $To $Project.app
}

function Assert-Embedded([string]$Package, [string]$App, [string]$Version) {
    $dir = Join-Path ([IO.Path]::GetTempPath()) "embedded-$([guid]::NewGuid())"
    $extracted = Expand-Program $Package $dir
    Assert-PE $extracted $Version
    if ((Get-Digest $extracted) -cne (Get-Digest $App)) { throw 'Embedded program differs from signed input' }
}

# Bundle only the app returned by SignPath. No frontend or Cargo rebuild here.
function New-Installer([string]$App, [string]$Version, [string]$Output) {
    Assert-PE $App $Version
    $config = Get-Content -Raw -LiteralPath "$Root/crates/desktop/tauri.conf.json" | ConvertFrom-Json
    if ($config.build.PSObject.Properties['beforeBundleCommand']) { throw 'Unexpected bundle hook' }
    $target = Join-Path $Root 'target/release'
    if (Test-Path -LiteralPath $target) { throw 'Repackaging requires a clean signing runner' }
    $null = [IO.Directory]::CreateDirectory($target)
    $exe = Join-Path $target $Project.app
    [IO.File]::Copy($App,$exe)
    $override = @{version=$Version} | ConvertTo-Json -Compress
    Push-Location -LiteralPath $Root
    try {
        node $Cli bundle --ci --bundles nsis --no-sign --no-binary-patching --config $override
        if ($LASTEXITCODE -ne 0) { throw 'Tauri bundle failed' }
    } finally { Pop-Location }
    if ((Get-Digest $exe) -cne (Get-Digest $App)) { throw 'Tauri modified the signed application' }
    $installer = "$target/bundle/nsis/$($Project.name)_${Version}_x64-setup.exe"
    Assert-PE $installer $Version -Unsigned
    Assert-Embedded $installer $App $Version
    $null = [IO.Directory]::CreateDirectory($Output)
    [IO.File]::Copy($installer,"$Output/setup.exe")
    Write-Host "Unsigned setup SHA-256 $(Get-Digest "$Output/setup.exe")"
}
