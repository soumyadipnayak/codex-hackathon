# Agent Notes

Chronological log of major project steps. Timestamps are in UTC.

## 2026-12-02 14:13 UTC

- Added the contributor guide `AGENTS.md` describing the planned React Native and Expo finance app, anticipated workflows, conventions, testing, and architecture.
- Established this file as the chronological record for future major project steps.

## 2026-12-02 14:33 UTC

- Added the Expo app under `finbuddy/` (Expo Router, TypeScript, and Android-ready starter tabs); project name is `finbuddy`.
- Replaced the starter Home route with a sample personal finance dashboard featuring budget progress, balances, spending insight, category breakdown, recent activity, and an Add expense affordance.
- Updated contributor and starter README guidance to use Yarn and match the app's actual folder structure. Figures shown on the dashboard are sample data.
- Kept `yarn.lock` as the package lock and removed the leftover npm `package-lock.json`.

## 2026-12-02 18:17 UTC

- Wrote the root `AGENTS.md` for the existing FinBuddy app, covering Android-first development, planned Auth0 authentication, local SQLite storage, and two on-device spending and budget predictions. Recorded Python as a tentative training choice and the inference runtime as undecided.
- Documented critical test scenarios, version-specific debugging, and the requirement to append a work-log entry after every task.
- The current app snapshot contains `finbuddy/package-lock.json` and no `yarn.lock`. Left dependency setup outside this documentation task.
- Ran the baseline TypeScript check. It reported missing CSS declarations for `animated-icon.web.tsx` and `theme.ts`, plus an incompatible ref in `app-tabs.web.tsx`. Expo lint would bootstrap missing ESLint dependencies and config. There is no test suite configured.

## 2026-12-02 18:19 UTC

- Verified JDK 19.0.2 on `PATH` and via `JAVA_HOME`, plus Android SDK package metadata under `ANDROID_HOME`. Installed packages include Build-Tools 36.0.0 and 37.0.0, CMake 3.22.1, NDK 27.1.12297006, Platform-Tools 37.0.3, and Android platforms 36 and 37.0 (both revision 2).
- Verified that `adb devices -l` detects an authorized Samsung SM-A505F. The sandboxed command could not start the ADB daemon. It started successfully on the authorized retry.
- Device and tool detection succeeded. The Android build and on-device smoke test are pending.

## 2026-12-02 18:24 UTC

- Ran `npm.cmd run android -- --localhost` from `finbuddy/`. The approved run installed Expo Go, connected Metro over ADB USB reverse, and bundled the Android app successfully.
- Confirmed on the Samsung SM-A505F that the current Home route renders the Expo welcome template and displays the Home and Explore tabs. Left Metro running on port 8081.
- Configured ESLint through Expo using the existing npm lockfile. Fixed the starter's TypeScript CSS declarations and web tab ref typing, and updated its web color-scheme hook to preserve the light server snapshot while observing client appearance changes. Expo lint and TypeScript checks passed.

## 2026-12-02 18:42 UTC

- Added Auth0 Universal Login, protected the existing Home and Explore routes, and added sign-out. Stored the tenant settings in ignored local configuration and documented callback setup and device test scenarios. Auth0's native Android library raised the minimum to API 26.
- Lint, typecheck, five config scenarios, Android JavaScript bundling, and the web mobile sign-in notice passed. The Android development build hit Windows Ninja path-length and NDK linker errors. The retry with the copied NDK was declined, so the on-device Auth0 flow remains unverified.
- Verified that `C:\fb-eee7a` (including the NDK copy in `ndk27`), `%TEMP%\fb-2ad20d`, and the earlier `%TEMP%\finbuddy-smoke-4xG90L` screenshot folder still exist. Expo also generated `finbuddy/android` in the workspace. The temporary `X:` mapping was removed.

## 2026-12-02 18:48 UTC

