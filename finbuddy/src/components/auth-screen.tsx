import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBrandPalette } from '@/hooks/use-brand-palette';

type AuthScreenProps = {
  title?: string;
  message: string;
  loading?: boolean;
  signIn?: { run: () => void; pending: boolean; error: string | undefined };
};

export function AuthScreen({ title, message, loading, signIn }: AuthScreenProps) {
  const colors = useBrandPalette();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.wordmark}>
            <View style={styles.brandMark}>
              <FontAwesomeFreeSolid name="coins" size={16} color="#D7F4B7" accessible={false} />
            </View>
            <Text style={[styles.brandName, { color: colors.ink }]}>FinBuddy</Text>
          </View>

          <View style={styles.hero} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={[styles.orbit, styles.outerOrbit]} />
            <View style={[styles.orbit, styles.innerOrbit]} />
            <View style={styles.walletBacking} />
            <View style={styles.wallet}>
              <FontAwesomeFreeSolid name="wallet" size={45} color="#1C392C" />
            </View>
            <View style={styles.chartBadge}>
              <FontAwesomeFreeSolid name="arrow-trend-up" size={22} color="#D7F4B7" />
            </View>
          </View>

          <View style={styles.copy}>
            {title && (
              <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
                {title}
              </Text>
            )}
            <Text style={[styles.message, { color: colors.secondary }]}>{message}</Text>
            {loading && <ActivityIndicator color={colors.ink} accessibilityLabel={message} />}
          </View>

          {signIn && (
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: signIn.pending, busy: signIn.pending }}
                android_ripple={{ color: '#80808033' }}
                disabled={signIn.pending}
                onPress={signIn.run}
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor: colors.button, opacity: pressed || signIn.pending ? 0.8 : 1 },
                ]}>
                <Text style={[styles.buttonLabel, { color: colors.buttonText }]}>
                  {signIn.pending ? 'Opening sign-in…' : 'Continue to sign in'}
                </Text>
                {signIn.pending ? (
                  <ActivityIndicator color={colors.buttonText} />
                ) : (
                  <FontAwesomeFreeSolid name="arrow-right" size={16} color={colors.buttonText} accessible={false} />
                )}
              </Pressable>
              {signIn.error && (
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={[styles.error, { color: colors.error, backgroundColor: colors.errorBackground }]}>
                  {signIn.error}
                </Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 456,
    paddingHorizontal: 24,
    paddingVertical: 28,
    gap: 26,
  },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 34, height: 34, borderRadius: 12, backgroundColor: '#1B3A2A',
    alignItems: 'center', justifyContent: 'center',
  },
  brandName: { fontSize: 22, fontWeight: '700', letterSpacing: -0.7, flexShrink: 1 },
  hero: {
    aspectRatio: 1.5, minHeight: 168, maxHeight: 246, borderRadius: 30, overflow: 'hidden',
    backgroundColor: '#18372A', alignItems: 'center', justifyContent: 'center',
  },
  orbit: { position: 'absolute', borderWidth: 1, borderColor: '#D7F4B72B' },
  outerOrbit: { width: 300, height: 300, borderRadius: 150 },
  innerOrbit: { width: 216, height: 216, borderRadius: 108 },
  walletBacking: {
    position: 'absolute', width: 126, height: 94, borderRadius: 24, backgroundColor: '#3B6650',
    transform: [{ translateX: 10 }, { translateY: 7 }, { rotate: '14deg' }],
  },
  wallet: {
    width: 126, height: 94, borderRadius: 24, backgroundColor: '#C4EF9F',
    alignItems: 'center', justifyContent: 'center',
    transform: [{ translateX: -8 }, { translateY: -4 }, { rotate: '-12deg' }],
  },
  chartBadge: {
    position: 'absolute', width: 48, height: 48, borderRadius: 16,
    backgroundColor: '#254C38', borderWidth: 1, borderColor: '#83A98C',
    alignItems: 'center', justifyContent: 'center',
    transform: [{ translateX: 64 }, { translateY: 35 }, { rotate: '8deg' }],
  },
  copy: { gap: 8 },
  title: { fontSize: 40, fontWeight: '700', letterSpacing: -1.6 },
  message: { fontSize: 16, lineHeight: 24, maxWidth: 340 },
  actions: { gap: 12 },
  button: {
    minHeight: 58, borderRadius: 18, overflow: 'hidden',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 19, paddingVertical: 14, gap: 12,
  },
  buttonLabel: { flexShrink: 1, fontSize: 16, fontWeight: '700' },
  error: { fontSize: 14, lineHeight: 20, borderRadius: 14, padding: 12 },
});
