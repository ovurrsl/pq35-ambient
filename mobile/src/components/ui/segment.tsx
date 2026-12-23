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
 * Ekran okuyucuya düğme olarak tanıtılır. React Native'in `tab` rolü iOS'ta hiç okunmaz,
 * `radio` ise Türkçe telefonda da İngilizce ("radio button, unchecked") okunur.
 *
 * Seçili olan yalnızca renkle değil dolgu, çerçeve ve **kalınlıkla** da ayrılır.
 */
export function Segment<T extends string>({
  secenekler,
  secili,
  onSec,
  kilitli = false,
}: {
  secenekler: readonly SegmentSecenegi<T>[];
  secili: T;
  onSec: (id: T) => void;
  kilitli?: boolean;
}) {
  const { colors } = useTheme();
  const altAlta = useAltAlta();
  return (
    <View style={[styles.kap, { backgroundColor: colors.surface }]}>
      {secenekler.map(({ id, ad }) => {
        const seciliMi = id === secili;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={ad}
            accessibilityState={{ selected: seciliMi, disabled: kilitli }}
            disabled={kilitli}
            onPress={() => {
              if (!seciliMi) onSec(id);
            }}
            style={({ pressed }) => [
              styles.secenek,
              altAlta && styles.tekSutun,
              {
                backgroundColor: seciliMi ? colors.surfaceRaised : 'transparent',
                borderColor: seciliMi ? colors.line : 'transparent',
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
    borderWidth: 1,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  // Büyük yazıda her seçenek kendi satırına iner; kelime ortadan bölünmez.
  tekSutun: { flexBasis: '100%' },
  metin: { textAlign: 'center' },
});
