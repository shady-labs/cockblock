# Windows PowerShell fixture. Never contacts a host or starts a real service.
$ErrorActionPreference = 'Stop'
$source = Get-Content -Raw -LiteralPath "$PSScriptRoot/../src/enroll/machine.ps1"
[void][ScriptBlock]::Create($source)
$source = $source.Replace("'.exe')", "'.ps1')")
$env:PROCESSOR_ARCHITECTURE = 'AMD64'
$env:PROCESSOR_ARCHITEW6432 = ''
function Start-Sleep { param($Seconds) }
function Get-Service {
    if ($script:installed) { return @{Status='Running'} }
}
function Invoke-WebRequest {
    param([switch]$UseBasicParsing,$Uri,$OutFile,$TimeoutSec)
    Set-Content -LiteralPath $OutFile -Value @'
$config = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($input | Out-String).Trim())) | ConvertFrom-Json
if ($args[0] -ne 'install' -or $config.code -notmatch '^ovi_b{43}$' -or $config.docker) { throw 'Bad installation input' }
Set-FixtureInstalled
exit 0
'@
}
function Set-FixtureInstalled { $script:installed = $true }
function Get-FileHash {
    if ($mode -eq 'mismatch') { return @{Hash='wrong'} }
    return @{Hash='dc24bce992c90e6c6a0e72b61ec369448d1ebc0694ae99baf1c73f5aef766470'}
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
    if ($script:installed) { $script:verified=$true; return @{state='reported'} }
    return @{state='install';install=('ovi_'+('b'*43))}
}
foreach ($mode in 'deny','mismatch','approve') {
    $script:installed=$script:verified=$false
    $failed=$false
    try { & ([ScriptBlock]::Create($source)) *> $null }
    catch {
        $failed=$true
        if ($mode -eq 'approve') { throw }
        if ($mode -eq 'deny' -and $_.Exception.Message -notmatch 'No approval') { throw }
        if ($mode -eq 'mismatch' -and $_.Exception.Message -notmatch 'checksum mismatch') { throw }
    }
    if ($failed -eq ($mode -eq 'approve') -or $script:installed -ne ($mode -eq 'approve') -or $script:verified -ne $script:installed) { throw "Unexpected result for $mode" }
    Write-Host "$mode passed"
}
