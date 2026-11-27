#!/usr/bin/env bash
# Run both the API server and the Vite dev server together.
set -e

# Load nvm if available
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  export NVM_DIR="$HOME/.nvm"
  source "$NVM_DIR/nvm.sh"
elif [ -s "/usr/local/opt/nvm/nvm.sh" ]; then
  source "/usr/local/opt/nvm/nvm.sh"
fi

ROOT="$(cd "$(dirname "$0")" && pwd)"
SERVER_DIR="$ROOT/server"

# Check Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "❌ Node.js is not installed. Please install Node.js (v20+ recommended)."
  exit 1
fi

# Install server deps
if [ ! -d "$SERVER_DIR/node_modules" ]; then
  echo "▶ Installing server dependencies…"
  (cd "$SERVER_DIR" && npm install)
fi

# Install frontend deps
if [ ! -d "$ROOT/node_modules" ]; then
  echo "▶ Installing frontend dependencies…"
  (cd "$ROOT" && npm install)
fi

echo ""
echo "✅  Starting Cleen Street…"
echo "   API  → http://localhost:4000"
echo "   App  → http://localhost:5173"
echo ""

# Start API server in background
(cd "$SERVER_DIR" && node index.js) &
API_PID=$!

# Start Vite
(cd "$ROOT" && npm run dev) &
VITE_PID=$!

# Kill both on Ctrl-C
trap "kill $API_PID $VITE_PID 2>/dev/null; exit" INT TERM
wait $API_PID $VITE_PID
