import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfile } from '@/auth/profile';
import { useSignOut } from '@/auth/use-sign-out';
import { BudgetCard } from '@/components/budget-card';
import { ExpenseRow } from '@/components/expense-row';
import { ProfileAvatar } from '@/components/profile-avatar';
import { SignOutButton } from '@/components/sign-out-button';
import { getBudgetSummary, getCurrentBudget, getGreeting } from '@/finance/expenses';
import { useFinance } from '@/finance/finance-provider';
import { useBrandPalette } from '@/hooks/use-brand-palette';
import { useLocalClock } from '@/hooks/use-local-clock';

export default function HomeScreen() {
  const colors = useBrandPalette();
  const { user, expenses, categories } = useFinance();
  const signOut = useSignOut();
  const { name, initials, avatarUrls } = getProfile({
    name: user.name ?? undefined, email: user.email ?? undefined, picture: user.picture ?? undefined,
  });
  const now = useLocalClock();
  const greeting = getGreeting(now.getHours());
  const budget = getCurrentBudget(now, user);
  const summary = getBudgetSummary(budget, expenses);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <ProfileAvatar key={JSON.stringify(avatarUrls)} initials={initials} urls={avatarUrls} />
          <View style={styles.greeting} accessible accessibilityLabel={`${greeting}, ${name}`}>
            <Text style={[styles.salutation, { color: colors.secondary }]}>{greeting},</Text>
            <Text style={[styles.name, { color: colors.ink }]} numberOfLines={2}>{name}</Text>
          </View>
          <View style={styles.headerActions}>
            <SignOutButton {...signOut} />
            <View style={[styles.addButton, { backgroundColor: colors.softGreen }]}>
              <FontAwesomeFreeSolid
                name="plus"
                size={18}
                color={colors.ink}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Add expense, coming soon"
                accessibilityState={{ disabled: true }}
              />
            </View>
          </View>
        </View>
        {signOut.error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.error }}>{signOut.error}</Text>}

        <BudgetCard budget={budget} summary={summary} categories={categories} />

        <View style={styles.recent}>
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={[styles.heading, { color: colors.ink }]}>Recent expenses</Text>
            <Link href="/(app)/expenses" asChild>
              <Pressable accessibilityLabel="View more expenses" style={({ pressed }) => pressed && styles.pressed}>
                <View style={styles.more}>
                  <Text style={[styles.moreLabel, { color: colors.accent }]}>View more</Text>
                  <FontAwesomeFreeSolid name="arrow-right" size={11} color={colors.accent} accessible={false} />
                </View>
              </Pressable>
            </Link>
          </View>
          {expenses.slice(0, 4).map((expense) => <ExpenseRow key={expense.id} expense={expense} />)}
          {expenses.length === 0 && <Text style={{ color: colors.secondary }}>No expenses yet.</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: '100%', maxWidth: 620, alignSelf: 'center',
    gap: 22, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  headerActions: { flexDirection: 'row', gap: 6 },
  greeting: { flex: 1, gap: 2 },
  salutation: { fontSize: 13, fontWeight: '600' },
  name: { fontSize: 21, fontWeight: '800', letterSpacing: -0.35 },
  addButton: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  recent: { gap: 8 },
  sectionHeader: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 4,
  },
  heading: { fontSize: 21, fontWeight: '800', letterSpacing: -0.45 },
  more: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 5 },
  moreLabel: { fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
