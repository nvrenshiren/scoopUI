#Requires -Version 7.2
. "$PSScriptRoot/Common.ps1"
$keys = Read-SigningKeys
$testDir = [IO.Directory]::CreateTempSubdirectory('signing-check-').FullName
function Assert-Rejected([scriptblock]$Check, [string]$Reason) {
    try { & $Check } catch { return }
    throw "Negative control accepted: $Reason"
}
try {
    $file = Join-Path $testDir 'probe.txt'
    $key = "$Root/$($Project.pub)"
    [IO.File]::WriteAllText($file,"Key check for $($Project.repo) only. No release.")
    New-Detached $file '0.0.0' $keys
    $keys.Clear()
    Assert-Rejected { Assert-Detached $file '0.0.1' } 'version mismatch'
    Assert-Rejected { Assert-Comment 'file:probe.txt' '0.0.0' 'probe.txt' } 'missing version'
    Assert-Rejected { Assert-Comment "file:probe.txt`tversion:0.0.0`tversion:0.0.0" '0.0.0' 'probe.txt' } 'duplicate version'
    Assert-Rejected { Assert-Comment "file:other.txt`tversion:0.0.0" '0.0.0' 'probe.txt' } 'renamed file'
    $decoded = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([IO.File]::ReadAllText($key)))
    $lines = $decoded.TrimEnd().Split("`n")
    $wrong = [Convert]::FromBase64String($lines[-1])
    $wrong[-1] = $wrong[-1] -bxor 1
    $lines[-1] = [Convert]::ToBase64String($wrong)
    [IO.File]::WriteAllText("$file.pub",[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($lines -join "`n"))))
    Assert-Rejected { Assert-Detached $file '0.0.0' "$file.pub" } 'wrong public key'
    $original = [IO.File]::ReadAllText("$file.sig")
    $sig = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($original))
    $edited = $sig.Replace('version:0.0.0','version:0.0.1')
    if ($sig -ceq $edited) { throw 'No trusted version field found' }
    [IO.File]::WriteAllText("$file.sig",[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($edited)))
    Assert-Rejected { Assert-Detached $file '0.0.1' } 'modified trusted comment'
    [IO.File]::WriteAllText("$file.sig",$original)
    $valid = [IO.File]::ReadAllBytes($file)
    [IO.File]::AppendAllText($file,'changed')
    Assert-Rejected { Assert-Detached $file '0.0.0' } 'modified file'
    # End with a positive control. Actions propagates the last native exit code.
    [IO.File]::WriteAllBytes($file,$valid)
    Assert-Detached $file '0.0.0'
    Write-Host 'Key pair and rejection checks passed'
} finally {
    $keys.Clear()
    foreach ($name in 'probe.txt','probe.txt.pub','probe.txt.sig') {
        [IO.File]::Delete((Join-Path $testDir $name))
    }
    [IO.Directory]::Delete($testDir, $false)
}
