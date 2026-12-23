import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { DataRow, MetinRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';

const OLCUMLER = ['0–100 km/s', '100–0 km/s fren', '80–120 km/s esneklik', '400 metre'] as const;

/**
 * Performans ölçümü.
 *
 * Süreler gösterge hızıyla ölçülür ve gösterge gerçek hızın altını okumaz, yani sonuç
 * olduğundan iyi çıkar (CLAUDE.md §3.4). Hiçbir sonuç buraya sayı olarak yazılmaz.
 */
export default function PerformansEkrani() {
  return (
    <Sayfa>
      <Bilgi baslik="Ölçüm henüz başlamadı">
        Ölçümler, araç hızı okununca ve ivme sensörü takılınca çalışacak.
      </Bilgi>

      <Grup
        baslik="En iyi süreler"
        not="Gösterge hızıyla ölçülür. Gösterge gerçek hızın altını okumadığı için süreler olduğundan iyi çıkar.">
        {OLCUMLER.map((ad) => (
          <DataRow key={ad} etiket={ad} deger={null} yok="Ölçülmedi" />
        ))}
      </Grup>

      <Grup baslik="0–100 nasıl ölçülür?">
        <MetinRow no={1}>Araç dururken bekle.</MetinRow>
        <MetinRow no={2}>Kalkınca süre kendiliğinden başlar, hedef hızda durur.</MetinRow>
        <MetinRow no={3}>Sürüş sırasında ekrana dokunma. Sonuç listeye kendisi düşer.</MetinRow>
      </Grup>

      <Grup baslik="Anlık ivme">
        <DataRow etiket="Hızlanma ve fren" deger={null} yok="Sensör yok" />
        <DataRow etiket="Viraj" deger={null} yok="Sensör yok" />
      </Grup>

      <Ayrinti baslik="Sonuçlar ne kadar doğru?">
        Sürenin hassasiyeti, aracın hız bilgisini ne sıklıkta gönderdiğine bağlı; bu aralık araçta
        ölçülecek. İlk 30 santimlik kalkış payı düşülmez, o yüzden sonuçlar dergi ölçümleriyle
        karşılaştırılmaz. GPS takılınca gösterge ile gerçek hız arasındaki fark ölçülüp
        düzeltilecek.
      </Ayrinti>
    </Sayfa>
  );
}
