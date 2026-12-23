import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { DataRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';

/**
 * Tek sürüş detayı.
 *
 * Ortalama hız iki ayrı sayıdır: hareketteki ve toplam. Şehir içinde aralarındaki fark
 * büyüktür ve tek sayı yanıltır (CLAUDE.md §3.4). Kayıt okuma yazılana kadar değerler
 * boştur; harita da `expo-maps` bağlanınca buraya gelecek.
 */
export default function SurusDetayEkrani() {
  return (
    <Sayfa>
      <Bilgi baslik="Bu sürüşün kaydı yok">
        Kayıt bu cihaza indirilince rota, özet ve olaylar burada görünecek.
      </Bilgi>

      <Grup
        baslik="Özet"
        not="Duraklamalar toplam ortalamayı düşürür; bu yüzden iki ortalama ayrı gösterilir.">
        <DataRow etiket="Mesafe" deger={null} />
        <DataRow etiket="Süre" deger={null} />
        <DataRow etiket="En yüksek hız" deger={null} />
        <DataRow etiket="Ortalama hız, hareketteyken" deger={null} />
        <DataRow etiket="Ortalama hız, toplam" deger={null} />
        <DataRow etiket="Rölantide geçen süre" deger={null} />
      </Grup>

      <Grup baslik="Olaylar">
        <DataRow etiket="Sert hızlanma" deger={null} />
        <DataRow etiket="Sert fren" deger={null} />
        <DataRow etiket="Sert viraj" deger={null} />
        <DataRow etiket="Duruş" deger={null} />
      </Grup>

      <Ayrinti baslik="Bir hareket ne zaman “sert” sayılır?">
        Sınır değerler araçta denenerek belirlenecek. Ölçülmeden buraya sayı yazılmaz.
      </Ayrinti>
    </Sayfa>
  );
}
