import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { Link, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getProfile } from '@/auth/profile';
import { BudgetCard } from '@/components/budget-card';
import { ExpenseRow } from '@/components/expense-row';
import { ExpenseTabScreen, expenseTabContent } from '@/components/expense-tab-screen';
import { ProfileAvatar } from '@/components/profile-avatar';
import { getGreeting } from '@/finance/expenses';
import { useFinance } from '@/finance/finance-provider';
import { financeErrorMessage, useFinanceActions } from '@/finance/finance-session';
import { useBrandPalette } from '@/hooks/use-brand-palette';
import { useLocalClock } from '@/hooks/use-local-clock';

export default function HomeScreen() {
  const colors = useBrandPalette();
  const router = useRouter();
  const { refreshAvailable, refreshError, refreshFinance } = useFinanceActions();
  const { user, recentExpenses, budget, summary, categories } = useFinance();
  const { name, initials, avatarUrls } = getProfile({
    name: user.name ?? undefined, email: user.email ?? undefined, picture: user.picture ?? undefined,
  });
  const now = useLocalClock();
  const greeting = getGreeting(now.getHours());
  const [refreshing, setRefreshing] = useState(false);
  const refreshInProgress = useRef(false);

  async function refresh() {
    if (refreshInProgress.current || !refreshAvailable) return;
    refreshInProgress.current = true;
    setRefreshing(true);
    try {
      await refreshFinance();
    } catch (error) {
      Alert.alert(
        'Couldn’t refresh finances',
        financeErrorMessage(error, 'Check your connection and try again.'),
      );
    } finally {
      refreshInProgress.current = false;
      setRefreshing(false);
    }
  }

  return (
    <ExpenseTabScreen>
      <ScrollView contentContainerStyle={[expenseTabContent, styles.content]}>
        <View style={styles.header}>
          <ProfileAvatar key={JSON.stringify(avatarUrls)} initials={initials} urls={avatarUrls} />
          <View style={styles.greeting} accessible accessibilityLabel={`${greeting}, ${name}`}>
            <Text style={[styles.salutation, { color: colors.secondary }]}>{greeting},</Text>
            <Text style={[styles.name, { color: colors.ink }]} numberOfLines={2}>{name}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={refreshing ? 'Refreshing finances' : 'Refresh finances'}
              accessibilityState={{ disabled: !refreshAvailable || refreshing, busy: refreshing }}
              disabled={!refreshAvailable || refreshing}
              onPress={() => { void refresh(); }}
              style={({ pressed }) => [
                styles.headerButton,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              {refreshing
                ? <ActivityIndicator size="small" color={colors.ink} />
                : <FontAwesomeFreeSolid name="arrow-rotate-right" size={18} color={colors.ink} accessible={false} />}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => router.navigate('/settings')}
              style={({ pressed }) => [
                styles.headerButton,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <FontAwesomeFreeSolid name="gear" size={18} color={colors.ink} accessible={false} />
            </Pressable>
          </View>
        </View>
        {refreshError && (
          <Text accessibilityRole="alert" style={{ color: colors.error }}>{refreshError}</Text>
        )}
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
          {recentExpenses.map((expense) => <ExpenseRow key={expense.id} expense={expense} />)}
          {recentExpenses.length === 0 && <Text style={{ color: colors.secondary }}>No expenses yet.</Text>}
        </View>
      </ScrollView>
    </ExpenseTabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 22 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  headerActions: { flexDirection: 'row', gap: 8 },
  greeting: { flex: 1, gap: 2 },
  salutation: { fontSize: 13, fontWeight: '600' },
  name: { fontSize: 21, fontWeight: '800', letterSpacing: -0.35 },
  headerButton: {
    width: 44, height: 44, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  recent: { gap: 8 },
  sectionHeader: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 4,
  },
  heading: { fontSize: 21, fontWeight: '800', letterSpacing: -0.45 },
  more: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 5 },
  moreLabel: { fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
