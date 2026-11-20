#!/usr/bin/env bash
# Mirror EXPO_PUBLIC_* GitHub secrets into the EAS "preview" environment
# (EAS Build runs on Expo's servers and only sees EAS env vars).
set -euo pipefail

set_var () {
  local name="$1" value="$2" visibility="$3"
  if [ -z "$value" ]; then
    echo "::error::$name is empty — add it to GitHub Actions secrets"; exit 1
  fi
  # env:set = create or update (newer eas-cli); fall back to env:create --force.
  if ! eas env:set preview --name "$name" --value "$value" --visibility "$visibility" --type string --non-interactive >/dev/null 2>&1; then
    eas env:create preview --name "$name" --value "$value" --visibility "$visibility" --type string --force --non-interactive >/dev/null
  fi
  echo "synced $name"
}

set_var EXPO_PUBLIC_SUPABASE_URL "${EXPO_PUBLIC_SUPABASE_URL:-}" plaintext
set_var EXPO_PUBLIC_SUPABASE_ANON_KEY "${EXPO_PUBLIC_SUPABASE_ANON_KEY:-}" sensitive
