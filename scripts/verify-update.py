"""Reject incompatible APKs before publishing them to Nightplume users."""
from dataclasses import dataclass
import os
from pathlib import Path
import re
import subprocess
import sys

PACKAGE = "app.hethereau.nightplume.global"
FIRST = "0.2.1"


@dataclass(frozen=True)
class Apk:
    package: str
    code: int
    version: str
    certificate: str


def inspect_apk(path):
    tools = Path(os.environ["BUILD_TOOLS"])
    manifest = subprocess.check_output([tools / "aapt", "dump", "badging", path], text=True)
    fields = dict(re.findall(r"(\w+)='([^']*)'", manifest.splitlines()[0]))
    if "application-debuggable" in manifest.splitlines():
        raise ValueError("Release APK must not be debuggable")
    verified = subprocess.check_output(
        [tools / "apksigner", "verify", "--print-certs", path], text=True)
    fingerprints = re.findall(r"^Signer #\d+ certificate SHA-256 digest: ([a-f0-9]{64})$",
                              verified, re.MULTILINE)
    if len(fingerprints) != 1 or "CN=Android Debug" in verified:
        raise ValueError("Expected exactly one release certificate")
    return Apk(fields["name"], int(fields["versionCode"]), fields["versionName"], fingerprints[0])


def verify(candidate, version, prior):
    if candidate.package != PACKAGE or candidate.version != version:
        raise ValueError("Wrong application ID or version")
    if not prior:
        if version != FIRST or candidate.code != 3:
            raise ValueError("Missing previous signed release")
        return
    for old in prior:
        if old.package != candidate.package or old.certificate != candidate.certificate:
            raise ValueError("Signing certificate or application ID changed")
        if candidate.code <= old.code:
            raise ValueError("Increment Android versionCode before publishing")


if __name__ == "__main__":
    version, path, *previous = sys.argv[1:]
    candidate = inspect_apk(path)
    verify(candidate, version, [inspect_apk(item) for item in previous])
    print("Verified", candidate.package, candidate.version, candidate.code, candidate.certificate)
