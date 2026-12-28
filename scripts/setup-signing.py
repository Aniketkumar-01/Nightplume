"""Nightplume one-time PC setup. Run with Python 3.10+ as your normal user."""
import base64
from getpass import getpass
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import sys
import tempfile

REPO = "Aniketkumar-01/Nightplume"
SECRET = "NIGHTPLUME_SIGNING"
BACKUP = Path.home() / ".nightplume" / "nightplume-release.p12"


def tool(name, package, candidates):
    def locate():
        if path := shutil.which(name):
            return path
        for pattern in candidates:
            for path in sorted(Path(os.environ.get("ProgramFiles", r"C:\Program Files")).glob(pattern), reverse=True):
                if path.is_file():
                    return str(path)
        return None

    if path := locate():
        return path
    if os.name == "nt" and shutil.which("winget"):
        if input(f"Install {package} using Windows Package Manager? [y/N] ").lower() == "y":
            subprocess.run(["winget", "install", "--exact", "--id", package,
                            "--source", "winget"], check=True)
            if path := locate():
                return path
    raise SystemExit(f"Install {package}, reopen PowerShell and run setup again.")


def generate(keytool, backup, password):
    # Generate outside the repository. Exclusive creation prevents key replacement.
    backup.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with tempfile.TemporaryDirectory() as temp:
        key = Path(temp) / "nightplume.p12"
        subprocess.run([
            keytool, "-genkeypair", "-keystore", str(key), "-storetype", "PKCS12",
            "-storepass:env", "NP_PASSWORD", "-alias", "nightplume",
            "-keyalg", "RSA", "-keysize", "3072", "-validity", "18250",
            "-dname", "CN=Nightplume Android Release", "-noprompt"
        ], check=True, env={**os.environ, "NP_PASSWORD": password})
        with os.fdopen(os.open(backup, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as out:
            out.write(key.read_bytes())


def actions_copy(keytool, backup, password):
    # Re-wrap the same signing key with an independent random CI password.
    # The PC backup password is never sent to GitHub.
    ci_password = secrets.token_hex(32)
    with tempfile.TemporaryDirectory() as temp:
        key = Path(temp) / "actions.p12"
        subprocess.run([
            keytool, "-importkeystore", "-noprompt", "-srckeystore", str(backup),
            "-srcstoretype", "PKCS12", "-srcstorepass:env", "NP_PASSWORD",
            "-srcalias", "nightplume", "-destkeystore", str(key),
            "-deststoretype", "PKCS12", "-deststorepass:env", "NP_CI_PASSWORD",
            "-destkeypass:env", "NP_CI_PASSWORD", "-destalias", "nightplume",
        ], check=True, env={**os.environ, "NP_PASSWORD": password, "NP_CI_PASSWORD": ci_password})
        return ci_password.encode() + b":" + base64.b64encode(key.read_bytes())


def main():
    print("Nightplume Android signing setup for", REPO)
    print("This saves an encrypted key on your PC, sends a signing copy to GitHub")
    print("Actions secrets and starts the first signed release. Run only once.")
    gh = tool("gh", "GitHub.cli", ["GitHub CLI/gh.exe"])
    env = {**os.environ, "GH_HOST": "github.com", "GH_DEBUG": ""}
    def github(*args):
        return subprocess.check_output([gh, *args], text=True, env=env).strip()

    if subprocess.run([gh, "auth", "status", "--hostname", "github.com"],
                      stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=env).returncode:
        subprocess.run([gh, "auth", "login", "--hostname", "github.com", "--web",
                        "--git-protocol", "https"], check=True, env=env)
    owner = REPO.split("/")[0]
    if github("api", "user", "--jq", ".login").casefold() != owner.casefold():
        raise SystemExit(f"Switch to the correct GitHub account with gh auth switch -u {owner}.")

    def configured():
        return SECRET in github("secret", "list", "--repo", REPO, "--json", "name",
                                "--jq", ".[].name").splitlines()

    if configured():
        raise SystemExit("NIGHTPLUME_SIGNING already exists. Nothing changed. Use Mobile > Run workflow to retry publication.")
    if not BACKUP.exists():
        tags = github("api", "--paginate", f"repos/{REPO}/releases?per_page=100", "--jq",
                      ".[] | select(.draft == false) | .tag_name").splitlines()
        if set(tags) - {"v0.1.0", "v0.2.0", "preview-rewards-1", "preview-builds-1"}:
            raise SystemExit(f"Restore the original release key at {BACKUP}. Refusing to generate a replacement.")

    keytool = tool("keytool", "Microsoft.OpenJDK.21", [
        "Microsoft/jdk-21*/bin/keytool.exe", "Java/jdk-*/bin/keytool.exe",
        "Eclipse Adoptium/jdk-*/bin/keytool.exe", "Android/Android Studio/jbr/bin/keytool.exe"])
    if not sys.stdin.isatty():
        raise SystemExit("Run setup in an interactive terminal so your password stays hidden.")
    if BACKUP.exists():
        print("Reusing", BACKUP)
        password = getpass("Existing keystore password: ")
    else:
        print("Choose a unique password and save it in a password manager.")
        password = getpass("New backup password (16+ printable ASCII characters): ")
        if len(password) < 16 or not password.isascii() or not password.isprintable():
            raise SystemExit("Use at least 16 printable ASCII characters and try again.")
        if password != getpass("Confirm backup password: "):
            raise SystemExit("Passwords did not match. No key created.")
        generate(keytool, BACKUP, password)
    print("Keep a second secure copy of", BACKUP)
    signing = actions_copy(keytool, BACKUP, password)
    if configured():
        raise SystemExit("Signing secret already exists. Refusing to overwrite it.")
    subprocess.run([gh, "secret", "set", SECRET, "--repo", REPO], input=signing, check=True, env=env)
    if not configured():
        raise SystemExit("Could not confirm the secret. Check GitHub Actions secrets before retrying.")
    print("Signing secret confirmed. No need to run setup again.")
    print(f"Build status: https://github.com/{REPO}/actions/workflows/mobile.yml")
    subprocess.run([gh, "workflow", "run", "mobile.yml", "--repo", REPO, "--ref", "main",
                    "-f", "publish=true"], check=True, env=env)
    print(f"After the Android release job finishes, download the APK at https://github.com/{REPO}/releases")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        sys.exit("Cancelled. Keep any existing backup.")
    except (OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"Setup stopped. Keep your key backup. {error}")
