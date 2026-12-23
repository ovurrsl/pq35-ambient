import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import {
  ambiyansiCoz,
  sahneAyarlari,
  VARSAYILAN_AMBIYANS,
  type AmbiyansAyarlari,
  type BolgeAyari,
  type IsikAyarlari,
  type OlayId,
  type SahneId,
} from '@/lib/ambiyans';
import { KEYS, readPlain, writePlain } from '@/lib/secure-keychain';
import type { ZoneId } from '@/theme/tokens';

/**
 * Bölge, olay ve sahne seçimlerinin tek kaynağı.
 *
 * NEDEN VAR: her ekran kendi `useState`'ini tutuyordu. Bölge detayında seçilen renk
 * listeye yansımıyor, sahne seçmek hiçbir bölgeyi değiştirmiyor, uygulama kapanınca hepsi
 * siliniyordu. Üç ekran da aynı ayarı anlattığı için artık aynı yerden okuyor.
 *
 * Ayarlar **bu cihazda** saklanır. Araca gönderme henüz yok: denetleyicinin yazılımı
 * yazılmadı. Arayüz bunu söyler; "uygulandı" demez.
 */
interface AmbiyansContextValue {
  readonly ayarlar: AmbiyansAyarlari;
  sistemiAyarla: (acik: boolean) => void;
  genelParlakligiAyarla: (yuzde: number) => void;
  bolgeyiAyarla: (id: ZoneId, degisim: Partial<Omit<BolgeAyari, 'renk' | 'ortak'>>) => void;
  /** Bölgenin rengi. Bölge ortak rengi kullanıyorsa ortak renk değişir. */
  renkSec: (id: ZoneId, renk: string) => void;
  ortakRengiKullan: (id: ZoneId, ortak: boolean) => void;
  /** Bir olayın bir bölgede tepki verip vermeyeceği. */
  olayBolgesiniAyarla: (olay: OlayId, bolge: ZoneId, acik: boolean) => void;
  sahneyiUygula: (id: SahneId) => void;
  /** Sahneden önceki ışıklara döner; olay seçimleri ve genel parlaklık değişmez. */
  isiklariGeriYukle: (onceki: IsikAyarlari) => void;
}

const Ctx = createContext<AmbiyansContextValue | null>(null);

/** Kaydırıcı sürüklenirken her adımda diske yazılmaz. */
const YAZMA_GECIKMESI_MS = 400;

export function AmbiyansProvider({ children }: { children: ReactNode }) {
  const [ayarlar, setAyarlar] = useState<AmbiyansAyarlari>(VARSAYILAN_AMBIYANS);
  /** En güncel değer. Aynı karede gelen iki değişiklik birbirini ezmesin diye ref. */
  const guncel = useRef<AmbiyansAyarlari>(VARSAYILAN_AMBIYANS);
  const degisti = useRef(false);
  const sayac = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let etkin = true;
    readPlain(KEYS.ambiyans)
      .then((metin) => {
        // Kullanıcı okuma bitmeden bir şey değiştirdiyse onun seçimi geçerlidir.
        if (!etkin || !metin || degisti.current) return;
        guncel.current = ambiyansiCoz(metin);
        setAyarlar(guncel.current);
      })
      .catch(() => undefined);
    return () => {
      etkin = false;
    };
  }, []);

  const hemenYaz = useCallback((): void => {
    if (sayac.current === null) return;
    clearTimeout(sayac.current);
    sayac.current = null;
    writePlain(KEYS.ambiyans, JSON.stringify(guncel.current)).catch((hata: unknown) => {
      if (__DEV__) console.warn('[ambiyans] ayarlar saklanamadı:', hata);
    });
  }, []);

  // Uygulama kapatılırken bekleyen yazma kaybolmasın.
  useEffect(() => {
    const abone = AppState.addEventListener('change', (durum) => {
      if (durum !== 'active') hemenYaz();
    });
    return () => {
      abone.remove();
      hemenYaz();
    };
  }, [hemenYaz]);

  const degistir = useCallback(
    (nasil: (onceki: AmbiyansAyarlari) => AmbiyansAyarlari): void => {
      degisti.current = true;
      guncel.current = nasil(guncel.current);
      setAyarlar(guncel.current);
      if (sayac.current) clearTimeout(sayac.current);
      sayac.current = setTimeout(hemenYaz, YAZMA_GECIKMESI_MS);
    },
    [hemenYaz]
  );

  const deger = useMemo<AmbiyansContextValue>(
    () => ({
      ayarlar,
      sistemiAyarla: (sistemAcik) => degistir((o) => ({ ...o, sistemAcik })),
      genelParlakligiAyarla: (parlaklik) => degistir((o) => ({ ...o, parlaklik })),
      bolgeyiAyarla: (id, degisim) =>
        degistir((o) => ({
          ...o,
          bolgeler: { ...o.bolgeler, [id]: { ...o.bolgeler[id], ...degisim } },
        })),
      renkSec: (id, renk) =>
        degistir((o) =>
          o.bolgeler[id].ortak
            ? { ...o, ortakRenk: renk }
            : { ...o, bolgeler: { ...o.bolgeler, [id]: { ...o.bolgeler[id], renk } } }
        ),
      ortakRengiKullan: (id, ortak) =>
        degistir((o) => {
          // Ortak rengi kullanan ilk bölge kendi rengini ortak renk yapar; aksi hâlde
          // anahtar açılınca bölge, kullanıcının hiç seçmediği bir renge atlardı.
          const ilk = ortak && !Object.values(o.bolgeler).some((b) => b.ortak);
          return {
            ...o,
            ortakRenk: ilk ? o.bolgeler[id].renk : o.ortakRenk,
            bolgeler: { ...o.bolgeler, [id]: { ...o.bolgeler[id], ortak } },
          };
        }),
      olayBolgesiniAyarla: (olay, bolge, acik) =>
        degistir((o) => {
          const kalan = o.olaylar[olay].filter((b) => b !== bolge);
          return { ...o, olaylar: { ...o.olaylar, [olay]: acik ? [...kalan, bolge] : kalan } };
        }),
      sahneyiUygula: (id) => degistir((o) => ({ ...o, ...sahneAyarlari(id, o) })),
      isiklariGeriYukle: ({ sistemAcik, bolgeler }) =>
        degistir((o) => ({ ...o, sistemAcik, bolgeler })),
    }),
    [ayarlar, degistir]
  );

  return <Ctx value={deger}>{children}</Ctx>;
}

export function useAmbiyans(): AmbiyansContextValue {
  const ctx = use(Ctx);
  if (!ctx) throw new Error('useAmbiyans, AmbiyansProvider içinde çağrılmalı.');
  return ctx;
}
