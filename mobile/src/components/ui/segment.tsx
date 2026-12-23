import { Pressable, StyleSheet, View } from 'react-native';

import { useAltAlta } from '@/hooks/use-yazi-sigdirma';
import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, RADIUS, SPACING } from '@/theme/tokens';

import { Metin } from './metin';

export interface SegmentSecenegi<T extends string> {
  readonly id: T;
  readonly ad: string;
}

/**
 * Yan yana iki–dört seçenekten biri.
 *
 * `rol="sekme"` ekranlar arasında geçiş yapan segment içindir (Araç: Canlı · Sürüşler ·
 * Konum), `rol="secim"` bir ayarın değeri için. Ekran okuyucu ikisini farklı duyurur.
 *
 * Seçili olan yalnızca renkle değil dolgu ve **kalınlıkla** da ayrılır.
 */
export function Segment<T extends string>({
  secenekler,
  secili,
  onSec,
  etiket,
  rol = 'secim',
  kilitli = false,
}: {
  secenekler: readonly SegmentSecenegi<T>[];
  secili: T;
  onSec: (id: T) => void;
  /** Ekran okuyucuya okunacak grup adı. */
  etiket: string;
  rol?: 'secim' | 'sekme';
  kilitli?: boolean;
}) {
  const { colors } = useTheme();
  const sekme = rol === 'sekme';
  const altAlta = useAltAlta();
  return (
    <View
      accessibilityRole={sekme ? 'tablist' : 'radiogroup'}
      accessibilityLabel={etiket}
      style={[styles.kap, { backgroundColor: colors.surface }]}>
      {secenekler.map(({ id, ad }) => {
        const seciliMi = id === secili;
        return (
          <Pressable
            key={id}
            accessibilityRole={sekme ? 'tab' : 'radio'}
            accessibilityLabel={ad}
            accessibilityState={
              sekme
                ? { selected: seciliMi, disabled: kilitli }
                : { checked: seciliMi, disabled: kilitli }
            }
            disabled={kilitli}
            onPress={() => {
              if (!seciliMi) onSec(id);
            }}
            style={({ pressed }) => [
              styles.secenek,
              altAlta && styles.tekSutun,
              {
                backgroundColor: seciliMi ? colors.surfaceRaised : 'transparent',
                opacity: pressed ? 0.6 : 1,
              },
            ]}>
            <Metin
              tur={seciliMi ? 'vurgu' : 'govde'}
              renk={kilitli ? 'dim' : seciliMi ? 'text' : 'muted'}
              style={styles.metin}>
              {ad}
            </Metin>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, borderRadius: RADIUS.lg, padding: 4 },
  secenek: {
    flexGrow: 1,
    flexBasis: 88,
    minHeight: HIT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg - 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  // Büyük yazıda her seçenek kendi satırına iner; kelime ortadan bölünmez.
  tekSutun: { flexBasis: '100%' },
  metin: { textAlign: 'center' },
});