- Fixed the `A0Auth0` startup crash in Expo Go by checking native module registration before loading the Auth0 SDK. When the module is absent, FinBuddy displays a development-build message and keeps the signed-in routes locked. [Auth0 Expo quickstart](https://auth0.com/docs/quickstart/native/react-native-expo#troubleshooting-advanced)
- Passed lint, typecheck, and five isolated SDK-loading checks. Launched the updated app in Expo Go on the Samsung and verified the development-build message in the on-device UI. Auth0 sign-in still requires a development build containing the native module.

## 2026-12-02 19:05 UTC

- Fixed the Windows Android build by using Ninja 1.12.1 and the existing space-free NDK copy. The APK built and installed from the short-path folder, then `app:assembleDebug` also passed in the original workspace after configuring ignored `android/local.properties` to use the same tools. The local settings point to tool copies under `C:\fb-eee7a`. [Windows build guide](https://docs.swmansion.com/react-native-reanimated/docs/guides/building-on-windows/)
- Connected the installed FinBuddy development build to the workspace Metro server using ADB reverse. A cold launch over USB recovered from the initial blank screen. After adding the profile dependency, a fresh Metro session on port 8083 resolved a stale JavaScript module reference.
- Replaced the Expo welcome screen with the signed-in Auth0 profile and requested the `profile` and `email` claims. The avatar tries the Auth0 photo, then Gravatar using a SHA-256 hash of the normalized email, then initials. Users without profile data see a default display name and initials. [Gravatar avatar API](https://docs.gravatar.com/sdk/images/)
- Lint, typecheck, and five profile cases passed. Verified the profile fallback, Sign out, and both tabs on the Samsung with an existing session. A fresh sign-in with the new scopes is needed to verify a real avatar on-device.

## 2026-12-02 19:27 UTC

- Redesigned the login and related session-status screens with a green FinBuddy palette, light and dark styles, and Font Awesome Free Solid icons loaded through Expo Font. Preserved the existing Auth0 authorization flow and profile scopes.
- Fixed the cancellation banner by checking Auth0's normalized `WebAuthError.type`. Updated the web Home tab href to the route group's typed path after Expo regenerated route types.
- Passed lint, TypeScript, and eight text contrast checks. Verified the dark login UI and icons on the Samsung. The button opened the Auth0 browser, and cancelling returned to the ready login screen with Home and Explore hidden. A fresh account sign-in was outside this UI smoke test.

## 2026-12-02 19:46 UTC

- Redesigned Home with the shared green theme, Auth0 profile avatar, device-local greeting, and a disabled add-expense placeholder. Replaced Explore with Expenses. The recent list and full Expenses page share the same static records and use Font Awesome icons for Food, Bills, Rent, and Misc.
- Added the monthly pie chart and category values. The chart renders fully red at and above the expected total, and the balance is negative when overspent. Demo amounts use integer INR minor units and document-shaped fixtures. NoSQL persistence is planned.
- Passed lint and TypeScript. Ran fixture totals, date and currency filtering, ten greeting boundaries, and checks for the fully used and overspent chart states. Verified the populated Home on the Samsung, including the avatar and category slices, and used both View more and the bottom tabs to reach Expenses.

## 2026-12-02 20:02 UTC

- Added Expo SQLite with `users`, `categories`, and `expenses` tables. Expenses reference their owner and category through enforced foreign keys. The app loads profile, category icons, and expenses for the active Auth0 account.
- Removed `src/finance/demo-finance.ts`. Moved the eight original sample expenses into a transactional SQLite seed that runs once per account. Stored the sample ₹35,000 forecast and its month on the user row to keep the schema to three tables.
- Moved Sign out into the Home header beside Add expense. Rebuilt and installed the native development app from the original workspace and verified both header controls, the SQLite file, both finance screens, and the same seed values after a cold launch on the Samsung.
- Passed lint, TypeScript, and SQLite checks for initialization, seed totals, date ordering, account isolation, invalid foreign keys and amounts, no re-seeding after deletion, and rollback after a failed seed.

## 2026-12-03 05:33 UTC

- Replaced the Expo launcher and splash artwork with a mint FinBuddy wallet. The built-in ImageGen artwork was exported to `finbuddy/assets/images/finbuddy-icon.png` and transparent foreground and monochrome variants in the same folder. The iOS launcher inherits the top-level icon and the web favicon shares it.
- Audited the asset references. `app.json` now points only to the three FinBuddy PNGs. The previous Expo launcher and splash assets are unreferenced. The tab, React, and tutorial images appear only in the optional reset script. Expo logo and badge images still have references in unused starter components. The starter files are still on disk.
- Passed lint, TypeScript, asset sizing, PNG transparency, and adaptive mask checks. Expo prebuild regenerated the Android resources. Gradle built and installed the APK on the Samsung, and the app reached its main UI after a cold launch. Verified the adaptive resources in the APK and the ICO favicon served by Metro. iOS was configured but its native build was not run.

Built-in ImageGen prompt used for the artwork.

> Use case: logo-brand. Asset type: square mobile app icon foreground for FinBuddy, a personal finance app. On a genuinely transparent square canvas, draw one centered, flat mint-green (#C4EF9F) wallet mark with a rounded silhouette and a small circular clasp cut out to transparency. A single diagonal offset card tucked behind the wallet gives the mark a distinct silhouette. Use crisp, bold shapes and keep every visible pixel inside the central 60% of the square so Android launcher masks can crop safely. The wallet and card should read at 24 px. Solid mint only, with transparent negative space. No background tile, border, glow, text, gradients, shadows, or mockup.

## 2026-12-03 05:43 UTC

- Removed 23 starter asset files and their empty directories. Only the three `finbuddy-icon*.png` files remain in `finbuddy/assets/`. Removed the unused starter artwork components and reset-script references.
- Verified the icon hashes, Expo asset paths, Android Metro bundle, web favicon, reset-script syntax, lint, and TypeScript. The web login smoke check encountered the existing `expo-sqlite` WebAssembly resolution error.

## 2026-12-03 05:48 UTC

- Reviewed the restored Expo reset script. All assets it listed had already been removed, and its full reset would replace FinBuddy's source with blank screens. Deleted the script and its npm command, plus four unreferenced starter components.
- Verified that the FinBuddy routes, SQLite code, and three icon assets remain in place. No references to the removed boilerplate remain. Lint, TypeScript, and Android Metro bundling passed.

## 2026-12-03 05:57 UTC

- Investigated GitHub PR #1 from develop to main. GitHub reported a clean merge blocked by branch policy, verified the PR commit signature, and confirmed that Restrict updates is active on main and the CLI account is eligible to bypass it.
- Identified Restrict updates as the likely blocker for a standard merge. The ruleset and PR were left unchanged.

## 2026-12-03 08:56 UTC

- Captured the requested MVP rollout in `Agents-Checklist.md`, including the public site, Android changes, cloud data and Auth0, onboarding, data deletion, expense entry, three ML models, and production deployment.
- Corrected the duplicate numbering and kept the work in the requested order. Used the existing Home sign-out control as the entry point to replace with Settings and carried over the contributor guide's stored monthly forecast behavior.
- Reviewed the checklist against the supplied plan and checked the documentation diff for whitespace errors. No implementation or deployment started. App checks were outside this documentation-only task. All MVP items are pending.

## 2026-12-03 12:33 UTC

- Built the static public site in `finbuddy_pfw/` with the app’s light and dark brand colors, wallet artwork, and sample budget and expense totals. Used desktop navigation and a collapsible mobile menu inspired by the personal site, with separate Home, Terms, and Privacy URLs.
- Drafted Terms and Privacy using the current Auth0, Gravatar, and local SQLite behavior. Used the maintainer’s publicly listed personal-site email as the draft contact. The disabled Android APK button shows Coming soon until a release exists.
- Added a GitHub Pages workflow that uploads only `finbuddy_pfw/`. Push triggers are limited to relevant changes on `main`, and the deploy job also checks the full branch ref for manual runs. Updated the MVP checklist. Repository Pages setup, live deployment, legal review, and APK availability are pending. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- Verified all three pages under the GitHub Pages project path in headless Chrome at four viewport widths, including light and dark themes, local links, disabled download, and the mobile menu with Escape. Tested with CDNs blocked for local fallback and confirmed both external CSS URLs returned HTTP 200 separately. Parsed the workflow YAML, checked its branch and artifact conditions, confirmed the icon matches the app asset, and ran JavaScript syntax and Git whitespace checks.

## 2026-12-03 12:56 UTC

- Marked the public website deployment complete after the maintainer configured GitHub Pages. Both legal pages returned HTTP 200 at their direct HTTPS URLs on the custom domain. [Terms of Use](https://finbuddy.soumyadipnayak.in/terms.html) [Privacy Policy](https://finbuddy.soumyadipnayak.in/privacy.html)
- Added a disclaimer directly beneath Continue to sign in, with separate inline Expo Router links and shared public website URL constants. Marked Goal 2 complete in the MVP checklist.
- Passed Expo lint, TypeScript, Git whitespace checks, and Android Metro bundling. On the Samsung SM-A505F, both links opened their respective URLs in Chrome, and Back returned to sign-in. The Auth0 button opened a Chrome Custom Tab and returned to the ready state after cancellation. No credentials were entered. Left the development build on the sign-in screen with Metro on port 8086.

## 2026-12-03 13:02 UTC

- Changed the sign-in greeting to “Welcome to FinBuddy” and centered it in a larger, heavier type style. Replaced the coin wordmark and large decorative artwork in the shared authentication layout with a small, centered copy of the existing FinBuddy wallet logo.
- Passed Expo lint, TypeScript, and Git whitespace checks. Visually verified the centered logo and heading in dark mode on the Samsung SM-A505F and confirmed that the sign-in button and both legal links remained visible. Left the updated screen open on the device.

## 2026-12-03 13:11 UTC

- Replaced Home’s sign-out shortcut with a Settings gear. Added Settings to the signed-in Expo Router stack so the Home and Expenses tabs retain their existing routes. Settings includes a disabled Profile row for Goal 7, Terms and Privacy links using the existing website URLs, Help through the published support email, and a red Log out action backed by the existing Auth0 hook.
- Passed Expo lint, TypeScript, and Git whitespace checks. On the Samsung SM-A505F, opened Settings from Home, verified Back and disabled Profile, opened both legal pages in Chrome, and confirmed Help handed off to Android’s email app chooser. Verified that Log out returned to sign-in and a signed-out Settings deep link could not open the screen. The phone was left signed out after the smoke test.

## 2026-12-03 13:15 UTC

- Reproduced the Home alignment issue on the Samsung. Expo Router’s link wrapper dropped the function-based Pressable styling for the Settings gear and the legal rows. Routed the gear through Expo Router directly and used native external URL handling for the Settings rows. Both Home controls now use the same 44 dp square shell and centered icons.
- Reworked Settings to use the Expenses title typography, the app’s existing card and icon spacing, one grouped list with inset separators, and a distinct red Log out action. Added an in-screen Back button that returns to Home when Settings has no prior route.
- Passed Expo lint, TypeScript, and Git whitespace checks. Visually checked the dark Settings layout on the Samsung and confirmed both Home controls have matching vertical bounds. Verified Back, Terms, Privacy, and Help again, and left the phone signed in on Settings.

## 2026-12-03 13:20 UTC

- Moved Add expense from the Home header to a 56 dp floating button in the lower-right corner. Anchored it to the Home viewport above the tab bar and reserved enough scroll space for the final expense to clear the button. The button is disabled until Goal 8 adds expense entry.
- Used the native Android tab inset and explicit iOS Home inset handling. Put the web tab bar in the layout flow so it reserves its own space below the screen.
- Passed Expo lint, TypeScript, and Git whitespace checks. On the Samsung SM-A505F, verified the button sits above the tab bar, stays fixed while Home scrolls, does nothing when tapped, and is absent from Expenses. Verified the final expense labels scroll above it and that both tabs remain usable. Left Home open. iOS and web layouts were typechecked.

## 2026-12-03 13:22 UTC

- Shared the floating Add expense button, tab insets, and scroll clearance across Home and Expenses. Both tabs show the same disabled button at the lower right until Goal 8 adds expense entry.
- Passed Expo lint, TypeScript, and Git whitespace checks. Verified identical button bounds on both tabs on the Samsung SM-A505F, and confirmed the Expenses list scrolls clear of the fixed button. Left Expenses open on the phone.

## 2026-12-03 13:28 UTC

- Added account-scoped, newest-first SQLite pagination. Expenses loads its first 40 rows on focus and requests older rows near the end of its virtualized list. An extra row detects the end, and the date and integer ID cursor uses the existing index. A failed request preserves the loaded rows and can be retried.
- Limited Home to four recent rows and moved per-category monthly totals into SQLite. Both tabs use the same totals, including records the user has yet to scroll to. Existing databases use the same schema.
- Passed Expo lint, TypeScript, and Git whitespace checks. Exercised the production queries against 12,081 synthetic rows in an isolated SQLite database, including same-date order, index use, 64-bit IDs, empty and exact page sizes, a new record inserted between pages, account isolation, full monthly totals, and month rollover. On the Samsung SM-A505F, verified matching totals across Home and Expenses and reached the oldest sample expense. The phone's eight-row ledger fits on one page.

## 2026-12-03 13:45 UTC

- Added a manual, main-only GitHub Actions workflow for Android alpha releases. It checks for an unused alpha tag, builds a standalone APK through Expo Build using the SDK 58 image and an EAS-managed signing key, checks that the downloaded APK contains the bundled app, and attaches it to a draft prerelease using `changelog.md`. The workflow leaves publication to the maintainer.
- Configured EAS to increment Android build numbers and use the alpha tag as the display version. GitHub Actions supplies the Auth0 domain, native client ID, Expo project owner, and project ID as variables. The Expo access token is the only repository secret this workflow needs. [Expo access tokens](https://docs.expo.dev/accounts/programmatic-access/) [Expo Build from CI](https://docs.expo.dev/build/building-on-ci/)
- Passed Expo lint, TypeScript, Git whitespace, workflow YAML and shell checks, tag and input checks, and Expo Android configuration introspection with synthetic values. No cloud build or release was run. The Expo project link, Android signing credentials, and GitHub Actions settings are pending maintainer setup.

## 2026-12-03 14:39 UTC

- Updated the public website’s Home tagline to “Your all-in-one personal finance manager” and replaced the Android icon with the Font Awesome solid coin stack. Added © 2026 Soumyadip Nayak, linking the name to the personal website, in the footer on Home, Terms, and Privacy.
- Verified all three pages at four viewport widths in headless Chrome with the live CDN stylesheets. Confirmed the coin glyph renders, the footer links point to the intended addresses, the personal site returns HTTP 200, and Git whitespace checks pass. The GitHub Pages workflow will deploy the edits when they reach `main`.

## 2026-12-03 15:04 UTC

- Added a root README covering the FinBuddy alpha, tech stack, repository layout, app and website architecture, release workflows, MVP roadmap, and MIT license. Kept the README at overview level per the maintainer’s request.
- Verified the architecture section, all ten local links, and Git whitespace checks. This was a documentation-only change.

## 2026-12-03 15:39 UTC

- Removed the eight sample expenses and the sample ₹35,000 forecast inserted by the first-sign-in account setup. New accounts have an empty ledger and no forecast. The SQLite schema and default categories are unchanged. Existing local records are preserved because older builds did not tag sample rows.
- Updated the README and next alpha release notes to describe the empty state. Reproduced the old seed in an isolated SQLite database and verified that fresh and repeat sign-in stay empty, a month rollover leaves the forecast unset, and existing account records remain intact. Passed Expo lint, TypeScript, Android bundle export, and Git whitespace checks. A replacement APK has not been built.

## 2026-12-03 15:44 UTC

- Added a manual Android production workflow for unused stable tags on `main`. It uses the EAS production environment with the existing GitHub Actions configuration. Alpha and production share APK build and verification steps. The final step creates a draft GitHub release with generated notes for production or the existing changelog for alpha.
- Passed lint, TypeScript, and Git whitespace checks. Validated workflow YAML and Bash syntax, simulated both release paths, and confirmed that invalid or duplicate tags and build, download, or APK failures prevent draft creation. No cloud build or release was run.

## 2026-12-03 15:47 UTC

- Changed the shared Android workflow to use `changelog.md` as the body for both alpha and production drafts. Updated the changelog wording for both release types and documented the shared source in the README.
- Passed Git whitespace checks and simulated both draft commands to verify that they read the changelog and apply the prerelease flag only to alpha. No cloud build or release was run.

## 2026-12-03 16:29 UTC

- Changed the Expo display name to FinBuddy. Preserved the Expo slug, app identifiers, and the user's workflow edits.
- Verified the Android launcher label through Expo config introspection. Expo lint, TypeScript, and Git whitespace checks passed. No APK was rebuilt.

## 2026-12-03 17:23 UTC

- Added the `finbuddy_api` FastAPI project, a Python 3.14 uv virtual environment, and a locked dependency set. The API provides service and PostgreSQL health checks plus an Auth0 RS256 access-token check that verifies the issuer, audience, expiration, and subject against the tenant's signing keys.
- Supplied Neon SQL for the `develop` branch to create the `finbuddy` database and schema and grant the `finbuddy_api` login table CRUD with future table grants scoped to the migration owner. Added an ignored local `.env` with the mobile app's Auth0 issuer, a proposed API identifier, and a placeholder database URL. [Neon roles](https://neon.com/docs/manage/roles) [Auth0 access tokens](https://auth0.com/docs/quickstart/backend/golang/interactive)
- Passed five automated checks with locally signed JWTs and simulated database responses, a real local Uvicorn HTTP smoke test, lockfile validation, and whitespace checks. Live Neon and Auth0 verification need the development database URL and Auth0 API registration. The mobile app connection remains pending.

## 2026-12-03 17:30 UTC

- Verified live FastAPI connectivity to Neon using the expected database and runtime role with the client requiring TLS. Confirmed the runtime role lacks database creation, temporary table, and neon_superuser privileges. The application schema was absent. Kept the database health endpoint focused on connectivity and identity and documented how the owner can finish the schema grants with the existing database and login.
- Verified the configured Auth0 issuer against live discovery and fetched its RS256 signing keys. Confirmed HTTP 200 for both health endpoints and HTTP 401 for a missing token. All five regression tests passed. A live Auth0 access token and the mobile client connection remain unverified. Updated the MVP checklist for the verified backend work.

## 2026-12-03 17:41 UTC

- Investigated the Auth0 Test token 401. The visible JWT header and issuer matched the configured RS256 issuer, but the API's local environment still used the original proposed audience. Updated the ignored API .env to the requested API subdomain and verified that a fresh settings load uses it.
- All five regression tests passed. The screenshot did not include the token's audience or expiry. A fresh server start and a retry with a real access token remain pending. [Auth0 token validation](https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens)

## 2026-12-03 17:53 UTC

- Added a development-only API connection check under Settings. The mobile client reads `EXPO_PUBLIC_API_URL` and calls `GET /health` with a five-second timeout. The ignored development environment points to `http://192.168.1.196:8000`. The status appears inline, and the check can be retried. Android debug builds use the existing cleartext allowance. The request carries no user data or credentials.
- Verified the app on the signed-in Samsung SM-A505F. Settings displayed Connected, and FastAPI returned HTTP 200 to the phone's Wi-Fi address with USB forwarding disabled for the API. Added a Windows Firewall rule limited to the phone's current IP and TCP port 8000. Left the LAN API running and removed temporary USB API forwarding and the temporary loopback server.
- Passed Expo lint, TypeScript, Git whitespace checks, and targeted client checks for HTTP errors, unexpected responses, and timeout. Marked Step 4 complete. The maintainer separately confirmed that a real Auth0 Test token returned its subject.

## 2026-12-03 17:56 UTC

- Merged the mobile API URL into the existing ignored finbuddy/.env.local and removed the redundant development override. Updated the Android Wi-Fi instructions and gated the API URL read with Expo's development flag.
- Passed Expo lint, TypeScript, and Git whitespace checks. Verified with Android bundle exports that development contains the configured LAN URL and production excludes it.

## 2026-12-03 17:58 UTC

- The maintainer removed the API README and uv.lock and requested a lockfile-free uv workflow. Keep both files absent. Use `uv run --no-sync` with the existing virtual environment and `uv pip install -r pyproject.toml --group dev` for dependency installation. Verified that `uv run --no-sync` imports FastAPI from the project virtual environment and leaves uv.lock absent.

## 2026-12-03 18:10 UTC

- Enabled the public site's Download APK link and removed the Coming soon text and disabled styling. The Home page resolves the APK from the latest published GitHub release, with the latest release page as the fallback. Updated the Terms availability sentence and marked the website download complete in the MVP checklist.
- Verified that the public GitHub API returns v1.0.0 and allows the website origin. A HEAD request to the published asset followed a redirect to HTTP 200 with attachment filename finbuddy-v1.0.0.apk. Passed JavaScript syntax, current and future release selection, fallback, and Git whitespace checks. Website changes remain local to develop. [v1.0.0 release](https://github.com/soumyadipnayak/codex-hackathon/releases/tag/v1.0.0)

## 2026-12-03 18:19 UTC

- Settings now shows the API connection check on local development and EAS alpha builds and the Android app's installed version at the bottom. Alpha enables the check with an HTTPS EXPO_PUBLIC_API_URL in the EAS preview environment. Local Android development still accepts the LAN URL.
- Confirmed that the shared workflow already converts both manual tag inputs to Expo's user-facing version. Exercised the workflow's profile script and Expo's Android version mapping for alpha and production tags. Expo lint, TypeScript, Settings rendering checks for all profiles, Android alpha and production bundle exports, and Git whitespace checks passed.
- Rebuilt and installed the development APK on the Samsung SM-A505F. Settings displayed Version 1.0.0 matching the installed versionName, and the API row showed Connected. No new cloud release was built.

## 2026-12-03 18:22 UTC

- Confirmed that the development FastAPI server binds to 192.168.1.196:8000. The docs returned HTTP 200 through that address, while both localhost and 127.0.0.1 refused the connection. The Android connection check uses the LAN address and requests /health. No server change was needed for the diagnosis.

## 2026-12-03 18:31 UTC

- Prepared Render dashboard settings for the development FastAPI service using the GitHub develop branch, finbuddy_api root directory, Python runtime, and /health health check. Supplied the three application environment variable names for the maintainer to enter in Render. The build command installs directly from pyproject.toml with pip and preserves the lockfile-free setup.
- Installed the API into a clean temporary Python 3.14 environment and started Uvicorn with Render's host and port arguments using sample configuration. Verified HTTP 200 for /health and /docs and HTTP 401 for /auth/me without a token. The five API tests passed. Live verification is pending the Render service URL. [Render FastAPI deployment](https://render.com/docs/deploy-fastapi)

## 2026-12-03 18:33 UTC

- Verified the deployed Render development service. The public /health, /health/db, and /docs endpoints returned HTTP 200. /auth/me returned HTTP 401 without a bearer token, and the root returned HTTP 404 as expected. This verifies the deployed service and its configured Neon connection. [Render API](https://codex-hackathon-hl4f.onrender.com/docs)

## 2026-12-03 18:45 UTC

- Added a development Render deploy job after the successful main-branch Android alpha build. The job checks out the same commit, runs FastAPI tests, and queues that SHA via the optional RENDER_DEV_DEPLOY_HOOK_URL GitHub secret. Verified workflow YAML and simulated the missing secret, pinned request, and HTTP failure. All five API tests passed. No live deploy was triggered. [Render deploy hooks](https://render.com/docs/deploy-hooks)
- Verified the custom development hostname's TLS certificate includes the exact name and that /health, /health/db, and /docs return HTTP 200 over HTTPS. Explained the Cloudflare wildcard coverage warning and Render's Save and deploy option for rotated environment variables. No DNS or Render settings were changed. [Cloudflare Universal SSL coverage](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/limitations/)

## 2026-12-03 19:15 UTC

- Reverted the Render deploy-hook job from the alpha workflow. Updated the shared release job to accept alpha only from develop and production only from main, and updated the repository overview. Both build paths still create draft releases.
- Parsed the workflow YAML and tested seven branch/profile combinations. Git whitespace checks passed. No release workflow or Render deploy ran. The development service can use Render's native CI gate on develop. [Render CI integration](https://render.com/docs/deploys#integrating-with-ci)

## 2026-12-03 19:44 UTC

- Restarted the local FastAPI process on 192.168.1.196:8000 after the maintainer rotated the Neon password and updated the ignored environment file. Confirmed HTTP 200 and an OK response from /health and /health/db with the new process.

## 2026-12-03 19:51 UTC

- Rewrote the Android changelog around the completed Goal 4. It covers the hosted development API, the alpha connection check, the Android Settings version, local-only finance storage, and APK installation. Verified that both release workflows still use the shared changelog and that the testing notes match the build-specific UI. Git whitespace checks passed.

## 2026-12-03 19:57 UTC

- Added an alpha-only preflight for EXPO_PUBLIC_API_URL in the Expo preview environment. It requires an HTTPS API base URL before requesting the EAS build. Production skips this check. Validated workflow YAML and Bash syntax and simulated valid, missing, malformed, HTTP, and production cases. No EAS build was triggered. [Expo environment variables](https://docs.expo.dev/eas/environment-variables/usage/)

## 2026-12-03 19:59 UTC

- Replaced the separate Expo preview API URL check with the existing workflow configuration block. Alpha now reads the GitHub Actions variable EXPO_PUBLIC_API_URL, validates it, and passes it through profile.env alongside the other build settings. Verified normalized alpha URL injection, missing and invalid alpha URL failures, and production without the variable. Workflow YAML, Bash syntax, and Git whitespace checks passed. No EAS build was triggered.

## 2026-12-03 20:03 UTC

- Simplified API URL handling in the shared Android build workflow. Both profiles now require EXPO_PUBLIC_API_URL and pass it through profile.env. The job selects the GitHub Environment named for the branch, so develop and main can supply different values. Removed the separate alpha-only validation. Verified YAML, Bash syntax, profile injection, and missing or blank value failures for both profiles. No EAS build was triggered. [GitHub Actions variables](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables)

## 2026-12-03 20:17 UTC

- Supplied SQL for provisioning the finbuddy database and schema on Neon's production branch and granting the finbuddy_api runtime role connection, schema usage, and table CRUD privileges. Confirmed PostgreSQL transaction and default-privilege behavior and Neon's password rotation guidance. No database changes were executed.

## 2026-12-03 20:45 UTC

- Confirmed that the mobile API client strips trailing slashes from EXPO_PUBLIC_API_URL before appending /health. Checked the resulting development health URL locally. Expo lint and TypeScript passed.

## 2026-12-03 20:50 UTC

- Checked the Android release workflow on develop and confirmed that it reads EXPO_PUBLIC_API_URL from the GitHub environment named after the selected branch. Alpha uses develop and production uses main when that workflow reaches main. The Pages workflow selects github-pages separately. Reviewed GitHub's environment variable scoping rules and passed Expo lint and TypeScript checks. GitHub environment settings were not modified. [GitHub environment documentation](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)

## 2026-12-03 20:55 UTC

- Mapped the Android production workflow on main to the prod GitHub environment and kept alpha on develop. Documented where to set EXPO_PUBLIC_API_URL. Parsed the workflow YAML and exercised both callers, their branch guards and EAS profile URL injection with sample settings. Verified that Pages selects github-pages. Expo lint, TypeScript and Git whitespace checks passed. No GitHub Actions run or EAS build was triggered. [GitHub workflow environment syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idenvironment)

## 2026-12-03 20:57 UTC

- Made both Android GitHub environment mappings explicit. Alpha selects develop and production selects prod. Parsed the YAML and verified both supported profiles, unsupported profiles, and the branch guards. Expo lint, TypeScript, and Git whitespace checks passed.

## 2026-12-03 21:23 UTC

- Named Android draft release assets alpha.apk for alpha and release.apk for production. The build step passes the verified APK path to the draft release step. The public download button now links directly to the stable release asset and no longer queries the GitHub API.
- Parsed the workflow YAML, checked Bash syntax, simulated both APK uploads and a failed verification, and checked the site's static link. Expo lint, TypeScript, and Git whitespace checks passed. The live URL currently returns HTTP 404 because v1.0.0 carries finbuddy-v1.0.0.apk. No build or release ran. [GitHub release asset links](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases)
