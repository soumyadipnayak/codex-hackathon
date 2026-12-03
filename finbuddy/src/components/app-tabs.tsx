import { FontAwesomeFreeSolid } from '@react-native-vector-icons/fontawesome-free-solid';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { useBrandPalette } from '@/hooks/use-brand-palette';

export default function AppTabs() {
  const colors = useBrandPalette();

  return (
    <NativeTabs
      backgroundColor={colors.surface}
      indicatorColor={colors.softGreen}
      iconColor={{ default: colors.secondary, selected: colors.ink }}
      labelStyle={{ default: { color: colors.secondary }, selected: { color: colors.ink } }}>
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets={Platform.OS === 'ios'}>
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={FontAwesomeFreeSolid} name="house" />}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="expenses" disableAutomaticContentInsets={Platform.OS === 'ios'}>
        <NativeTabs.Trigger.Label>Expenses</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={FontAwesomeFreeSolid} name="receipt" />}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
