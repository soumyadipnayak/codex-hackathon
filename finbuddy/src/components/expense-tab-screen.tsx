import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { useRouter } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SafeAreaView as TabSafeAreaView } from 'react-native-screens/experimental';

import { useBrandPalette } from '@/hooks/use-brand-palette';

const buttonSize = 56;
const buttonBottom = 16;
const horizontalPadding = 20;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  viewport: { flex: 1, width: '100%', maxWidth: 620, alignSelf: 'center' },
  content: {
    paddingHorizontal: horizontalPadding, paddingTop: 14, paddingBottom: buttonSize + buttonBottom + 20,
  },
  addExpense: {
    position: 'absolute', right: horizontalPadding, bottom: buttonBottom,
    width: buttonSize, height: buttonSize, borderRadius: 18, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.18)',
  },
});

export const expenseTabContent = styles.content;

export function ExpenseTabScreen({ children }: PropsWithChildren) {
  const colors = useBrandPalette();
  const router = useRouter();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <TabSafeAreaView edges={{ bottom: Platform.OS === 'ios' }} style={styles.screen}>
        <View style={styles.viewport}>
          {children}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add expense"
            onPress={() => router.navigate('/add-expense')}
            style={[styles.addExpense, { backgroundColor: colors.softGreen, borderColor: colors.border }]}>
            <FontAwesomeFreeSolid name="plus" size={23} color={colors.ink} accessible={false} />
          </Pressable>
        </View>
      </TabSafeAreaView>
    </SafeAreaView>
  );
}
