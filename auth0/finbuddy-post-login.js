// Deploy this as an Auth0 Post Login Action. Set FINBUDDY_CLIENT_ID to the native application ID.
exports.onExecutePostLogin = async (event, api) => {
  if (event.client.client_id !== event.secrets.FINBUDDY_CLIENT_ID) return;
  if (event.transaction?.protocol !== 'oidc-basic-profile') return;
  const method = event.authentication?.methods?.find(
    ({ name }) => name === 'federated' || name === 'pwd' || name === 'passkey',
  );
  const authenticatedAt = Date.parse(event.session?.authenticated_at ?? method?.timestamp);
  if (Number.isFinite(authenticatedAt)) {
    api.accessToken.setCustomClaim('https://finbuddy.soumyadipnayak.in/authenticated_at', authenticatedAt);
  }
};
