import { StyleSheet, View, type ViewStyle } from 'react-native';

import type { Isiklar } from '@/lib/ambiyans';
import { ZONE_IDS, type ZoneId } from '@/theme/tokens';

/**
 * Kabinin üstten görünüşü: hangi bölge nerede ve şu an hangi renkte?
 *
 * Bölge adları tek başına yetmiyordu; "arka sol yan panel"in nerede olduğunu anlamak için
 * aracı bilmek gerekiyordu. Şemanın ön tarafı yukarıdadır, sol gerçekten soldadır.
 *
 * Zemin iki temada da koyudur: ışığın rengi gece kabininde görünür, beyaz kâğıtta değil.
 *
 * Ekran okuyucudan gizlidir. Aynı bilgi yanındaki satırlarda ad ve değer olarak yazılı.
 */

const ZEMIN = '#0E141B';
const KOLTUK = '#232E3B';
const SONUK = '#33404F';
const KENAR = '#2F3D4D';

type Yer = Pick<ViewStyle, 'left' | 'right' | 'top' | 'width' | 'height'>;

/** Şeridin şemadaki yeri. Ayak altları ikişer parçadır. */
const YERLER: Readonly<Record<ZoneId, readonly Yer[]>> = {
  z1: [{ left: '5%', top: '22%', width: '4%', height: '32%' }],
  z2: [{ right: '5%', top: '22%', width: '4%', height: '32%' }],
  z3: [
    { left: '19%', top: '17%', width: '24%', height: '5%' },
    { right: '19%', top: '17%', width: '24%', height: '5%' },
  ],
  z4: [{ left: '16%', top: '9%', width: '68%', height: '3%' }],
  z5: [{ left: '5%', top: '62%', width: '4%', height: '26%' }],
  z6: [{ right: '5%', top: '62%', width: '4%', height: '26%' }],
  z7: [
    { left: '19%', top: '57%', width: '24%', height: '5%' },
    { right: '19%', top: '57%', width: '24%', height: '5%' },
  ],
};

const KOLTUKLAR: readonly Yer[] = [
  { left: '18%', top: '29%', width: '26%', height: '22%' },
  { right: '18%', top: '29%', width: '26%', height: '22%' },
  { left: '18%', top: '68%', width: '26%', height: '19%' },
  { right: '18%', top: '68%', width: '26%', height: '19%' },
];

export function KabinOnizleme({
  isiklar,
  genislik = 128,
  vurgu,
}: {
  isiklar: Isiklar;
  genislik?: number;
  /** Bu bölge kapalıyken de çerçeveyle gösterilir. */
  vurgu?: ZoneId;
}) {
  return (
    <View
      accessibilityElementsHidden
      accessibilityIgnoresInvertColors
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.kabin,
        {
          width: genislik,
          height: genislik * 1.35,
          borderTopLeftRadius: genislik * 0.26,
          borderTopRightRadius: genislik * 0.26,
          borderBottomLeftRadius: genislik * 0.18,
          borderBottomRightRadius: genislik * 0.18,
        },
      ]}>
      {KOLTUKLAR.map((yer, i) => (
        <View key={i} style={[styles.koltuk, yer, { borderRadius: genislik * 0.05 }]} />
      ))}
      {ZONE_IDS.map((id) => {
        const isik = isiklar[id];
        return YERLER[id].map((yer, i) => (
          <View
            key={`${id}-${i}`}
            style={[
              styles.serit,
              yer,
              isik
                ? {
                    backgroundColor: isik.renk,
                    // Kısık ışık da görünsün; sıfır parlaklık ise sönük kalsın.
                    opacity: isik.guc === 0 ? 0.2 : 0.4 + 0.6 * isik.guc,
                    boxShadow: `0px 0px ${genislik * 0.09}px ${isik.renk}`,
                  }
                : { backgroundColor: SONUK },
              id === vurgu && styles.vurgu,
            ]}
          />
        ));
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  kabin: { alignSelf: 'center', backgroundColor: ZEMIN, borderWidth: 1, borderColor: KENAR, overflow: 'hidden' },
  koltuk: { position: 'absolute', backgroundColor: KOLTUK },
  serit: { position: 'absolute', borderRadius: 4 },
  vurgu: { outlineColor: '#FFFFFF', outlineStyle: 'solid', outlineWidth: 1.5, outlineOffset: 2 },
});
