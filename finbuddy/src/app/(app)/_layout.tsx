import { getDisplayName } from '@/auth/profile';
import { useAuth0 } from '@/auth/sdk';
import AppTabs from '@/components/app-tabs';
import { FinanceProvider } from '@/finance/finance-provider';

export default function FinanceLayout() {
  const { user } = useAuth0();
  if (!user?.sub) return null;

  const account = {
    id: user.sub,
    name: getDisplayName(user) ?? null,
    email: user.email?.trim() || null,
    picture: user.picture?.trim() || null,
  };
  return (
    <FinanceProvider key={account.id} account={account}>
      <AppTabs />
    </FinanceProvider>
  );
}
