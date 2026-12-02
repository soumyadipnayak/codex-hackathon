# FinBuddy contributor guide

## Project and workflow

FinBuddy is an Android-first personal finance app built with React Native, Expo, Expo Router, and TypeScript. Keep dashboards simple, with readable totals, clear spending feedback, and responsive expense entry. The signed-in app reads its Home dashboard and Expenses list from local SQLite.

Work from `finbuddy/` for app commands. Routes live in `src/app/`, shared UI in `src/components/`, hooks in `src/hooks/`, and theme constants in `src/constants/`. Keep finance calculations, persistence, authentication, and inference outside the route files. Follow `finbuddy/AGENTS.md` for Expo-specific guidance.

Yarn is the planned package manager. The current app uses `package-lock.json`. Handle any lockfile migration as a dedicated dependency change. Run `npm ci` to install dependencies and `npm run android -- --device` to build and install the development app. Android setup and Auth0 callback instructions are in `finbuddy/README.md`.

## Planned integrations

- Auth0 handles sign-in and session restoration. Keep tenant settings in the ignored local configuration and use the authenticated identity to scope access to finance records.
- SQLite stores users, categories, and expenses. Finance schema migrations and seed SQL are in `finbuddy/src/finance/database.ts`. Represent money in integer minor units with an explicit currency.
- Plan a compact on-device spending classifier that flags whether spending is under control or trending toward overspending. Define its thresholds and behavior for users with limited history before implementing it.
- Plan a second model to estimate the upcoming month's budget at the start of that month in the user's time zone. Store the opening estimate and track actual expenses against it through the month. If the app is closed at rollover, calculate the estimate on the first launch in the new month. Use the same stored estimate on repeated launches.
- Python is the tentative choice for model training. Choose the Android inference runtime and export format after checking model compatibility, app size, and device performance.

## Testing and debugging

The test framework is undecided. When adding a feature or fixing a bug, define explicit inputs, expected outcomes, and failure behavior. Add and run targeted automated tests once a runner is in place. Run lint and typecheck for app changes, and report any checks blocked by tooling or the environment.

Prioritize these scenarios as the relevant features are built.

- Money and expense entry cover rounding, invalid amounts, refunds, edits, deletions, and rapid duplicate submissions. Verify that displayed totals match the stored ledger.
- Storage tests cover document schema changes, interrupted writes, persistence after app restart, and account switching. Verify that related writes remain consistent and that one account cannot access another account's data.
- Auth0 covers cancelled sign-in, offline sign-in failure, expired sessions, logout, and switching accounts. Verify that account data is only displayed for the active session.
- Predictions cover missing or sparse history, spending at and around the alert threshold, leap years, year rollover, time zone boundaries, repeat launches, and an app closed during rollover. Verify that the opening forecast is generated once per month and that expense changes update the displayed spending against it.
- Android UI checks cover empty, loading, error, and populated dashboard states on representative devices. Verify responsive interactions with a realistically sized expense history.

For known errors, reproduce the issue, capture relevant versions and error output, and check version-matched official documentation or upstream issue trackers. Verify the fix locally and record the result and any useful source links.

## Work log

After each task, append a dated UTC entry to `Agent-Notes.md` with the change, decisions, checks run, and any unresolved blockers. Use the existing chronological log. Must go through this file once before resuming any work!
