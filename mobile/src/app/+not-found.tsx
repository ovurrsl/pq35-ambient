import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect, usePathname } from 'expo-router';

import { Metin } from '@/components/ui/metin';
import { useTheme } from '@/theme/theme-provider';
import { SPACING } from '@/theme/tokens';

/**
 * Eşleşmeyen yol — EMNİYET AĞI.
 *
 * NEDEN VAR: expo-router'ın varsayılan "Unmatched Route" ekranı bir **çıkmaz sokaktır**.
 * Açılışta oraya düşülürse "Go back" gidecek bir yer bulamaz ve uygulama orada kalır —
 * kullanıcı için bu, uygulamanın hiç açılmaması demektir. Tam olarak bu oldu: sekmeler
 * klasöre taşınınca `/` rotası kayboldu ve uygulama `pq35ambient:///` üzerinde kilitlendi.
 *
 * Kök rota `app/index.tsx` ile geri geldi. Bu dosya ise **bir daha kilitlenmemesi** için:
 * hangi sebeple olursa olsun (eski bir derin bağlantı, silinmiş bir ekran, yazım hatası)
 * eşleşmeyen her yol sessizce köke dönüyor; kök, kimlik durumuna göre doğru ekranı açar.
 *
 * Yol geliştirme konsoluna yazılır; ekranda yalnızca kısa bir geçiş görünür.
 */
export default function Bulunamadi() {
  const { colors } = useTheme();
  const pathname = usePathname();

  useEffect(() => {
    if (__DEV__) console.warn('[rota] eşleşmeyen yol:', pathname);
  }, [pathname]);

  return (
    <View style={[styles.kap, { backgroundColor: colors.bg }]}>
      <ActivityIndicator color={colors.accent} />
      <Metin tur="yardimci">Açılıyor…</Metin>
      <Redirect href="/" />
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
});
