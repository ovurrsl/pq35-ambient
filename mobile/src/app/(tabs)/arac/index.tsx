import { AracSegmentKontrolu } from '@/components/nav/arac-segmenti';
import { AracDurumu } from '@/components/ui/arac-durumu';
import { Ayrinti } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { DataRow, NavRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';

/**
 * Araç, canlı veri.
 *
 * Araçtan henüz hiçbir değer okunmuyor; ekran bunu "0" yazarak değil "Veri yok" diyerek
 * gösterir. Yalnızca üç adres kaynaklarda geçiyor (0x280, 0x351, 0x353) ve üçü de araçta
 * doğrulanacak; ötekiler için tahmini adres yazılmaz (CLAUDE.md §3.1 ve §12).
 *
 * Egzoz ve hava süspansiyon bu sekmenin alt ekranlarıdır: ikisi de Kontrolcü B sistemi.
 */
export default function AracEkrani() {
  return (
    <Sayfa>
      <AracSegmentKontrolu aktif="canli" />

      <Grup
        baslik="Canlı değerler"
        not="Değerler, denetleyici araca takılıp hatlar okununca burada görünecek.">
        <DataRow etiket="Devir" deger={null} />
        <DataRow etiket="Hız" altBaslik="Gösterge hızı" deger={null} />
        <DataRow etiket="Gaz pedalı" deger={null} />
      </Grup>

      <Grup baslik="Araç sistemleri">
        <NavRow
          ikon="stopwatch"
          href="/arac/performans"
          baslik="Performans"
          altBaslik="0–100, frenleme, esneklik ve ivme"
        />
        <NavRow
          ikon="speaker.wave.2"
          href="/arac/egzoz"
          baslik="Egzoz"
          altBaslik="Valfi açma, kapatma ve otomatik mod"
        />
        <NavRow
          ikon="arrow.up.and.down"
          href="/arac/hava"
          baslik="Hava süspansiyon"
          altBaslik="Yükseklik, kayıtlı konumlar ve denge"
        />
      </Grup>

      <AracDurumu aciklama="Araç yakındayken Bluetooth ile bağlanılır, internet gerekmez." />

      <Ayrinti baslik="Henüz okunamayan değerler">
        Motor sıcaklığı, vites, gaz kelebeği, akü voltajı, yağ sıcaklığı ve turbo basıncının
        araçtaki adresi bilinmiyor. Araçtan kayıt alınıp çözülünce buraya eklenecek.
      </Ayrinti>

      <Ayrinti>
        Devir 0x280 (motor hattı, 500k) ve 0x353 (konfor hattı, 100k), hız 0x351, gaz pedalı
        0x280 adresinden okunacak; hepsi araçta doğrulanacak. İki hat da yalnızca dinlenir
        (Listen-Only), araca hiçbir şey yazılmaz. Motor hattı, konfor hattı ve ışıklar sorunsuz
        çalıştıktan sonra devreye alınır.
      </Ayrinti>
    </Sayfa>
  );
}
