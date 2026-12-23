import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as AppleAuthentication from 'expo-apple-authentication';
import type { Session } from '@supabase/supabase-js';

import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Dugme } from '@/components/ui/dugme';
import { Metin } from '@/components/ui/metin';
import { Sayfa } from '@/components/ui/sayfa';
import { useKilitYetenegi } from '@/hooks/use-kilit-yetenegi';
import { kilitOznesi } from '@/lib/biyometri';
import { yapilandirildi } from '@/lib/env';
import { appleHatasi, authHatasi } from '@/lib/hata-metni';
import { supabase } from '@/lib/supabase';
import { useAuth, type CikisNedeni } from '@/state/auth-context';
import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, RADIUS, SPACING } from '@/theme/tokens';

const NEDENLER: Readonly<Record<CikisNedeni, { baslik: string; metin: string }>> = {
  'anahtar-gecersiz': {
    baslik: 'Oturumun kapandı',
    metin:
      'Kayıtlı oturum artık geçerli değil. Cihazdaki yüz veya parmak kaydın değiştiyse bu beklenir. Apple ile yeniden gir.',
  },
  saklanamadi: {
    baslik: 'Oturum bu cihazda saklanamadı',
    metin:
      'Kayıtlı Face ID ya da Touch ID olmadan oturum saklanamaz; uygulama kilitlenince yeniden girmen gerekir.',
  },
};

/**
 * Giriş — Apple ile, ya da hesapsız devam. **E-posta ve şifre yoktur** (araç sahibinin
 * kararı; HIG `sign-in-with-apple.md`: "Don't ask people to supply a password").
 *
 * İki yerden açılır:
 *   uygulama ilk açıldığında (`cikis`)          → "Hesapsız devam et" görünür
 *   Ayarlar › Hesap'tan (`cevrimdisi`)          → "Vazgeç" görünür, Ayarlar'a döner
 *
 * Apple imzalı bir `identityToken` döner, Supabase onu `signInWithIdToken` ile doğrular;
 * istemcinin söylediğine güvenilmez.
 */
