const auth0Scheme = 'finbuddyauth';

module.exports = ({ config }) => {
  const domain = process.env.EXPO_PUBLIC_AUTH0_DOMAIN?.trim().toLowerCase();
  const clientId = process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID?.trim();
  const auth0 = domain && clientId ? { domain, clientId, scheme: auth0Scheme } : undefined;

  return {
    ...config,
    plugins: auth0
      ? [...(config.plugins ?? []), ['react-native-auth0', { domain, customScheme: auth0Scheme }]]
      : config.plugins,
    extra: { ...config.extra, auth0 },
  };
};
