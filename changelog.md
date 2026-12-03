# FinBuddy Android Alpha

This Android alpha is for testing sign-in, the dashboard, and expense history. New accounts start with an empty expense history and no budget forecast.

## What to test

- Sign in and log out with Auth0. Check that the app restores your session after a restart.
- On a fresh install, check that Home and Expenses show zero spending and an empty expense history. Home should show “No forecast yet.”
- Open Settings and try the Terms, Privacy, and Help links.

## Alpha limitations

- Finance records are stored locally on the device.
- Add expense and Profile are placeholders. Cloud sync, account deletion, and automatic budget forecasts are planned for later.

## Android installation

Download the APK attached to this release and open it on a device running Android 8.0 or later. If you already have a FinBuddy development build signed with a different key, Android requires you to uninstall it before installing the alpha. Uninstalling clears that build’s local data.
