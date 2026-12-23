import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Ayrinti, Bilgi, ekranOkuyucuyaSoyle } from '@/components/ui/bilgi';
import { Card, Grup } from '@/components/ui/card';
import { Dugme } from '@/components/ui/dugme';
import { Metin } from '@/components/ui/metin';
import { EylemRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import type { BluetoothDurumu, BulunanCihaz } from '@/lib/ble/connection';
import { bleHatasi } from '@/lib/hata-metni';
import { useBle } from '@/state/ble-context';
import { useTheme } from '@/theme/theme-provider';
import { SPACING } from '@/theme/tokens';

/** BLE reklamı 20–100 ms aralıkla gelir; menzildeki bir cihaz bu sürede kesin görünür. */
const TARAMA_SURESI_MS = 15_000;

/**
 * Araca bağlanma.
 *
 * Eşleşmeyi uygulama **başlatamaz**: kart şifreli veri isteyince iOS eşleşme sorusunu
 * kendisi gösterir (CLAUDE.md §9.1). Buradaki akış yalnızca bulur ve bağlanır. Telefonun
 * sahip mi misafir mi olduğuna da kart karar verir; bu ekranda seçilmez.
 */
export default function EslestirmeEkrani() {
  const { arac, baglanti, bluetoothuBaslat } = useBle();
  const router = useRouter();
  const [btDurum, setBtDurum] = useState<BluetoothDurumu>('Unknown');

  // Bluetooth izni burada istenir: kullanıcı araca bağlanmak istediğini az önce söyledi.
  useEffect(() => {
    bluetoothuBaslat();
    return baglanti.durumuIzle(setBtDurum);
  }, [baglanti, bluetoothuBaslat]);

  const kapat = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/ayarlar');
  }, [router]);

  return (
    <Sayfa basliksiz vazgec={{ baslik: 'Kapat', onPress: kapat }}>
      <Metin tur="baslik">Araca bağlan</Metin>
      {arac === 'bagli' ? (
        <>
          <Bilgi ton="tamam" baslik="Araca bağlandın" duyur>
            Eşleşme isteği çıkarsa onayla. Sonraki bağlantılarda yeniden sorulmaz.
          </Bilgi>
          <Dugme baslik="Bitti" onPress={kapat} />
        </>
      ) : btDurum === 'Yok' || btDurum === 'Unsupported' ? (
        <Bilgi baslik="Bluetooth kullanılamıyor">
          Bu uygulama sürümü araçla konuşamıyor. Diğer ekranları yine de gezebilirsin.
        </Bilgi>
      ) : btDurum === 'PoweredOff' ? (
        <Bilgi ton="uyari" baslik="Bluetooth kapalı">
          Denetim Merkezi’nden Bluetooth’u aç. Arama kendiliğinden başlar.
        </Bilgi>
      ) : btDurum === 'Unauthorized' ? (
        <>
          <Bilgi ton="uyari" baslik="Bluetooth izni kapalı">
            Araca bağlanmak için uygulamaya Bluetooth izni ver.
          </Bilgi>
          <Dugme baslik="Ayarları aç" onPress={() => void Linking.openSettings()} />
        </>
      ) : (
        <CihazArama hazir={btDurum === 'PoweredOn'} />
      )}
    </Sayfa>
  );
}

function CihazArama({ hazir }: { hazir: boolean }) {
  const { colors } = useTheme();
  const { baglanti } = useBle();
  const [cihazlar, setCihazlar] = useState<readonly BulunanCihaz[]>([]);
  const [araniyor, setAraniyor] = useState(true);
  const [baglanilan, setBaglanilan] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    if (!hazir || !araniyor) return;
    baglanti.taramayaBasla(
      (cihaz) =>
        setCihazlar((onceki) =>
          onceki.some((c) => c.id === cihaz.id) ? onceki : [...onceki, cihaz]
        ),
      (mesaj) => {
        setHata(mesaj);
        setAraniyor(false);
      }
    );
    const sayac = setTimeout(() => setAraniyor(false), TARAMA_SURESI_MS);
    return () => {
      clearTimeout(sayac);
      baglanti.taramayiDurdur();
    };
  }, [baglanti, hazir, araniyor]);

  const yenidenAra = useCallback(() => {
    setHata(null);
    setCihazlar([]);
    setAraniyor(true);
  }, []);

  const baglan = useCallback(
    async (id: string) => {
      setBaglanilan(id);
      setAraniyor(false);
      setHata(null);
      try {
        await baglanti.baglan(id);
      } catch (e) {
        setHata(bleHatasi(e));
      } finally {
        setBaglanilan(null);
      }
    },
    [baglanti]
  );

  const mesgul = araniyor || baglanilan !== null;

  const sayi = cihazlar.length;
  useEffect(() => {
    if (sayi > 0) ekranOkuyucuyaSoyle(`${sayi} cihaz bulundu`);
  }, [sayi]);

  return (
    <>
      <Metin renk="muted">Işık denetleyicisi araca takılı olmalı. Kontağı aç ve araca yaklaş.</Metin>

      {mesgul ? (
        <Card>
          <View style={styles.durum} accessible>
            <ActivityIndicator color={colors.accent} />
            <Metin style={styles.durumMetin}>
              {baglanilan ? 'Bağlanılıyor…' : 'Araç aranıyor…'}
            </Metin>
          </View>
        </Card>
      ) : null}

      {cihazlar.length > 0 && !baglanilan ? (
        <Grup baslik="Bulunan cihazlar">
          {cihazlar.map((c) => (
            <EylemRow
              key={c.id}
              baslik={c.ad ?? 'Adsız denetleyici'}
              altBaslik="Bağlanmak için dokun"
              onPress={() => void baglan(c.id)}
            />
          ))}
        </Grup>
      ) : null}

      {hata ? <Bilgi ton="hata">{hata}</Bilgi> : null}
      {!mesgul && !hata && cihazlar.length === 0 ? (
        <Bilgi baslik="Araç bulunamadı" duyur>
          Kontak açık mı ve ışık denetleyicisi takılı mı, kontrol et. Sonra yeniden ara.
        </Bilgi>
      ) : null}
      {mesgul ? null : (
        <Dugme
          tur={cihazlar.length > 0 ? 'ikincil' : 'birincil'}
          baslik="Yeniden ara"
          onPress={yenidenAra}
        />
      )}

      <Ayrinti>
        Şifreleme ve eşleşme ışık denetleyicisinde (ESP32) yapılır; denetleyici isteyince eşleşme sorusunu iOS gösterir. iOS uygulamalara Bluetooth adresini vermez ve adresi düzenli olarak değiştirir, bu yüzden listede adres yoktur. Bu cihazın yetkisini (sahip ya da misafir) denetleyici belirler.
      </Ayrinti>
    </>
  );
}

const styles = StyleSheet.create({
  durum: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  durumMetin: { flex: 1 },
});
