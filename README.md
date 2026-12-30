# Nightplume

[![Mobile builds](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml/badge.svg)](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml)

An unofficial, offline-first companion for global Neverness to Everness players. This fan project is independent of Hotta Studio, Perfect World and Neverless. No publisher login, game client, private endpoints or telemetry are used.

## Nightplume Daily · 0.3.0 preview

[Preview notes](releases/v0.3.0.md) · [Mobile builds](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml) · [Published releases](https://github.com/Aniketkumar-01/Nightplume/releases)

The Daily Android preview uses a separate package and a temporary debug key. It can coexist with earlier previews. Leave your old installation in place until you have transferred what you need. An unsigned CI artifact cannot be installed as an update. The iOS archive runs in Xcode Simulator on a Mac. Apple signing is required on a real device.

## Using the app

- **Home** opens to daily and weekly tasks. Choose a server to follow its reset clock, or skip for local midnight. Edit, move and hide tasks. Character Pixels are estimated from your last entry. Enter City Stamina again after weekly reset. The two nearest unfinished deadlines and reviewed codes appear when available.
- **Events** has a calendar, banner goals and personal deadlines. Pull plan adds eligible rewards to the balance you enter. It sums Annulith before dividing by 160 and adds Solid Dice. Fabricated Dice and keys stay separate. Estimates start off. Full patch totals include expired opportunities. Record a partial claim or skip the rest. Choose whether to add the change to your balance. Undo preserves any newer balance you entered.
- **Characters** lets you search, filter, favorite and track levels. Open Blackbird for gear, teams, skills and a material list shared across upgrade goals. Check community cost references against your game before consuming stock.
- **Builds** keeps alternatives for the same character. Duplicate one to compare stats. Pick which stats to share. The card excludes your profile, UID and private notes. Check the public text you type into gear and module fields.
- **Profile** contains optional UID, server, namecard, favorites, appearance, reminders, backups and archived areas, records and older pulls. Reminders are off until requested. Delivery depends on the operating system.

The [public calendar](https://raw.githubusercontent.com/Aniketkumar-01/Nightplume/game-data/data/feed.json) has a six-hour refresh schedule. The app checks at launch, hourly in the foreground and on manual refresh. It starts from saved or bundled data. Online artwork loads original images from the publisher. Disable this in Profile → Appearance and motion for the local skyline and initials. Network requests exclude player records. [Neverless player access](docs/neverless.md) is disabled.

## Back up or move your data

1. Open **Profile → Back up or restore → Export data**. Your name, server, settings, daily tasks, character levels, builds, personal calendar, reward progress, patch plans, exploration and records are included. Choose whether to add your UID and private build and event notes. Both switches start off.
2. Tap **Save backup**. Pick a folder outside the app such as Downloads. Check that the dated Nightplume JSON file is there before you uninstall. Anyone with the file can read it. Keep it private.
3. On the new installation, choose **Profile → Back up or restore → Import data**. Pick the file, check the profile, date, counts and optional fields, then tap **Replace my data**. This replaces the full local profile. Any omitted UID or notes will be blank.

**Undo import** restores the profile from immediately before the last import, losing any subsequent changes. That one recovery copy stays on this device until you undo, delete the copy, import another backup or clear the app. It is never included in an export.

Android and iOS use the same JSON format. Cross-device file picker testing is still needed. Files must be valid Nightplume JSON backups of at most 2 MiB. The public calendar feed is refreshed separately. Older previews without Export data cannot transfer their records automatically. Keep the old installation while copying any entries you need.

## Data and builds

The installed app starts with three suggested tasks and no sample player history. It stores entries with Capacitor Preferences. Clearing data removes the undo copy and leaves exported files alone. The HTML demo uses sample entries in session storage and hides the backup controls. Android releases use app.hethereau.nightplume.global. Local debug builds use a separate .dev suffix. The Java namespace and iOS identity remain unchanged.

Use Node 22 or 24. At the repository root run

    npm ci
    npm test
    npm run build
    npx cap sync

For Android use JDK 21, Android SDK 35 and the Gradle wrapper. Run these commands from the repository root.

    cd android
    ./gradlew assembleDebug

On Windows use gradlew.bat. The local debug APK is under android/app/build/outputs/apk/debug. It appears as Nightplume Dev. To reproduce the Daily preview use the debug suffix switch `-PnightplumeDailyPreview` and change the debug strings from Nightplume Dev to Nightplume Daily and `.dev` to `.dev.daily` in a disposable checkout. Leave the release package unchanged.

For iOS use a Mac with Xcode and run npx cap open ios. The GitHub workflow builds an unsigned simulator archive. A physical device requires Apple signing.

### Android release signing

One maintainer sets up the release key once. Keep an encrypted offline backup. Anyone with the backup can sign updates. Never paste it into a chat, issue or commit.

1. On your private Windows PC, run [setup-signing.py](scripts/setup-signing.py) with Python 3.10 or newer. Use `python -I scripts/setup-signing.py` from a checkout. The standalone script also works outside the checkout. It can install the GitHub CLI and JDK 21 with your approval.
2. Sign in as the repository owner when prompted. Save your unique backup password in your password manager. Keep a secure second copy of `%USERPROFILE%\.nightplume\nightplume-release.p12`. The script sends a separately password-protected copy to the NIGHTPLUME_SIGNING Actions secret. It never uploads the PC password.
3. The script starts the signed release. If you need to retry publishing, open [Mobile](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml), choose Run workflow on main and enable the publish option. Later releases can also use a main commit named `Release vX.Y.Z` after updating package versions, build numbers and release notes.
4. If the secret is ever lost, restore the original .p12 to that same private location before rerunning the script. It refuses to overwrite a configured secret or replace a missing key after the first signed release.

The build job never receives the release key. A separate job signs the release, checks the Android ID, certificate and increasing version code against previous signed APKs, and verifies the published downloads. If the key is missing, publication stops.

## Browser checks

For local development run npm run dev. To build the sample HTML after npm ci, run python preview.py with Python 3.10 or newer. Open .preview/Nightplume-Dashboard.html in a browser. After both npm run build and python preview.py, install Python Playwright and its Chromium browser and run python tests/dashboard.py. Set CHROME_PATH to use an existing Chromium binary.

Run `python tests/profile.py` after `npm run build` to check the production build across browser restarts with external traffic blocked. It uses the Capacitor Preferences web adapter in a temporary browser profile and covers a failed save, retry and explicit local deletion.

Run `python tests/backup.py` after the same build to test offline export, import into a fresh profile, validation, replacement, storage failure and undo after restart. For native testing, save and cancel with the Android and iOS file pickers, then open a backup from each platform on the other. Confirm that the original data survives canceling and that a successful import can be undone after relaunch.

## Project notes

See [design decisions](DESIGN.md), [data sources](docs/sources.md) and the [preview checklist](docs/preview-checks.md). Nightplume uses manual entries. Keep any future API credentials on a backend. Review asset permissions, privacy disclosures, native signing and platform behavior before a store release.
