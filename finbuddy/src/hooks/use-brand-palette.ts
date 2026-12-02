import { brandPalette } from '@/constants/brand-palette';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useBrandPalette() {
  return brandPalette[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
