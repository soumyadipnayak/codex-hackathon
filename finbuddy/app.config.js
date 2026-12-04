const auth0Scheme = 'finbuddyauth';

module.exports = ({ config }) => {
  const buildEnv = (ciName, envName) => (process.env[ciName] || process.env[envName])?.trim();
  const domain = buildEnv('FINBUDDY_CI_AUTH0_DOMAIN', 'EXPO_PUBLIC_AUTH0_DOMAIN')?.toLowerCase();
  const clientId = buildEnv('FINBUDDY_CI_AUTH0_CLIENT_ID', 'EXPO_PUBLIC_AUTH0_CLIENT_ID');
  const auth0 = domain && clientId ? { domain, clientId, scheme: auth0Scheme } : undefined;
  const owner = buildEnv('FINBUDDY_CI_EAS_OWNER', 'FINBUDDY_EAS_OWNER');
  const projectId = buildEnv('FINBUDDY_CI_EAS_PROJECT_ID', 'FINBUDDY_EAS_PROJECT_ID');
  const version = buildEnv('FINBUDDY_CI_RELEASE_VERSION', 'FINBUDDY_RELEASE_VERSION');

  return {
    ...config,
    owner: owner || config.owner,
    version: version || config.version,
    plugins: auth0
      ? [...(config.plugins ?? []), ['react-native-auth0', { domain, customScheme: auth0Scheme }]]
      : config.plugins,
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}),
      auth0,
    },
  };
};
