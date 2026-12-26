#!/bin/sh
# Interactive setup. Keep the verifier and ticket out of argv and persisted files.
set +x
set -eu
umask 077
origin=https://cockblock.vercel.app
stop() { echo "$1" >&2; exit 1; }
command -v curl >/dev/null || stop 'Install curl first.'
case "$(uname -s)" in
  Linux)
    platform=linux
    docker info >/dev/null 2>&1 || stop 'Start Docker and check your Docker permissions.'
    case "$(docker context inspect --format '{{.Endpoints.docker.Host}}')" in unix://*) ;; *) stop 'Use a local Docker socket.';; esac
    case "${DOCKER_HOST:-}" in ''|unix://*) ;; *) stop 'Remote Docker is not supported.';; esac
    if docker container inspect overline-agent >/dev/null 2>&1; then stop 'Agent already exists. Check Infrastructure.'; fi
    [ ! -s "$HOME/.overline/services/checks" ] || stop 'Existing checks found. Review Infrastructure first.'
    ;;
  Darwin)
    platform=darwin
    [ "$(id -u)" != 0 ] || stop 'Run as the signed-in user without sudo.'
    job="gui/$(id -u)/dev.shadylabs.downbad"
    if launchctl print "$job" >/dev/null 2>&1 || [ -e "$HOME/Library/LaunchAgents/dev.shadylabs.downbad.plist" ]; then stop 'Agent already exists. Check Infrastructure.'; fi
    case "$(uname -m)" in
      arm64) arch=arm64; digest=2caf9a0fc1e0da24a8290dd98a2c4e9971efbbd457a79169c05d21466e94eba3 ;;
      x86_64) arch=amd64; digest=7476f54411090a01b1edc7004af95e029cdf74e47c5fc4f3d1154102ba256ced ;;
      *) stop 'Unsupported Mac architecture.';;
    esac
    ;;
  *) stop 'Use Linux or macOS.';;
esac
name=$(uname -n | cut -d. -f1)
printf '%s\n' "$name" | LC_ALL=C grep -Eq '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$' || stop 'Use manual enrollment for this hostname.'
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
# Fetch the pinned installer before asking for workspace access.
if [ "$platform" = linux ]; then
  curl -qfsSL --proto '=https' --proto-redir '=https' --max-time 120 "https://github.com/shady-labs/downbad-agent/releases/download/v1.3.2/install.sh" -o "$dir/install"
  echo "52f63f36b347cadf6de69dece328d21c41245e831e66f4ad3c651bf0185da6df  $dir/install" | sha256sum -c - >/dev/null
else
  curl -qfsSL --proto '=https' --proto-redir '=https' --max-time 120 "https://github.com/shady-labs/downbad-agent/releases/download/v1.3.2/downbad-agent-darwin-$arch" -o "$dir/install"
  echo "$digest  $dir/install" | shasum -a 256 -c - >/dev/null
  chmod 700 "$dir/install"
fi
post() {
  curl -qfsS --max-time 15 -H 'Content-Type: application/json' --data-binary @- "$origin/v1/authorization/$1" ||
    stop 'Request failed. Check expiry, server name, permissions and workspace limits before retrying.'
}
field() { printf '%s' "$reply" | sed -nE 's/.*"'"$1"'"[[:space:]]*:[[:space:]]*"([A-Za-z0-9_-]+)".*/\1/p'; }
reply=$(printf '{"client":"machine","access":"enroll","name":"%s","platform":"%s"}' "$name" "$platform" | post start)
id=$(field id)
verifier=$(field verifier)
code=$(field code)
[ "${#id}" = 36 ] && [ "${#verifier}" = 43 ] && [ "${#code}" = 8 ] || stop 'Invalid setup request.'
printf 'Approve %s in your workspace within five minutes.\n%s/app#developers?request=%s\nTerminal code (keep private): %s\n' "$name" "$origin" "$id" "$code"
unset code
poll() {
  reply=$(printf '{"client":"machine","id":"%s","verifier":"%s"}' "$id" "$verifier" | post poll)
  state=$(field state)
}
deadline=$(($(date +%s)+300))
while :; do
  [ "$(date +%s)" -lt "$deadline" ] || stop 'Approval timed out.'
  sleep 3
  poll
  case "$state" in
    pending) continue;;
    install) break;;
    *) stop 'No approval. Installation stopped.';;
  esac
done
ticket=$(field install)
unset reply
printf "%s\n" "$ticket" | grep -Eq "^ovi_[A-Za-z0-9_-]{43}$" || stop "Invalid install ticket."
echo 'Approved. Installing host metrics only.'
if [ "$platform" = linux ]; then
  unset OVERLINE_CHECKS OVERLINE_DOCKER
  OVERLINE_URL="$origin" OVERLINE_CODE="$ticket" sh "$dir/install"
else
  printf '{"origin":"%s","code":"%s","docker":false,"checks":""}' "$origin" "$ticket" | base64 | tr -d '\n' | "$dir/install" install
fi
unset ticket
echo 'Installed. Waiting for a report from this machine.'
deadline=$(($(date +%s)+120))
while [ "$(date +%s)" -lt "$deadline" ]; do
  sleep 3
  poll
  if [ "$platform" = linux ]; then
    [ "$(docker inspect --format '{{.State.Running}}' overline-agent)" = true ] || continue
  else
    launchctl print "$job" | grep -q 'state = running' || continue
  fi
  if [ "$state" = reported ]; then
    echo "Connected. First report confirmed. $origin/app#infrastructure"
    exit 0
  fi
done
stop 'Installed, confirmation pending. Check Infrastructure before retrying.'
