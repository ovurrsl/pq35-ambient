import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { DataRow, ToggleRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { KOSE_ADLARI, KOSE_IDS } from '@/lib/hava-kose';

const hicbirSey = (): void => {};

/**
 * Denge: araç dururken yapılan kurulum.
 *
 * Virajda gövde yatışı saniyenin onda birlerinde gelişir, hava ise saniyelerde tepki verir.
 * Bu yüzden yatış ölçülür ve kaydedilir, sürüş sırasında düzeltilmeye çalışılmaz.
 */
export default function HavaDengeEkrani() {
  return (
    <Sayfa>
      <Bilgi baslik="Yalnızca araç dururken ayarlanır">
        Sensörler takılınca ölçümler burada görünecek. Araç hareket edince ekran yalnızca okunur.
      </Bilgi>

      <Grup
        baslik="Köşe ağırlığı"
        not="Düz zeminde, sürücü koltuktayken ölçülür. Çapraz köşelerin toplamını eşitlemek yol tutuşu iyileştirir.">
        {KOSE_IDS.map((kose) => (
          <DataRow key={kose} etiket={KOSE_ADLARI[kose]} deger={null} yok="Ölçülmedi" />
        ))}
        <DataRow etiket="Çapraz denge" deger={null} yok="Ölçülmedi" />
      </Grup>

      <Grup baslik="Aracın açısı">
        <DataRow etiket="Yana yatış" deger={null} yok="Sensör yok" />
        <DataRow etiket="Öne ya da arkaya eğim" deger={null} yok="Sensör yok" />
      </Grup>

      <Grup baslik="Ayarlar">
        <DataRow etiket="Ön ve arka basınç dağılımı" deger={null} yok="Ayarlanmadı" />
        <ToggleRow
          baslik="Yüke göre seviyele"
          altBaslik="Yolcu ve bagaj varken aracı düz tutar. Virajda ve frende devre dışı kalır"
          deger={false}
          onDegisim={hicbirSey}
          kilitli
        />
      </Grup>

      <Ayrinti baslik="Neden sürüş sırasında düzeltilmiyor?">
        Hava saniyeler içinde tepki verir, viraj ise çok daha hızlıdır; geç gelen düzeltme aracı
        dengesizleştirir. Seviyeleme de virajda, frende ve araç krikodayken durur, yoksa geçici
        yükü kalıcı sanıp aracı eğri bırakır.
      </Ayrinti>

      <Ayrinti baslik="Bir değişikliğin işe yaradığını nasıl anlarım?">
        Ayarı değiştir, aynı yolu yeniden sür ve iki sürüş kaydındaki yatış ile ivme değerlerini
        karşılaştır.
      </Ayrinti>
    </Sayfa>
  );
}
