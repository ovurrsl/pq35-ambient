import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Dugme } from '@/components/ui/dugme';
import { GuncellemeDurumu } from '@/components/ui/guncelleme-durumu';
import { DataRow, EylemRow, MetinRow, NavRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { epostayiMaskele } from '@/lib/session-vault';
import { useAuth } from '@/state/auth-context';
import { aracDurumMetni, useBle } from '@/state/ble-context';

/**
 * Ayarlar kökü: hesap, alt ekranlar ve uygulama sürümü.
 *
 * Yalnızca gerçekten bilinen durum yazılır. E-posta tam gösterilmez; amacı hangi hesabın
 * açık olduğunu hatırlatmaktır.
 */
export default function AyarlarEkrani() {
  const { arac } = useBle();

  return (
    <Sayfa>
      <Hesap />

      <Grup>
        <NavRow
          ikon="lock.shield"
          href="/ayarlar/guvenlik"
          baslik="Güvenlik"
          altBaslik="Uygulama kilidi ve hesap koruması"
        />
        <NavRow
          ikon="car"
          href="/ayarlar/cihazlar"
          baslik="Araç ve telefonlar"
          altBaslik={aracDurumMetni(arac)}
        />
      </Grup>

      <GuncellemeDurumu />

      <Ayrinti baslik="Henüz eklenmeyenler">
        Bildirimler (kapı açık kaldı, akü zayıf), gizli özellikler (araç kodlama) ve araç
        bilgileri ekranı sırada.
      </Ayrinti>
    </Sayfa>
  );
}

function Hesap() {
  const { durum, bulutuYenidenDene, cikisYap } = useAuth();
  const [islem, setIslem] = useState<'deneniyor' | 'cikiliyor' | null>(null);
  const [ulasilamadi, setUlasilamadi] = useState(false);

  const yenidenDene = useCallback(async () => {
    setIslem('deneniyor');
    setUlasilamadi(false);
    try {
      const sonuc = await bulutuYenidenDene();
      setUlasilamadi(sonuc.kind === 'baglanti-yok');
    } catch {
      setUlasilamadi(true);
    } finally {
      setIslem(null);
    }
  }, [bulutuYenidenDene]);

  const cikis = useCallback(() => {
    Alert.alert(
      'Oturum kapatılsın mı?',
      'Bu cihazda yeniden girmek için Apple ile giriş yapman gerekir. Işık ayarların silinmez.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Oturumu kapat',
          style: 'destructive',
          onPress: () => {
            setIslem('cikiliyor');
            void cikisYap().finally(() => setIslem(null));
          },
        },
      ]
    );
  }, [cikisYap]);

  if (durum.ad === 'acik') {
    const eposta = durum.session.user.email;
    return (
      <>
        <Grup baslik="Hesap">
          <DataRow
            etiket="Apple ile giriş yapıldı"
            deger={eposta ? epostayiMaskele(eposta) : null}
            yok="E-posta gizli"
          />
          <EylemRow
            tehlike
            ikon="rectangle.portrait.and.arrow.right"
            baslik={islem === 'cikiliyor' ? 'Oturum kapatılıyor…' : 'Oturumu kapat'}
            onPress={cikis}
          />
        </Grup>
        {durum.saklandi ? null : (
          <Bilgi ton="uyari" baslik="Oturum bu cihazda saklanamıyor">
            Uygulama kilitlenince Apple ile yeniden girmen gerekir. Bunu önlemek için sistem
            ayarlarından Face ID ya da Touch ID kur.
          </Bilgi>
        )}
      </>
    );
  }

  if (durum.ad === 'cevrimdisi' && durum.hesap === 'beklemede') {
    return (
      <>
        <Bilgi ton="uyari" baslik="Sunucuya ulaşılamadı" duyur={ulasilamadi}>
          {ulasilamadi
            ? 'Yine ulaşılamadı. İnternet bağlantını denetle; uygulama kısa bir süre daha kendiliğinden dener. Işık ayarları internetsiz de çalışır.'
            : 'Oturumun duruyor. Konum ve sürüş özetleri için internet gelince “Yeniden dene”ye dokun. Işık ayarları internetsiz de çalışır.'}
        </Bilgi>
        <Dugme
          tur="ikincil"
          baslik="Yeniden dene"
          calisiyor={islem === 'deneniyor'}
          calisiyorBasligi="Bağlanıyor…"
          kilitli={islem === 'cikiliyor'}
          onPress={yenidenDene}
        />
        <Grup>
          <EylemRow
            tehlike
            ikon="rectangle.portrait.and.arrow.right"
            baslik={islem === 'cikiliyor' ? 'Oturum kapatılıyor…' : 'Oturumu kapat'}
            onPress={cikis}
          />
        </Grup>
      </>
    );
  }

  return (
    <Grup baslik="Hesap" not="Hesap yalnızca konum geçmişi, buluttaki sürüş özetleri ve uzaktan erişim için gerekir.">
      <MetinRow>Hesapsız kullanıyorsun. Işık ayarları ve araca bağlanma hesapsız çalışır.</MetinRow>
      <NavRow
        ikon="person.crop.circle.badge.plus"
        href="/(auth)/giris"
        baslik="Apple ile giriş yap"
      />
    </Grup>
  );
}
