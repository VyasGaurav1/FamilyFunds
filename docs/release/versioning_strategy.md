# Closed Alpha Versioning Strategy

This document defines how version numbers are assigned to the Family Financial Operating System during the Closed Alpha phase.

## Semantic Versioning
We follow Semantic Versioning (SemVer): `MAJOR.MINOR.PATCH-LABEL`

During Closed Alpha, the version name format is:
`1.0.0-alpha.X`

Where `X` increments with every distributed release.

## Android Version Codes
The `versionCode` in `build.gradle` must be a strictly increasing integer. It cannot have decimals or alpha labels. Google Play Console rejects any APK/AAB with a `versionCode` less than or equal to a previously uploaded artifact.

- **Current Version Code:** `1`
- **Current Version Name:** `1.0.0-alpha.1`

## Incrementing the Version
When preparing the next release (e.g., Beta or RC):
1. Open `client/android/app/build.gradle`.
2. Locate the `defaultConfig` block.
3. Increment `versionCode` by 1.
4. Update `versionName` to the new semantic version (e.g., `1.0.0-alpha.2`).
5. Also ensure the server and client `package.json` versions are bumped if they need to stay in sync.

> [!IMPORTANT]
> A lower `versionCode` will fail to install over a higher `versionCode` on Android. Always bump the code before distributing to testers.
