import { View } from 'react-native';
import { SymbolView, type SFSymbol } from 'expo-symbols';

import { useTheme } from '@/theme/theme-provider';
import type { ThemeColors } from '@/theme/tokens';

/**
 * SF Symbol — her zaman bir metnin yanında.
 *
 * Ekran okuyucudan gizlidir: anlamı yanındaki metin taşır, sembol onu tekrar okutmaz.
 * Tek başına duran bir düğme simgesi gerekiyorsa etiketi düğmenin kendisi verir.
 */
export function Ikon({
  ad,
  boyut = 20,
  renk = 'accent',
}: {
  ad: SFSymbol;
  boyut?: number;
  renk?: keyof ThemeColors;
}) {
  const { colors } = useTheme();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SymbolView
        name={ad}
        size={boyut}
        tintColor={colors[renk]}
        fallback={<View style={{ width: boyut, height: boyut }} />}
      />
    </View>
  );
}
