#!/usr/bin/env bash
# Check every previous signed release, including prereleases. Fail closed if
# GitHub cannot return the history or if a previous APK cannot be verified.
set -euo pipefail
: "${GH_REPO:?Missing owner/repo}"
: "${TAG:?Missing version tag}"
apk=${1:?APK required}
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
gh api --paginate "repos/$GH_REPO/releases?per_page=100" \
  --jq '.[] | select(.draft == false) | .tag_name' > "$temp/tags"
previous=()
while IFS= read -r tag; do
  [[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || continue
  # The first two public releases used the retired development ID.
  [[ "$tag" != v0.1.0 && "$tag" != v0.2.0 ]] || continue
  gh release download "$tag" -p "Nightplume-$tag.apk" -D "$temp"
  previous+=("$temp/Nightplume-$tag.apk")
done < "$temp/tags"
python3 scripts/verify-update.py "${TAG#v}" "$apk" "${previous[@]}"
