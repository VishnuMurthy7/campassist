# Install Control Verification

The public Install app control was opened in a non-Android browser. It displays browser-use and PWA-installation guidance rather than forcing a download, and clearly explains that Android visitors use the same control to download the native CampAssist APK.

The Android branch is covered by automated tests: it detects the Android user agent and opens the verified APK URL. Native CampAssist containers are hidden from this control, preventing an installed APK from prompting users to download itself.
