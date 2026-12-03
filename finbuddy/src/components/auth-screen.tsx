import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { legalLinks } from '@/constants/public-website';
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
          <Image
            source={require('../../assets/images/finbuddy-icon.png')}
            style={styles.logo}
            contentFit="contain"
            accessible={false}
          />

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
              <Text style={[styles.disclaimer, { color: colors.secondary }]}>
                By continuing, you agree to the{' '}
                <Link href={legalLinks.terms} style={[styles.legalLink, { color: colors.accent }]}>
                  Terms of Use
                </Link>{' '}
                and acknowledge the{' '}
                <Link href={legalLinks.privacy} style={[styles.legalLink, { color: colors.accent }]}>
                  Privacy Policy
                </Link>.
              </Text>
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
  logo: { alignSelf: 'center', width: 56, height: 56, borderRadius: 16, overflow: 'hidden' },
  copy: { alignItems: 'center', gap: 10 },
  title: { maxWidth: 340, textAlign: 'center', fontSize: 46, fontWeight: '800', letterSpacing: -1.8 },
  message: { maxWidth: 340, textAlign: 'center', fontSize: 16, lineHeight: 24 },
  actions: { gap: 12 },
  button: {
    minHeight: 58, borderRadius: 18, overflow: 'hidden',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 19, paddingVertical: 14, gap: 12,
  },
  buttonLabel: { flexShrink: 1, fontSize: 16, fontWeight: '700' },
  disclaimer: { textAlign: 'center', fontSize: 14, lineHeight: 22 },
  legalLink: { fontWeight: '600', textDecorationLine: 'underline' },
  error: { fontSize: 14, lineHeight: 20, borderRadius: 14, padding: 12 },
});
