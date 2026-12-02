import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { useBrandPalette } from '@/hooks/use-brand-palette';

export function SignOutButton({ run, pending }: { run: () => void; pending: boolean }) {
  const colors = useBrandPalette();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pending ? 'Signing out' : 'Sign out'}
      accessibilityState={{ disabled: pending, busy: pending }}
      onPress={run}
      disabled={pending}
      style={({ pressed }) => [styles.button, {
        backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.65 : 1,
      }]}>
      {pending ? (
        <ActivityIndicator size="small" color={colors.secondary} />
      ) : (
        <FontAwesomeFreeSolid name="right-from-bracket" size={17} color={colors.ink} accessible={false} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44, height: 44, borderRadius: 15, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
});
