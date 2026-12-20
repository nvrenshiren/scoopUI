#Requires -Version 7.2
param(
    [Parameter(Mandatory)][string]$Version,
    [Parameter(Mandatory)][ValidatePattern('^[0-9a-f]{40}$')][string]$Commit,
    [Parameter(Mandatory)][string]$Directory
)
. "$PSScriptRoot/Common.ps1"
Assert-Version $Version
$repo = $Project.repo
$tag = "v$Version"
$pre = $Version.Contains('-')
$expectedRef = if ($Project.preview -and !$pre) { "refs/tags/$tag" } else { "refs/heads/$($Project.branch)" }
if ($env:GITHUB_REPOSITORY -cne $repo -or $env:GITHUB_REF -cne $expectedRef -or
    $env:GITHUB_EVENT_NAME -notin 'push','workflow_dispatch') { throw 'Release origin rejected' }

function Invoke-Api([string]$Endpoint, [switch]$AllowMissing) {
    $data = (& gh api --include "repos/$repo/$Endpoint" 2>$null) -join "`n"
    $rc = $LASTEXITCODE
    if ($AllowMissing -and $data -match '^HTTP/\S+ 404\b') { return $null }
    if ($rc -or $data -notmatch '^HTTP/\S+ 200\b') { throw "GitHub request failed: $Endpoint" }
    $parts = $data -split "\r?\n\r?\n",2
    $parts[1] | ConvertFrom-Json
}
function Assert-Tag {
    $obj = (Invoke-Api "git/ref/tags/$tag").object
    for ($i=0; $obj.type -eq 'tag' -and $i -lt 8; $i++) { $obj = (Invoke-Api "git/tags/$($obj.sha)").object }
    if ($obj.type -ne 'commit' -or $obj.sha -cne $Commit) { throw 'Tag points to a different source' }
}
function Assert-Published {
    Assert-Tag
    $record = Invoke-Api "releases/tags/$tag"
    if ($record.draft -or $record.prerelease -ne $pre -or $record.tag_name -cne $tag) { throw 'Unexpected release state' }
    $names = @((Get-ChildItem -LiteralPath $Directory -File).Name)
    if ($record.assets.Count -ne $names.Count) { throw 'Release asset count mismatch' }
    foreach ($a in $record.assets) {
        if ($a.name -cnotin $names -or $a.state -ne 'uploaded' -or $a.digest -cne "sha256:$(Get-Digest "$Directory/$($a.name)")") {
            throw 'Published assets changed or incomplete'
        }
    }
    $download = [IO.Directory]::CreateTempSubdirectory('download-check-').FullName
    gh release download $tag --repo $repo --dir $download
    if ($LASTEXITCODE) { throw 'Release download failed' }
    & "$PSScriptRoot/Payload.ps1" -Stage Verify -Directory $download -Version $Version -Commit $Commit
    foreach ($name in $names) {
        if ((Get-Digest "$download/$name") -cne (Get-Digest "$Directory/$name")) { throw 'Downloaded bytes differ' }
    }
    $record.html_url >> $env:GITHUB_STEP_SUMMARY
}

& "$PSScriptRoot/Payload.ps1" -Stage Verify -Directory $Directory -Version $Version -Commit $Commit
$ref = Invoke-Api "git/ref/tags/$tag" -AllowMissing
if (!$ref) {
    if ($expectedRef.StartsWith('refs/tags/')) { throw 'Stable tag missing' }
    gh api -X POST "repos/$repo/git/refs" -f "ref=refs/tags/$tag" -f "sha=$Commit" --silent
    if ($LASTEXITCODE) { throw 'Cannot create tag safely' }
}
Assert-Tag
if (Invoke-Api "releases/tags/$tag" -AllowMissing) {
    Assert-Published
    return
}

$channel = if ($pre) { 'Windows x64 预发行版，仅供测试。' } else { 'Windows x64 正式版。' }
$notes = @(
    "$($Project.name) $tag $channel"
    "源码提交 $Commit"
    '已检查 Windows 发布者签名、时间戳及绑定版本的 Tauri 分离签名。请核对 SHA256SUMS.txt 和同名 .sig 文件。'
    "[Code signing policy](https://github.com/$repo/blob/$Commit/docs/code-signing.md)"
)
if ($Project.preview) {
    $notes += '需要 WebView2，frpc 单独安装。本地配置和凭据以明文保存。已检查全新安装，未验证旧版升级。'
}
if ($env:WINDOWS_PUBLISHER_DN -match '(^|, )CN=SignPath Foundation(,|$)') {
    $notes += 'Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).'
}
$files = @((Get-ChildItem -LiteralPath $Directory -File).FullName)
$opts = if ($pre) { @('--prerelease','--latest=false') } else { @('--latest') }
gh release create $tag --repo $repo --verify-tag --target $Commit --title "$($Project.name) $tag" --notes ($notes -join "`n`n") @opts @files
if ($LASTEXITCODE) { throw 'Publishing failed. Inspect the original tag and draft before retrying.' }
Assert-Published
