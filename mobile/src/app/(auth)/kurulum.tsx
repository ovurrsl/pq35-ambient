import { useRouter } from 'expo-router';

import { Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Metin } from '@/components/ui/metin';
import { MetinRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { eksikDegiskenler, expoGoIcinde } from '@/lib/env';

const ADIMLAR = [
  'Supabase’de bir proje aç.',
  'supabase/migrations klasöründeki dosyaları uygula.',
  'Proje adresini ve herkese açık (publishable) anahtarı EAS ortam değişkenlerine ya da mobile/.env.local dosyasına yaz.',
  'Uygulamayı yeniden derle.',
] as const;

/**
 * Sunucu ayarı eksik bir derlemede ne eksik olduğunu söyler. Geliştirici ekranıdır; giriş
 * ekranından açılır, kullanıcıyı durdurmaz.
 */
export default function KurulumEkrani() {
  const router = useRouter();
  return (
    <Sayfa
      basliksiz
      vazgec={{
        baslik: 'Geri',
        onPress: () => (router.canGoBack() ? router.back() : router.replace('/(auth)/giris')),
      }}>
      <Metin tur="baslik">Geliştirici bilgisi</Metin>

      {eksikDegiskenler.length > 0 ? (
        <Grup
          baslik="Eksik ortam değişkenleri"
          not="Hesap özellikleri bunlar tanımlanana kadar kapalıdır.">
          {eksikDegiskenler.map((ad) => (
            <MetinRow key={ad} kod>
              {ad}
            </MetinRow>
          ))}
        </Grup>
      ) : (
        <Bilgi ton="tamam">Sunucu ayarları tanımlı.</Bilgi>
      )}

      {expoGoIcinde ? (
        <Bilgi baslik="Expo Go’da çalışıyor">
          Ekranlar gezilebilir ama Bluetooth çalışmaz. Araca bağlanmak için geliştirme derlemesi gerekir.
        </Bilgi>
      ) : null}

      <Grup
        baslik="Kurulum adımları"
        not="EXPO_PUBLIC_ ile başlayan değişkenler pakete gömülür ve okunabilir. Gizli anahtar (service role) buraya hiçbir zaman yazılmaz.">
        {ADIMLAR.map((adim, i) => (
          <MetinRow key={adim} no={i + 1}>
            {adim}
          </MetinRow>
        ))}
      </Grup>
    </Sayfa>
  );
}
