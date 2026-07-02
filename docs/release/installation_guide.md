# Closed Alpha Installation Guide

This guide explains how to install the Family Financial Operating System (Closed Alpha) on your Android device.

## Prerequisites
- An Android device running Android 7.0 (Nougat, API Level 24) or higher.
- A file manager app to open the APK file.

## Step 1: Obtain the APK
You will receive the `app-release.apk` file via email, Slack, or a secure download link from the engineering team. Download this file to your device's `Downloads` folder.

## Step 2: Enable "Install Unknown Apps"
Since this is a Closed Alpha build not yet distributed on the Google Play Store, you must allow your device to install apps from outside sources.
1. Open your device **Settings**.
2. Go to **Apps** > **Special app access** > **Install unknown apps**.
3. Select the app you will use to open the APK (e.g., your browser, like Chrome, or your File Manager).
4. Toggle **Allow from this source** to ON.

## Step 3: Install the App
1. Open your File Manager and navigate to the `Downloads` folder.
2. Tap on `app-release.apk`.
3. A prompt will appear asking if you want to install this application. Tap **Install**.
4. Once installation completes, tap **Open**.

## Step 4: Upgrading from a Previous Version
When a new alpha version is released, simply download the new APK and tap to install it. 
- You do **NOT** need to uninstall the old version first. 
- Installing over the existing app preserves your secure login tokens, preferences, and local cache.

## Troubleshooting
- **App Not Installed Error:** This usually happens if you are trying to install a debug APK over a release APK (or vice versa) due to signature mismatch. Uninstall the existing app and try again (Note: this will clear local data).
- **Network Error on Startup:** Ensure your device is on the same local network as the backend server if testing in a local environment, or ensure the remote server is online.

> [!WARNING]
> Do not distribute this APK outside of the Closed Alpha testing group.
