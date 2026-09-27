#!/usr/bin/env bash
# Append only to an explicitly selected existing Mission daily log.
# An unset or invalid selection is a silent no-op; never probe personal paths.

set -u

if [[ -n "${MISSION_DAILY_LOG:-}" ]]; then
  LOG="$MISSION_DAILY_LOG"
  # Explicit file selection wins. An invalid file must not redirect to another log.
  [[ "$LOG" == /* ]] || exit 0
elif [[ -n "${MISSION_WORKSPACE:-}" ]]; then
  [[ "$MISSION_WORKSPACE" == /* ]] || exit 0
  WORKSPACE=$(cd -- "$MISSION_WORKSPACE" 2>/dev/null && pwd -P) || exit 0
  LOG="$WORKSPACE/trackers/daily-log.md"
  LOG_DIR=$(cd -- "$WORKSPACE/trackers" 2>/dev/null && pwd -P) || exit 0
  # A selected workspace must not redirect its tracker directory elsewhere.
  [[ "$LOG_DIR" == "$WORKSPACE/trackers" ]] || exit 0
else
  exit 0
fi

[[ -f "$LOG" && ! -L "$LOG" && -w "$LOG" ]] || exit 0

DATE=$(date +%Y-%m-%d)
TIME=$(date +%H:%M)

if ! grep -q "^## ${DATE}" "$LOG" 2>/dev/null; then
  { printf "\n## %s\n" "$DATE" >> "$LOG"; } 2>/dev/null || exit 0
fi

{ printf -- "- [Claude Code %s] session closed\n" "$TIME" >> "$LOG"; } 2>/dev/null || exit 0
exit 0
