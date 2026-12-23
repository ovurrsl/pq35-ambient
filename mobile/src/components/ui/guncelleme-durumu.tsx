import { useCallback, useState } from 'react';
import * as Updates from 'expo-updates';

import { Bilgi } from './bilgi';
import { Grup } from './card';
import { Dugme } from './dugme';
import { DataRow } from './row';

/**
 * Uygulama güncellemesinin durumu.
 *
 * NEDEN VAR: uygulama kendini güncelliyordu ama bunu hiç söylemiyordu. Yapının ayarları
 * (yüklü .ipa'nın `Expo.plist`'inden): `CheckOnLaunch = ALWAYS`, `LaunchWaitMs = 0`. Yani
 * uygulama önbellekteki sürümle **hemen** açılır, yenisini arka planda indirir ve yeni
 * sürüm **bir sonraki açılışta** devreye girer. Yazmadığı için kullanıcı "güncellendi"
 * denen değişikliği göremiyordu.
 *
 * `fallbackToCacheTimeout` vermek çözüm değil: her açılışta ağ beklemek demek olurdu.
 */
export function GuncellemeDurumu() {
  const { currentlyRunning, isUpdatePending, isDownloading, isChecking } = Updates.useUpdates();
  const [uyguluyor, setUyguluyor] = useState(false);

  const uygula = useCallback(async () => {
    setUyguluyor(true);
    try {
      await Updates.reloadAsync();
    } catch {
      // Yeniden başlatma başarısızsa güncelleme yine bir sonraki açılışta devreye girer.
      setUyguluyor(false);
    }
  }, []);

  const surum = !Updates.isEnabled
    ? 'Geliştirme sürümü'
    : currentlyRunning.isEmbeddedLaunch
      ? 'İlk kurulan sürüm'
      : (currentlyRunning.createdAt?.toLocaleString('tr-TR', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }) ?? null);

  const durum = isUpdatePending
    ? 'Yeni sürüm hazır'
    : isDownloading
      ? 'İndiriliyor…'
      : isChecking
        ? 'Denetleniyor…'
        : 'Kendiliğinden yapılır';

  return (
    <>
      <Grup
        baslik="Uygulama sürümü"
        not={
          Updates.isEnabled
            ? 'Yeni sürüm arka planda iner ve uygulamayı kapatıp açınca devreye girer.'
            : 'Bu sürüm kendini güncellemez.'
        }>
        <DataRow etiket="Yüklü sürüm" deger={surum} yok="Bilinmiyor" />
        {Updates.isEnabled ? <DataRow etiket="Güncelleme" deger={durum} /> : null}
      </Grup>
      {isUpdatePending ? (
        <>
          <Bilgi ton="tamam" baslik="Yeni sürüm indirildi">
            Şimdi uygularsan uygulama yeniden başlar.
          </Bilgi>
          <Dugme
            baslik="Şimdi güncelle"
            ikon="arrow.clockwise"
            calisiyor={uyguluyor}
            calisiyorBasligi="Yeniden başlatılıyor…"
            onPress={uygula}
          />
        </>
      ) : null}
    </>
  );
}
