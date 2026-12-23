import { Alert } from 'react-native';

import { Ayrinti } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { DataRow, EylemRow, MetinRow, NavRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { aracDurumMetni, useBle } from '@/state/ble-context';

/**
 * Araç ve telefonlar.
 *
 * Eskiden burada üç uydurma telefon ve "geçerli" görünen bir cihaz anahtarı vardı; silme
 * düğmeleri hiçbir yere bir şey göndermiyordu. Eşleşme listesi ışık denetleyicisinde durur ve
 * ancak oradan okunabilir; okunana kadar liste gösterilmez.
 */
export default function CihazlarEkrani() {
  const { arac, baglanti } = useBle();
  const bagli = arac === 'bagli';

  const kes = (): void => {
    Alert.alert(
      'Bağlantı kesilsin mi?',
      'Eşleşme silinmez. İstediğin zaman yeniden bağlanabilirsin.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Bağlantıyı kes', style: 'destructive', onPress: () => void baglanti.kes() },
      ]
    );
  };

  return (
    <Sayfa>
      <Grup baslik="Araç" not="Bağlanmak için aracın yanında ol. İnternet gerekmez.">
        <DataRow etiket="Durum" deger={aracDurumMetni(arac)} />
        {bagli ? (
          <EylemRow tehlike ikon="xmark.circle" baslik="Bağlantıyı kes" onPress={kes} />
        ) : (
          <NavRow
            ikon="antenna.radiowaves.left.and.right"
            href="/(auth)/eslestirme"
            baslik="Araca bağlan"
          />
        )}
      </Grup>

      <Grup baslik="Eşleşmiş telefonlar">
        <MetinRow>
          Liste ışık denetleyicisinde tutulur. Denetleyici takılınca telefonları burada görüp tek
          tek kaldırabileceksin.
        </MetinRow>
      </Grup>

      <Grup baslik="Bu cihazın eşleşmesini silmek">
        <MetinRow no={1}>Ayarlar uygulamasında Bluetooth sayfasına gir.</MetinRow>
        <MetinRow no={2}>Listede PQ35-AMBIENT’in yanındaki bilgi düğmesine dokun.</MetinRow>
        <MetinRow no={3}>“Bu Aygıtı Unut” seçeneğine dokun.</MetinRow>
      </Grup>

      <Ayrinti baslik="Sahip ve misafir farkı">
        Her telefon ayrı eşleşir ve ayrı yetki alır; yetkiyi ışık denetleyicisi belirler. Misafir
        ışıkları ve sahneleri kullanır; kilit, arama ve kodlama komutlarını kullanamaz, konum ve sürüş
        kayıtlarını göremez.
      </Ayrinti>
    </Sayfa>
  );
}
