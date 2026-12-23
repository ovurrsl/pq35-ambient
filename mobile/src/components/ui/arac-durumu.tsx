import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { SFSymbol } from 'expo-symbols';

import type { AracBaglantisi } from '@/lib/ble/connection';
import { aracDurumMetni, useBle } from '@/state/ble-context';
import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, RADIUS, SPACING } from '@/theme/tokens';

import { Ikon } from './ikon';
import { Metin } from './metin';

function sembol(arac: AracBaglantisi): SFSymbol {
  if (arac === 'bagli') return 'checkmark.circle.fill';
  if (arac === 'baglaniyor') return 'antenna.radiowaves.left.and.right';
  return 'antenna.radiowaves.left.and.right.slash';
}

/**
 * Araç bağlantısı satırı — **ne olduğu ve ne yapılacağı** ile birlikte.
 *
 * Eskiden bunun yerine küçük bir çip vardı ("BLE bağlı değil"): doğruydu ama bir sonraki
 * adımı söylemiyordu; eşleştirme ekranı Ayarlar › Cihazlar'ın içinde, üç dokunuş
 * uzaktaydı. Artık satırın kendisi oraya götürüyor.
 *
 * HIG (`feedback.md › Best practices`): "Show people when a command can't be carried out
 * and help them understand why."
 */
export function AracDurumu({
  aciklama,
}: {
  /** Bu ekranda ne çalışır, ne çalışmaz? Bağlıyken de doğru olan tek cümle. */
  aciklama: string;
}) {
  const { colors } = useTheme();
  const { arac } = useBle();
  const router = useRouter();
  const baglan = useCallback(() => router.push('/(auth)/eslestirme'), [router]);

  const durum = aracDurumMetni(arac);
  const bagli = arac === 'bagli';
  const icerik = (
    <>
      <Ikon ad={sembol(arac)} boyut={24} renk={bagli ? 'ok' : 'muted'} />
      <View style={styles.metin}>
        <Metin tur="vurgu">{durum}</Metin>
        <Metin tur="yardimci">{aciklama}</Metin>
      </View>
    </>
  );

  if (bagli || arac === 'baglaniyor') {
    return (
      <View
        accessible
        accessibilityLabel={`${durum}. ${aciklama}`}
        style={[styles.kutu, { backgroundColor: colors.surface }]}>
        {icerik}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      // Görünen düğme adı başta: Denetim Sesi'nde "Bağlan'a dokun" denince bulunur.
      accessibilityLabel={`Bağlan. ${durum}. ${aciklama}`}
      accessibilityHint="Araca bağlanma ekranını açar"
      onPress={baglan}
      style={({ pressed }) => [
        styles.kutu,
        { backgroundColor: colors.surface, opacity: pressed ? 0.6 : 1 },
      ]}>
      {icerik}
      <Metin tur="vurgu" renk="accent">
        Bağlan
      </Metin>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kutu: {
    minHeight: HIT_SIZE + 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  metin: { flex: 1, minWidth: 160, gap: 2 },
});
