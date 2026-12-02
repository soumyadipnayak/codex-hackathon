# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Run on Android with Auth0

1. Run `npm ci` from `finbuddy/`.
2. Copy `.env.example` to `.env.local` and fill in the **Domain** (hostname only) and **Client ID** from your Auth0 Native application. The app uses these public values for discovery and login.
3. In your Auth0 application settings, add `finbuddyauth://YOUR_AUTH0_DOMAIN/android/com.finbuddy.app/callback` to both **Allowed Callback URLs** and **Allowed Logout URLs**. Replace `YOUR_AUTH0_DOMAIN` with the same hostname as in `.env.local`.
4. With an Android device connected through ADB, run `npm run android -- --device` to build and install the development app. After installation, run `npx expo start --dev-client --android --localhost` for JavaScript-only changes over USB.

If the Auth0 domain or callback configuration changes, regenerate Android with `npx expo prebuild --platform android` and rebuild. The Auth0 SDK requires a development build and Android 8.0 or newer. [Auth0's Expo quickstart](https://auth0.com/docs/quickstart/native/react-native-expo)

### Verify sign-in

| Scenario | Expected result |
| --- | --- |
| Cold start without a session, or open the Expenses deep link signed out | Sign-in appears and both tabs stay hidden. |
| Tap Sign in twice quickly, then back out of the browser | One login flow opens. Cancelling returns to the sign-in screen with the button available again. |
| Try signing in without connectivity | Sign-in stays visible, with an error and a retryable button when Auth0 reports the failure. |
| Complete Universal Login, then close and reopen the app | Home appears after authentication. A valid stored session restores access on reopen. |
| Launch after stored credentials expire | The app returns to sign-in. |
| Sign out from Home, then press Back or open the Expenses deep link | The login screen stays in front. The protected tabs stay hidden. |

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
