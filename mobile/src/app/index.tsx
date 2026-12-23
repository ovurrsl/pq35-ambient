import { Redirect } from 'expo-router';

import { yonlendir } from '@/lib/yonlendirme';
import { useAuth } from '@/state/auth-context';

/**
 * Kök rota — `/`.
 *
 * NEDEN VAR: sekmeler klasöre dönüştürülünce (`(tabs)/index.tsx` → `(tabs)/bolgeler/`)
 * uygulamanın `/` rotası tamamen kaybolmuş ve uygulama "Unmatched Route" ekranında
 * kilitlenmişti. Bu dosya silinmez.
 *
 * Hedef kimlik durumuna göre seçilir; hep sekmelere gidilseydi kilitli bir uygulamada
 * içerik bir an görünürdü.
 */
export default function Kok() {
  const { durum } = useAuth();
  const hedef = yonlendir(durum.ad, '/');
  if (hedef === 'kilit') return <Redirect href="/(auth)/kilit" />;
  if (hedef === 'giris') return <Redirect href="/(auth)/giris" />;
  return <Redirect href="/(tabs)/bolgeler" />;
}
