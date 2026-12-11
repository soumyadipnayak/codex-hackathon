const fs = require('node:fs');
const path = require('node:path');

const signingDirectory = process.env.FINBUDDY_PHONEPE_SIGNING_DIR;
if (signingDirectory) {
  try {
    prepareSigningFiles(signingDirectory);
  } catch {
    console.error('Could not prepare the Expo production signing files for PhonePe.');
    process.exitCode = 1;
  }
}

function prepareSigningFiles(signingDirectory) {
  const { GITHUB_ACTIONS, EAS_BUILD_RUNNER, EAS_BUILD_PLATFORM, EAS_BUILD_PROFILE } = process.env;
  if (GITHUB_ACTIONS !== 'true' || EAS_BUILD_RUNNER !== 'local-build-plugin'
    || EAS_BUILD_PLATFORM !== 'android' || EAS_BUILD_PROFILE !== 'production') {
    throw new Error('Expected a local production Android build in GitHub Actions.');
  }

  const destination = fs.realpathSync(signingDirectory);
  if (path.dirname(destination) !== fs.realpathSync(process.env.RUNNER_TEMP)
    || !path.basename(destination).startsWith('finbuddy-signing.')) {
    throw new Error('Expected a private runner signing directory.');
  }

  // EAS CLI 28 writes the Android credentials at the local build root before signing.
  const buildDirectory = fs.realpathSync(process.env.EAS_BUILD_WORKINGDIR);
  const { keystore } = JSON.parse(fs.readFileSync(path.join(buildDirectory, 'credentials.json'), 'utf8')).android;
  const keystorePath = fs.realpathSync(path.resolve(buildDirectory, keystore.keystorePath));
  const { keyAlias, keystorePassword, keyPassword = keystorePassword } = keystore;
  if (path.dirname(keystorePath) !== buildDirectory || typeof keyAlias !== 'string' || !keyAlias
    || typeof keystorePassword !== 'string' || typeof keyPassword !== 'string') {
    throw new Error('Expected Expo Android keystore credentials.');
  }

  const files = {
    'release.jks': fs.readFileSync(keystorePath),
    'keystore-password': keystorePassword,
    'key-password': keyPassword,
    'key-alias': keyAlias,
  };
  for (const [filename, contents] of Object.entries(files)) {
    fs.writeFileSync(path.join(destination, filename), contents, { mode: 0o600, flag: 'wx' });
  }
}
