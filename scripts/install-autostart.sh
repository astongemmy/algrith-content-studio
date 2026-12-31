#!/bin/bash
# Starts the studio and the tunnel when you log in to your Mac, and restarts them if they stop.
# Run from the project root after `npm run build`:  bash scripts/install-autostart.sh
set -euo pipefail

PROJECT="$(pwd)"
NPM="$(command -v npm)"
NODE_DIR="$(dirname "$(command -v node)")"
CLOUDFLARED="$(command -v cloudflared)"
AGENTS="$HOME/Library/LaunchAgents"
LOGS="$HOME/Library/Logs"
mkdir -p "$AGENTS" "$LOGS"

install() { # label, then the command and its arguments
  local label="$1"; shift
  local plist="$AGENTS/$label.plist"
  local args=""
  for arg in "$@"; do args+="<string>$arg</string>"; done

  cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key><array>$args</array>
  <key>WorkingDirectory</key><string>$PROJECT</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$NODE_DIR:/usr/bin:/bin</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOGS/$label.log</string>
  <key>StandardErrorPath</key><string>$LOGS/$label.log</string>
</dict></plist>
PLIST

  launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$plist"
  echo "Installed $label (log: $LOGS/$label.log)"
}

install com.algrith.studio "$NPM" start
install com.algrith.tunnel "$CLOUDFLARED" tunnel run studio
