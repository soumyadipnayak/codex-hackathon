# FinBuddy for Android

This update adds expense editing and deletion, offline expense tracking, and account data deletion.

## Expense management

- Add a manual expense with a category, description, amount, and date. Tap a regular expense on Home or Expenses to edit it or delete it after confirmation.
- Home and Expenses update as soon as the change is saved on the device. Deleted expenses are removed from the visible ledger and spending totals.
- The expected monthly budget defaults to 70% of the monthly income you entered until a model forecast is available.

## Offline access and cloud sync

- If your session is restored and this device has cached your completed onboarding, Home opens from local data while FinBuddy checks for cloud updates.
- Add, edit, and delete expenses without a connection. Pending changes survive an app restart and sync in the background while the app is open and you are signed in. Failed uploads retry, and retries reuse the same expense ID to avoid duplicate entries.
- First-time sign-in and onboarding need an internet connection. Queued changes become available to other devices through cloud sync.

## Onboarding and account controls

- Enter your monthly income and approximate spending for the previous six completed months. You can skip up to two months or enter zero for a month with no spending. Supplied estimates appear as monthly entries on Expenses and are excluded from the regular expense totals.
- Settings now opens a Profile screen with your name, avatar, and **Delete Data**. Account deletion needs a connection. After confirmation, FinBuddy removes your cloud finance records and Auth0 identity, then clears that account’s data and session on the current device.
- You can register again with the same social login after a fresh sign-in. You’ll start with new onboarding and an empty expense ledger.
- Settings includes Terms, Privacy, Help, Log out, and the app version. Local and alpha builds also include an API connection check.

## What to test

- Complete onboarding with four supplied months, including one zero, and two skipped months.
- Add, edit, and delete an expense online and offline. Cold-launch the app offline, then reconnect and confirm the pending changes sync without duplicates.
- Using a test account, confirm deletion and sign in again with the same social login. Verify that onboarding starts fresh and the old expenses are gone.

## Current limitations

Model-based forecasts, spending classification, and receipt, invoice, and bank statement scanning are planned for future releases.

## Android installation

Download the APK attached to this release or use the [FinBuddy website](https://finbuddy.soumyadipnayak.in/). FinBuddy requires Android 8.0 or later.

If the installed build was signed with a different key, Android requires you to uninstall it first. Uninstalling clears that build’s local data, including changes still waiting to sync.
