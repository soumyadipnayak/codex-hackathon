const auth0Scheme = 'finbuddyauth';

module.exports = ({ config }) => {
  const domain = process.env.EXPO_PUBLIC_AUTH0_DOMAIN?.trim().toLowerCase();
  const clientId = process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID?.trim();
  const auth0 = domain && clientId ? { domain, clientId, scheme: auth0Scheme } : undefined;
  const owner = process.env.FINBUDDY_EAS_OWNER?.trim();
  const projectId = process.env.FINBUDDY_EAS_PROJECT_ID?.trim();
  const version = process.env.FINBUDDY_RELEASE_VERSION?.trim();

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
