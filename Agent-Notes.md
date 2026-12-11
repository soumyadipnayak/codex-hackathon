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

## 2026-12-03 21:30 UTC

- Traced how the Android workflow derives FINBUDDY_RELEASE_VERSION from the release tag and how Expo applies it as the app version. Verified stable and alpha values and the fallback to Expo's base version. Expo lint, TypeScript, and Git whitespace checks passed.

## 2026-12-03 21:32 UTC

- Confirmed Expo resolves the fallback version 1.0.0 from app.json with FINBUDDY_RELEASE_VERSION unset. Expo lint, TypeScript, and Git whitespace checks passed. [Expo app config](https://docs.expo.dev/workflow/configuration/)


## 2026-12-04 05:05 UTC

- Investigated the Android alpha release 403 using read-only GitHub Actions, release, tag, ruleset, and workflow-file queries. The available failed alpha job built and verified its APK before failing at draft creation. Its selected commit 5a03090 has a different shared workflow file from the current default branch. The successful v1.0.2 production run targeted the current main tip. Both release callers request contents write, and GitHub lists only branch rulesets.
- GitHub documents that creating a release targeting a commit with workflow-file changes relative to the default branch requires Workflows write, which the Actions token cannot receive. This is the likely cause of the supplied 403. The job metadata and supplied error were available, but the raw job log did not independently confirm the tag or message.
- Confirmed that the current remote main and develop tips have identical workflow-file contents, and v1.0.0-alpha.2 has no remote tag or listed release. A fresh dispatch from current develop should clear the documented workflow-file check, including with the same unused tag. Changing the tag alone at the old SHA would leave the same permissions issue. No build, release, or settings change was made. [GitHub Create a release](https://docs.github.com/en/rest/releases/releases#create-a-release)

## 2026-12-04 05:15 UTC

- Reconstructed the failed alpha attempt from GitHub Actions job timestamps, main branch activity, and workflow-file hashes. At dispatch on December 3 at 20:36:30 UTC, all four workflow files matched between alpha target 5a03090 and main tip ca8c5e7. PR #7 at 20:58:52 UTC first changed the shared workflow by mapping production to the prod environment. PR #8 at 21:25:51 UTC updated the APK asset paths. The pinned alpha target differed from main when draft creation failed at 22:04:44 UTC.
- The timing and file differences support GitHub's documented release authorization check as the cause of the supplied 403. No reproduction run or workflow change was made. [Alpha attempt](https://github.com/soumyadipnayak/codex-hackathon/actions/runs/47197747908/attempts/1) [PR #7](https://github.com/soumyadipnayak/codex-hackathon/pull/7) [PR #8](https://github.com/soumyadipnayak/codex-hackathon/pull/8) [GitHub Create a release](https://docs.github.com/en/rest/releases/releases#create-a-release)

## 2026-12-04 05:25 UTC

- Investigated skipped Android alpha run 47273478615 through read-only GitHub Actions metadata. It was dispatched on main at 1e41b84, and attempt 2 reused that ref. The alpha caller supplies profile alpha, while the shared job condition permits alpha only on refs/heads/develop and production only on refs/heads/main. GitHub reported the build job skipped with no steps started, so tag validation and APK build never ran.
- The branch guard behaved as intended. A future alpha release can use a new dispatch with develop selected. No workflow was edited or triggered. [Skipped run](https://github.com/soumyadipnayak/codex-hackathon/actions/runs/47273478615) [GitHub job conditions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions)

## 2026-12-04 05:36 UTC

- Added a shared FinBuddy API retry before Goal 5. A failed attempt waits 30 seconds and runs once more with a fresh abort signal and the existing five-second timeout. The health check retries non-success HTTP responses, invalid payloads, network failures, and timeouts. Missing configuration fails immediately. A second failure is surfaced to the caller.
- Settings stays busy and displays retry feedback during the wait. The same client can run without a UI callback for background callers. Settings is the only current FinBuddy API caller. No native background scheduling or release was added.
- Passed Expo lint, TypeScript, Git whitespace checks, and nine simulated cases with controlled timers. Verified immediate success, HTTP 503, HTML or unexpected JSON, network failure, timeout and fresh signal, final failure after one retry, invalid configuration, and use without a UI callback. Did not test on a device or against an actual Render cold start. [Render cold starts](https://render.com/docs/free#spinning-down-on-idle)

## 2026-12-04 05:39 UTC

- Assessed the 30-second API retry against current health checks and planned sign-in sync, onboarding, finance writes, account deletion, background sync, and hosted inference. Marked it important in the root contributor guide as a conditional policy for transient failures on operations that can safely repeat. Recorded separate handling for auth and validation errors, session cancellation, server deduplication for writes, persistent background work, and endpoint-specific timeouts.
- Reviewed the current call path and official HTTP, Expo, and Render documentation. Lint, TypeScript, and Git whitespace checks passed. This assessment changed agent guidance only. Ready-to-use authenticated and background retry behavior remains future implementation work.

## 2026-12-04 05:44 UTC

- Replaced the catch-all retry helper with one client invocation path that awaits /health before sending an endpoint request. A failed health check waits 30 seconds and retries once, with a five-second timeout per check. A second failure rejects before the endpoint callback runs. A successful check allows one call, and any endpoint failure passes through to its caller.
- Routed the existing Settings diagnostic through the same health check logic. The Settings row still appears only in development and alpha. The client can use the configured HTTPS base URL in production, too. Updated the contributor guide for future FinBuddy API endpoints.
- Passed Expo lint, TypeScript, Git whitespace checks, and ten simulated readiness and invocation cases, including both health checks failing and the endpoint itself failing. Settings remains the only existing API caller. No Android device or live Render cold-start test was run.

## 2026-12-04 06:29 UTC

- Changed requestApi to accept a slash-prefixed endpoint path and standard fetch options. The client owns both the health check and endpoint fetch. It checks health first, retries that check once after 30 seconds, and sends the endpoint request once when ready. It returns the raw fetch response for caller-specific handling. The Settings diagnostic still uses the shared health check alone. Updated the contributor guide for the new signature.
- Passed Expo lint, TypeScript, Git whitespace checks, and nine simulated cases covering fetch options, successful and failed readiness, endpoint responses and errors, the diagnostic, and missing configuration. Live Render and Android device testing were not run. Goal 5 remains pending discussion.

## 2026-12-04 06:31 UTC

- Reviewed the SQLite schema, MVP Goals 5 through 9, the API health routes, and the existing Auth0 bearer-token dependency. Proposed cloud tables for accounts, shared categories, onboarding baselines, monthly category history, and individual expenses. Recommended account-scoped protected routes for sign-in sync, onboarding, expense CRUD, and account deletion, plus a public lightweight health probe and an operational database probe.
- Proposed keeping onboarding aggregates separate from itemized expenses, deriving ownership from the validated access token, and keeping forecasts in their later goal. Account deletion needs recoverable coordination across PostgreSQL and Auth0 when enabled. The plan is for discussion. No schema, endpoint, or deployment changes were made. Git whitespace check passed. [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) [Auth0 token validation](https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens)

## 2026-12-04 06:44 UTC

- Recorded the maintainer's revised Goal 5 schema in the MVP checklist. The initial tables are users, categories, and expenses. Users carry the future classifier result and a nullable onboarding completion timestamp. Historical monthly totals use the reserved total_expense category. Bootstrap derives onboarded from the timestamp, and onboarding writes it with the submitted data in one transaction.
- Identified an open input decision because the checklist still calls for six months of category-level history while the revised schema can store six overall monthly totals. Recommended keeping the reserved rows out of the itemized ledger and regular expense mutations. No schema or endpoint implementation started. Checked the documentation diff for whitespace issues.

## 2026-12-04 06:46 UTC

- Updated the Goal 5, 6, and 9 checklist to collect one approximate overall spending total per completed month for the previous six months, with at most two skipped months. Interpreted monthly_expense as the updated reserved category and six entries as one row for every month, with NULL for a skip and zero for confirmed zero spending. The API will require at least four supplied totals, and the classifier will treat skips as missing values.
- This was a planning update only. No migrations, endpoints, or app changes were made. Verified the checklist wording and Git whitespace.

## 2026-12-04 06:47 UTC

- Recorded the onboarding classifier input rule in Goal 9. Fill each of up to two skipped months with the arithmetic mean of the supplied monthly totals when preparing model inputs. Include explicit zero totals in that mean and keep skipped months NULL in PostgreSQL. Updated planning documentation only and checked Git whitespace.

## 2026-12-04 06:49 UTC

- Confirmed the proposed cloud user row needs no Auth0 Management API or provisioning workflow. FastAPI can derive identity from issuer and subject of a validated FinBuddy access token. FinBuddy owns the onboarding and classifier fields. Display profile claims can continue to come from the mobile Auth0 session, with OIDC UserInfo available if the backend later needs them.
- Distinguished local or cloud data removal from deleting the Auth0 identity. For full account deletion, the protected FinBuddy endpoint can derive the user ID from the token and call Auth0 from the backend using separate machine-to-machine credentials. Deletion needs recoverable state across services and a way to reject stale access tokens. Reviewed the existing verifier and official Auth0 documentation. No application code or Auth0 settings changed.

## 2026-12-04 07:01 UTC

- Implemented Goal 5 in the workspace. Added the initial three-table SQL migration, protected bootstrap, onboarding and expense CRUD, and account deletion with optional backend Auth0 Management API credentials. Onboarding saves six monthly_expense rows and its completion timestamp in one transaction, retains NULL for skips, and returns the original timestamp on a matching retry. Finance queries scope to the validated issuer and subject. Regular expense routes exclude reserved rows, and account deletion keeps an identity marker to block stale tokens from reprovisioning a deleted account.
- Added the public Auth0 audience setting to the app and release workflow. With the audience configured, the development and alpha Settings diagnostic checks the signed-in user's access token against /auth/me. Documented the audience and migration setup. Goal 6 sync and the Goal 7 UI remain pending.
- The maintainer applied the migration. Read-only verification through the configured Neon finbuddy_api role confirmed the finbuddy database, three tables, five categories, expense pagination and onboarding indexes, and runtime grants. No application writes or deployments were performed. The runtime role also passed eight API tests on a disposable local PostgreSQL instance with Auth0 deletion mocked. Stopped the temporary server. Expo lint, TypeScript, release workflow YAML and audience mapping, and Git whitespace checks passed.
- Live verification remains pending a build with EXPO_PUBLIC_AUTH0_AUDIENCE and a fresh Android sign-in against the deployed API. Real Auth0 deletion was not attempted.

## 2026-12-04 07:03 UTC

- Protected GET /health/db with a dedicated server-side HEALTH_DB_TOKEN. It returns 404 when disabled and 401 for missing or mismatched bearer credentials when configured, before connecting to PostgreSQL. The public /health route continues to serve app and deployment readiness checks. Documented the optional secret in the environment example and README.
- Seven API tests passed, including acceptance of the operations token, rejection of normal Auth0 tokens, no database connection on unauthorized requests, and the disabled probe. The three disposable PostgreSQL integration tests were skipped for this focused API-only change. Git whitespace check passed. No deployment or environment changes were made.

## 2026-12-04 07:15 UTC

- Completed Goal 5's Android verification on the Samsung SM-A505F against local FastAPI at 192.168.1.196:8000. Confirmed that the installed 1.0.2 release and local debug APK had different signing certificates. The maintainer uninstalled the release before the debug APK was installed. Metro served the current application with the FinBuddy Auth0 audience set in the test process.
- The first sign-in failed before any FastAPI request. Auth0 rejected the native client when the token request included the API audience. After the maintainer granted the native app User-Delegated Access under the existing per-app policy, the no-session probe reached login_required and a fresh phone sign-in succeeded. FastAPI logged HTTP 200 for GET /health and authenticated GET /auth/me from the phone. Verified Settings displayed Connected and marked the checklist item complete. [Auth0 app access policies](https://auth0.com/docs/get-started/apis/api-access-policies-for-applications)
- Expo lint, TypeScript, and Git whitespace checks passed. Left the local API and Metro running for the connected device. No Render deployment or Goal 6 changes were made.

## 2026-12-04 07:29 UTC

- Completed Goal 6. Authenticated sign-in and session restore fetch the cloud bootstrap and expense pages before home or onboarding opens. Version 2 of device SQLite stores the onboarding timestamp and baseline, and replaces cloud expense copies transactionally for the active account. Existing device-only expenses and other accounts remain intact during routine sync. The client cancels outstanding requests when the session ends and shows retry on failed sync.
- Added onboarding for monthly income and the six preceding completed calendar months, using rupee amounts and the device time zone. Four provided totals are required, an explicit zero counts, and skipped months stay NULL. The app saves through FastAPI, commits the cloud response into SQLite, then opens Home.
- Verified on the Samsung SM-A505F against a disposable PostgreSQL database with Auth0 sign-in already established. Three skips were rejected. Saving with two skips and one explicit zero produced six rows and a server completion timestamp, then opened Home. A cold launch downloaded a test expense. Disconnecting the test API showed Retry and reconnecting recovered. Passed Expo lint, TypeScript, ten API tests, targeted SQLite and client checks, and Git whitespace checks.
- At the maintainer's request, cleared FinBuddy's SQLite files once on the phone, then relaunched against the normal local API. Verified the empty database was recreated and the current account is back on onboarding. No synthetic data was written to Neon. Goal 7 was not started.

## 2026-12-04 07:35 UTC

- Grouped Expenses by month and added a Monthly expense row for each supplied onboarding total. The row is labeled as an onboarding estimate. Explicit zeroes appear and skipped amounts are omitted. This reads the existing SQLite baseline and keeps estimates out of the Home recent expenses and spending totals. Older estimate sections appear as the transaction history pages load so that scrolling order stays chronological.
- Passed Expo lint, TypeScript, and targeted checks for month boundaries, mixed transactions and estimates, pagination, zero and missing values, SQLite account isolation, and dashboard totals. Verified four estimate rows with month headings in Expenses on the Samsung SM-A505F. Updated the checklist. No API or database migration changes were needed.

## 2026-12-04 07:56 UTC

- Moved Add expense ahead of Profile and data deletion in the checklist. Completed the newly numbered Goal 7 and left profile deletion as Goal 8.
- Enabled the Add expense button on Home and Expenses, added the modal with a disabled receipt upload, and added category, description, amount and a native date picker. Used the installed Expo UI package. Expense submission retains the same SQLite-generated UUID on retry, saves via the authenticated FastAPI endpoint, upserts the confirmed expense into SQLite, and refreshes both tabs.
- Home uses saved monthly income as expected expenses when no forecast exists for the displayed month. Android Settings displays Version local for a local development session. Alpha and production continue reading the native application version.
- Verified on the Samsung SM-A505F using the disposable PostgreSQL database. Blank form validation worked, repeated save taps produced one current-month row, and the selected date from the previous month saved under the correct heading without changing the current-month total. Confirmed the temporary income target, the picker's cancel behavior, and the Version local label. Restored the normal local API connection. No test expenses were sent to Neon. [Expo UI date picker](https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/datetimepicker/)
- Expo lint, TypeScript, all ten backend tests, targeted money, date, SQLite, and API tests, and Git whitespace checks passed. iOS date picker behavior was typechecked. No deployment ran.


## 2026-12-04 08:45 UTC

- Moved the database migrations directory out of the API folder to resolve a Render deployment failure caused by setuptools discovering multiple top-level packages in a flat layout: `Multiple top-level packages discovered in a flat-layout: ['migrations', 'finbuddy_api']`.
- Rewrote `changelog.md` to reflect completed Goals 1–7, including authenticated cloud synchronization, first-time onboarding, and manual expense management. Removed the outdated local-only storage limitation and updated testing instructions and current limitations.
- Goals 8–11 remain pending. The next planned task is Profile and account data deletion, followed by ML model development, model hosting, and production deployment.

## 2026-12-04 10:01 UTC

- Changed the temporary expected expenses to 70% of saved monthly income, rounded to the nearest minor unit. A forecast saved for the selected month takes precedence. Updated the checklist.
- Passed Expo lint, TypeScript, Git whitespace checks, and targeted checks for rounding (including near the safe integer limit), zero or missing income, forecast precedence, and the remaining budget.

## 2026-12-04 10:16 UTC

- Added editing and confirmed deletion to regular expense rows on Home and Expenses. The app reuses the expense form and refreshes both views from SQLite. Cloud edits copy PostgreSQL's updated_at into SQLite. Deletion keeps a hidden record with matching updated_at and deleted_at in both databases. Repeating the same mutation does not change its timestamp, and stale edits are rejected. Existing device-only expenses remain editable and deletable in SQLite.
- Added PostgreSQL migration 002 and SQLite migration 3. The maintainer applied the Neon change, and a read-only check confirmed that the runtime role sees the nullable timestamptz column. Restarted the normal local API with the new code and updated the checklist and migration documentation.
- Passed lint, TypeScript, all ten API tests against a disposable PostgreSQL database, targeted SQLite migration and timestamp tests, and Git whitespace checks. On the Samsung, verified edit prefill, delete cancellation, refreshed totals, matching PostgreSQL and SQLite timestamps for edit and delete, and hidden deletion after a cold launch and resync. Restored the normal local API connection. No test writes were sent to Neon and no hosted deploy ran.

## 2026-12-04 10:25 UTC

- Made expense writes local-first. SQLite migration 4 adds an account-scoped outbox written in the same transaction as the ledger. The app tries cloud sync independently, defers failures for 60 seconds, and checks for due jobs every 15 seconds while active and on resume. Pending changes survive a restart and a cloud snapshot refresh. A previously onboarded account can fall back to its local cache when the API is unavailable.
- Reused the API and PostgreSQL safeguards for repeat creates, unchanged edits, and tombstones. Each expense syncs in queue order. Queued edits currently apply in server arrival order across devices. Android retries resume when the app is active. No Neon migration was needed.
- Passed Expo lint, TypeScript, targeted SQLite outbox checks, and all ten API tests against disposable PostgreSQL. Android device behavior was not exercised for this change.

## 2026-12-04 10:37 UTC

- Verified on the Samsung SM-A505F using local FastAPI and Neon develop. With Wi-Fi and mobile data off, a labeled ₹7 expense and its edit appeared immediately. The queue survived an offline cold launch. Reconnection drained both changes into a single PostgreSQL row with the same UUID as SQLite. Offline deletion hid the row immediately and later synced a tombstone with identical timestamps in both databases. The queue emptied, Wi-Fi was restored, and only the labeled test expense was written to Neon.
- Changed startup to open Home from SQLite for a restored account with completed onboarding while refreshing the cloud snapshot in the background. Accounts without cached completion still wait for the API. Startup applies the snapshot before draining uploads and preserves the local IDs of retained rows so an open expense form can keep its reference.
- Verified an offline cold launch of the updated build reached Home before the API retry could finish. Expo lint, TypeScript, and Git whitespace checks passed. The signed-in device was used for the cache path. First-time onboarding was not rerun on the phone.

## 2026-12-04 10:42 UTC

- Moved Goal 11 before Goal 8 as 7a to preserve the existing Goal 8 reference. The GitHub production environment points to a healthy API and the public v1.5.0 release contains the website's release.apk. Left the authenticated production PostgreSQL check open.
- Added Settings → Profile → Delete Data and connected it to the existing authenticated deletion endpoint. Confirmed deletion stops expense synchronization, purges the account's SQLite rows and retry queue, and clears local Auth0 credentials. An HTTP 410 from startup offers deletion recovery.
- Expo lint and TypeScript passed. Verified Profile navigation, the destructive confirmation, and cancellation on the Samsung. Seven API tests passed. Three disposable PostgreSQL tests were skipped in this run. The local API environment does not contain Auth0 Management credentials, and no live account deletion was attempted.

## 2026-12-04 10:45 UTC

- Centered a circular avatar and display name on Profile using Home's Auth0 picture, Gravatar, and initials fallbacks. Replaced the text Back control with an accessible arrow matching Settings. Verified the centered name, icon, and back navigation on the Samsung. Expo lint, TypeScript, and Git whitespace checks passed. Device verification used the signed-in profile.

## 2026-12-04 10:48 UTC

- Moved the cloud expense purge and financial-profile reset into the same committed transaction that marks deletion pending, before Auth0 can revoke credentials. The server retains the existing identity marker to block old tokens and returns success only after Auth0 confirms deletion. Requested the Management API delete:users scope and documented the backend-only configuration. Existing Neon migrations cover the change.
- Added a regression assertion for the PostgreSQL state when Auth0 deletion fails. Git whitespace check passed. Deferred deletion tests until the maintainer provides the Management API credentials, as requested.

## 2026-12-04 10:51 UTC

- Reviewed the app environment ignore rule. Git confirms `.env`, `.env.local`, and `.env.production` are ignored and `.env.example` is exempt. Only the example files are tracked in the app and API folders. The API's own ignore file covers its `.env`. No environment file contents were read.

## 2026-12-04 11:02 UTC

- Moved the three Management settings from the ignored Expo environment to the ignored API environment without printing their values. Restarted local FastAPI and verified the Auth0 Management token grant included `delete:users`.
- Ran Delete Data on the Samsung for the account explicitly confirmed by the maintainer. Neon develop went from eight expense rows to zero, cleared the financial profile, and recorded completion after Auth0 confirmed deletion. Android SQLite contained zero account, expense, and outbox rows. A cold launch returned to sign-in. Marked the Goal 8 verification complete.
- Expo lint, TypeScript, and seven API tests passed. Three disposable PostgreSQL automated tests were skipped. The end-to-end deletion used Neon develop directly.

## 2026-12-04 11:11 UTC

- Implemented re-registration for a reused Auth0 subject. A verified access token must carry an interactive authentication timestamp later than completed deletion. The backend presents empty onboarding and saves the cutoff so earlier sessions remain blocked after re-registration. The app requests fresh authentication and clears old SQLite account data when the snapshot shows a different onboarding lifecycle.
- Added migration 003 and a deployable Auth0 Post Login Action with setup documentation. They were not applied to Neon or the live Auth0 tenant. Android verification is pending those settings.
- Expo lint, TypeScript, Action syntax, Git whitespace, and all 11 API tests passed against disposable PostgreSQL. The new regression verifies fresh onboarding and rejection of the earlier session's bootstrap, expense reads, onboarding writes, and account deletion.

## 2026-12-04 11:19 UTC

- Fixed Render's setuptools flat-layout build error by moving the Auth0 Action to the repository-level `auth0/` directory, updating the setup link, and explicitly limiting package discovery to `finbuddy_api`. Built the wheel from Render's service root and confirmed it contained the API package and wheel metadata. Action syntax, Git whitespace, and seven API tests passed. Four PostgreSQL tests were skipped in this packaging check. No deployment was triggered.

## 2026-12-04 11:34 UTC

- Started the Samsung end-to-end pass against local FastAPI and Neon develop. Verified migration 003 and the rotated Auth0 Management credentials without exposing secret values. No temporary database was used.
- Restarted Metro after a stale bundle error, restarted FastAPI with the latest code, and restored the missing public API audience in the ignored Android development environment. The phone reached the local API and completed a fresh Google sign-in, but the signed access token lacked the Action's authentication-time claim. FastAPI returned HTTP 410 for the previously deleted identity. Confirmed the checked-in Action emits the expected claim for a federated login fixture and excludes refresh exchanges.
- Awaiting confirmation of the live Auth0 Action code, secret, and Login flow binding. The test identity remains blocked before onboarding. No new expense or deletion was performed in this pass.

## 2026-12-04 11:51 UTC

- Resumed the Samsung end-to-end test after the maintainer applied the Auth0 Login flow change. A fresh Google sign-in reached empty onboarding through local FastAPI. The Auth0 Action stamps the access token and makes no FinBuddy API request.
- Saved onboarding on Neon develop with six months and two skips. Added, edited, and deleted an expense online. Repeated the full expense lifecycle with Wi-Fi and mobile data off. The three pending jobs survived restart, synced in order, and left one cloud record for the offline expense with the same deletion timestamp as SQLite. Confirmed cached Home opened on an offline cold launch. The Home Add button overlapped the tab bar on the test device, so expense entry was exercised from Expenses.
- Deleted the approved Auth0 identity through the app. The local API returned 204, Neon held zero expenses and a completed deletion marker, and SQLite held zero user, expense, and outbox rows. Signed in with the same Google subject and completed new onboarding. Neon has only the six new onboarding rows, the session cutoff is retained, and the Samsung shows an empty ledger. The test account remains signed in. All transactions used local FastAPI and Neon develop. No temporary database was provisioned.

## 2026-12-04 11:54 UTC

- Rewrote the Android release notes for expense editing and deletion, offline startup and retry, the 70% budget default, Profile, deletion, and social re-registration. Updated the draft Terms and Privacy pages to explain cloud sync, local and pending data, expense deletion markers, account deletion, and the retained authentication cutoff. Preserved the draft status. Both pages passed HTML parsing and local-link checks, and Git whitespace checks passed. The website was not published.

## 2026-12-04 12:02 UTC

- Made the Android Auth0 audience explicitly required in the shared alpha and production workflow and documented GitHub variable scope and Render-only Management credentials. Verified the effective GitHub variables in both environments and confirmed they use the same native Auth0 client exercised on Android. Tested rejection of a missing audience and injection into both EAS profiles. No build, deployment, or GitHub settings change was made.

## 2026-12-04 14:09 UTC

- Reapplied the shared tab inset fix after it was reverted: disabled NativeTabs' automatic content inset on Home and Expenses, and applied the bottom safe-area edge in the shared expense tab screen.
- Expo lint, TypeScript, Android bundle export, and Gradle debug build passed on the prior application of this change. The Samsung still has the higher-version alpha installed, so installing the debug APK for post-fix device verification requires handling the existing app installation and data carefully.

## 2026-12-04 14:12 UTC

- Changed the GitHub Android release workflow to run EAS CLI's local APK build on the Ubuntu runner and use its direct output, rather than request a cloud build and download the APK. The runner now sets up Java 17 and the Android SDK 36, NDK 27.1, and CMake 3.22.1 needed by SDK 58.
- Kept Expo-managed Android signing credentials remote. With `credentialsSource: remote`, EAS CLI fetches the signing key for the local build using `EXPO_TOKEN`; the workflow does not download or persist a separate keystore. Replaced the workflow's tracked `eas.json` mutation with CI-prefixed config overrides so EAS sees a clean Git worktree.
- Expo lint, TypeScript, workflow YAML and Bash syntax, JavaScript syntax, and app-config CI override/fallback checks passed. Did not dispatch the workflow; EAS local builds are not supported on this Windows host.

## 2026-12-04 14:26 UTC

- Added a lockfile-keyed npm download cache and a Gradle cache limited to wrapper distributions and downloaded dependency artifacts. Trusted `main` and `develop` runs can update their branch-scoped caches; other refs are read-only.
- Deliberately did not cache `node_modules`, the Android SDK/NDK, Gradle build outputs, APKs, EAS credentials, or config files. This avoids stale generated build state and prevents secrets from entering reusable caches. Checked the current alpha run's timings: Android SDK setup took 28 seconds and app dependency install plus lint/typecheck took 16 seconds; the Gradle build was still running.
- Parsed workflow YAML, checked the cache scope and paths, and ran Git whitespace checks. The active run was not modified and the new caches were not yet exercised.

## 2026-12-04 14:58 UTC

- Added monthly income editing to Profile with currency-aware input validation, an account-scoped idempotent `PUT /v1/me/income` API operation, local SQLite persistence, and refreshed finance totals. Existing onboarding spending history is unchanged. Updated the draft privacy policy and removed the default-budget helper text at the maintainer's request.
- Added API model validation and a database-backed regression test for authorization, idempotent updates, account isolation, and preserved spending history. The database test was skipped because `FINBUDDY_TEST_DATABASE_URL` is not configured.
- The connected device's development API was still running older code and did not expose the new route. Restarted that specific local server and verified its health and OpenAPI route. Expo lint, TypeScript, eight runnable API tests, and `git diff --check` passed. A post-change on-device save was not performed.

## 2026-12-04 15:07 UTC

- Changed monthly income edits to save locally and enqueue a per-account `income_outbox` row atomically. The background sync worker sends the idempotent income PUT, retries after transient failures, and coalesces newer edits without acknowledging or delaying them when an older request completes. Startup snapshots preserve queued local income; SQLite migration 5 adds the queue, which is deleted with its account.
- Updated the first-time sync checklist, contributor guidance, and draft privacy policy for local-first income changes.
- Expo lint, TypeScript, Android JavaScript export, eight runnable API tests, isolated SQLite checks for migration/retry/snapshot preservation/account isolation/cascade, and `git diff --check` passed. Five database-backed API tests remain skipped because no disposable test database is configured. No on-device offline sync test was performed.

## 2026-12-04 15:20 UTC

- Added a Home refresh control beside Settings. It fetches the latest finance snapshot, merges it into SQLite, and refreshes the provider while the local expense and income outboxes remain protected. Snapshot downloads are serialized with startup and background sync to avoid stale-response races.
- After a newly added expense is confirmed by the background sync worker, the app automatically refreshes the cloud snapshot without delaying the local-first save. Refresh shows a loader, blocks duplicate taps, and reports manual or background refresh errors.
- Expo lint, TypeScript, Android JavaScript export, and `git diff --check` passed. No on-device UI check was performed.

## 2026-12-04 15:28 UTC

- Marked every Goal 7a checklist item complete per the maintainer's request after they reported the test successful. The production PostgreSQL authenticated check was not independently repeated during this documentation task.
- Rewrote `changelog.md` in plain, user-facing language to cover refresh, monthly income, expenses and offline sync, onboarding, account deletion, budget behavior, limitations, and installation.
- `git diff --check` passed. Expo lint and TypeScript had passed for the preceding app change; no additional on-device verification was performed during this documentation update.

## 2026-12-04 15:34 UTC

- Removed the explicit npm download cache and Gradle wrapper/dependency cache from the Android release workflow. Retained the existing `package-manager-cache: false` setting so setup-node does not enable its automatic package-manager cache.
- The workflow YAML parsed successfully with `js-yaml`, and `git diff --check` passed.

## 2026-12-04 15:57 UTC

- Reviewed the work log, changelog, checklist, recent commits, and app, API, website, and CI entry points. Summarized current expense and income sync, onboarding, account deletion and re-registration, Android release changes, and the remaining ML work.
- Verified with GitHub that v1.5.0 is the latest stable release and v1.6.0-alpha.2 is the latest prerelease. The alpha tag points to 6cc1964, before the income editor, its offline queue, Home refresh, and removal of CI caches.
- Expo lint, TypeScript, and Git whitespace checks passed. No app or deployment changes were made. Android device and production API checks were outside this review.

## 2026-12-04 16:43 UTC

- Disabled Swagger UI, ReDoc, the OpenAPI schema, and the Swagger OAuth redirect by default. Local development can opt in through FINBUDDY_LOCAL_DOCS in the ignored API .env, which was enabled in this workspace. The Render runtime disables these routes even with the local flag set.
- Tested default, disabled, local shell, local .env, and simulated Render settings. The docs returned HTTP 200 only with local opt-in, and /health still returned HTTP 200. Eight API tests passed, and five PostgreSQL integration tests required a disposable test database and were skipped. Git whitespace checks passed. No hosted deployment was run.

## 2026-12-04 16:45 UTC

- Set the Swagger UI and ReDoc URLs explicitly using the same local-only condition as the OpenAPI schema. Verified all three routes and the OAuth redirect return 404 in simulated Render and 200 with local opt-in. The health endpoint returned 200 in every case.
- Eight API tests and Git whitespace checks passed. Five PostgreSQL tests were skipped because no disposable database was configured. The change was verified locally.

## 2026-12-04 18:38 UTC

- Replaced the Render check and local docs opt-in with a process environment toggle. `/docs`, `/redoc`, and `/openapi.json` are enabled by default and disabled when `ENV=production`. Removed the old flag from the local environment and example and updated the README. The production service needs `ENV=production` set before deployment.
- Verified all three docs routes and the Swagger OAuth redirect return 200 with `ENV` unset or set to `development` and 404 with `ENV=production`. `/health` returned 200 in all three cases. Eight API tests and Git whitespace checks passed. Five PostgreSQL tests were skipped because no disposable test database was configured. No hosted deployment was run.

## 2026-12-04 18:39 UTC

- Changed Swagger UI, ReDoc, and OpenAPI to require `ENV=local` in the API process environment. Updated the README with the PowerShell setup.
- Verified the docs routes and Swagger OAuth redirect return 200 for `local` and 404 for unset, empty, `development`, and `production`. `/health` returned 200 in each case. Eight API tests and Git whitespace checks passed. Five PostgreSQL tests were skipped because no disposable test database was configured.

## 2026-12-04 18:40 UTC

- Recorded the PowerShell `ENV=local` step for future local API runs and tests in `AGENTS.md`. Git whitespace checks passed.

## 2026-12-04 18:44 UTC

- Reproduced the reported `get_logger()` TypeError on `/health` with FastAPI 0.165.1 and an isolated OpenTelemetry API 1.46.0 install. FastAPI passes optional logger arguments positionally, and OpenTelemetry made them keyword-only. Added an `opentelemetry-api<1.46` dependency bound to keep API installs compatible. [FastAPI call site](https://github.com/fastapi/fastapi/blob/0.165.1/fastapi/telemetry/_asgi.py) [OpenTelemetry signature change](https://github.com/open-telemetry/opentelemetry-python/pull/5934)
- Verified dependency resolution and package consistency with OpenTelemetry API 1.45.3. `/health` returned 200 in both modes, and the docs returned 200 with `ENV=local` and 404 with `ENV=production`. Eight API tests and Git whitespace checks passed. Five PostgreSQL tests were skipped because no disposable test database was configured. No hosted deployment was run.

## 2026-12-05 08:14 UTC

- Reviewed all 850 lines of the supplied production log for December 5, 07:28:55 to 08:05:19 UTC. Parsed 841 HTTP requests and nine server lifecycle lines. Two scanner IPs generated 331 HTTP 404 responses. One of those IPs received HTTP 200 only on the public health endpoint. No successful write was logged.
- Cross-checked the four other non-health successes against the Android sync client and the API's Auth0 token validation and account scoping. The two bootstrap and expense read pairs from a separate IP match the normal sync sequence. The excerpt contains no response payloads or authenticated subjects, and the deployed revision and caller were unverified. A full hour of logs and independent authentication or production audit records were unavailable. The supplied excerpt showed no confirmed unauthorized access.

## 2026-12-05 08:16 UTC

- The maintainer confirmed that the source IP for the two bootstrap and two expense reads is known and safe. All 331 scanner requests outside the public health endpoint returned HTTP 404. The production excerpt shows no successful attack. Coverage remains 36 minutes and 24 seconds.

## 2026-12-05 08:21 UTC

- Checked Render and Cloudflare documentation for free firewall options for the public FinBuddy API. Render includes automatic DDoS protection. Web-service IP allowlists require a Scale or Enterprise workspace. Cloudflare Free supports custom WAF rules for a proxied API domain, and Render supports disabling its default hostname after a custom domain is active. No service, DNS, or firewall settings were changed. [Render inbound IP rules](https://render.com/docs/inbound-ip-rules) [Render custom domains](https://render.com/docs/custom-domains#disabling-your-onrendercom-subdomain) [Cloudflare WAF custom rules](https://developers.cloudflare.com/waf/custom-rules/)

## 2026-12-05 08:22 UTC

- The maintainer confirmed that both FinBuddy API environments already use Cloudflare proxying. The supplied origin logs omit the request hostname, so they do not establish whether probes arrived through the custom domains or the default Render hostnames. Cloudflare Security Events on Free shows sampled events. Render subdomain settings and Cloudflare rules were not independently checked or changed. [Cloudflare Security Events](https://developers.cloudflare.com/waf/analytics/security-events/) [Render custom domains](https://render.com/docs/custom-domains#disabling-your-onrendercom-subdomain)

## 2026-12-05 08:24 UTC

- The maintainer disabled the default Render subdomain for production and chose to keep the development Render subdomain enabled for debugging. Both environments use Cloudflare-proxied custom hostnames. Recorded the decision. No settings were changed or independently verified.

## 2026-12-11 03:50 UTC

- Added the PhonePe Appstore link to the public homepage using the supplied orange logo on a dark background. The download grid shows both links side by side above 736 px and stacks them at 736 px and below.
- Checked the grid, logo loading, focus outline, and link targets at seven viewport widths in both site themes using headless Chrome. The supplied short URL redirected to the FinBuddy listing and returned HTTP 200. JavaScript syntax and Git whitespace checks passed. No deployment was run.

## 2026-12-11 04:12 UTC

- Gave the two public-site download buttons equal grid widths and shared padding and minimum height. Kept PhonePe first and retained the existing responsive breakpoint.
- Finalized and dated the privacy policy. Replaced technical sign-in and storage terms with plain language. Described Auth0 account IDs in the cloud finance database, the existing service providers, the limits on data sharing, and what happens when users delete their accounts.
- Headless Chrome verified exact button width and height equality at seven viewport widths, PhonePe-first placement, logo loading, and the privacy page and its local links. JavaScript syntax and Git whitespace checks passed. No deployment was run.

## 2026-12-11 04:33 UTC

- Changed the Android production draft workflow to build a signed AAB, derive and verify a signed universal APK for direct downloads, and attach both files to a draft GitHub release. Alpha continues to build an APK for its draft prerelease.
- Added the PhonePe Appstore AAB upload with the documented authorization header and multipart fields. It uses PHONEPE_APPSTORE_API_TOKEN and four signing secrets scoped to the prod environment. The workflow checks the keystore certificate against the Expo-signed AAB and preserves the GitHub draft if the store upload fails.
- Passed Expo lint, TypeScript, workflow YAML and Bash checks, profile and branch checks, mocked PhonePe success and error cases, and Git whitespace checks. Matched the bundletool checksum to its official release asset. No GitHub workflow, production build, or live store upload was run. [PhonePe AAB guide](https://developer.phonepeappstore.com/docs/aab) [Expo Build configuration](https://docs.expo.dev/eas/json/)

## 2026-12-11 04:45 UTC

- Confirmed how to export the existing Expo production Android keystore and map its file, passwords, and alias to the PhonePe GitHub environment secrets. Checked PowerShell Base64 encoding with a synthetic fixture. No signing credentials were downloaded or read. [Expo credential export](https://docs.expo.dev/app-signing/syncing-credentials/)

## 2026-12-11 04:54 UTC

- Automated the PhonePe signing handoff with the Expo Build success hook. Verified that pinned EAS CLI and build tools 28.0.0 restore the Android credential files before the hook runs and clean up their own local build directory afterward.
- The production workflow reuses the existing Expo-managed keystore. The hook writes owner-only files into a private runner directory for APK generation and the authorized PhonePe upload. The workflow removes the files afterward and requires only PHONEPE_APPSTORE_API_TOKEN in addition to existing Expo configuration.
- Expo lint, TypeScript, workflow YAML and Bash syntax, synthetic signing handoff and keytool checks, mocked PhonePe success and failure cases, and Git whitespace checks passed. No production signing credentials were read locally, no release workflow was dispatched, and the live upload remains unverified. [Expo build lifecycle](https://docs.expo.dev/build-reference/npm-hooks/)

## 2026-12-11 05:27 UTC

- Verified that the public Auth0 custom-domain discovery endpoint returns HTTP 200 with the custom issuer. Generated the matching Android callback from the app configuration with synthetic inputs, and confirmed Auth0 supports adding the new URL alongside the tenant URL in both callback and logout settings.
- Reviewed backend compatibility. The API validates one issuer and uses it as part of the database account key, so supporting both native app versions requires preserving the existing account mapping. No Auth0 dashboard, app, or API settings were changed. [Auth0 Expo configuration](https://developer.auth0.com/resources/guides/mobile/react-native/expo-authentication) [Auth0 custom domains](https://auth0.com/blog/custom-domains-complete-guide/)

## 2026-12-11 05:30 UTC

- Verified the SHA-256 certificate fingerprint for the published FinBuddy v1.7.0 APK using Android apksigner. The local v1.8.0-alpha.1 APK uses the same signing certificate, and the local debug build has a separate fingerprint. Confirmed Auth0 uses the hashes for Android App Links and that FinBuddy currently uses a custom-scheme callback. No Auth0 settings were changed. [Auth0 React Native SDK](https://github.com/auth0/react-native-auth0) [Android apksigner](https://developer.android.com/tools/apksigner)

## 2026-12-11 05:36 UTC

- Reproduced the alpha session error as an API HTTP 401 from a correctly signed custom-domain token. Added optional AUTH0_CUSTOM_ISSUER validation using the canonical Auth0 tenant keys, without changing the issuer used to look up finance accounts or manage Auth0 users.
- Confirmed the public canonical and custom JWKS endpoints return the same two signing keys. Nine API tests and Git whitespace checks passed, including both issuers resolving to the same account key and rejection of invalid tokens. Five database integration tests were skipped because a migrated disposable database was not configured.
- The backend change has not been deployed. The Render service used by alpha needs AUTH0_CUSTOM_ISSUER=https://auth.finbuddy.soumyadipnayak.in/ with the existing AUTH0_ISSUER and AUTH0_AUDIENCE retained. The alpha APK does not require a rebuild for this fix. [Auth0 custom domains](https://auth0.com/blog/custom-domains-complete-guide/)

## 2026-12-11 05:40 UTC

- Rechecked the custom Auth0 issuer allowlist in the current worktree and reran the focused regression. The test confirmed that either configured issuer can access the same canonical account and that invalid tokens remain rejected. Render configuration was not inspected or changed.

## 2026-12-11 06:00 UTC

- Confirmed production workflow run 48724353917 stopped at the PhonePe token preflight even though the prod environment secret exists. The workflow revision passed only EXPO_TOKEN to the reusable workflow. GitHub requires environment secrets to be passed explicitly or inherited.
- Declared PHONEPE_APPSTORE_API_TOKEN in the shared workflow and passed it by name from the production caller. The existing prod secret supplies the value. The alpha caller does not pass it.
- Verified the failed job and secret name via read-only GitHub metadata. Workflow YAML, Bash syntax, masked synthetic preflight checks, and Git whitespace passed. No GitHub settings were changed and no workflow was dispatched. [GitHub reusable workflows](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows#using-inputs-and-secrets-in-a-reusable-workflow)

## 2026-12-11 06:05 UTC

- Rewrote changelog.md for FinBuddy 1.8.0 against the published v1.7.0 tag. Verified the exact file differences with the GitHub tag tree and checked the release notes against the current code and staged workflow changes. Kept the notes focused on custom-domain sign-in, PhonePe distribution, privacy, and backend updates.
- Git whitespace checks passed. No release or deployment was started. [Release comparison](https://github.com/soumyadipnayak/codex-hackathon/compare/v1.7.0...main)

## 2026-12-11 06:44 UTC

- Reviewed PhonePe HTTP 409 behavior. PhonePe documents a conflict for a version already under review. A saved draft alone was not established as the cause. The workflow preserves the GitHub draft and AAB when the store upload fails. No store submission was changed. [PhonePe publishing guide](https://developer.phonepeappstore.com/docs/how-to-publish-app-on-phonepeappstore)

## 2026-12-11 10:39 UTC

- Verified that production APK generation compares the AAB certificate with the Expo keystore certificate, passes the same keystore and alias to bundletool, and runs apksigner verification. GitHub run 48730594208 completed those steps before the separate PhonePe upload failed. No build was started and no credentials were read.

## 2026-12-11 10:47 UTC

- Replaced the production PhonePe curl upload with the PhonePe Indus Appstore Marketplace action pinned to its v1 commit. Wired PHONEPE_APPSTORE_API_TOKEN and encrypted_file, encrypting the existing Expo keystore on the runner and masking temporary signing outputs. No extra GitHub secrets are required.
- Validated the YAML and Bash, confirmed encrypted keystore round-trip with the pinned action OpenSSL options, and tested rejection of inputs that the action cannot safely interpolate. Git whitespace checks passed. The pinned action uses the Indus API hostname. No production run or live upload was started. [Marketplace action](https://github.com/marketplace/actions/indus-appstore-release)

## 2026-12-11 10:49 UTC

- Switched the pinned PhonePe upload action to file mode so it uses the existing temporary Expo keystore directly. Removed the encryption step and moved the masked signing outputs into production APK generation. The single upload step still uses PHONEPE_APPSTORE_API_TOKEN.
- YAML, Bash syntax, workflow wiring, and Git whitespace checks passed. No live upload was run.

## 2026-12-11 10:55 UTC

- Organized the Android release workflow into five phases. Production builds and verifies the AAB and attaches it to a GitHub draft first. GitHub Actions runs APK generation and attachment alongside the PhonePe AAB upload on the same runner. Cleanup waits for both branches and the alpha profile still creates its APK-only draft.
- YAML structure, workflow ordering, production guards, Bash syntax, and Git whitespace checks passed. No live run was dispatched. [GitHub Actions parallel steps](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepsparallel)

## 2026-12-11 11:01 UTC

- Verified through GitHub metadata that v1.8.0 is published and mutable. Checked the workflow tag guard and Expo remote Android version-code increment. Advised retaining the published release and using a new patch tag for a rebuild. No release, tag, or store submission was changed.

## 2026-12-11 15:38 UTC

- Added API-scoped ignore rules for generated setuptools *.egg-info/ directories and the API's local uv.lock. The documented lockfile-free setup installs from pyproject.toml, so dependency versions may vary across fresh installs. The live Render build command was not inspected.
- Verified the rules with git check-ignore, confirmed both artifacts are untracked, and ran git diff --check.

## 2026-12-11 15:54 UTC

- Audited the planned JDK 19 to 25 migration. Both Android project copies use Gradle 9.4.1 and AGP 9.2.1. Gradle supports JDK 25 and Android documents JDK 17 as the AGP minimum and default. The Android release workflow pins Java 17.
- Confirmed both local Gradle projects reference the short-path NDK and CMake copies in C:\fb-eee7a. CMake 3.22.1, Ninja 1.12.1, and NDK Clang 18.0.2 each reported their versions. Found no Java executable in that folder. The current process JAVA_HOME still points to JDK 19 and PATH resolves through Oracle javapath.
- Expo lint and TypeScript passed. JDK 25 was not present in the checked install locations, so a JDK 25 Android build remains unverified. No Java installation or configuration was changed. [Gradle compatibility](https://docs.gradle.org/current/userguide/compatibility.html) [AGP compatibility](https://developer.android.com/build/releases/agp-9-2-0-release-notes)

## 2026-12-11 15:57 UTC

- Confirmed JAVA_HOME is absent from both persistent Windows environment registry keys. The Codex shell sees the JDK 19 path even with PowerShell profiles disabled. Found no matching setting in the inspected VS Code user and profile settings. The source of the session-level value was not established. No environment settings were changed.

## 2026-12-11 16:15 UTC

- Reproduced the stale process JAVA_HOME error for JDK 19. Windows user and machine JAVA_HOME were both unset, and Oracle javapath resolved to JDK 25.0.5.1.
- Verified the Android wrapper reports Gradle 9.4.1 and JDK 25.0.5.1 after setting the shell variable. In PowerShell, set `$env:JAVA_HOME` to C:\Program Files\Java\jdk-25.0.5.1 and use [Environment]::SetEnvironmentVariable with User scope to persist it. Restart VS Code to pick up the user setting.
- No persistent environment setting was changed and no Android build was run. [Gradle Java compatibility](https://docs.gradle.org/current/userguide/compatibility.html)


## 2026-12-11 16:17 UTC

- Found the original JDK 19 setup in Windows PowerShell history. It set JAVA_HOME in both the Windows user environment and the running PowerShell process.
- JAVA_HOME is now absent from the user and machine environment but still appears in the Codex shell with profiles disabled. The exact parent process retaining the value was not established. No Java settings were changed.

## 2026-12-11 16:19 UTC

- Confirmed C:\Program Files\Java\latest\jdk-25 is a junction to JDK 25.0.5.1. Gradle 9.4.1 reported that JDK for both launcher and daemon with JAVA_HOME set to the junction. The latest directory itself has no bin\java.exe.
- The wrapper check used a temporary shell setting. No persistent Java settings were changed and no Android build was run.

## 2026-12-11 16:23 UTC

- Reproduced the Gradle 9.4.1 assembleDebug failure with JDK 25.0.5.1. The stack trace fails in DaemonCompatibilitySpec while checking an idle daemon. Confirmed the uninstalled JDK 19 path is stored in the version-specific user daemon registry.bin.
- Verified that gradlew.bat --no-daemon help completes project configuration, although the single-use daemon still logs stale-path warnings during expiration checks. Expo lint and TypeScript passed. The daemon registry was left in place and APK assembly was not re-run with the workaround. [Gradle daemon registry discussion](https://discuss.gradle.org/t/gradle-is-trying-to-use-a-jdk-that-has-been-uninstalled-from-my-system/43202)

## 2026-12-11 16:27 UTC

- Updated the draft Android workflow to use Node.js 26 LTS and Temurin JDK 25 via actions/setup-java@v6.
- Parsed the workflow YAML and asserted both runtime settings. Git whitespace checks passed. No GitHub Actions run was dispatched.
