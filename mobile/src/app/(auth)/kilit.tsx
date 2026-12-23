import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Dugme } from '@/components/ui/dugme';
import { Ikon } from '@/components/ui/ikon';
import { Metin } from '@/components/ui/metin';
import { Sayfa } from '@/components/ui/sayfa';
import { useKilitYetenegi } from '@/hooks/use-kilit-yetenegi';
import { kilitOznesi, kilitSembolu } from '@/lib/biyometri';
import { useAuth } from '@/state/auth-context';
import { SPACING } from '@/theme/tokens';

/**
 * Uygulama kilidi. İki hâli var:
 *
 *   kilitli            → Keychain'de korumalı bir oturum var; Face ID onu açar
 *   cevrimdisi-kilitli → hesapsız kullanım; yalnızca cihaz sahibi doğrulanır
 *
 * **Face ID kimlik doğrulama değildir** (CLAUDE.md §7.1): cihazda yereldir, sunucuya
 * hiçbir şey kanıtlamaz. Ekranda "Face ID ile giriş" denmez, "Face ID ile aç" denir.
 */
export default function KilitEkrani() {
  const { durum, kilidiAc, cevrimdisiKilidiAc, cikisYap } = useAuth();
  const { kilit, yenile: yetenegiYenile } = useKilitYetenegi();
  const [acilmadi, setAcilmadi] = useState(false);
  const [islem, setIslem] = useState<'aciliyor' | 'cikiliyor' | null>(null);
  const otomatikDenendi = useRef(false);

  const hesapsiz = durum.ad === 'cevrimdisi-kilitli';
  /**
   * Saklanan oturumu yalnızca biyometri açar, cihaz parolası açmaz. Biyometri kurulu
   * değilse, izni kapalıysa ya da çok sayıda hatalı denemeden sonra geçici olarak
   * kapandıysa kullanıcıya ne yapacağı söylenir.
   */
  const biyometriYok = !hesapsiz && kilit !== null && !kilit.saklanabilir;
  const eposta = durum.ad === 'kilitli' ? durum.eposta : null;

  const ac = useCallback(async () => {
    // Elle deneme de kendiliğinden sorma hakkını tüketir. Yoksa sistem penceresi kapanıp
    // yetenek yeniden okununca, süren denemenin üstüne ikinci bir Face ID sorusu açılırdı.
    otomatikDenendi.current = true;
    setIslem('aciliyor');
    setAcilmadi(false);
    try {
      const sonuc = await (hesapsiz ? cevrimdisiKilidiAc() : kilidiAc());
      if (sonuc.kind === 'iptal') {
        setAcilmadi(true);
        // Çok sayıda hatalı deneme Face ID'yi geçici olarak kapatır; ekran bunu söylemeli.
        yetenegiYenile();
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } else if (sonuc.kind === 'ok') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      // Diğer sonuçlarda ekranı `AuthGate` değiştirir; gidilen ekran sebebi söyler.
    } catch (hata) {
      if (__DEV__) console.warn('[kilit] açılamadı:', hata);
      setAcilmadi(true);
    } finally {
      setIslem(null);
    }
  }, [hesapsiz, cevrimdisiKilidiAc, kilidiAc, yetenegiYenile]);

  /**
   * Ekran açılınca doğrulama kendiliğinden bir kez sorulur; bu ekranda yapılacak başka
   * iş yok. Vazgeçilirse tekrar sorulmaz, düğme bekler.
   */
  useEffect(() => {
    if (!kilit || biyometriYok || otomatikDenendi.current) return;
    const sayac = setTimeout(() => void ac(), 0);
    return () => clearTimeout(sayac);
  }, [kilit, biyometriYok, ac]);

  /** Saklanan anahtardan vazgeçip Apple ile baştan girmek. Geri alınamaz, bu yüzden sorulur. */
  const yenidenGir = useCallback(() => {
    Alert.alert(
      'Oturum kapatılsın mı?',
      'Bu cihazdaki kayıtlı oturum silinir. Yeniden girmek için internet ve Apple ile giriş gerekir. Işık ayarların silinmez.',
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

  return (
    <Sayfa basliksiz ortala>
      <View style={styles.ust}>
        <Ikon ad={kilitSembolu(kilit?.tur ?? 'yok')} boyut={72} />
        <Metin tur="baslik" style={styles.orta}>
          PQ35 Ambient kilitli
        </Metin>
        {eposta ? (
          <Metin tur="yardimci" style={styles.orta}>
            {eposta}
          </Metin>
        ) : null}
      </View>

      {kilit?.izinKapali ? (
        <Bilgi baslik="Face ID bu uygulama için kapalı">
          {hesapsiz
            ? 'Uygulama cihaz parolanla açılır. Face ID kullanmak istersen iznini aç.'
            : 'Kayıtlı oturumun yalnızca Face ID ile açılır. İznini aç ya da Apple ile yeniden gir.'}
        </Bilgi>
      ) : null}
      {biyometriYok && !kilit.izinKapali ? (
        <Bilgi baslik="Face ID ya da Touch ID kullanılamıyor">
          Kayıtlı oturumun yalnızca bunlarla açılır. Cihazı kilitleyip parolanla açtıktan sonra yeniden dene ya da Apple ile yeniden gir.
        </Bilgi>
      ) : null}
      {acilmadi ? (
        <Bilgi ton="uyari" duyur>
          Kilit açılmadı. Yeniden deneyebilirsin.
        </Bilgi>
      ) : null}

      <View style={styles.eylemler}>
        <Dugme
          baslik={
            biyometriYok
              ? 'Yeniden dene'
              : kilit && kilit.tur !== 'yok'
                ? `${kilit.ad} ile aç`
                : 'Uygulamayı aç'
          }
          calisiyor={islem === 'aciliyor'}
          calisiyorBasligi="Açılıyor…"
          kilitli={islem === 'cikiliyor'}
          onPress={ac}
        />
        {kilit?.izinKapali ? (
          <Dugme
            tur="ikincil"
            baslik="Face ID iznini aç"
            erisimIpucu="Uygulamanın sistem ayarlarına gider"
            onPress={() => void Linking.openSettings()}
          />
        ) : null}
        {hesapsiz ? null : (
          <Dugme
            tur={biyometriYok ? 'ikincil' : 'sade'}
            baslik="Apple ile yeniden gir"
            erisimIpucu="Önce sorar, sonra bu cihazdaki kayıtlı oturumu siler"
            calisiyor={islem === 'cikiliyor'}
            calisiyorBasligi="Oturum kapatılıyor…"
            kilitli={islem === 'aciliyor'}
            onPress={yenidenGir}
          />
        )}
      </View>

      <Ayrinti baslik="Bu kilit ne yapıyor?">
        {hesapsiz
          ? 'Cihazı eline alan başkası araç denetimlerine ulaşamasın diye uygulamayı kilitler. Hesapsız kullandığın için saklanan bir oturum yok. Face ID ya da Touch ID tanımazsa cihaz parolası sorulur.'
          : `${kilit?.saklanabilir ? kilitOznesi(kilit) : 'Face ID ya da Touch ID'} yalnızca bu cihazda çalışır ve sunucuya hiçbir şey kanıtlamaz. Yaptığı, Keychain’de saklanan oturum anahtarını açmaktır; sunucu seni o anahtarla alınan oturum belgesinden (JWT) tanır. ${
              kilit?.tur === 'face-id' ? 'Kayıtlı yüzün' : 'Cihazdaki biyometri kaydın'
            } değişirse anahtar geçersiz olur ve Apple ile yeniden girersin.`}
      </Ayrinti>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  ust: { alignItems: 'center', gap: SPACING.md },
  orta: { textAlign: 'center' },
  eylemler: { gap: SPACING.sm },
});