export default function GirisEkrani() {
  const { scheme } = useTheme();
  const { durum, girisTamamlandi, cevrimdisiDevamEt } = useAuth();
  const router = useRouter();

  const [hata, setHata] = useState<string | null>(null);
  const [calisiyor, setCalisiyor] = useState(false);
  /** `null`: henüz bilinmiyor. */
  const [appleVar, setAppleVar] = useState<boolean | null>(null);
  const { kilit } = useKilitYetenegi();

  const ayarlardan = durum.ad === 'cevrimdisi';
  const neden = durum.ad === 'cikis' && durum.neden ? NEDENLER[durum.neden] : null;

  useEffect(() => {
    let etkin = true;
    AppleAuthentication.isAvailableAsync()
      .catch(() => false)
      .then((v) => {
        if (etkin) setAppleVar(v);
      });
    return () => {
      etkin = false;
    };
  }, []);

  /** Girişin ortak sonu: MFA gerekiyor mu, gerekmiyorsa oturumu aç. */
  const oturumuTamamla = useCallback(
    async (session: Session | null) => {
      // MFA açıksa Supabase oturumu "aal1" seviyesinde döner; kod doğrulaması gerekir.
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === 'aal2' && aal.nextLevel !== aal.currentLevel) {
        router.push('/(auth)/dogrulama');
        return;
      }
      if (session) await girisTamamlandi(session);
    },
    [girisTamamlandi, router]
  );

  const appleIleGir = useCallback(async () => {
    setCalisiyor(true);
    setHata(null);
    try {
      const kimlik = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!kimlik.identityToken) {
        setHata(appleHatasi('identityToken boş'));
        return;
      }
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: kimlik.identityToken,
      });
      if (error) {
        setHata(authHatasi(error));
        return;
      }
      await oturumuTamamla(data.session);
    } catch (e) {
      // Kullanıcı Apple sayfasını kapattıysa bu bir hata değildir.
      if ((e as { code?: string }).code !== 'ERR_REQUEST_CANCELED') setHata(appleHatasi(e));
    } finally {
      setCalisiyor(false);
    }
  }, [oturumuTamamla]);

  /** Durum değişince bu ekran da açık kalabildiği için geçiş burada yapılır. */
  const hesapsizGec = useCallback(async () => {
    await cevrimdisiDevamEt();
    router.dismissTo('/(tabs)/bolgeler');
  }, [cevrimdisiDevamEt, router]);

  const appleKullanilabilir = yapilandirildi && appleVar === true;

  return (
    <Sayfa
      basliksiz
      ortala={!ayarlardan}
      vazgec={
        ayarlardan
          ? { baslik: 'Vazgeç', onPress: () => router.dismissTo('/(tabs)/ayarlar') }
          : undefined
      }>
      <View style={styles.basliklar}>
        <Metin tur="baslik">{ayarlardan ? 'Hesabınla gir' : 'PQ35 Ambient'}</Metin>
        <Metin renk="muted">
          {ayarlardan
            ? 'Hesap; konum geçmişi, buluttaki sürüş özetleri ve uzaktan erişim için gerekir.'
            : 'Işıkları ayarlamak için hesap gerekmez. Hesap; konum geçmişi, buluttaki sürüş özetleri ve uzaktan erişim içindir.'}
        </Metin>
      </View>

      {neden ? <Bilgi baslik={neden.baslik}>{neden.metin}</Bilgi> : null}

      {!yapilandirildi ? (
        <Bilgi baslik="Hesap bu sürümde kapalı">
          Uygulama sunucu bilgisi olmadan derlenmiş. Hesap istemeyen her şey çalışır.
        </Bilgi>
      ) : appleVar === false ? (
        <Bilgi baslik="Apple ile giriş kullanılamıyor">
          Bu cihaz Apple ile girişi desteklemiyor. Hesap istemeyen her şey çalışır.
        </Bilgi>
      ) : null}

      {hata ? <Bilgi ton="hata">{hata}</Bilgi> : null}

      <View style={styles.eylemler}>
        {appleKullanilabilir ? (
          // Apple'ın kendi düğmesi `disabled` almaz; uçuş hâlinde dokunuşu kap keser.
          <View pointerEvents={calisiyor ? 'none' : 'auto'}>
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={
                scheme === 'dark'
                  ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                  : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
              }
              cornerRadius={RADIUS.lg}
              style={[styles.apple, calisiyor && styles.soluk]}
              onPress={appleIleGir}
            />
            {calisiyor ? (
              <View style={styles.appleOrtu}>
                <ActivityIndicator color={scheme === 'dark' ? '#0B0F14' : '#FFFFFF'} />
              </View>
            ) : null}
          </View>
        ) : null}
        {ayarlardan ? null : (
          <Dugme
            tur={appleKullanilabilir ? 'ikincil' : 'birincil'}
            baslik="Hesapsız devam et"
            erisimIpucu="Hesabı sonra Ayarlar’dan ekleyebilirsin"
            kilitli={calisiyor}
            onPress={() => void hesapsizGec()}
          />
        )}
      </View>

      {appleKullanilabilir && kilit && !kilit.saklanabilir ? (
        <Bilgi baslik="Oturumun saklanmayacak">
          Bu cihazda Face ID ya da Touch ID kullanılamıyor. Uygulama her kilitlendiğinde Apple ile yeniden girersin.
        </Bilgi>
      ) : null}

      <View>
        {yapilandirildi ? (
          <Ayrinti baslik="Giriş nasıl çalışıyor?">
            {`Şifre oluşturulmaz ve sorulmaz: kimliğini Apple doğrular, sunucu da Apple’ın imzasını denetler. Hesabında iki adımlı doğrulama açıksa ayrıca 6 haneli kod istenir.${
              kilit?.saklanabilir
                ? ` Oturum anahtarın bu cihazın Keychain’inde saklanır; sonraki açılışlarda ${kilitOznesi(kilit)} onu açar.`
                : ''
            }`}
          </Ayrinti>
        ) : (
          <Dugme
            tur="sade"
            baslik="Geliştirici bilgisi"
            onPress={() => router.push('/(auth)/kurulum')}
          />
        )}
      </View>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  basliklar: { gap: SPACING.sm },
  eylemler: { gap: SPACING.md },
  apple: { height: HIT_SIZE + 6, width: '100%' },
  soluk: { opacity: 0.6 },
  appleOrtu: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
