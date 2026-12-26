# Windows PowerShell fixture. Never contacts a host or starts a real service.
$ErrorActionPreference = 'Stop'
$source = Get-Content -Raw -LiteralPath "$PSScriptRoot/../src/enroll/machine.ps1"
[void][ScriptBlock]::Create($source)
$source = $source.Replace("'.exe')", "'.ps1')")
$env:PROCESSOR_ARCHITECTURE = 'AMD64'
$env:PROCESSOR_ARCHITEW6432 = ''
function Start-Sleep {
    param($Seconds)
    $fixture.polls++
    if ($fixture.polls -gt 4) { throw "Unexpected poll. Installed=$($fixture.installed), verified=$($fixture.verified)" }
}
function Get-Service {
    if ($fixture.installed) { return @{Status='Running'} }
}
function Invoke-WebRequest {
    param([switch]$UseBasicParsing,$Uri,$OutFile,$TimeoutSec)
    Set-Content -LiteralPath $OutFile -Value @'
$config = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($input | Out-String).Trim())) | ConvertFrom-Json
if ($args[0] -ne 'install' -or $config.code -notmatch '^ovi_b{43}$' -or $config.docker) { throw 'Bad installation input' }
$fixture.installed = $true
exit 0
'@
}

function Get-FileHash {
    if ($mode -eq 'mismatch') { return @{Hash='wrong'} }
    return @{Hash='3a4418c958365f5f2c611ebf60190b7869fd4a5707de30e2b769d6abdd6b29d2'}
}
function Invoke-RestMethod {
    param([switch]$UseBasicParsing,$Method,$ContentType,$TimeoutSec,$MaximumRedirection,$Uri,$Body)
    $bodyData = $Body | ConvertFrom-Json
    if ($bodyData.client -ne 'machine') { throw 'Unexpected client' }
    if ($Uri.EndsWith('/start')) {
        return @{id='00000000-0000-4000-8000-000000000001';code='11112222';verifier=('a'*43)}
    }
    if ($bodyData.verifier -ne ('a'*43)) { throw 'Missing verifier' }
    if ($mode -eq 'deny') { return @{state='deny'} }
    if ($fixture.installed) { $fixture.verified=$true; return @{state='reported'} }
    return @{state='install';install=('ovi_'+('b'*43))}
}
foreach ($mode in 'deny','mismatch','approve') {
    $fixture = @{installed=$false; verified=$false; polls=0}
    $failed=$false
    try { & ([ScriptBlock]::Create($source)) *> $null }
    catch {
        $failed=$true
        if ($mode -eq 'approve') { throw }
        if ($mode -eq 'deny' -and $_.Exception.Message -notmatch 'No approval') { throw }
        if ($mode -eq 'mismatch' -and $_.Exception.Message -notmatch 'checksum mismatch') { throw }
    }
    if ($failed -eq ($mode -eq 'approve') -or $fixture.installed -ne ($mode -eq 'approve') -or $fixture.verified -ne $fixture.installed) { throw "Unexpected result for $mode" }
    Write-Host "$mode passed"
}
