# FinBuddy for Android

## Development API connection

- The FinBuddy development API runs on Render over HTTPS, connects to Neon PostgreSQL, and validates Auth0 access tokens.
- Alpha builds can check API reachability from **Settings → API connection**.
- Android Settings now shows the installed app version at the bottom of the screen.

## What to test

- On an alpha build configured with the development API URL, tap **Settings → API connection** and check that it shows **Connected**. If the connection fails, restore network access and tap the row again.
- On a production build, open Settings and confirm that the **API connection** row is hidden.
- Check that the version at the bottom of Settings matches the release tag without the leading `v`.

## Current limitations

Finance records are still stored locally on the device. Cloud sync is planned for a later release.

## Android installation

Download the APK attached to this release and open it on a device running Android 8.0 or later. If you already have a FinBuddy development build signed with a different key, Android requires you to uninstall it before installing this release. Uninstalling clears that build’s local data.
