# Nightplume

[![Mobile builds](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml/badge.svg)](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml)

An unofficial, offline-first companion for global Neverness to Everness players. This fan project is independent of Hotta Studio, Perfect World and Neverless. No publisher login, game client, private endpoints or telemetry are used.

## Downloads

[Nightplume releases](https://github.com/Aniketkumar-01/Nightplume/releases)

The [Builds preview](https://github.com/Aniketkumar-01/Nightplume/releases/tag/preview-builds-1) installs separately as Nightplume Builds. It uses a temporary debug key. Keep your existing copy until you have moved any records you need. The HTML demo includes a pair of sample Blackbird builds.

For future signed Android releases use **Nightplume-vX.Y.Z.apk** from v0.2.1 onward. Download the newer signed APK and tap Update. Android keeps the installed app's local data. Only use APKs from this repository's releases.

**Moving from v0.1.0 or v0.2.0** — Both older APKs were debug builds and their signing keys differ. The new Android app installs alongside either of those builds once. Keep the old app while moving your records manually. Removing the old app deletes its local data. Never install an unsigned CI artifact.

The HTML preview uses sample entries. The iOS simulator requires a Mac and Xcode.

## Using the app

- Use the five illustrated shortcuts on Home to open Characters, Calendar, Exploration, Records and Guides. Today shows your daily tasks, upcoming deadlines, estimated pulls and tracked characters. Events shows upcoming deadlines. Progress shows your totals, roster, exploration and best run. Back returns to your previous position.
- In Builds, add a setup and duplicate it to compare two gear choices for the same character. Copy stats omits your private notes and profile. The [Neverless feature inventory](docs/neverless.md) explains which game files power the offline gear suggestions and which features would require approval.
- Search 27 entries by name, filter by rank or Esper type and sort by level or name. Save a level to add an entry to Mine. Open a character to create a build or edit the first matching note. Save level changes before opening the separate build editor.
- Calendar shows Global events with source links and your saved reward progress. You can add personal deadlines for events and banners by local end time. Expired entries stay at the bottom of Calendar. Today highlights the next two deadlines. Tap one to see the end time and any notes you added. Changes to a player region do not adjust deadlines or daily resets.
- Exploration stores the area names and percentages you enter. Records compares scores and clear times within Current and Previous. Starting a new phase replaces Previous after confirmation.
- The daily checklist resets at device midnight. The centered plus button opens tasks, the pull planner, builds and events.
- Pulls shows free limited pulls for this patch and the next. The next-patch plan is editable until a matching notice is available. Tap a reward to record how much you collected or skip the rest. The balance includes upcoming rewards and may include missed days. The calculator counts 160 Annulith per pull plus one pull per Solid Dice. Filter by Official only or No estimates to exclude speculative amounts.
- The public [calendar feed](https://raw.githubusercontent.com/Aniketkumar-01/Nightplume/game-data/data/feed.json) is refreshed on a six-hour schedule. The app requests it at launch and hourly when open. A manual Refresh is available. Requests to GitHub contain no saved player information. Offline use falls back to the cached or bundled snapshot.
- Nightplume opens directly to Home with the last profile saved on this device, even offline. No sign-in is required. Enter a display name, favorite character, optional UID and server once in Profile. If saving fails, the previous profile stays active and you can retry without retyping your changes.
- The Online artwork switch is on by default. It loads images from NTE’s website, which receives ordinary image requests. No saved player fields are sent. Turn it off for local artwork only. External resource links need internet access. Account sync, reward claims and automatic battle imports are unavailable.

## Back up or move your data

1. Open **Profile → Backups → Export data**. Your name, server, settings, daily tasks, character levels, builds, personal calendar, reward progress, patch plans, exploration and records are included. Choose whether to add your UID and private build and event notes. Both switches start off.
2. Tap **Save backup**. Pick a folder outside the app such as Downloads. Check that the dated Nightplume JSON file is there before you uninstall. Anyone with the file can read it. Keep it private.
3. On the new installation, choose **Profile → Backups → Import data**. Pick the file, check the profile, date, counts and optional fields, then tap **Replace my data**. This replaces the full local profile. Any omitted UID or notes will be blank.

**Undo import** restores the profile from immediately before the last import, losing any subsequent changes. That one recovery copy stays on this device until you undo, delete the copy, import another backup or clear the app. It is never included in an export.

The same backup works on Android and iOS without a Nightplume login or server. Files must be valid Nightplume JSON backups of at most 2 MiB. The public calendar feed is refreshed separately. Older previews without Export data cannot transfer their records automatically. Keep the old installation while copying any entries you need.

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

On Windows use gradlew.bat. The local debug APK is under android/app/build/outputs/apk/debug. It appears as Nightplume Dev.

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

See [design and data sources](docs/sources.md). Nightplume uses manual entries. Keep any future API credentials on a backend. Review asset permissions, privacy disclosures, native signing and platform behavior before a store release.
