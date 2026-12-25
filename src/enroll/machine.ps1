# Run in an interactive Administrator PowerShell window on the target PC.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$origin = 'https://cockblock.vercel.app'
function Request-Enrollment($action, $payload) {
    try {
        Invoke-RestMethod -UseBasicParsing -Method Post -ContentType 'application/json' -TimeoutSec 15 -MaximumRedirection 0 -Uri "$origin/v1/authorization/$action" -Body ($payload | ConvertTo-Json -Compress)
    } catch {
        throw 'Request failed. Check expiry, server name, permissions and workspace limits before retrying.'
    }
}
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
if (!(New-Object Security.Principal.WindowsPrincipal $identity).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Run in PowerShell as Administrator.'
}
if (Get-Service -Name DownBadAgent -ErrorAction SilentlyContinue) { throw 'Agent already exists. Check Infrastructure.' }
$name = [Environment]::MachineName
$arch = $env:PROCESSOR_ARCHITECTURE
if ($env:PROCESSOR_ARCHITEW6432) { $arch = $env:PROCESSOR_ARCHITEW6432 }
$hash = @{
    AMD64 = 'dc24bce992c90e6c6a0e72b61ec369448d1ebc0694ae99baf1c73f5aef766470'
    ARM64 = 'b4378c68e4e549d28b1b0c276fb43dc977f425218844d93eabacae251cb89ce3'
}[$arch]
if (!$hash) { throw 'Requires x64 or ARM64 Windows.' }
$file = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString() + '.exe')
try {
    $url = 'https://github.com/shady-labs/cockblock-api/releases/download/agent-v1.1.0/downbad-agent-windows-' + $arch.ToLowerInvariant() + '.exe'
    Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $file -TimeoutSec 120
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $hash) { throw 'Agent checksum mismatch.' }
    $request = Request-Enrollment start @{client='machine'; access='enroll'; name=$name; platform='windows'}
    if ($request.id -notmatch '^[a-f0-9-]{36}$' -or $request.code -notmatch '^[A-F0-9]{8}$' -or $request.verifier -notmatch '^[A-Za-z0-9_-]{43}$') { throw 'Invalid setup request.' }
    $poll = @{client='machine'; id=$request.id; verifier=$request.verifier}
    Write-Host "Approve $name in your workspace within five minutes."
    Write-Host "$origin/app#developers?request=$($request.id)"
    Write-Host "Terminal code (keep private): $($request.code)"
    $request = $null
    $until = [DateTime]::UtcNow.AddMinutes(5)
    do {
        if ([DateTime]::UtcNow -ge $until) { throw 'Approval timed out.' }
        Start-Sleep -Seconds 3
        $reply = Request-Enrollment poll $poll
    } while ($reply.state -eq 'pending')
    if ($reply.state -ne 'install' -or $reply.install -cnotmatch '^ovi_[A-Za-z0-9_-]{43}$') { throw 'No approval. Installation stopped.' }
    Write-Host 'Approved. Installing host metrics only.'
    $config = @{origin=$origin; code=$reply.install; docker=$false; checks=''} | ConvertTo-Json -Compress
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $hash) { throw 'Agent checksum mismatch.' }
    [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($config)) | & $file install
    if ($LASTEXITCODE -ne 0) { throw 'Installation failed. Check Infrastructure before retrying.' }
    $config = $reply = $null
    Write-Host 'Installed. Waiting for a report from this PC.'
    $until = [DateTime]::UtcNow.AddMinutes(2)
    while ([DateTime]::UtcNow -lt $until) {
        Start-Sleep -Seconds 3
        $status = Request-Enrollment poll $poll
        if ($status.state -eq 'reported' -and (Get-Service DownBadAgent).Status -eq 'Running') {
            Write-Host "Connected. First report confirmed. $origin/app#infrastructure"
            return
        }
    }
    throw 'Installed, confirmation pending. Check Infrastructure before retrying.'
} finally {
    Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue
}
