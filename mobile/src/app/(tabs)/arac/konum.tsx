import { StyleSheet } from 'react-native';

import { AracSegmentKontrolu } from '@/components/nav/arac-segmenti';
import { Ayrinti } from '@/components/ui/bilgi';
import { Card, Grup } from '@/components/ui/card';
import { Ikon } from '@/components/ui/ikon';
import { Metin } from '@/components/ui/metin';
import { DataRow, MetinRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { SPACING } from '@/theme/tokens';

/**
 * Araç konumu.
 *
 * Eskiden boş bir haritanın ortasında bir araç noktası duruyordu; konum biliniyormuş gibi
 * okunuyordu. Konum gelene kadar harita da nokta da çizilmez.
 *
 * Konum geçmişi hassas veridir (CLAUDE.md §3.2).
 */
export default function KonumEkrani() {
  return (
    <Sayfa>
      <AracSegmentKontrolu aktif="konum" />

      <Card style={styles.bos}>
        <Ikon ad="location.slash" boyut={36} renk="muted" />
        <Metin tur="altBaslik" accessibilityRole="header" style={styles.ortali}>
          Konum bilinmiyor
        </Metin>
        <Metin renk="muted" style={styles.ortali}>
          Konum modülü ve SIM kart araca takılınca ve hesabınla girince aracın yeri burada haritada
          görünecek.
        </Metin>
      </Card>

      <Grup baslik="Son konum">
        <DataRow etiket="Zaman" deger={null} />
        <DataRow etiket="Hız" deger={null} />
        <DataRow etiket="Doğruluk" deger={null} />
      </Grup>

      <Grup baslik="Gizlilik">
        <MetinRow>Konumu yalnızca aracın sahibi görebilir. Misafir telefonlar göremez.</MetinRow>
        <MetinRow>Konum, araçtan çıkmadan önce şifrelenir.</MetinRow>
      </Grup>

      <Ayrinti>
        Konum, SIM808 modülüyle 2G üzerinden gönderilecek. Sunucu yalnızca doğrulayabildiği kaydı
        kabul eder. Türkiye’de 2G’nin kapanması için bildirilen son tarih 30 Nisan 2029; operatör
        daha erken kapatabilir. O zaman modül 4G’li bir modülle değiştirilecek.
      </Ayrinti>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  bos: { alignItems: 'center', paddingVertical: SPACING.xxl },
  ortali: { textAlign: 'center' },
});
