# CampAssist Android APK Plan

## Selected approach

CampAssist will be packaged with **Capacitor for Android**. Capacitor provides a native Android application and embedded WebView, so launching the installed APK opens CampAssist directly from the home screen rather than opening Chrome or another external browser.

The shell will load the independently published CampAssist deployment at `https://campassist-3jxcx4fk.manus.space`. This preserves the existing Express API, MySQL data, authentication, password-reset email, PWA assets, and content-management logic without creating a second backend or copying data.

The Android shell will append a dedicated native user-agent marker. The web application will recognize that marker only for the native container, allowing administrator workflows there while retaining the desktop-only administrator restriction for ordinary browser and PWA sessions.

## Build prerequisites

The environment provides Node.js 22 and OpenJDK 21. Android SDK command-line tools, an Android platform/build-tools package, and Gradle are not currently installed. The Android SDK will be provisioned locally; Capacitor’s generated Gradle wrapper then manages the appropriate Gradle version for the APK build.

## Delivery characteristics

The result will be an unsigned debug APK suitable for direct installation on Android devices after the user permits installation from the download source. It will require an internet connection because CampAssist’s server, database, authentication, and email workflows remain hosted at the published domain. A Play Store release would require a separately managed signing key and release bundle.

## Build and release verification

The Android project compiled successfully with Android API 36. The resulting 4.4 MB APK has package identifier `space.manus.campassist`, application label `CampAssist`, a launchable `MainActivity`, and a valid APK Signature Scheme v2 debug signature. The hosted APK download was verified through the published project domain. The latest web release was published to `campassist-3jxcx4fk.manus.space`, which is the production target configured for the native shell.

The published document source was inspected and identifies its deployed application bundle as `/assets/index-DFirkaMT.js`. Direct bundle comparison remains the final verification step for the native-container code path.
