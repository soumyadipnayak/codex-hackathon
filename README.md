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

## Roadmap

The MVP plan includes manual expense entry, onboarding, profile and data deletion, and account-scoped cloud sync through FastAPI and Neon PostgreSQL. Planned spending models cover the onboarding baseline, a monthly budget forecast, and feedback when adding an expense. The [MVP checklist](Agents-Checklist.md) tracks the implementation and planned deployment.

## License

[MIT](LICENSE) · Copyright © 2026 Soumyadip Nayak
