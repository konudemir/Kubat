#!/usr/bin/env bash
# Compute the native runtime fingerprint and check whether an Android
# "preview" build for it already exists (finished or still in progress).
# Outputs (GITHUB_OUTPUT): runtime_version, build_exists, build_url, build_status
set -euo pipefail

RV=$(npx expo-updates runtimeversion:resolve --platform android | jq -r '.runtimeVersion')
if [ -z "$RV" ] || [ "$RV" = "null" ]; then
  echo "::error::Could not resolve runtime version"; exit 1
fi
echo "Runtime version (fingerprint): $RV"
echo "runtime_version=$RV" >> "$GITHUB_OUTPUT"

find_by () {
  # $1 = flag name, $2 = value. Prints JSON array of builds (or []).
  eas build:list --platform android --build-profile preview "$1" "$2" --limit 20 --json --non-interactive 2>/dev/null || echo '[]'
}

BUILDS=$(find_by --runtime-version "$RV")
if [ "$(echo "$BUILDS" | jq 'length')" = "0" ]; then
  BUILDS=$(find_by --fingerprint-hash "$RV")
fi

# Usable = finished or still on its way (avoid duplicate builds on quick pushes).
MATCH=$(echo "$BUILDS" | jq -c '[.[] | select((.status // "" | ascii_upcase) as $s | ["FINISHED","IN_PROGRESS","IN_QUEUE","NEW","PENDING"] | index($s))] | first // empty')

if [ -n "$MATCH" ]; then
  ID=$(echo "$MATCH" | jq -r '.id')
  STATUS=$(echo "$MATCH" | jq -r '.status')
  echo "Found build $ID ($STATUS) for runtime $RV"
  {
    echo "build_exists=true"
    echo "build_status=$STATUS"
    echo "build_url=https://expo.dev/accounts/${EXPO_ACCOUNT:-konudemirs-team}/projects/kubat/builds/$ID"
  } >> "$GITHUB_OUTPUT"
else
  echo "No build for runtime $RV — a new APK is needed"
  echo "build_exists=false" >> "$GITHUB_OUTPUT"
fi
