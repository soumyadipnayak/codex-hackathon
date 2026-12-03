import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { openURL } from 'expo-linking';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSignOut } from '@/auth/use-sign-out';
import { SignOutButton } from '@/components/sign-out-button';
import { legalLinks, supportEmail } from '@/constants/public-website';
import { useBrandPalette } from '@/hooks/use-brand-palette';

async function openSettingsLink(url: string, errorTitle: string, errorMessage: string) {
  try {
    await openURL(url);
  } catch {
    Alert.alert(errorTitle, errorMessage);
  }
}

export function SettingsScreen() {
  const colors = useBrandPalette();
  const router = useRouter();
  const signOut = useSignOut();

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)');
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={goBack}
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && styles.pressed,
            ]}>
            <FontAwesomeFreeSolid name="arrow-left" size={17} color={colors.ink} accessible={false} />
          </Pressable>
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.ink }]}>Settings</Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SettingsRow title="Profile" icon="user" description="Coming soon" />
          <SettingsRow title="Terms" icon="file-lines" href={legalLinks.terms} />
          <SettingsRow title="Privacy" icon="shield-halved" href={legalLinks.privacy} />
          <SettingsRow title="Help" icon="circle-question" href={`mailto:${supportEmail}?subject=FinBuddy%20support`} last />
        </View>
        <View style={styles.logout}>
          <SignOutButton {...signOut} />
          {signOut.error && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.error }}>
              {signOut.error}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type SettingsRowProps = {
  title: string;
  icon: ComponentProps<typeof FontAwesomeFreeSolid>['name'];
  description?: string;
  href?: string;
  last?: boolean;
};

function SettingsRow({ title, icon, description, href, last }: SettingsRowProps) {
  const colors = useBrandPalette();
  const disabled = !href;

  function openLink() {
    if (!href) return;
    if (href.startsWith('mailto:')) {
      void openSettingsLink(href, 'Couldn’t open your email app', `Email ${supportEmail} for help with FinBuddy.`);
      return;
    }
    void openSettingsLink(href, `Couldn’t open ${title}`, 'Try opening the page again.');
  }

  return (
    <Pressable
      accessibilityRole={href ? 'link' : 'button'}
      accessibilityLabel={description ? `${title}, ${description}` : title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={openLink}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: colors.background },
      ]}>
      <View style={[styles.icon, { backgroundColor: colors.softGreen }]}>
        <FontAwesomeFreeSolid name={icon} size={16} color={disabled ? colors.secondary : colors.accent} accessible={false} />
      </View>
      <View style={[styles.rowBody, { borderColor: colors.border }, last && styles.lastRowBody]}>
        <View style={styles.label}>
          <Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
          {description && <Text style={[styles.description, { color: colors.secondary }]}>{description}</Text>}
        </View>
        {href && <FontAwesomeFreeSolid name="arrow-up-right-from-square" size={13} color={colors.secondary} accessible={false} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: '100%', maxWidth: 620, alignSelf: 'center', gap: 20,
    paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: {
    width: 44, height: 44, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.65 },
  heading: { flex: 1, fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  row: {
    paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rowBody: {
    flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center',
    gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lastRowBody: { borderBottomWidth: 0 },
  label: { flex: 1, gap: 3 },
  title: { fontSize: 15, fontWeight: '700' },
  description: { fontSize: 12 },
  logout: { gap: 8 },
});
