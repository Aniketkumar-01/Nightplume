# Nightplume

[![Mobile builds](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml/badge.svg)](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml)

An unofficial, offline-first companion for global Neverness to Everness players. This fan project is independent of Hotta Studio, Perfect World and Neverless. No publisher login, game client, private endpoints or telemetry are used.

## Downloads

[Get Nightplume v0.2.0 on GitHub Releases](https://github.com/Aniketkumar-01/Nightplume/releases/tag/v0.2.0) · [All releases](https://github.com/Aniketkumar-01/Nightplume/releases)

Choose the **APK** on Android or the **HTML preview** to try sample data in a browser. The APK is a debug build. Save a copy of your records before switching builds, since a different signing key may require uninstalling the app. The iOS simulator requires a Mac and Xcode.

## Using the app

- Use the five illustrated shortcuts on Home to open Characters, Calendar, Exploration, Records and Guides. Today shows your daily tasks, upcoming deadlines, pull counters and tracked characters. Events shows upcoming deadlines. Progress shows your totals, roster, exploration and best run. Back returns to your previous position.
- Search 27 entries by name, filter by rank or Esper type and sort by level or name. Save a level to add an entry to Mine. Open a character to create a build or edit the first matching note. Save level changes before opening the separate build editor.
- Calendar stores events and banners by local end time. Expired entries stay at the bottom of Calendar. Today highlights the next two deadlines. Tap one to see the end time and any notes you added. Changes to a player region do not adjust deadlines or daily resets.
- Exploration stores the area names and percentages you enter. Records compares scores and clear times within Current and Previous. Starting a new phase replaces Previous after confirmation.
- The daily checklist resets at device midnight. The centered plus button opens task, pull, build and event forms.
- Pull counters show attempts since the latest S-rank for each pool. Quick additions count misses. If a ten-pull gave an S-rank on pull seven, log seven with the switch on and then three with it off. Targets are personal reminders.
- Profile saves a display name, favorite character, optional UID and region. The Online artwork switch is on by default. It loads images from NTE’s website, which receives ordinary image requests. No saved player fields are sent. Turn it off for local artwork only. External resource links need internet access. Account sync, live event feeds, reward claims and automatic battle imports are unavailable.

## Data and builds

The installed app starts with three suggested tasks and no sample player history. It stores entries with Capacitor Preferences. There is no in-app recovery after clearing data. The demo uses sample entries in session storage and is independent of the installed app. The new app ID is app.hethereau.nightplume. It can coexist with the earlier Relay build and does not migrate its entries.

Use Node 22 or 24. At the repository root run

    npm ci
    npm test
    npm run build
    npx cap sync

For Android use JDK 21, Android SDK 35 and the Gradle wrapper. Run these commands from the repository root.

    cd android
    ./gradlew assembleDebug

On Windows use gradlew.bat. Find the APK in android/app/build/outputs/apk/debug. Debug builds are for testing. Signing keys are excluded from source. Keep a stable private signing key for future releases.

For iOS, use a Mac with Xcode and run npx cap open ios. Select the App scheme and a simulator. A physical device needs signing and a suitable bundle identifier. The included GitHub workflow builds Android debug and an unsigned iOS simulator target. For test builds, open [Mobile actions](https://github.com/Aniketkumar-01/Nightplume/actions/workflows/mobile.yml), choose a successful run and download its artifacts. The iOS simulator build requires a Mac.

## Browser checks

For local development run npm run dev. To build the sample HTML after npm ci, run python preview.py with Python 3.10 or newer. Open .preview/Nightplume-Dashboard.html in a browser. After both npm run build and python preview.py, install Python Playwright and its Chromium browser and run python tests/dashboard.py. Set CHROME_PATH to use an existing Chromium binary.

## Project notes

See [design and data sources](docs/sources.md). Nightplume uses manual entries. Keep any future API credentials on a backend. Review asset permissions, privacy disclosures, native signing and platform behavior before a store release.
