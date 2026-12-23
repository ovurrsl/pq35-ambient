import { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack, usePathname, useRouter } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { sekmeKoku, yonlendir, type SekmeYolu } from '@/lib/yonlendirme';
import { AmbiyansProvider } from '@/state/ambiyans-context';
import { BleProvider } from '@/state/ble-context';
import { AuthProvider, useAuth } from '@/state/auth-context';
import { ThemeProvider, useTheme } from '@/theme/theme-provider';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 2 },
  },
});

/**
 * Kimlik durumuna göre yönlendirme. Kararın kendisi `lib/yonlendirme.ts` tablosunda;
 * burası yalnızca uygular.
 */
function AuthGate() {
  const { durum } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { colors } = useTheme();

  // Kilit açılınca ya da giriş bitince kullanıcı bıraktığı sekmeye döner.
  const sonSekme = useRef<SekmeYolu>('/bolgeler');
  /** Kilit, doğrulama kodu girilirken araya girdi: kod başka bir uygulamadan alınır. */
  const yarimDogrulama = useRef(false);

  useEffect(() => {
    const kok = sekmeKoku(pathname);
    if (kok) sonSekme.current = kok;

    const hedef = yonlendir(durum.ad, pathname);
    if (hedef === 'kilit') {
      yarimDogrulama.current = pathname === '/dogrulama';
      router.replace('/(auth)/kilit');
    } else if (hedef === 'giris') {
      router.replace('/(auth)/giris');
    } else if (hedef === 'sekmeler') {
      const kodaDon = yarimDogrulama.current && durum.ad === 'cevrimdisi';
      yarimDogrulama.current = false;
      if (kodaDon) router.replace('/(auth)/dogrulama');
      else router.dismissTo(sonSekme.current);
    }
  }, [durum, pathname, router]);

  // Durum bilinmeden hiçbir ekran çizilmez: aksi hâlde kilitli bir uygulama açılırken
  // sekmeler bir an görünüyordu. Bu sırada sistem açılış ekranı yerinde durur.
  if (durum.ad === 'baslatiliyor') return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      {/* Kenardan kaydırarak kilidin arkasındaki sekmelere dönülemez. */}
      <Stack.Screen name="(auth)" options={{ gestureEnabled: false }} />
      <Stack.Screen name="(tabs)" />
      {/*
        İki detent: grabber artık gerçekten bir şey yapıyor. Tek detent'te grabber,
        değiştiremeyeceği bir sürükleme ve döngüleyeceği ikinci bir durak olmayan bir
        dokunma vaat ediyordu (`sheets.md`: "Include a grabber in a resizable sheet. A
        grabber shows people that they can drag the sheet to resize it; they can also tap
        it to cycle through the detents.").
        Vazgeç ekranın kendi `headerLeft`inde — HIG onu başlığın sol kenarında istiyor.
      */}
      <Stack.Screen
        name="onay"
        options={{
          presentation: 'formSheet',
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.6, 1.0],
        }}
      />
    </Stack>
  );
}

function Chrome() {
  const { scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AuthGate />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <BleProvider>
              <AmbiyansProvider>
                <Chrome />
              </AmbiyansProvider>
            </BleProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
