# FinBuddy MVP checklist

Planned on 2026-12-03. Work will proceed step by step as requested.

## 1. Public website

- [x] Build a simple public site in `finbuddy_pfw/` with HTML, CSS, and JavaScript. Use Tailwind CSS from its CDN distribution and Font Awesome from Cloudflare's CDN.
- [x] Link the Home page download to the APK from the latest GitHub release.
- [x] Add draft Terms and Privacy pages for review.
- [x] Deploy to GitHub Pages from `main`. The site is live at [finbuddy.soumyadipnayak.in](https://finbuddy.soumyadipnayak.in/).

## 2. Sign-in disclaimer

- [x] Add a disclaimer below the app's Sign in button with links to the public Terms and Privacy pages.

## 3. Settings

- [x] Replace the Home header's sign-out control with a Settings button that opens a new screen.
- [x] Include Profile, Terms, Privacy, Help, and a red Log out action. Terms and Privacy open the public site, and Help opens a support email draft.

## 4. FastAPI and Neon setup

- [x] Provision a PostgreSQL instance on Neon and start the FastAPI service.
- [x] Connect FastAPI to the Neon development database using the runtime role.
- [x] Establish the mobile app's initial connection to FastAPI.

## 5. Cloud schema and authorization

- [x] Create three initial PostgreSQL tables and their migrations. Store account settings, `user_category`, and nullable `onboarding_complete` on `users`. Seed the reserved `monthly_expense` category and store one onboarding row per user and month in `expenses`. Use `NULL` for a skipped month's amount and keep these rows separate from regular ledger transactions.
- [x] Build the endpoints needed for onboarding, finance data sync, and account deletion.
- [x] Derive `onboarded` in `GET /v1/me/bootstrap` from whether `users.onboarding_complete` has a value. Set that timestamp in the same transaction that saves the onboarding data in `PUT /v1/me/onboarding`.
- [x] Send the Auth0 access token from the app. Validate the token in FastAPI and scope data access to the authenticated user.
- [x] Apply the migration on Neon and verify the three tables, category seed, indexes, and runtime grants.
- [x] Verify an Android sign-in with the configured audience against the local development API.

## 6. First-time onboarding and sign-in sync

- [x] On every sign-in, fetch the user's data from PostgreSQL through FastAPI and load it into the user's local SQLite records before selecting the next screen.
- [x] Show onboarding between sign-in and Home when the local SQLite user record has `onboarded: false`. Collect income and one approximate spending total for each of the previous six completed calendar months in the user's time zone. Allow at most two skipped months and validate the same minimum of four supplied totals on the server. Treat an explicit zero as a supplied total.
- [x] On completion, save the onboarding data and completion timestamp in cloud PostgreSQL, then mark the synced user as onboarded in local SQLite. Route onboarded users to Home.
- [x] Show supplied onboarding totals as Monthly expense rows under their months on Expenses. Include explicit zeroes and exclude skipped months from the list and onboarding estimates from regular spending totals.
- [x] Let users edit monthly income from Profile, save changes immediately in SQLite, and queue per-account cloud updates for background retry.

## 7. Add expense modal

- [x] Add a disabled receipt upload field above the manual form. Invoice and bank statement scanning is deferred until after the MVP.
- [x] Add a manual expense form with category, description, amount, and a date picker. Save through FastAPI and refresh Home and Expenses from SQLite.
- [x] Edit and delete regular expenses from Home and Expenses. Sync cloud modification timestamps into SQLite and exclude deleted expenses from the ledger and totals.
- [x] Save expense changes to SQLite immediately and retry queued cloud mutations while signed in. Keep each expense's changes in order and reuse its cloud ID across retries.
- [x] Use 70% of the user's saved monthly income as the expected expenses until a monthly model forecast is available.

## 7a. Production API and Android release (moved up from Goal 11)

- [x] Deploy the production FastAPI service and configure its URL for Android production builds. The configured endpoint returns a healthy response.
- [x] Build the production APK from `main` with GitHub Actions. The public v1.5.0 release contains `release.apk`, which matches the website's download link.
- [x] Verify the production PostgreSQL connection with an authenticated check.

## 8. Profile and data deletion

- [x] Add a Profile screen under Settings with Delete Data as its only action for the MVP.
- [x] Connect confirmed deletion to the authenticated API, which removes the Auth0 account and cloud finance records while retaining an account deletion marker. Clear this account's SQLite data and stored credentials after server confirmation.
- [x] Verify end-to-end deletion on Android through local FastAPI, Neon develop, and the Auth0 Management API using an account explicitly approved for deletion.
- [x] Allow the same social identity to re-register after fresh authentication. Keep pre-deletion sessions blocked after onboarding.
- [x] Apply migration 003, deploy the Auth0 Post Login Action, and verify same-provider re-registration on Android.

## 9. ML models

- [ ] **Onboarding classifier.** Use income and six monthly spending totals to establish a baseline for the two ongoing models. When preparing the model input, fill each skipped month with the arithmetic mean of the supplied totals, including any explicit zero. Keep skipped amounts as `NULL` in PostgreSQL.
- [ ] **Monthly prediction model (regression).** On the user's first sign-in in each new month in their time zone, estimate the month's budget from past data. Store the opening estimate and reuse it on subsequent launches that month.
- [ ] **Expense classifier.** When the user adds expenses, classify them as okay (green), moderate (yellow), or too much (red). Use the expense amount, category, days remaining in the month, and expected spending remaining for the month.
- [ ] Define behavior for sparse history and thresholds for the spending classifications before implementation.

## 10. Model hosting

- [ ] Deploy the trained models to a Hugging Face Space using Gradio and ZeroGPU.
- [ ] Connect FastAPI to the hosted inference endpoints.
