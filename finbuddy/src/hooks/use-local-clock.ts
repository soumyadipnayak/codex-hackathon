import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

export function useLocalClock() {
  const [now, setNow] = useState(() => new Date());

  useFocusEffect(useCallback(() => {
    const refresh = () => setNow(new Date());
    refresh();
    const interval = setInterval(refresh, 60_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []));

  return now;
}
