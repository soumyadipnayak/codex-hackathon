import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { usePreventRemove, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfile } from '@/auth/profile';
import { useAuth0 } from '@/auth/sdk';
import { useAuthAction } from '@/auth/use-auth-action';
import { ProfileAvatar } from '@/components/profile-avatar';
import { financeErrorMessage, useFinanceActions } from '@/finance/finance-session';
import { useBrandPalette } from '@/hooks/use-brand-palette';

export function ProfileScreen({ recovery = false }: { recovery?: boolean }) {
  const colors = useBrandPalette();
  const router = useRouter();
  const { user, clearCredentials } = useAuth0();
  const { name, initials, avatarUrls } = getProfile(user);
  const signInAgain = useAuthAction(clearCredentials, 'Couldn’t clear your session. Try again.');
  const { deleteAccount } = useFinanceActions();
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  usePreventRemove(pending);

  async function remove() {
    if (running.current) return;
    running.current = true;
    setPending(true);
    setError(undefined);
    try {
      await deleteAccount();
    } catch (cause) {
      setError(financeErrorMessage(cause, 'Deletion could not be confirmed. Check your connection and try again.'));
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  function confirm() {
    Alert.alert(
      'Delete your FinBuddy data?',
      'This permanently removes your FinBuddy account and expense history, including any changes saved only on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete Data', style: 'destructive', onPress: () => void remove() },
      ],
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          {!recovery && (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" disabled={pending}
              onPress={() => router.canGoBack() ? router.back() : router.replace('/settings')}
              style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <FontAwesomeFreeSolid name="arrow-left" size={17} color={colors.ink} accessible={false} />
            </Pressable>
          )}
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.ink }]}>Profile</Text>
        </View>
        <View style={styles.identity}>
          <ProfileAvatar key={JSON.stringify(avatarUrls)} initials={initials} urls={avatarUrls} size={96} />
          <Text style={[styles.name, { color: colors.ink }]}>{name}</Text>
        </View>
        {recovery && (
          <Text style={{ color: colors.secondary }}>
            Finish a pending deletion, or sign in again to start a new account.
          </Text>
        )}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: pending, busy: pending }}
          disabled={pending || signInAgain.pending} onPress={recovery ? () => void remove() : confirm}
          style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.error }]}>
          {pending && <ActivityIndicator color={colors.error} />}
          <Text style={[styles.label, { color: colors.error }]}>
            {pending ? 'Deleting data…' : recovery ? 'Finish deletion' : 'Delete Data'}
          </Text>
        </Pressable>
        {recovery && (
          <Pressable accessibilityRole="button" disabled={pending || signInAgain.pending}
            onPress={signInAgain.run}
            style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.accent }]}>Sign in again</Text>
          </Pressable>
        )}
        {error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
        {signInAgain.error && <Text accessibilityRole="alert" style={{ color: colors.error }}>{signInAgain.error}</Text>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', padding: 20, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { fontSize: 34, fontWeight: '800' },
  back: {
    width: 44, height: 44, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  identity: { alignItems: 'center', gap: 12, paddingVertical: 12 },
  name: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  action: {
    minHeight: 52, borderWidth: 1, borderRadius: 15, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 10,
  },
  label: { fontSize: 16, fontWeight: '700' },
});
