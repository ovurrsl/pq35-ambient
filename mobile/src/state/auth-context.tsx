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
import { AppState, type AppStateStatus } from 'react-native';
import type { Session } from '@supabase/supabase-js';

import { kilitYetenegi } from '@/lib/biyometri';
import { yapilandirildi } from '@/lib/env';
import {
  forget,
  hasStoredSession,
  lock,
  maskeliEposta,
  rememberSession,
  sunucudaKapat,
  unlock,
  yenidenDene,
  yenilenenAnahtariSakla,
  type UnlockResult,
} from '@/lib/session-vault';
import { supabase } from '@/lib/supabase';
import {
  cevrimdisiTercihi,
  cevrimdisiTercihiYaz,
  kilidiDogrula,
  kilitTercihi,
  kilitTercihiYaz,
  type KilitSonucu,
} from '@/lib/uygulama-kilidi';

/** Kullanıcı neden giriş ekranında? Bilinen bir sebep varsa ekran onu söyler. */
export type CikisNedeni =
  /** Saklanan anahtar geçersiz: sunucu reddetti ya da yüz/parmak kaydı değişti. */
  | 'anahtar-gecersiz'
  /** Bu cihazda oturum saklanamıyor (kayıtlı biyometri yok) ve uygulama kilitlendi. */
  | 'saklanamadi';

/**
 * Uygulamanın kimlik durumu.
 *
 * `kilitli` ile `cikis` arasındaki fark önemlidir:
 *   kilitli → Keychain'de korumalı bir oturum var, Face ID ile açılabilir
 *   cikis   → hiç oturum yok; Apple ile giriş ya da hesapsız devam
 */
export type AuthDurum =
  | { ad: 'baslatiliyor' }
  | { ad: 'kilitli'; eposta: string | null }
  | { ad: 'cikis'; neden: CikisNedeni | null }
  /**
   * Uygulama açık, bulut yok.
   *
   * Gerekçesi mimari: telefon ↔ araç bağlantısı BLE bonding'e dayanır ve araç
   * yakındayken internet gerekmez (CLAUDE.md §7.1). Supabase yalnızca konum
   * geçmişi, sürüş kaydı senkronu ve uzaktan erişim içindir.
   *
   *   hesap: 'yok'       → hesapsız kullanım
   *   hesap: 'beklemede' → hesap var, kilit açıldı ama sunucuya ulaşılamadı
   */
  | { ad: 'cevrimdisi'; hesap: 'yok' | 'beklemede' }
  /** Hesapsız ama kilitli: yerel uygulama kilidi açık, cihaz sahibi doğrulanmalı. */
  | { ad: 'cevrimdisi-kilitli' }
  | { ad: 'acik'; session: Session; saklandi: boolean };

