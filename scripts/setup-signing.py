"""One-time owner setup. No key material is printed or written to the repo."""
import argparse
import base64
import os
from pathlib import Path
import secrets
import subprocess
import tempfile

REPO = "Aniketkumar-01/Nightplume"
SECRET = "NIGHTPLUME_SIGNING"


def generate(destination):
    password = secrets.token_hex(32)
    with tempfile.TemporaryDirectory() as temp:
        key = Path(temp) / "nightplume.p12"
        subprocess.run([
            "keytool", "-genkeypair", "-keystore", str(key), "-storetype", "PKCS12",
            "-storepass:env", "NP_PASSWORD", "-alias", "nightplume",
            "-keyalg", "RSA", "-keysize", "3072", "-validity", "18250",
            "-dname", "CN=Nightplume Android Release", "-noprompt"
        ], check=True, env={**os.environ, "NP_PASSWORD": password})
        value = password.encode() + b":" + base64.b64encode(key.read_bytes())
        destination.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        with os.fdopen(os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as out:
            out.write(value)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--upload", action="store_true", help="Store the backup in GitHub Actions secrets")
    args = parser.parse_args()
    backup = Path.home() / ".nightplume" / "NightplumeSigningKey.txt"
    if args.upload:
        names = subprocess.check_output(
            ["gh", "secret", "list", "--repo", REPO, "--json", "name", "--jq", ".[].name"],
            text=True).splitlines()
        if SECRET in names:
            raise SystemExit("Signing is already configured. Refusing to replace the key.")
    if not backup.exists():
        generate(backup)
    print("Keep this backup private and store a copy in an encrypted vault:", backup)
    if args.upload:
        subprocess.run(["gh", "secret", "set", SECRET, "--repo", REPO],
                       input=backup.read_bytes(), check=True)
        print("Signing secret saved for", REPO)


if __name__ == "__main__":
    main()
