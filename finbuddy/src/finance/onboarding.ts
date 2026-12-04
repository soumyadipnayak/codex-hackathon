export const onboardingCurrency = 'INR';

export function previousSpendingMonths(now: Date) {
  return Array.from({ length: 6 }, (_, index) => (
    new Date(Date.UTC(now.getFullYear(), now.getMonth() - index - 1, 1)).toISOString().slice(0, 10)
  ));
}
