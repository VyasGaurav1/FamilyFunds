# Android Build Automation

This document explains the NPM scripts configured to simplify Capacitor and Android Gradle builds.

## Available Scripts

All scripts must be run from the `client/` directory.

### `npm run android:debug`
Builds the web assets, syncs them to the Capacitor Android project, and compiles a **Debug APK**.
- Output: `client/android/app/build/outputs/apk/debug/app-debug.apk`
- Use Case: Local development and testing on attached emulators.

### `npm run android:release`
Builds the web assets, syncs them to the Capacitor Android project, and compiles a **Signed Release APK**.
- Output: `client/android/app/build/outputs/apk/release/app-release.apk`
- Use Case: Sideloading onto tester devices during Closed Alpha.
- Requirements: `key.properties` must exist in `client/android/app/`.

### `npm run android:bundle`
Builds the web assets, syncs them to the Capacitor Android project, and compiles a **Signed Release App Bundle (AAB)**.
- Output: `client/android/app/build/outputs/bundle/release/app-release.aab`
- Use Case: Uploading to the Google Play Console for official distribution.
- Requirements: `key.properties` must exist in `client/android/app/`.

### `npm run android:sync`
Only builds the web assets and syncs them to the Capacitor project. Does not invoke Gradle.
- Use Case: Updating web code before opening Android Studio.

### `npm run android:clean`
Runs the Gradle `clean` task to wipe the build cache.
- Use Case: Resolving weird build artifacts or dependency caching issues.

## Manual Invocation
If you need to run Gradle commands manually, navigate to `client/android` and use the wrapper:
- Windows: `.\gradlew assembleDebug`
- macOS/Linux: `./gradlew assembleDebug`
