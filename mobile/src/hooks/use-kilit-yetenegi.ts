import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { kilitYetenegi, type KilitYetenegi } from '@/lib/biyometri';

/**
 * Cihazda şu an hangi kilit var? Okunana kadar `null`.
 *
 * Yalnızca ekran açılırken okumak yetmez: Face ID çok sayıda hatalı denemeden sonra geçici
 * olarak kapanır, izni sistem ayarlarından değişebilir. Bu yüzden uygulama öne her
 * geldiğinde yeniden okunur; `yenile` ile ekran da isteyebilir.
 */
export function useKilitYetenegi(): {
  readonly kilit: KilitYetenegi | null;
  readonly yenile: () => void;
} {
  const [kilit, setKilit] = useState<KilitYetenegi | null>(null);
  const yenile = useCallback(() => {
    void kilitYetenegi().then(setKilit);
  }, []);

  useEffect(() => {
    yenile();
    const abone = AppState.addEventListener('change', (durum) => {
      if (durum === 'active') yenile();
    });
    return () => abone.remove();
  }, [yenile]);

  return { kilit, yenile };
}
