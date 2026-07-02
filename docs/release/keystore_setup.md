# Keystore & Signing Setup

To generate a signed Release APK or AAB, Gradle requires a cryptographic keystore and a properties file to access it.

> [!WARNING]
> DO NOT commit the `*.jks` keystore file or the `key.properties` file to version control. They are excluded via `.gitignore`. If lost, you cannot update the app on the Google Play Store without going through Play App Signing reset procedures.

## How Signing was Configured

1. A PowerShell script (`client/android/app/generate-keystore.ps1`) was executed to invoke the Java `keytool` binary.
2. The `keytool` generated a 2048-bit RSA keystore named `familyfunds-release.jks`.
3. The script also generated a `key.properties` file with the passwords and alias.
4. `android/app/build.gradle` was updated with a `signingConfigs` block that dynamically reads `key.properties` if it exists.

## Regenerating the Keystore
If you ever need to regenerate the keystore (e.g., setting up a new CI/CD pipeline from scratch), run the script on a machine with the JDK installed:
```powershell
cd client/android/app
.\generate-keystore.ps1
```

## Distributing the Keystore Securely
For distributed teams, the `.jks` and `.properties` file should be stored securely in a secret manager (like Google Cloud Secret Manager or HashiCorp Vault) and downloaded during the CI/CD build step before running `./gradlew assembleRelease`.
