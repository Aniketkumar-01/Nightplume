#!/usr/bin/env bash
# Use two disposable keys and three small fixture APKs. No production secret.
set -euo pipefail
: "${BUILD_TOOLS:?Set BUILD_TOOLS}"
: "${ANDROID_JAR:?Set ANDROID_JAR}"
test_dir=$(mktemp -d)
trap 'rm -rf "$test_dir"' EXIT
for key in a b; do
  HOME="$test_dir/$key" python3 scripts/setup-signing.py
done
for code in 3 4; do
  cat > "$test_dir/AndroidManifest.xml" <<XML
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
 package="app.hethereau.nightplume.global" android:versionName="0.2.$((code-2))" android:versionCode="$code">
 <uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35"/>
 <application android:hasCode="false"/>
</manifest>
XML
  "$BUILD_TOOLS/aapt" package -M "$test_dir/AndroidManifest.xml" -I "$ANDROID_JAR" -F "$test_dir/$code.apk"
done
sign_fixture() {
  NIGHTPLUME_SIGNING=$(cat "$test_dir/$1/.nightplume/NightplumeSigningKey.txt") \
    bash scripts/sign-android.sh "$test_dir/$2.apk" "$test_dir/$1-$2.apk"
}
sign_fixture a 3
sign_fixture a 4
sign_fixture b 4
python3 scripts/verify-update.py 0.2.1 "$test_dir/a-3.apk"
python3 scripts/verify-update.py 0.2.2 "$test_dir/a-4.apk" "$test_dir/a-3.apk"
if python3 scripts/verify-update.py 0.2.2 "$test_dir/b-4.apk" "$test_dir/a-3.apk" 2>"$test_dir/error"; then
  echo "Accepted a mismatched key" >&2
  exit 1
fi
grep -q "Signing certificate or application ID changed" "$test_dir/error"
echo "Passed signing and mismatch checks"