interface AuthContextValue {
  durum: AuthDurum;
  /** Hesaplı kilidi açar: Face ID → saklanan anahtar → oturum. */
  kilidiAc: () => Promise<UnlockResult>;
  /** Hesapsız kilidi açar: Face ID ya da cihaz parolası. */
  cevrimdisiKilidiAc: () => Promise<KilitSonucu>;
  /** Sunucuya ulaşılamadıysa yeniden dener. Face ID sormaz. */
  bulutuYenidenDene: () => Promise<UnlockResult>;
  /** Girişten sonra çağrılır; oturumu korumalı girdiye yazar. */
  girisTamamlandi: (session: Session) => Promise<void>;
  /** Hesapsız devam. Sunucuya hiç gidilmez; yalnızca tercih işareti saklanır. */
  cevrimdisiDevamEt: () => Promise<void>;
  /** Yalnızca **bu cihazdaki** oturumu kapatır. */
  cikisYap: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Arka plana alınınca kilitlenmeden önce tanınan süre.
 * Kısa tutulur: uygulama kilidi tek kapı olduğu için (CLAUDE.md §7.1) burası uzun olamaz.
 * Amaç yalnızca bir mesaja bakıp dönmek gibi kısa geçişlerde kullanıcıyı gereksiz yere
 * tekrar kilitlememek. Uygulama ekrandayken açılan sistem pencereleri (Face ID, Apple ile
 * giriş, izin soruları) hiç sayılmaz.
 */
const LOCK_GRACE_MS = 15_000;

/**
 * Hesapla girilmişken kilit hep etkindir. Oturum kullanıcının Ayarlar'dan istemesi dışında
 * bir sebeple düşerse bu koruma yerel kilide devredilir; aksi hâlde kilitli bir uygulama
 * "Apple ile yeniden gir" → "Hesapsız devam et" ile hiçbir şey sorulmadan açılıyordu.
 * Kullanıcı kilidi sonra Güvenlik ekranından kapatabilir.
 */
async function kilidiDevret(): Promise<void> {
  try {
    await kilitTercihiYaz(true);
  } catch (hata) {
    // Çıkışı engellemez: oturumu silmek, kilit tercihini yazmaktan daha önemli.
    if (__DEV__) console.warn('[auth] kilit tercihi yazılamadı:', hata);
  }
}

/** Hesapsız kullanımda açılacak durum: kilit tercihi açıksa önce doğrulama istenir. */
async function hesapsizDurum(): Promise<AuthDurum> {
  return (await kilitTercihi())
    ? { ad: 'cevrimdisi-kilitli' }
    : { ad: 'cevrimdisi', hesap: 'yok' };
}

async function ilkDurum(): Promise<AuthDurum> {
  try {
    // Korumalı girdi var mı? Bunu öğrenmek Face ID sormaz. Sunucu ayarları eksikse
    // Keychain'e hiç bakılmaz: arkasından "sunucuya ulaşılamadı" demek için Face ID
    // sormak kötü bir sıralama olurdu.
    if (yapilandirildi && (await hasStoredSession())) {
      return { ad: 'kilitli', eposta: await maskeliEposta() };
    }
    // Kullanıcı daha önce "hesapsız devam" dediyse giriş ekranı tekrar gösterilmez.
    if (await cevrimdisiTercihi()) return await hesapsizDurum();
  } catch (hata) {
    // Keychain okunamadı. Uygulama açılış ekranında sonsuza kadar beklememeli.
    if (__DEV__) console.warn('[auth] açılış durumu okunamadı:', hata);
  }
  return { ad: 'cikis', neden: null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [durum, setDurum] = useState<AuthDurum>({ ad: 'baslatiliyor' });
  const arkaPlanZamani = useRef<number | null>(null);

  // Olay dinleyicileri bir kez kurulur; güncel durumu buradan okurlar.
  const guncelDurum = useRef<AuthDurum>(durum);
  useEffect(() => {
    guncelDurum.current = durum;
  }, [durum]);

  useEffect(() => {
    let etkin = true;
    void ilkDurum().then((d) => {
      if (etkin) setDurum(d);
    });
    return () => {
      etkin = false;
    };
  }, []);

  /**
   * Arka plandan dönüşte kilitleme. Bu davranış KAPATILAMAZ.
   * Face ID yalnızca açılışta sorulduğu için, açık kalan bir uygulama kapısız demektir.
   *
   * Giriş akışı (`cikis`) bilerek dışarıda: doğrulama kodunu almak için başka bir
   * uygulamaya geçmek 15 saniyeden uzun sürer. Eskiden dönüşte bellek temizleniyor ve
   * doğru kod "tamamlanamadı" ile sonuçlanıyordu; orada kilitlenecek bir şey yok.
   */
  useEffect(() => {
    const kilitle = async (): Promise<void> => {
      const d = guncelDurum.current;
      if (d.ad === 'acik' || (d.ad === 'cevrimdisi' && d.hesap === 'beklemede')) {
        lock();
        setDurum(
          d.ad === 'acik' && !d.saklandi
            ? { ad: 'cikis', neden: 'saklanamadi' }
            : { ad: 'kilitli', eposta: null }
        );
        const eposta = await maskeliEposta();
        setDurum((o) => (o.ad === 'kilitli' ? { ad: 'kilitli', eposta } : o));
      } else if (d.ad === 'cevrimdisi' && (await kilitTercihi())) {
        // Tercih her seferinde okunur: ayarlar ekranında değiştirilmiş olabilir.
        setDurum((o) => (o.ad === 'cevrimdisi' ? { ad: 'cevrimdisi-kilitli' } : o));
      }
    };

    const abone = AppState.addEventListener('change', (yeni: AppStateStatus) => {
      // `inactive` sayılmaz: Face ID ya da Apple sayfası açıkken uygulama hâlâ ekrandadır.
      if (yeni === 'background') {
        arkaPlanZamani.current ??= Date.now();
        return;
      }
      if (yeni !== 'active') return;
      const baslangic = arkaPlanZamani.current;
      arkaPlanZamani.current = null;
      if (baslangic !== null && Date.now() - baslangic > LOCK_GRACE_MS) void kilitle();
    });
    return () => abone.remove();
  }, []);

  /**
   * Supabase oturumu arka planda yeniler. Yeni anahtar Keychain'e yazılır, yoksa bir
   * sonraki açılış ölü bir anahtarla başlar.
   *
   * Geri çağrının içinden Supabase metodu ÇAĞRILMAZ: `auth-js` olay sırasında kendi
   * kilidini tutar ve iç içe bir çağrı sonsuza kadar bekler.
   */
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((olay, session) => {
      const d = guncelDurum.current;
      if (olay === 'TOKEN_REFRESHED' && session) {
        void yenilenenAnahtariSakla(session);
        if (d.ad === 'acik') {
          setDurum({ ...d, session });
        } else if (d.ad === 'cevrimdisi' && d.hesap === 'beklemede') {
          // Yanıt süre aşımından sonra geldi: bulut kendiliğinden açılır.
          setDurum({ ad: 'acik', session, saklandi: true });
        }
      } else if (olay === 'SIGNED_OUT' && d.ad === 'acik') {
        void forget();
        void kilidiDevret().then(() =>
          setDurum({ ad: 'cikis', neden: 'anahtar-gecersiz' })
        );
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const sonucuIsle = useCallback(async (sonuc: UnlockResult): Promise<UnlockResult> => {
    if (sonuc.kind === 'ok') {
      setDurum({ ad: 'acik', session: sonuc.session, saklandi: true });
    } else if (sonuc.kind === 'baglanti-yok') {
      setDurum({ ad: 'cevrimdisi', hesap: 'beklemede' });
    } else if (sonuc.kind === 'yeniden-giris') {
      await kilidiDevret();
      setDurum({ ad: 'cikis', neden: 'anahtar-gecersiz' });
    }
    return sonuc;
  }, []);

  const kilidiAc = useCallback(async () => sonucuIsle(await unlock()), [sonucuIsle]);

  const bulutuYenidenDene = useCallback(
    async () => sonucuIsle(await yenidenDene()),
    [sonucuIsle]
  );

  const cevrimdisiKilidiAc = useCallback(async (): Promise<KilitSonucu> => {
    const sonuc = await kilidiDogrula(await kilitYetenegi());
    // Cihazın parolası bile kalmadıysa kullanıcıyı dışarıda bırakmak yerine içeri
    // alırız: bu kilit bir sırrı korumuyor ve açacak başka bir yol yok.
    if (sonuc.kind !== 'iptal') {
      // Doğrulama sürerken Apple girişi tamamlanmış olabilir; açılan oturum ezilmez.
      setDurum((o) =>
        o.ad === 'cevrimdisi-kilitli' ? { ad: 'cevrimdisi', hesap: 'yok' } : o
      );
    }
    return sonuc;
  }, []);

  const girisTamamlandi = useCallback(async (session: Session) => {
    const saklandi = await rememberSession(session, session.user.email ?? undefined);
    if (!saklandi) await kilidiDevret();
    setDurum({ ad: 'acik', session, saklandi });
  }, []);

  /**
   * Kilit tercihi burada da sorulur. Eskiden sorulmuyordu ve kilit iki dokunuşla
   * atlanabiliyordu: kilit ekranı → "Giriş ekranına dön" → "Hesap açmadan devam et".
   */
  const cevrimdisiDevamEt = useCallback(async () => {
    await cevrimdisiTercihiYaz(true);
    setDurum(await hesapsizDurum());
  }, []);

  const cikisYap = useCallback(async () => {
    const onceki = guncelDurum.current;
    // Önce işaret: bu sırada gelen bir olay bunu "oturum düştü" diye yorumlamasın.
    guncelDurum.current = { ad: 'cikis', neden: null };
    if (onceki.ad === 'kilitli') await kilidiDevret();
    if (onceki.ad === 'acik') sunucudaKapat(onceki.session);
    await forget();
    await cevrimdisiTercihiYaz(false);
    setDurum({ ad: 'cikis', neden: null });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      durum,
      kilidiAc,
      cevrimdisiKilidiAc,
      bulutuYenidenDene,
      girisTamamlandi,
      cevrimdisiDevamEt,
      cikisYap,
    }),
    [
      durum,
      kilidiAc,
      cevrimdisiKilidiAc,
      bulutuYenidenDene,
      girisTamamlandi,
      cevrimdisiDevamEt,
      cikisYap,
    ]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext);
  if (!ctx) {
    throw new Error('useAuth, AuthProvider içinde çağrılmalı.');
  }
  return ctx;
}
