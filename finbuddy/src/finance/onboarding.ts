export const onboardingCurrency = 'INR';

export function previousSpendingMonths(now: Date) {
  return Array.from({ length: 6 }, (_, index) => (
    new Date(Date.UTC(now.getFullYear(), now.getMonth() - index - 1, 1)).toISOString().slice(0, 10)
  ));
}

export function parseOnboardingAmount(input: string) {
  const value = input.trim();
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}
