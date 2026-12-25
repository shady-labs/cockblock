export const cliCommands = {
  shell: 'script=$(curl -qfsS https://cockblock-api.vercel.app/cli/install.sh) && sh -c "$script"',
  powershell: "Invoke-RestMethod -Uri 'https://cockblock-api.vercel.app/cli/install.ps1' -MaximumRedirection 0 -ErrorAction Stop | Invoke-Expression",
  manual: 'git clone https://github.com/shady-labs/downbad-infra.git\ncd downbad-infra\ngo install ./cmd/downbad',
  verify: 'downbad version\ndownbad login\ndownbad status --json'
};
