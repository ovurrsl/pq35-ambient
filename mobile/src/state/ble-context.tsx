import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { BleBaglanti, type AracBaglantisi } from '@/lib/ble/connection';
import { KEYS, readPlain, writePlain } from '@/lib/secure-keychain';

/**
 * Tek `BleBaglanti` örneği ve araç bağlantısının tek doğruluk kaynağı.
 *
 * NEDEN CONTEXT: her ekran kendi `new BleBaglanti()`'sini kurarsa her biri kendi
 * `BleManager`'ını açar — iOS'ta bu, birden çok merkezi yönetici demektir ve durum
 * ekranlar arasında ayrışır. Bir ekran "bağlı" derken diğeri "değil" der.
 */

interface BleDurumu {
  readonly arac: AracBaglantisi;
  readonly baglanti: BleBaglanti;
  /** Bluetooth'u devreye alır. İlk seferinde iOS izin sorar; eşleştirme ekranı çağırır. */
  readonly bluetoothuBaslat: () => void;
}

const Ctx = createContext<BleDurumu | null>(null);

const hicbirSey = (): void => {};

export function BleProvider({ children }: { children: ReactNode }) {
  // `useState`'in tembel başlatıcısı: örnek bir kez kurulur ve hiç değişmez. `useRef`
  // ile kurmak React Compiler'ın "render sırasında ref okunmaz" kuralını ihlal ediyor.
  const [baglanti] = useState(() => new BleBaglanti());
  const [arac, setArac] = useState<AracBaglantisi>('bagli-degil');
  const [basladi, setBasladi] = useState(false);

  useEffect(() => baglanti.aracDurumunuIzle(setArac), [baglanti]);

  /**
   * Radyo ancak kullanıcı bir kez eşleştirmeyi açtıysa kendiliğinden dinlenir. İlk
   * açılışta dinlemek, daha hiçbir şey yapılmadan Bluetooth izni sormak olurdu.
   */
  useEffect(() => {
    let etkin = true;
    readPlain(KEYS.bleKullanildi)
      .then((v) => {
        if (etkin && v === '1') setBasladi(true);
      })
      .catch(hicbirSey);
    return () => {
      etkin = false;
    };
  }, []);

  useEffect(
    () => (basladi ? baglanti.durumuIzle(hicbirSey) : undefined),
    [baglanti, basladi]
  );

  const bluetoothuBaslat = useCallback((): void => {
    setBasladi(true);
    writePlain(KEYS.bleKullanildi, '1').catch(hicbirSey);
  }, []);

  const deger = useMemo<BleDurumu>(
    () => ({ arac, baglanti, bluetoothuBaslat }),
    [arac, baglanti, bluetoothuBaslat]
  );
  return <Ctx.Provider value={deger}>{children}</Ctx.Provider>;
}

export function useBle(): BleDurumu {
  const d = useContext(Ctx);
  if (!d) throw new Error('useBle, BleProvider içinde çağrılmalı.');
  return d;
}

/** Araç bağlantısının tek cümlelik adı — her ekranda aynı. */
export function aracDurumMetni(arac: AracBaglantisi): string {
  switch (arac) {
    case 'bagli':
      return 'Araç bağlı';
    case 'baglaniyor':
      return 'Bağlanıyor…';
    case 'kapali':
      return 'Bluetooth kapalı';
    case 'izin-yok':
      return 'Bluetooth izni yok';
    case 'yok':
      return 'Bluetooth kullanılamıyor';
    case 'bagli-degil':
      return 'Araç bağlı değil';
  }
}
