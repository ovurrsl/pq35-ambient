import { StyleSheet, View } from 'react-native';

import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup, SectionLabel } from '@/components/ui/card';
import { Metin } from '@/components/ui/metin';
import { DataRow, NavRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { useAltAlta } from '@/hooks/use-yazi-sigdirma';
import { KOSE_ADLARI, KOSE_IDS } from '@/lib/hava-kose';
import { useTheme } from '@/theme/theme-provider';
import { RADIUS, SPACING } from '@/theme/tokens';

/**
 * Hava süspansiyon, dört köşe bağımsız.
 *
 * Eskiden araç bağlı değilken yeşil "0 km/s" ve "hız kilidi etkin" yazıyordu; ikisi de
 * ölçülmüyordu. Köşeler ızgara hâlinde kalır: sol üst kutu aracın sol ön tekeridir.
 */
export default function HavaEkrani() {
  const { colors } = useTheme();
  const altAlta = useAltAlta();

  return (
    <Sayfa>
      <Bilgi baslik="Hava süspansiyon takılı değil">
        Denetleyici ve sensörler takılınca yüksekliği buradan göreceksin.
      </Bilgi>

      <View style={styles.bolum}>
        <SectionLabel>Köşe yüksekliği</SectionLabel>
        <View style={styles.izgara}>
          {KOSE_IDS.map((kose) => (
            <View
              key={kose}
              accessible
              accessibilityLabel={`${KOSE_ADLARI[kose]}: Ölçülmedi`}
              style={[
                styles.kose,
                altAlta && styles.tekSutun,
                { backgroundColor: colors.surface },
              ]}>
              <Metin>{KOSE_ADLARI[kose]}</Metin>
              <Metin tur="deger" renk="muted">
                Ölçülmedi
              </Metin>
            </View>
          ))}
        </View>
      </View>

      <Grup>
        <DataRow etiket="Hava tankı basıncı" deger={null} yok="Ölçülmedi" />
      </Grup>

      <Grup>
        <NavRow
          ikon="square.stack.3d.down.right"
          href="/arac/hava/hafiza"
          baslik="Yükseklik ve koruma"
          altBaslik="Kayıtlı yükseklikler ve otomatik yükselme"
        />
        <NavRow
          ikon="scalemass"
          href="/arac/hava/denge"
          baslik="Denge ve kurulum"
          altBaslik="Köşe ağırlığı ve basınç dağılımı"
        />
      </Grup>

      <Grup baslik="Güvenlik kuralları">
        <DataRow
          etiket="Hız kilidi"
          altBaslik="Araç hareket ederken sürüş için belirlenen alt sınırın altına inilmez"
          deger="Kapatılamaz"
        />
        <DataRow
          etiket="Yedek hava"
          altBaslik="Yeniden yükselmeye yetecek basınç kalmıyorsa araç indirilmez"
          deger="Kapatılamaz"
        />
      </Grup>

      <Ayrinti>
        Yükseklik, sensörlerin sıfır noktası araçta ayarlanmadan gösterilmez. Hız kilidi için araç
        hızı 0x351 adresinden okunacak; araçta doğrulanacak.
      </Ayrinti>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  bolum: { gap: SPACING.sm },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  tekSutun: { flexBasis: '100%' },
  kose: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 130,
    gap: SPACING.xs,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
});
