import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Bilgi } from '@/components/ui/bilgi';
import { Dugme } from '@/components/ui/dugme';
import { Metin } from '@/components/ui/metin';
import { Sayfa } from '@/components/ui/sayfa';
import { authHatasi } from '@/lib/hata-metni';
import { lock, sunucudaKapat } from '@/lib/session-vault';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/state/auth-context';
import { useTheme } from '@/theme/theme-provider';
import { FONTS, RADIUS, SPACING } from '@/theme/tokens';

const KOD_UZUNLUK = 6;

/** İki adımlı doğrulama (TOTP). Yalnızca bulut hesabını korur, araç bağlantısını değil. */
export default function DogrulamaEkrani() {
  const { colors } = useTheme();
  const { durum, girisTamamlandi } = useAuth();
  const router = useRouter();

  const [kod, setKod] = useState('');
  const [hata, setHata] = useState<string | null>(null);
  const [calisiyor, setCalisiyor] = useState(false);
  const girdi = useRef<TextInput>(null);

  const dogrula = useCallback(
    async (girilen: string) => {
      setCalisiyor(true);
      setHata(null);
      try {
        const { data: faktorler, error: listeHatasi } = await supabase.auth.mfa.listFactors();
        if (listeHatasi) throw listeHatasi;
        const totp = faktorler.totp[0];
        if (!totp) {
          setHata('Hesabında kayıtlı bir doğrulama uygulaması yok. Vazgeçip yeniden gir.');
          return;
        }
        const { error } = await supabase.auth.mfa.challengeAndVerify({
          factorId: totp.id,
          code: girilen,
        });
        if (error) throw error;
        const { data } = await supabase.auth.getSession();
        if (!data.session) throw new Error('doğrulamadan sonra oturum yok');
        await girisTamamlandi(data.session);
      } catch (e) {
        setKod('');
        setHata(authHatasi(e));
        girdi.current?.focus();
      } finally {
        setCalisiyor(false);
      }
    },
    [girisTamamlandi]
  );

  /** Son hane girilince kendiliğinden gönderilir; ayrıca düğmeye basmak gerekmez. */
  const yazildi = useCallback(
    (metin: string) => {
      const rakamlar = metin.replace(/\D/g, '').slice(0, KOD_UZUNLUK);
      setKod(rakamlar);
      if (rakamlar.length === KOD_UZUNLUK) void dogrula(rakamlar);
    },
    [dogrula]
  );

  /** Yarım kalan oturum bellekten silinir; bağlantı yoksa beklenmez. */
  const vazgec = useCallback(() => {
    void supabase.auth.getSession().then(({ data }) => {
      lock();
      if (data.session) sunucudaKapat(data.session);
    });
    router.dismissTo(durum.ad === 'cevrimdisi' ? '/(tabs)/ayarlar' : '/(auth)/giris');
  }, [durum.ad, router]);

  return (
    <KeyboardAvoidingView
      style={styles.dolu}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Sayfa basliksiz vazgec={{ baslik: 'Vazgeç', onPress: vazgec }}>
        <View style={styles.basliklar}>
          <Metin tur="baslik">Doğrulama kodu</Metin>
          <Metin renk="muted">Doğrulama uygulamandaki 6 haneli kodu gir.</Metin>
        </View>

        <TextInput
          ref={girdi}
          autoFocus
          accessibilityLabel="6 haneli doğrulama kodu"
          value={kod}
          onChangeText={yazildi}
          editable={!calisiyor}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxFontSizeMultiplier={1.6}
          style={[
            styles.kod,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.dim },
          ]}
        />

        {hata ? <Bilgi ton="hata">{hata}</Bilgi> : null}

        <Dugme
          baslik="Doğrula"
          calisiyor={calisiyor}
          calisiyorBasligi="Doğrulanıyor…"
          kilitli={kod.length < KOD_UZUNLUK}
          onPress={() => void dogrula(kod)}
        />
      </Sayfa>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1 },
  basliklar: { gap: SPACING.sm },
  kod: {
    ...FONTS.bodySemiBold,
    fontSize: 32,
    letterSpacing: 8,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingVertical: SPACING.lg,
  },
});
