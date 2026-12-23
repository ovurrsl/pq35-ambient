import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'expo-symbols';

import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, RADIUS, SPACING, type ThemeColors } from '@/theme/tokens';

import { Ikon } from './ikon';
import { Metin } from './metin';

/**
 *   birincil → ekranın asıl eylemi; ekranda en fazla bir tane
 *   ikincil  → yanındaki seçenek
 *   sade     → vazgeç, geri dön gibi hafif eylemler
 *   tehlike  → geri alınamayan işlem (çıkış, silme)
 */
export type DugmeTuru = 'birincil' | 'ikincil' | 'sade' | 'tehlike';

/**
 * Uygulamadaki tek düğme.
 *
 * Eskiden her ekran kendi düğmesini çiziyordu; bazılarının **yüksekliği sabitti** ve büyük
 * yazı ayarında etiket kesiliyordu. Burada yükseklik en az değerdir, etiket satır atlar.
 *
 * Kilitliyken saydamlaşmaz, rengi değişir: %40 saydam bir etiket okunamıyordu. Neden
 * kilitli olduğunu çağıran ekran yanındaki metinde söyler.
 */
export function Dugme({
  baslik,
  onPress,
  tur = 'birincil',
  ikon,
  kilitli = false,
  calisiyor = false,
  calisiyorBasligi,
  erisimIpucu,
}: {
  baslik: string;
  onPress: () => void;
  tur?: DugmeTuru;
  ikon?: SFSymbol;
  kilitli?: boolean;
  /** İşlem sürüyor: düğme kilitlenir ve gösterge döner. */
  calisiyor?: boolean;
  calisiyorBasligi?: string;
  erisimIpucu?: string;
}) {
  const { colors } = useTheme();
  const kapali = kilitli || calisiyor;
  const metin = calisiyor ? (calisiyorBasligi ?? baslik) : baslik;

  const dolu = tur === 'birincil';
  const renk: keyof ThemeColors = kilitli
    ? 'dim'
    : dolu
      ? 'bg'
      : tur === 'tehlike'
        ? 'danger'
        : 'accent';
  const zemin =
    tur === 'sade' ? 'transparent' : dolu && !kilitli ? colors.accent : colors.surfaceRaised;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={metin}
      accessibilityHint={erisimIpucu}
      accessibilityState={{ disabled: kapali, busy: calisiyor }}
      disabled={kapali}
      onPress={onPress}
      style={({ pressed }) => [
        styles.dugme,
        { backgroundColor: zemin, opacity: pressed ? 0.6 : 1 },
      ]}>
      {calisiyor ? (
        <ActivityIndicator color={colors[renk]} />
      ) : ikon ? (
        <Ikon ad={ikon} renk={renk} />
      ) : null}
      <View style={styles.metin}>
        <Metin tur="vurgu" renk={renk} style={styles.ortali}>
          {metin}
        </Metin>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dugme: {
    minHeight: HIT_SIZE + 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  metin: { flexShrink: 1 },
  ortali: { textAlign: 'center' },
});
