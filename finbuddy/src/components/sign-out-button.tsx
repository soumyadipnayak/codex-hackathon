import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { useBrandPalette } from '@/hooks/use-brand-palette';

export function SignOutButton({ run, pending }: { run: () => void; pending: boolean }) {
  const colors = useBrandPalette();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pending ? 'Logging out' : 'Log out'}
      accessibilityState={{ disabled: pending, busy: pending }}
      onPress={run}
      disabled={pending}
      style={({ pressed }) => [styles.button, {
        backgroundColor: colors.errorBackground, opacity: pressed ? 0.7 : 1,
      }]}>
      {pending ? (
        <ActivityIndicator size="small" color={colors.error} />
      ) : (
        <FontAwesomeFreeSolid name="right-from-bracket" size={17} color={colors.error} accessible={false} />
      )}
      <Text style={[styles.label, { color: colors.error }]}>{pending ? 'Logging out…' : 'Log out'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', gap: 11,
  },
  label: { flexShrink: 1, fontSize: 16, fontWeight: '700' },
});
