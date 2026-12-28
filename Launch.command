#!/bin/zsh
unsetopt BG_NICE
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "Install Node.js 20 or newer from https://nodejs.org and reopen this file."
  exit 1
fi
export OFFICE_PORT="${OFFICE_PORT:-4173}"
node server.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null' INT TERM EXIT
for i in {1..40}; do
  kill -0 "$pid" 2>/dev/null || exit 1
  if curl -fs "http://127.0.0.1:$OFFICE_PORT/api/health" >/dev/null; then
    open "http://127.0.0.1:$OFFICE_PORT/"
    break
  fi
  sleep 0.25
done
wait "$pid"
