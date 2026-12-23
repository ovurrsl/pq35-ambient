import { StyleSheet, View } from 'react-native';

import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Dugme } from '@/components/ui/dugme';
import { DataRow, ToggleRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { useAltAlta } from '@/hooks/use-yazi-sigdirma';
import { SPACING } from '@/theme/tokens';

const hicbirSey = (): void => {};

/**
 * Varex egzoz valfi.
 *
 * Komut gönderme yazılmadığı için düğmeler kilitlidir. Eskiden dokununca ekranda "Açık"
 * yazıyordu ama hiçbir yere bir şey gitmiyordu. Valfin konumunu bildiren bir sensör olup
 * olmadığı da bilinmiyor, bu yüzden ekran konum değil "son komut" gösterir.
 */
export default function EgzozEkrani() {
  const altAlta = useAltAlta();
  const dugme = [styles.dugme, altAlta && styles.tekSutun];
  return (
    <Sayfa>
      <Bilgi baslik="Egzoz valfi bağlı değil">
        Bağlanınca valfi buradan açıp kapatırsın. Düğmeler o zamana kadar kapalı.
      </Bilgi>

      <Grup baslik="Valf">
        <DataRow etiket="Son komut" deger={null} yok="Yok" />
        <View style={styles.dugmeler}>
          <View style={dugme}>
            <Dugme baslik="Valfi aç" tur="ikincil" kilitli onPress={hicbirSey} />
          </View>
          <View style={dugme}>
            <Dugme baslik="Valfi kapat" tur="ikincil" kilitli onPress={hicbirSey} />
          </View>
        </View>
      </Grup>

      <Grup
        baslik="Otomatik mod"
        not="Sınırlar araçta denenerek belirlenecek. Valf, sınırın hemen çevresinde sürekli açılıp kapanmaz.">
        <ToggleRow
          baslik="Devir ve hıza göre çalışsın"
          deger={false}
          onDegisim={hicbirSey}
          kilitli
        />
        <DataRow etiket="Devir sınırı" deger={null} yok="Belirlenmedi" />
        <DataRow etiket="Hız sınırı" deger={null} yok="Belirlenmedi" />
      </Grup>

      <Bilgi ton="uyari" baslik="Valf açıkken araç daha sesli çalışır">
        Muayene ve yerel gürültü kurallarına uymak sana düşer.
      </Bilgi>

      <Ayrinti>
        Valf motoru iki yönlü bir DC motordur; konum sensörü olup olmadığı henüz bilinmiyor. Sensör
        yoksa valf yalnızca tam açık ya da tam kapalı olabilir ve konumu hareket süresinden tahmin
        edilir. Devir 0x280 ve 0x353, hız 0x351 adresinden okunacak; araçta doğrulanacak. Misafir
        telefonlar egzozu yönetemez.
      </Ayrinti>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  // Büyük yazı ayarında düğmeler alt alta iner.
  dugmeler: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  dugme: { flexGrow: 1, flexBasis: 130 },
  tekSutun: { flexBasis: '100%' },
});
