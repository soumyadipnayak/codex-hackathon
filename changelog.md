# FinBuddy for Android

FinBuddy is now fully usable for everyday expense tracking and personal finance management, with secure authentication, cloud synchronization, first-time onboarding, and manual expense recording.

## What's new

### Account onboarding
- New users are guided through a first-time onboarding experience.
- Set your monthly income and provide approximate spending totals for the previous six completed calendar months.
- Skip up to two months if historical spending information is unavailable.

### Cloud storage and synchronization
- Finance records are securely stored in Neon PostgreSQL through the FastAPI backend.
- Account data is automatically synchronized with local SQLite storage upon sign-in and session restoration.
- Auth0 authentication ensures that users can only access their own financial records.
- Previously onboarded users are taken directly to Home after successful synchronization.

### Expense management
- Add expenses manually with a category, description, amount, and date.
- Newly recorded expenses are saved to the cloud and reflected on the Home and Expenses screens.
- Historical monthly spending provided during onboarding is displayed separately from regular transactions.
- Monthly income is used as the expected monthly expenditure until ML-powered predictions become available.

### Settings and public website
- Access Terms, Privacy, Help, and Log out from Settings.
- View the installed app version at the bottom of Settings.
- Alpha builds include an API connection diagnostic.
- Download the latest published release from the [official FinBuddy website](https://finbuddy.soumyadipnayak.in/).

## What to test

- Sign in with a new account and complete onboarding.
- Verify that onboarding allows up to two skipped months and accepts zero as a valid spending amount.
- Add an expense and verify that Home and Expenses reflect the updated records.
- Log out and sign back in to verify cloud synchronization.
- Restart the application and confirm that completed onboarding is not repeated.
- Verify that Settings displays the correct app version.

## Current limitations

The core personal finance tracking experience is functional. The following features are planned for future releases:

- Profile management and account data deletion.
- ML-powered financial profiling.
- Intelligent monthly expenditure predictions.
- Expense classification and spending insights.
- Automated receipt, invoice, and bank statement scanning.

## Android installation

Download the APK attached to this release and open it on a device running Android 8.0 or later.

If you already have a FinBuddy development build signed with a different key, Android requires you to uninstall it before installing this release. Uninstalling clears that build's local data.