#Requires -Version 7.2
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path -LiteralPath "$PSScriptRoot/../..").Path
$Project = Get-Content -LiteralPath "$PSScriptRoot/project.json" -Raw | ConvertFrom-Json
$Cli = "$PSScriptRoot/node_modules/@tauri-apps/cli/tauri.js"

function Assert-Version([string]$Version) {
    if ($Version -cnotmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-dev\.[1-9]\d*)?$' -or
        (!$Project.preview -and $Version.Contains('-'))) { throw 'Invalid release version' }
}

function Get-DirectoryFiles([string]$Directory, [string[]]$Expected) {
    $files = @(Get-ChildItem -LiteralPath $Directory -Force)
    if ($files.Count -ne $Expected.Count) { throw 'Unexpected payload size' }
    foreach ($f in $files) {
        if ($f.Name -cnotin $Expected -or $f.PSIsContainer -or $f.LinkType -or !$f.Length) {
            throw "Unexpected file: $($f.Name)"
        }
    }
}

function Get-Digest([string]$File) {
    (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant()
}

function Get-Minisign {
    $cache = Join-Path ([IO.Path]::GetTempPath()) 'zhuke-minisign-2.0.1-win64'
    $exe = "$cache/minisign.exe"
    if (!(Test-Path -LiteralPath $exe)) {
        $null = [IO.Directory]::CreateDirectory($cache)
        $zip = Join-Path $cache "$([guid]::NewGuid()).zip"
        try {
            Invoke-WebRequest 'https://github.com/jedisct1/minisign/releases/download/2.0.1/minisign-2.0.1-win64.zip' -OutFile $zip -MaximumRetryCount 3
            if ((Get-Digest $zip) -cne 'c96dba875b7b8ad9c0e5f1341182ee1854f03f8b0315dfd7faa39a9770297bf9') {
                throw 'Minisign archive digest mismatch'
            }
            $archive = [IO.Compression.ZipFile]::OpenRead($zip)
            try {
                $entry = $archive.GetEntry('minisign-win64/x86_64/minisign.exe')
                [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $exe)
            } finally { $archive.Dispose() }
        } finally { [IO.File]::Delete($zip) }
    }
    if ((Get-Digest $exe) -cne '6a77aa1044fcb96f507263baeca5e895193e41608de759ef8e8f7e6d210bf438') {
        throw 'Minisign binary digest mismatch'
    }
    $exe
}

function Assert-Comment([string]$Comment, [string]$Version, [string]$Name) {
    Assert-Version $Version
    $fields = $Comment.Split("`t")
    foreach ($binding in @{version=$Version; file=$Name}.GetEnumerator()) {
        $values = @($fields | Where-Object { $_.StartsWith("$($binding.Key):",[StringComparison]::Ordinal) })
        if ($values.Count -ne 1 -or $values[0] -cne "$($binding.Key):$($binding.Value)") {
            throw "Invalid signed $($binding.Key)"
        }
    }
}

function Assert-Detached([string]$File, [string]$Version, [string]$Key = "$Root/$($Project.pub)") {
    $mini = Get-Minisign
    $keyFile = [IO.Path]::GetTempFileName()
    $sigFile = [IO.Path]::GetTempFileName()
    try {
        foreach ($pair in @(@($Key,$keyFile), @("$File.sig",$sigFile))) {
            $bytes = [Convert]::FromBase64String([IO.File]::ReadAllText($pair[0]))
            [IO.File]::WriteAllBytes($pair[1], $bytes)
        }
        $comment = & $mini -V -Q -m $File -p $keyFile -x $sigFile 2>$null
        if ($LASTEXITCODE -ne 0 -or $comment -isnot [string]) { throw 'Minisign verification failed' }
        Assert-Comment $comment $Version ([IO.Path]::GetFileName($File))
    } finally {
        [IO.File]::Delete($sigFile)
        [IO.File]::Delete($keyFile)
    }
}

# No build hooks, global npm tools or credential arguments in the signing process.
function New-Detached([string]$File, [string]$Version, [hashtable]$Keys) {
    Assert-Version $Version
    if (Test-Path -LiteralPath "$File.sig") { throw 'Refusing to replace a signature' }
    $before = Get-Digest $File
    $psi = [Diagnostics.ProcessStartInfo]::new((Get-Command node.exe -CommandType Application | Select-Object -First 1).Source)
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    foreach ($arg in @($Cli,'signer','sign','--app-version',$Version,$File)) { $psi.ArgumentList.Add($arg) }
    foreach ($n in 'TAURI_SIGNING_PRIVATE_KEY_PATH','NODE_OPTIONS','NODE_PATH','RUST_LOG','RUST_BACKTRACE') {
        $null = $psi.Environment.Remove($n)
    }
    foreach ($n in 'TAURI_SIGNING_PRIVATE_KEY','TAURI_SIGNING_PRIVATE_KEY_PASSWORD') {
        if ([string]::IsNullOrWhiteSpace($Keys[$n])) { throw "Missing $n" }
        $psi.Environment[$n] = $Keys[$n]
    }
    $p = [Diagnostics.Process]::Start($psi)
    try {
        $p.BeginOutputReadLine()
        $p.BeginErrorReadLine()
        if (!$p.WaitForExit(90000)) { $p.Kill(); throw 'Tauri signing timed out' }
        if ($p.ExitCode -ne 0) { throw 'Tauri signing failed' }
    } finally { $p.Dispose(); $psi.Environment.Clear() }
    Assert-Detached $File $Version
    if ((Get-Digest $File) -cne $before) { throw 'File changed during signing' }
}

function Read-SigningKeys {
    $keys = @{}
    foreach ($n in 'TAURI_SIGNING_PRIVATE_KEY','TAURI_SIGNING_PRIVATE_KEY_PASSWORD') {
        $keys[$n] = [Environment]::GetEnvironmentVariable($n)
        [Environment]::SetEnvironmentVariable($n, $null)
    }
    $keys
}

function Assert-PE([string]$File, [string]$Version, [switch]$Unsigned) {
    Assert-Version $Version
    $item = Get-Item -LiteralPath $File
    $info = $item.VersionInfo
    if ($info.ProductName -cne $Project.name -or $info.ProductVersion -cne $Version -or $info.FileVersion -cne $Version) {
        throw "Unexpected PE identity: $($item.Name)"
    }
    $sig = Get-AuthenticodeSignature -LiteralPath $File
    if ($Unsigned) {
        if ($sig.Status -ne 'NotSigned') { throw 'Expected unsigned build input' }
        return
    }
    $subject = $env:WINDOWS_PUBLISHER_DN
    if ([string]::IsNullOrWhiteSpace($subject)) { throw 'Missing approved publisher DN' }
    $tool = Get-ChildItem -Path "${env:ProgramFiles(x86)}/Windows Kits/10/bin/*/x64/signtool.exe" |
        Sort-Object { [version]$_.Directory.Parent.Name } -Descending | Select-Object -First 1
    if (!$tool) { throw 'Windows SDK SignTool required' }
    & $tool.FullName verify /pa /all /v /tw $File
    if ($LASTEXITCODE -ne 0 -or $sig.Status -ne 'Valid' -or $sig.SignatureType -ne 'Authenticode' -or
        !$sig.TimeStamperCertificate -or $sig.SignerCertificate.Subject -cne $subject) {
        throw "Publisher, signature or timestamp rejected: $($item.Name)"
    }
    Write-Host "Verified $($item.Name) $Version $subject $(Get-Digest $File)"
}
