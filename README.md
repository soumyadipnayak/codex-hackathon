# FinBuddy

FinBuddy is an Android-first personal finance app for seeing where your money goes. It brings monthly spending, category breakdowns, and recent expenses together in one dashboard. New accounts start with an empty expense history and no budget forecast.

[Public website](https://finbuddy.soumyadipnayak.in/) · [GitHub Releases](https://github.com/soumyadipnayak/codex-hackathon/releases) · [MVP roadmap](Agents-Checklist.md)

## What works today

- **Home** shows monthly spending, spending by category, and recent expenses. The remaining budget appears when a forecast is available.
- **Expenses** loads history from SQLite in batches as you scroll. Monthly totals include all records for the month.
- **Account** supports Auth0 sign-in, session restoration, and logout. Finance records are stored on the device and scoped to the signed-in account.
- **Settings** links to the public Terms and Privacy pages and opens a support email draft.

Add expense and Profile are placeholders in the alpha.

## Tech stack

| Area | Technology |
| --- | --- |
| Mobile app | React Native, Expo SDK 58, Expo Router, TypeScript |
| Authentication | Auth0 Universal Login via `react-native-auth0` |
| Local data | SQLite via `expo-sqlite`, with amounts stored in integer minor units and an explicit currency |
| Public website | HTML, CSS, JavaScript, Tailwind CSS, and Font Awesome |
| Hosting and builds | GitHub Pages for the website, GitHub Actions and Expo Build for Android APKs |

## Repository layout

| Path | Contents |
| --- | --- |
| [`finbuddy/`](finbuddy/) | Expo app, native build configuration, and npm lockfile |
| [`finbuddy/src/app/`](finbuddy/src/app/) | App routes and navigation |
| [`finbuddy/src/finance/`](finbuddy/src/finance/) | SQLite schema, expense queries, and budget calculations |
| [`finbuddy_pfw/`](finbuddy_pfw/) | Static website with Home, Terms, and Privacy pages |
| [`.github/workflows/`](.github/workflows/) | Website deployment and Android release workflows |
| [`changelog.md`](changelog.md) | Android release notes and testing guidance |

## Architecture

Auth0 handles sign-in and session restoration. Expo Router keeps Home, Expenses, and Settings behind the signed-in session. The app uses the Auth0 account ID to select the corresponding records in the device’s SQLite database.

Home reads four recent expenses. Expenses retrieves older records in 40-row batches, sorted by date and ID. Both screens share monthly totals calculated in SQLite, so browsing more pages leaves the spending total consistent.

The public site is a separate static project. It hosts the product overview and the Terms and Privacy pages linked from the app.

## Deployment and releases

- The [website workflow](.github/workflows/deploy-finbuddy-pfw.yml) deploys the static site from `main` to GitHub Pages.
- The manual [Android alpha workflow](.github/workflows/draft-android-alpha.yml) uses Expo Build to produce a signed APK from `develop` and attaches it to a draft GitHub prerelease. The release body comes from [the changelog](changelog.md).
- The manual [Android production workflow](.github/workflows/draft-android-production.yml) builds a signed APK from `main` and attaches it to a draft stable release. It uses the same [changelog](changelog.md) for the release body.
- Set `EXPO_PUBLIC_API_URL` in the `develop` GitHub environment for alpha builds and in `prod` for production builds.

## Cloud finance setup

1. Run the [initial finance migration](database/migrations/001_finance.sql) and then the [expense deletion migration](database/migrations/002_expense_deletion_timestamp.sql) as the schema owner in the `finbuddy` database on the target Neon branch. If the initial migration has already run, apply only the expense deletion migration before deploying the updated API. The `finbuddy_api` runtime role must already exist.
2. Set `EXPO_PUBLIC_AUTH0_AUDIENCE` to the same Auth0 API identifier as FastAPI's `AUTH0_AUDIENCE`. Use the app's ignored `.env.local` for local builds and the `develop` and `prod` GitHub environments for releases. The audience is independent of the API base URL. If the API uses Per-app authorization, grant the FinBuddy native application User-Delegated Access in Auth0. Sign in again to replace credentials issued before the audience was configured. [Auth0 application access policies](https://auth0.com/docs/get-started/apis/api-access-policies-for-applications)
3. In a development or alpha app with the audience configured, use **Settings → API connection** to verify that FastAPI accepts the signed-in user's access token. The backend API contract is available in its OpenAPI docs.

The account deletion endpoint uses optional backend-only Auth0 Management API credentials documented in [the backend environment example](finbuddy_api/.env.example). Without those credentials, the deletion endpoint returns 503 before changing account data. The app's account deletion screen is part of Goal 8.

The public `/health` endpoint is the app and deployment readiness probe. To enable the operations-only `/health/db` endpoint, set the server-side secret `HEALTH_DB_TOKEN` and send it as `Authorization: Bearer <token>`. The database probe returns 404 when the secret is unset.

## Roadmap

The MVP plan includes manual expense entry, onboarding, profile and data deletion, and account-scoped cloud sync through FastAPI and Neon PostgreSQL. Planned spending models cover the onboarding baseline, a monthly budget forecast, and feedback when adding an expense. The [MVP checklist](Agents-Checklist.md) tracks the implementation and planned deployment.

## License

[MIT](LICENSE) · Copyright © 2026 Soumyadip Nayak
