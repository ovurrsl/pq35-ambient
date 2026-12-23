import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { DataRow, ToggleRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';

const KONUMLAR = [
  { ad: 'Yerde', alt: 'Park için, araç dururken' },
  { ad: 'Sürüş', alt: 'Araç açılınca bu yüksekliğe gelir' },
  { ad: 'Yüksek', alt: 'Rampa, kasis ve kaldırım için' },
] as const;

const hicbirSey = (): void => {};

/**
 * Kayıtlı yükseklikler ve otomatik koruma.
 *
 * Eskiden "Şu anı kaydet" düğmeleri dokununca hiçbir şey yapmıyordu. Ölçülecek bir
 * yükseklik yokken düğme de gösterilmez.
 */
export default function HavaHafizaEkrani() {
  return (
    <Sayfa>
      <Bilgi>
        Yükseklik kaydetme ve otomatik koruma, sensörler araçta ayarlandıktan sonra açılacak.
      </Bilgi>

      <Grup baslik="Yükseklikler">
        {KONUMLAR.map((k) => (
          <DataRow key={k.ad} etiket={k.ad} altBaslik={k.alt} deger={null} yok="Kaydedilmedi" />
        ))}
      </Grup>

      <Grup
        baslik="Otomatik koruma"
        not="Yüksek hızda aracı “Hızlanınca yüksel” korur. Engel görüldükten sonra yükselmeye zaman kalmaz.">
        <ToggleRow
          baslik="Hızlanınca yüksel"
          altBaslik="Belirlenen hızın üstünde araç kendisi yükselir ve indirilemez"
          deger={false}
          onDegisim={hicbirSey}
          kilitli
        />
        <ToggleRow
          baslik="Engel görünce yüksel"
          altBaslik="Yalnızca düşük hızda: rampa, kasis, garaj girişi"
          deger={false}
          onDegisim={hicbirSey}
          kilitli
        />
      </Grup>

      <Ayrinti baslik="Engel sensörü neden yalnızca düşük hızda?">
        Yükselmek saniyeler sürer. Saatte 50 kilometreyle giderken 4 metre ilerideki engele 0,29
        saniyede varılır; araç o sürede yükselemez.
      </Ayrinti>
    </Sayfa>
  );
}
