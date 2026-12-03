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
- [x] Include Profile, Terms, Privacy, Help, and a red Log out action. Terms and Privacy open the public site, Help opens a support email draft, and Profile is marked Coming soon until step 7.

## 4. FastAPI and Neon setup

- [x] Provision a PostgreSQL instance on Neon and start the FastAPI service.
- [x] Connect FastAPI to the Neon development database using the runtime role.
- [x] Establish the mobile app's initial connection to FastAPI.

## 5. Cloud schema and authorization

- [ ] Create the PostgreSQL tables and migrations needed for users, onboarding, categories, and expenses.
- [ ] Build the endpoints needed for onboarding, finance data sync, and account deletion.
- [ ] Send the Auth0 access token from the app. Validate the token in FastAPI and scope data access to the authenticated user.

## 6. First-time onboarding and sign-in sync

- [ ] On every sign-in, fetch the user's data from PostgreSQL through FastAPI and load it into the user's local SQLite records before selecting the next screen.
- [ ] Show onboarding between sign-in and Home when the local SQLite user record has `onboarded: false`. Collect income and the previous six months of expenses by category.
- [ ] On completion, save the onboarding data and set `onboarded` to `true` in both local SQLite and cloud PostgreSQL. Route onboarded users to Home.

## 7. Profile and data deletion

- [ ] Add a Profile screen under Settings with Delete Data as its only action for the MVP.
- [ ] Delete the authenticated user's records from local SQLite and cloud PostgreSQL, and remove the user's account from Auth0.

## 8. Add expense modal

- [ ] Add a disabled file-drop field above the manual form. Invoice and bank statement scanning is deferred until after the MVP.
- [ ] Add a manual expense form with category, description, amount, and date.

## 9. ML models

- [ ] **Onboarding classifier.** Use total income and past monthly expenses by category to establish a baseline for the two ongoing models.
- [ ] **Monthly prediction model (regression).** On the user's first sign-in in each new month in their time zone, estimate the month's budget from past data. Store the opening estimate and reuse it on subsequent launches that month.
- [ ] **Expense classifier.** When the user adds expenses, classify them as okay (green), moderate (yellow), or too much (red). Use the expense amount, category, days remaining in the month, and expected spending remaining for the month.
- [ ] Define behavior for sparse history and thresholds for the spending classifications before implementation.

## 10. Model hosting

- [ ] Deploy the trained models to a Hugging Face Space using Gradio and ZeroGPU.
- [ ] Connect FastAPI to the hosted inference endpoints.

## 11. Production API and Android release

- [ ] Deploy FastAPI to Render and configure the production service connections.
- [ ] Create a GitHub Actions workflow that builds the Android release APK from `main` with the production endpoints and publishes it to GitHub Releases for the website download.
