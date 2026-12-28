#!/usr/bin/env bash
# Only run this in the trusted signing job or locally with a private key.
set -euo pipefail
umask 077
: "${NIGHTPLUME_SIGNING:?Missing NIGHTPLUME_SIGNING. Never sign a release with a debug key.}"
: "${BUILD_TOOLS:?Set BUILD_TOOLS to an Android SDK build-tools directory}"
input=${1:?unsigned APK required}
output=${2:?signed APK destination required}
[[ -f "$input" && ! -e "$output" ]]
private=$(mktemp -d)
trap 'rm -rf "$private"' EXIT
export NP_PASS="${NIGHTPLUME_SIGNING%%:*}"
encoded="${NIGHTPLUME_SIGNING#*:}"
unset NIGHTPLUME_SIGNING
[[ -n "$NP_PASS" && -n "$encoded" && "$encoded" != "$NP_PASS" ]]
printf '%s' "$encoded" | base64 -d > "$private/nightplume.p12"
unset encoded
"$BUILD_TOOLS/apksigner" sign --ks "$private/nightplume.p12" --ks-type PKCS12 \
    --ks-key-alias nightplume --ks-pass env:NP_PASS --key-pass env:NP_PASS \
    --v4-signing-enabled false --out "$private/signed.apk" "$input"
unset NP_PASS
"$BUILD_TOOLS/apksigner" verify --print-certs "$private/signed.apk"
mv "$private/signed.apk" "$output"
