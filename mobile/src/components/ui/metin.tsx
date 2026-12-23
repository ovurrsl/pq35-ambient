import type { ReactNode } from 'react';
import { StyleSheet, Text, type AccessibilityRole, type StyleProp, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import { FONTS, TYPE_SCALE, type ThemeColors } from '@/theme/tokens';

/**
 * Uygulamadaki bütün metin buradan geçer: punto, satır aralığı ve renk tek yerde.
 *
 *   baslik    → ekranın kendi çizdiği büyük başlık (yalnızca sekmesiz ekranlar)
 *   altBaslik → kart ya da bölüm içindeki başlık
 *   govde     → asıl metin
 *   vurgu     → satır adı, düğme, öne çıkan gövde
 *   yardimci  → satırın ikinci cümlesi, açıklama
 *   dipnot    → grup altı notu, teknik ayrıntı
 *   deger     → hizalanması gereken sayı (eşit genişlikli rakam)
 *   kod       → dünyada da öyle yazılan teknik simge: `0x351`, `ESP32-S3`
 *
 * BÜYÜTME SINIRI YOK. Eskiden metinler 1.4–2.0 katta kesiliyordu; HIG metnin en az %200
 * büyümesini bekler (`accessibility.md › Vision`). Yerleşim büyümeye uyar, metin değil.
 * Tek istisna büyük başlıktır: 28 pt'lik bir kelime 3 katta satıra sığmaz.
 */
export type MetinTuru =
  | 'baslik'
  | 'altBaslik'
  | 'govde'
  | 'vurgu'
  | 'yardimci'
  | 'dipnot'
  | 'deger'
  | 'kod';

export function Metin({
  children,
  tur = 'govde',
  renk,
  style,
  accessibilityRole,
  accessibilityLabel,
  numberOfLines,
  maxFontSizeMultiplier = tur === 'baslik' ? 2 : undefined,
}: {
  children: ReactNode;
  tur?: MetinTuru;
  /** Varsayılan renk türe göre seçilir. */
  renk?: keyof ThemeColors;
  style?: StyleProp<TextStyle>;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  numberOfLines?: number;
  /** Yalnızca büyüyemeyen yerde, örneğin gezinme çubuğunda verilir. */
  maxFontSizeMultiplier?: number;
}) {
  const { colors } = useTheme();
  const varsayilan: keyof ThemeColors =
    tur === 'yardimci' || tur === 'dipnot' || tur === 'kod' ? 'muted' : 'text';
  return (
    <Text
      accessibilityRole={accessibilityRole ?? (tur === 'baslik' ? 'header' : undefined)}
      accessibilityLabel={accessibilityLabel}
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[styles[tur], { color: colors[renk ?? varsayilan] }, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  baslik: { ...FONTS.display, fontSize: TYPE_SCALE.title, lineHeight: 34 },
  altBaslik: { ...FONTS.bodySemiBold, fontSize: TYPE_SCALE.heading, lineHeight: 25 },
  govde: { ...FONTS.body, fontSize: TYPE_SCALE.body, lineHeight: 23 },
  vurgu: { ...FONTS.bodySemiBold, fontSize: TYPE_SCALE.body, lineHeight: 22 },
  yardimci: { ...FONTS.body, fontSize: TYPE_SCALE.label, lineHeight: 20 },
  dipnot: { ...FONTS.body, fontSize: TYPE_SCALE.caption, lineHeight: 18 },
  deger: {
    ...FONTS.body,
    fontSize: TYPE_SCALE.body,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  kod: { ...FONTS.mono, fontSize: TYPE_SCALE.caption, lineHeight: 18 },
});
