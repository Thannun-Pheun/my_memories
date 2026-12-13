#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# Start the app with one command.
#
#   frontend → http://localhost:5173  (Vite dev server)
#
# There is no backend process: Firestore, Cloud Storage and Authentication are
# called straight from the browser. Logs are streamed into logs/.
#
# Usage:  ./scripts/dev.sh
# ─────────────────────────────────────────────────────────────
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="$ROOT/logs"
WEB_PORT="${WEB_PORT:-5173}"

mkdir -p "$LOG_DIR"

free_port() { # free_port <port> — kill whatever is holding it, if anything
  local pids
  pids=$(lsof -nP -iTCP:"$1" -sTCP:LISTEN -t 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "→ port $1 busy (pid $pids), stopping it"
    # shellcheck disable=SC2086
    kill -9 $pids 2>/dev/null || true
    sleep 1
  fi
}

cleanup() {
  echo ""
  echo "→ shutting down"
  [ -n "${WEB_PID:-}" ] && kill "$WEB_PID" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "→ installing dependencies (first run)"
  ( cd "$ROOT/frontend" && npm install )
fi

# A missing project config is not fatal: the app renders a setup screen instead.
has_config() {
  grep -qs '^VITE_FIREBASE_API_KEY=.\+' "$1" 2>/dev/null
}
if ! has_config "$ROOT/frontend/.env.local" && ! has_config "$ROOT/frontend/.env.development"; then
  echo "! no Firebase keys found — the site will show the setup screen"
  echo "  cp frontend/.env.example frontend/.env.local  then fill in the six values"
fi

free_port "$WEB_PORT"

echo "→ starting frontend on :$WEB_PORT"
( cd "$ROOT/frontend" && npm run dev -- --port "$WEB_PORT" ) \
  > "$LOG_DIR/frontend.log" 2>&1 &
WEB_PID=$!

echo -n "  waiting for http://127.0.0.1:$WEB_PORT "
for _ in $(seq 1 40); do
  if curl -sf -m 2 -o /dev/null "http://127.0.0.1:$WEB_PORT/"; then
    echo "ready"
    break
  fi
  if ! kill -0 "$WEB_PID" 2>/dev/null; then
    echo "failed — see $LOG_DIR/frontend.log"
    tail -30 "$LOG_DIR/frontend.log"
    exit 1
  fi
  echo -n "."
  sleep 1
done

cat <<EOF

  ────────────────────────────────────────────
  App       http://localhost:$WEB_PORT
  Admin     http://localhost:$WEB_PORT/admin
            (the user you created in Firebase → Authentication)
  Data      Firestore, Cloud Storage, Auth
  Logs      $LOG_DIR/frontend.log
  ────────────────────────────────────────────
  Press Ctrl-C to stop.

EOF

# Stream the log and stay attached until Ctrl-C.
tail -f "$LOG_DIR/frontend.log"
