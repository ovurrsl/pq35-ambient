import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'expo-symbols';

import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, RADIUS, SPACING, type ThemeColors } from '@/theme/tokens';

import { Ikon } from './ikon';
import { Metin } from './metin';

export type BilgiTonu = 'bilgi' | 'uyari' | 'hata' | 'tamam';

const TONLAR: Readonly<Record<BilgiTonu, { ikon: SFSymbol; renk: keyof ThemeColors }>> = {
  bilgi: { ikon: 'info.circle', renk: 'accent' },
  uyari: { ikon: 'exclamationmark.triangle', renk: 'warn' },
  hata: { ikon: 'exclamationmark.circle', renk: 'danger' },
  tamam: { ikon: 'checkmark.circle', renk: 'ok' },
};

/**
 * VoiceOver'a bir cümle okutur; sürmekte olan okumayı kesmez, sıraya girer.
 *
 * `accessibilityLiveRegion` iOS'ta hiçbir şey yapmaz, yalnızca Android içindir. Bu yüzden
 * işlem sonuçları burada açıkça duyurulur.
 */
export function ekranOkuyucuyaSoyle(metin: string): void {
  if (Platform.OS !== 'ios') return;
  AccessibilityInfo.announceForAccessibilityWithOptions(metin, { queue: true });
}

/**
 * Kısa not: bilgi, uyarı, hata ya da onay.
 *
 * Eskiden her not kırmızı çerçeveli ve BÜYÜK HARF başlıklıydı — "bu uygulamada şifre
 * yoktur" ile "komut gönderilemedi" aynı görünüyordu. Kırmızı artık yalnızca hataya ait
 * (`color.md › Best practices`: "Avoid using the same color to mean different things").
 *
 * `hata` tonu, ya da `duyur` verilen kutu, belirince ekran okuyucuya kendiliğinden okunur.
 */
export function Bilgi({
  children,
  baslik,
  ton = 'bilgi',
  duyur = ton === 'hata',
}: {
  children: string;
  baslik?: string;
  ton?: BilgiTonu;
  /** Bir işlemin sonucuysa `true`: ekranda belirdiği anda sesli okunur. */
  duyur?: boolean;
}) {
  const { colors } = useTheme();
  const { ikon, renk } = TONLAR[ton];
  const okunan = baslik ? `${baslik}. ${children}` : children;

  useEffect(() => {
    if (duyur) ekranOkuyucuyaSoyle(okunan);
  }, [duyur, okunan]);

  return (
    <View
      accessible
      accessibilityLabel={okunan}
      style={[styles.kutu, { backgroundColor: colors.surface }]}>
      <Ikon ad={ikon} renk={renk} />
      <View style={styles.metin}>
        {baslik ? <Metin tur="vurgu">{baslik}</Metin> : null}
        <Metin tur="yardimci" renk={baslik ? 'muted' : 'text'}>
          {children}
        </Metin>
      </View>
    </View>
  );
}

/**
 * Kapalı duran ek açıklama.
 *
 * Bu uygulamanın sahibi sistemi tasarlayan kişi: CAN ID'si, anahtar zinciri, faz numarası
 * onun için gerçek bilgi. Ama ekranı **kullanırken** değil, merak edince gerekli. Teknik
 * metin bu yüzden silinmiyor, bir dokunuş arkaya alınıyor.
 */
export function Ayrinti({
  baslik = 'Teknik ayrıntı',
  children,
}: {
  baslik?: string;
  /** Düz metin ya da satırlar. Metin verilirse dipnot olarak yazılır. */
  children: ReactNode;
}) {
  const [acik, setAcik] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={baslik}
        // `expanded` durumu Türkçe telefonda da İngilizce okunur; değer olarak yazılır.
        accessibilityValue={{ text: acik ? 'Genişletildi' : 'Daraltıldı' }}
        onPress={() => setAcik((a) => !a)}
        style={({ pressed }) => [styles.ayrintiBaslik, { opacity: pressed ? 0.6 : 1 }]}>
        <Metin tur="yardimci" renk="accent">
          {baslik}
        </Metin>
        <Ikon ad={acik ? 'chevron.up' : 'chevron.down'} boyut={13} />
      </Pressable>
      {acik ? (
        <View style={styles.ayrintiIcerik}>
          {typeof children === 'string' ? <Metin tur="dipnot">{children}</Metin> : children}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  metin: { flex: 1, gap: 2 },
  ayrintiBaslik: {
    minHeight: HIT_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  ayrintiIcerik: { gap: SPACING.sm, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm },
});
