import { Pressable, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Dugme } from '@/components/ui/dugme';
import { Metin } from '@/components/ui/metin';
import { DataRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { aracDurumMetni, useBle } from '@/state/ble-context';
import { useTheme } from '@/theme/theme-provider';
import { FONTS, SPACING } from '@/theme/tokens';

const hicbirSey = (): void => {};

/**
 * Geri alınamayan komut için onay sayfası (modal sheet).
 *
 * Biyometrik bir kapı değildir; Face ID yalnızca uygulama açılışında sorulur
 * (CLAUDE.md §7.1). Buradaki onay, yanlışlıkla dokunmayı engeller.
 *
 * Komut gönderme yazılmadığı için düğme kilitlidir ve sebebi yanında yazar. Eskiden düğme
 * araç bağlıyken "Gönderiliyor…" yazıp öyle kalıyordu.
 *
 * Vazgeç başlığın sol kenarında (`sheets.md › Mobile (iOS, iPadOS)`), birincil eylem
 * kaydırmanın dışındaki sabit ayakta durur: büyük yazı ayarında da ekranda kalır.
 */
export default function OnayEkrani() {
  const { colors } = useTheme();
  const { arac } = useBle();
  const kenar = useSafeAreaInsets();
  const router = useRouter();
  const { baslik } = useLocalSearchParams<{ baslik?: string }>();

  const kapat = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/bolgeler');
  };

  return (
    <View style={[styles.kap, { backgroundColor: colors.bg }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Komutu onayla',
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { ...FONTS.bodySemiBold, color: colors.text },
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Vazgeç"
              onPress={kapat}
              hitSlop={12}
              // Çubuktaki yazı büyüyemez; büyük yazıda basılı tutunca sistem büyüğünü gösterir.
              accessibilityShowsLargeContentViewer
              accessibilityLargeContentTitle="Vazgeç"
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
              <Metin renk="accent" numberOfLines={1} maxFontSizeMultiplier={1.3}>
                Vazgeç
              </Metin>
            </Pressable>
          ),
        }}
      />

      <Sayfa>
        <Metin tur="baslik">{baslik ?? 'Kapıları kilitle'}</Metin>
        <Grup not="Misafir telefonlar kilit, arama ve kodlama komutlarını gönderemez.">
          <DataRow etiket="Araç bağlantısı" deger={aracDurumMetni(arac)} />
        </Grup>
        <Bilgi ton="uyari" baslik="Komut gönderme henüz eklenmedi">
          Işık denetleyicisi hazır olunca bu düğme açılacak.
        </Bilgi>
      </Sayfa>

      <View style={[styles.ayak, { borderColor: colors.line, paddingBottom: kenar.bottom + SPACING.md }]}>
        <Dugme baslik={baslik ?? 'Kapıları kilitle'} kilitli onPress={hicbirSey} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { flex: 1 },
  ayak: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
