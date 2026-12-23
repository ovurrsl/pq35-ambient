import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { DataRow, MetinRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';

/**
 * Araçtaki hattan arama ve mesaj.
 *
 * iPhone bu hattın ahizesi olamaz: ses araç içindeki mikrofon ve hoparlörden yürür,
 * uygulama yalnızca kumandadır. Bu kısıt ekranda yazar (CLAUDE.md §3.2).
 */
export default function IletisimEkrani() {
  return (
    <Sayfa>
      <Bilgi baslik="Arama ve mesaj henüz çalışmıyor">
        Araca telefon modülü ve SIM kart takılınca aramayı buradan başlatıp bitirebileceksin.
      </Bilgi>

      <Grup baslik="Araçtaki hat">
        <DataRow etiket="SIM kart" deger={null} yok="Takılı değil" />
        <DataRow etiket="Operatör" deger={null} />
        <DataRow etiket="Sinyal" deger={null} />
      </Grup>

      <Grup baslik="Konuşma araçta olur">
        <MetinRow>
          Ses aracın mikrofonundan ve hoparlöründen gelir. Bu cihaz aramayı yönetir, sesi taşımaz.
        </MetinRow>
        <MetinRow>Misafir telefonlar arama yapamaz.</MetinRow>
      </Grup>

      <Ayrinti>
        SIM808 modülü yalnızca 2G şebekesinde çalışır. Arama sırasında 2 ampere varan akım çektiği
        için kendi 5 V hattından beslenir; ortak beslemede bütün sistem yeniden başlar. iOS, bir
        iPhone’un başka bir cihazın ahizesi olmasına izin vermez.
      </Ayrinti>
    </Sayfa>
  );
}
