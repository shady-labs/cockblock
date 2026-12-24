export function installOptions(data: FormData) {
  const lines = String(data.get('checks') ?? '').trim().split(/\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length > 8) throw new Error('Use up to eight checks.');
  const names = new Set<string>();
  for (const line of lines) {
    const [name, target, extra] = line.split(/\s+/);
    if (!/^[a-zA-Z0-9_.-]{1,48}$/.test(name) || names.has(name) || extra || !target || target.length > 512 ||
        !/^[\x20-\x7E]+$/.test(line)) throw new Error('Use a unique short name and one URL per line.');
    names.add(name);
    let url;
    try { url = new URL(target); } catch { throw new Error('Enter a valid HTTP, HTTPS or TCP URL.'); }
    const local = /^(localhost|127\..+|10\..+|192\.168\..+|172\.(1[6-9]|2\d|3[01])\..+|\[::1\]|\[f[cd][0-9a-f]{2}:.+\])$/;
    if (!/^(https?|tcp):\/\//.test(target) || !local.test(url.hostname) ||
        (!url.hostname.startsWith('[') && url.hostname !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) ||
        /[@?#\\]/.test(target) || url.port === '0' || (url.protocol === 'tcp:' && (!url.port || url.pathname))) {
      throw new Error('Use localhost or a private IP, without credentials, queries or fragments. TCP needs a port.');
    }
  }
  return { docker: data.has('docker'), checks: lines.join('\n') };
}

export const systems = {
  linux: { label: 'Linux', shell: 'Linux shell', hint: 'Requires curl and Docker. Container monitoring also needs cron.' },
  windows: { label: 'Windows', shell: 'PowerShell as Administrator', hint: 'Use PowerShell 5.1 or later on Windows x64 or ARM64. down bad Agent starts at boot and keeps reporting after sign-out. The download is checksum-verified and unsigned.' },
  darwin: { label: 'macOS', shell: 'Terminal', hint: 'Use Terminal as your regular user on Apple silicon or Intel. The agent starts at sign-in. The download is checksum-verified and unsigned.' },
};
export type System = keyof typeof systems;

export function suggestedSystem(platform: string): System {
  return /^Win/i.test(platform) ? 'windows' : /^Mac/i.test(platform) ? 'darwin' : 'linux';
}

// Pin the SHA-256 digest separately from the GitHub release download.
const releases = 'https://github.com/shady-labs/cockblock-api/releases/download/';
const versions = { windows: 'agent-v1.1.0', darwin: 'agent-v1.0.0' };
const hashes = {
  windows: { amd64: 'dc24bce992c90e6c6a0e72b61ec369448d1ebc0694ae99baf1c73f5aef766470', arm64: 'b4378c68e4e549d28b1b0c276fb43dc977f425218844d93eabacae251cb89ce3' },
  darwin: { amd64: '3dd96f02dff81d382f30ad92fea1b79bd299b219fd7a71ee243c1c86b78aea31', arm64: '8f65a9392b745fc5043f834564e74146730245e979e8bab298df0338cf5e0e67' },
};

export function installCommand(system: System, origin: string, code: string | undefined, options: ReturnType<typeof installOptions>) {
  if (!code || !/^ovi_[\w-]{43}$/.test(code)) throw new Error('Missing install code. Request a fresh command.');
  const url = new URL(origin);
  if (url.origin !== origin || origin.includes("'") || !(url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)))) {
    throw new Error('Open the dashboard over HTTPS.');
  }
  if (system === 'linux') {
    const docker = options.docker ? ' OVERLINE_DOCKER=1' : '';
    const checks = options.checks ? " OVERLINE_CHECKS='" + btoa(options.checks) + "'" : '';
    return `curl -qfsS '${origin}/install.sh' | OVERLINE_URL='${origin}' OVERLINE_CODE='${code}'${docker}${checks} sh`;
  }
  const input = btoa(JSON.stringify({ origin, code, ...options, docker: system !== 'windows' && options.docker }));
  const release = `${releases}${versions[system]}/downbad-agent-`;
  const sha = hashes[system];
  if (system === 'windows') {
    return [
      "& { $ErrorActionPreference='Stop';",
      "$identity=[Security.Principal.WindowsIdentity]::GetCurrent();",
      "if (!(New-Object Security.Principal.WindowsPrincipal $identity).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Open PowerShell as Administrator to install the down bad Agent service' };",
      "$a=if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE };",
      `$h=@{AMD64='${sha.amd64}';ARM64='${sha.arm64}'}[$a];`,
      "if (!$h) { throw 'Requires x64 or ARM64 Windows' };",
      "$f=Join-Path $env:TEMP ('downbad-'+[guid]::NewGuid()+'.exe');",
      `try { Invoke-WebRequest -UseBasicParsing -Uri ('${release}windows-'+$a.ToLowerInvariant()+'.exe') -OutFile $f;`,
      "if ((Get-FileHash -LiteralPath $f -Algorithm SHA256).Hash -ne $h) { throw 'Agent checksum mismatch' };",
      `'${input}' | & $f install; if ($LASTEXITCODE -ne 0) { throw 'Agent installation failed' }`,
      "} finally { Remove-Item -LiteralPath $f -ErrorAction SilentlyContinue } }",
    ].join(' ');
  }
  return [
    "(set -eu; test \"$(uname -s)\" = Darwin || { echo 'Run in macOS Terminal'; exit 1; };",
    `case "$(uname -m)" in arm64) a=arm64; h=${sha.arm64};; x86_64) a=amd64; h=${sha.amd64};; *) exit 1;; esac;`,
    "d=$(mktemp -d); trap 'rm -f \"$d/agent\"; rmdir \"$d\"' EXIT; cd \"$d\";",
    `curl -qfsSL --proto '=https' --proto-redir '=https' "${release}darwin-$a" -o agent;`,
    `echo "$h  agent" | shasum -a 256 -c -; chmod 700 agent; printf '%s' '${input}' | ./agent install)`,
  ].join(' ');
}
