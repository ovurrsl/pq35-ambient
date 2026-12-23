import { useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, RADIUS, SPACING } from '@/theme/tokens';

import { Metin } from './metin';

const ADIM = 5;
const TUTAMAK = 28;

const hicbirSey = (): void => {};

function sinirla(deger: number): number {
  return Math.min(100, Math.max(0, Math.round(deger)));
}

/**
 * Yüzde kaydırıcısı: solda adı, sağda değeri, altında rayı.
 *
 * Sürükleme yatay başlamadan devreye girmez: liste kaydırılırken parmak rayın üstüne
 * denk gelirse parlaklık değişmez, sayfa kayar. Dokunmak değeri doğrudan oraya taşır.
 *
 * Ekran okuyucuda satır tek öğedir ve yukarı/aşağı kaydırarak ayarlanır.
 */
export function YuzdeKaydiraci({
  etiket,
  deger,
  onDegisti,
  renk,
  kilitli = false,
}: {
  etiket: string;
  /** 0–100. */
  deger: number;
  onDegisti: (deger: number) => void;
  /** Rayın dolu kısmı; verilmezse etkileşim rengi. */
  renk?: string;
  kilitli?: boolean;
}) {
  const { colors, a11y } = useTheme();
  const [genislik, setGenislik] = useState(0);

  const yaz = (yeni: number): void => {
    if (yeni !== deger) onDegisti(yeni);
  };
  const konumdan = (x: number): void => {
    // Tutamak uçlarda içeride kaldığı için dokunuş da onun merkezinin gezdiği aralıkla
    // ölçülür; yoksa tutamağa dokunmak bile değeri birkaç puan oynatıyordu.
    if (genislik > TUTAMAK) yaz(sinirla(((x - TUTAMAK / 2) / (genislik - TUTAMAK)) * 100));
  };

  const jest = Gesture.Exclusive(
    Gesture.Pan()
      .enabled(!kilitli)
      .runOnJS(true)
      .activeOffsetX([-6, 6])
      .failOffsetY([-12, 12])
      .onUpdate((olay) => konumdan(olay.x)),
    Gesture.Tap()
      .enabled(!kilitli)
      .runOnJS(true)
      .onEnd((olay) => konumdan(olay.x))
  );

  const adimla = (olay: AccessibilityActionEvent): void => {
    if (kilitli) return;
    yaz(sinirla(deger + (olay.nativeEvent.actionName === 'increment' ? ADIM : -ADIM)));
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={etiket}
      accessibilityState={{ disabled: kilitli }}
      accessibilityValue={{ min: 0, max: 100, now: deger, text: `yüzde ${deger}` }}
      onAccessibilityAction={adimla}
      // Boş bırakılsaydı iOS çift dokunuşu rayın ortasına iletir, değer %50 olurdu.
      onAccessibilityTap={hicbirSey}
      style={styles.kap}>
      <View style={styles.ust}>
        <Metin renk={kilitli ? 'muted' : 'text'} style={styles.etiket}>
          {etiket}
        </Metin>
        <Metin tur="deger" renk="muted">{`%${deger}`}</Metin>
      </View>
      <GestureDetector gesture={jest}>
        <View style={styles.dokunma} onLayout={(o) => setGenislik(o.nativeEvent.layout.width)}>
          {/* Kontrastı Artır açıkken boş kısım içi boş çizilir; dolu kısımla karışmaz. */}
          <View
            style={[
              styles.ray,
              styles.bosRay,
              {
                borderColor: colors.line,
                backgroundColor: a11y.increaseContrast ? 'transparent' : colors.line,
              },
            ]}
          />
          <View
            style={[
              styles.ray,
              {
                right: undefined,
                width: `${deger}%`,
                backgroundColor: kilitli ? colors.dim : (renk ?? colors.accent),
              },
            ]}
          />
          <View
            style={[
              styles.tutamak,
              {
                // Uçlarda dışarı taşmasın diye tutamak, genişliği kadar içeriden gider.
                left: Math.max(0, genislik - TUTAMAK) * (deger / 100),
                backgroundColor: kilitli ? colors.muted : '#FFFFFF',
                borderColor: colors.dim,
              },
            ]}
          />
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { paddingTop: SPACING.md, paddingBottom: SPACING.xs },
  ust: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: SPACING.md,
  },
  etiket: { flexShrink: 1 },
  dokunma: { height: HIT_SIZE, justifyContent: 'center' },
  ray: { position: 'absolute', left: 0, right: 0, height: 6, borderRadius: RADIUS.pill },
  bosRay: { borderWidth: 1 },
  tutamak: {
    position: 'absolute',
    width: TUTAMAK,
    height: TUTAMAK,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
});
