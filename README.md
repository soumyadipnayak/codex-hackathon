# FinBuddy

FinBuddy is an Android-first personal finance app for seeing where your money goes. It brings monthly spending, category breakdowns, and recent expenses together in one dashboard. It saves expense changes on the device and syncs them through a FastAPI backend hosted on Render with PostgreSQL on Neon.

[Public website](https://finbuddy.soumyadipnayak.in/) · [GitHub Releases](https://github.com/soumyadipnayak/codex-hackathon/releases) · [MVP roadmap](Agents-Checklist.md)

## What works today

- **Home** shows monthly spending, spending by category, recent expenses, and the remaining budget. The expected budget defaults to 70% of saved monthly income until a model forecast is available.
- **Expenses** supports adding, editing, and deleting regular expenses. History is loaded in batches from SQLite. Monthly spending totals exclude deleted expenses and onboarding estimates.
- **Onboarding** collects monthly income and estimates for the previous six completed months. Users can skip two months or enter zero for a month with no spending. Supplied estimates appear under their months in Expenses.
- **Offline and sync** lets users with a restored session and completed onboarding cached on the device open Home and record expenses offline. Changes appear after the local save, survive restarts, and sync when connected while the app is active. First-time sign-in and onboarding require a connection.
- **Account and settings** includes Auth0 sign-in, session restoration, and logout, plus access to Profile, Terms, Privacy, and Help. Under Profile, users can delete their finance data and FinBuddy Auth0 identity. A fresh sign-in with the same social login can start a new account with an empty ledger.

## Tech stack

| Area | Technology |
| --- | --- |
| Mobile app | React Native, Expo SDK 58, Expo Router, TypeScript |
| Authentication | Auth0 Universal Login via `react-native-auth0` |
| Local data | SQLite via `expo-sqlite`, with amounts stored in integer minor units and an explicit currency |
| Backend API | Python, FastAPI, and Uvicorn, hosted on Render |
| Cloud data | PostgreSQL hosted on Neon, accessed from FastAPI via Psycopg |
| Public website | HTML, CSS, JavaScript, Tailwind CSS, and Font Awesome |
| Hosting and builds | GitHub Pages for the website, GitHub Actions and Expo Build for Android APKs |

## Repository layout

| Path | Contents |
| --- | --- |
| [`finbuddy/`](finbuddy/) | Expo app, native build configuration, and npm lockfile |
| [`finbuddy/src/app/`](finbuddy/src/app/) | App routes and navigation |
| [`finbuddy/src/finance/`](finbuddy/src/finance/) | SQLite schema, expense queries, and budget calculations |
| [`finbuddy_api/`](finbuddy_api/) | FastAPI service, Auth0 token validation, and PostgreSQL data access |
| [`database/migrations/`](database/migrations/) | Neon PostgreSQL schema migrations |
| [`auth0/`](auth0/) | Auth0 Post Login Action for social re-registration |
| [`finbuddy_pfw/`](finbuddy_pfw/) | Static website with Home, Terms, and Privacy pages |
| [`.github/workflows/`](.github/workflows/) | Website deployment and Android release workflows |
| [`changelog.md`](changelog.md) | Android release notes and testing guidance |

## Architecture

Auth0 handles sign-in and session restoration. Expo Router keeps Home, Expenses, and Settings behind the signed-in session. The app uses the Auth0 account ID to select the corresponding records in the device’s SQLite database.

FastAPI validates Auth0 access tokens and scopes cloud queries to the signed-in account. Expense changes and their pending sync operations are saved together in SQLite. The app retries pending operations in order per expense and reuses the same expense ID across retries.

Home reads four recent expenses. Expenses retrieves older records in 40-row batches, sorted by date and ID. Both screens share monthly totals calculated in SQLite, so browsing more pages leaves the spending total consistent.

The public site is a separate static project. It hosts the product overview and the Terms and Privacy pages linked from the app.

## Deployment and releases

- The [website workflow](.github/workflows/deploy-finbuddy-pfw.yml) deploys the static site from `main` to GitHub Pages.
- The manual [Android alpha workflow](.github/workflows/draft-android-alpha.yml) uses Expo Build to produce a signed APK from `develop` and attaches it to a draft GitHub prerelease. The release body comes from [the changelog](changelog.md).
- The manual [Android production workflow](.github/workflows/draft-android-production.yml) builds a signed AAB from `main`, generates a signed `release.apk` from the same bundle for the website download, and attaches both to a draft GitHub release using [the changelog](changelog.md). It then uploads the AAB and signing material to PhonePe Appstore for `com.finbuddy.app`. Check the version in the PhonePe Developer Console for its review and publication status. [PhonePe API reference](https://developer.phonepeappstore.com/docs/devTools) · [AAB upload guide](https://developer.phonepeappstore.com/docs/aab)
- In GitHub Actions, set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_AUTH0_AUDIENCE` for `develop` (alpha) and `prod` (production). Use the corresponding Render service URL and Auth0 API identifier. The shared build workflow requires both values before it starts an EAS build.
- Set `EXPO_PUBLIC_AUTH0_DOMAIN`, `EXPO_PUBLIC_AUTH0_CLIENT_ID`, `FINBUDDY_EAS_OWNER`, and `FINBUDDY_EAS_PROJECT_ID` as GitHub variables. Shared values can live at repository level, and individual environments can override them. The workflows use the existing `EXPO_TOKEN` secret.

Add the raw PhonePe Developer Console token as `PHONEPE_APPSTORE_API_TOKEN` under **Settings → Environments → prod → Environment secrets**. The workflow adds the `O-Bearer` prefix. Expo supplies the existing production keystore as part of the local build. A production-only build hook makes it available to the APK generation and PhonePe upload steps in a private runner directory, and the job removes those temporary files afterward. Make sure the Expo signing key matches the key used for the app published on PhonePe.

If the PhonePe request fails after the GitHub draft was created, check whether the version reached the Developer Console. The draft retains the AAB for a manual upload if needed.

## Cloud finance setup

1. As schema owner, apply any outstanding migrations in order on the target Neon branch before deploying the API. Start with [001 finance schema](database/migrations/001_finance.sql), followed by [002 expense deletion timestamps](database/migrations/002_expense_deletion_timestamp.sql) and [003 account re-registration](database/migrations/003_account_reregistration.sql). The `finbuddy_api` runtime role must already exist.
2. Set `EXPO_PUBLIC_AUTH0_AUDIENCE` to the same Auth0 API identifier as FastAPI's `AUTH0_AUDIENCE`. Use the app's ignored `.env.local` for local builds and the `develop` and `prod` GitHub environments for releases. The audience is independent of the API base URL. If the API uses Per-app authorization, grant the FinBuddy native application User-Delegated Access in Auth0. Sign in again to replace credentials issued before the audience was configured. [Auth0 application access policies](https://auth0.com/docs/get-started/apis/api-access-policies-for-applications)
3. In a development or alpha app with the audience configured, use **Settings → API connection** to verify that FastAPI accepts the signed-in user's access token.

If an Android build signs in through the Auth0 custom domain, set `AUTH0_CUSTOM_ISSUER=https://auth.finbuddy.soumyadipnayak.in/` on its Render API service. Keep `AUTH0_ISSUER` on the canonical tenant domain and keep the same API audience. The API validates both issuers with the same tenant's signing keys and uses the canonical issuer to look up existing accounts. [Auth0 custom domains](https://auth0.com/blog/custom-domains-complete-guide/)

FastAPI serves `/docs`, `/redoc`, and `/openapi.json` only when `ENV=local` is set in the server process environment. In PowerShell, run `$env:ENV = 'local'` before starting the local API in the same terminal.

Account deletion in Settings → Profile uses `DELETE /v1/me`. Enable it with a dedicated Auth0 Machine-to-Machine application authorized for the **Auth0 Management API** with the `delete:users` permission. On each Render FastAPI service, set `AUTH0_MANAGEMENT_ISSUER` to the canonical tenant URL with a trailing slash and add `AUTH0_MANAGEMENT_CLIENT_ID` and `AUTH0_MANAGEMENT_CLIENT_SECRET`. Those credentials belong to the backend environment. For local development, use the ignored `finbuddy_api/.env` and restart FastAPI after adding the values. [Backend environment example](finbuddy_api/.env.example) · [Auth0 delete user API](https://auth0.com/docs/api/management/v2/users/delete-users-by-id)

The API returns 503 before changing account data if the Management credentials are missing. Once configured, it removes regular expenses and onboarding estimates and clears the financial profile in one PostgreSQL transaction. It retains an account deletion marker with the Auth0 issuer and subject to block outstanding access tokens. It then asks Auth0 to delete the identity. If Auth0 is temporarily unavailable, the cloud data stays deleted and the user can retry account deletion. After both steps succeed, the app clears that account's local data, queued expenses, and stored session.

To allow re-registration with the same social login, apply [migration 003](database/migrations/003_account_reregistration.sql) as the schema owner before updating FastAPI. In Auth0, create a custom **Post Login** Action using [finbuddy-post-login.js](auth0/finbuddy-post-login.js). Set the Action secret `FINBUDDY_CLIENT_ID` to the native app's client ID, deploy the Action, and add it to the Login flow. The Action supplies the Auth0 session's last authentication time on access tokens issued through the interactive login flow. A deleted identity can start onboarding again once Auth0 deletion has completed and its signed authentication time is later than deletion. FinBuddy keeps that cutoff after re-registration and rejects older sessions. [Auth0 session timestamp reference](https://support.auth0.com/center/s/article/Difference-between-the-properties-of-event-session-in-a-post-login-Action)

The public `/health` endpoint is the app and deployment readiness probe. To enable the operations-only `/health/db` endpoint, set the server-side secret `HEALTH_DB_TOKEN` and send it as `Authorization: Bearer <token>`. The database probe returns 404 when the secret is unset.

## Roadmap

Planned spending models cover the onboarding baseline, a monthly budget forecast, and feedback when adding an expense. The [MVP checklist](Agents-Checklist.md) tracks implementation and deployment status.

## License

[MIT](LICENSE) · Copyright © 2026 Soumyadip Nayak
