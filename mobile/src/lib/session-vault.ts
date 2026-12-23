import {
  isAuthRefreshDiscardedError,
  isAuthRetryableFetchError,
  type AuthError,
  type Session,
} from '@supabase/supabase-js';

import {
  KEYS,
  deleteKey,
  readPlain,
  readProtected,
  writePlain,
  writeProtected,
} from './secure-keychain';
import { sessionMemory, supabase } from './supabase';

/**
 * Oturum kasası — Face ID ile Keychain arasındaki köprü.
 *
 * Kimlik zinciri (CLAUDE.md §7.1):
 *   Face ID (yerel) → Keychain'i açar (biometryCurrentSet) → refresh token → Supabase JWT
 *
 * Face ID **kimlik doğrulama değildir**. Sunucuya karşı kimlik JWT'dir; Face ID yalnızca
 * saklanan anahtarı açar.
 */

export type UnlockResult =
  | { kind: 'ok'; session: Session }
  /** Kullanıcı Face ID'yi iptal etti veya doğrulama başarısız oldu. */
  | { kind: 'iptal' }
  /**
   * Kilit açıldı ama sunucuya ulaşılamadı. Anahtar **yerinde durur**: internet yokken
   * uygulamayı açmak oturumu silmemelidir. Araç bağlantısı zaten internet istemez.
   */
  | { kind: 'baglanti-yok' }
  /**
   * Saklanan anahtar artık işe yaramıyor: sunucu reddetti ya da kayıtlı yüz seti
   * değiştiği için (`biometryCurrentSet`) iOS girdiyi geçersiz kıldı.
   */
  | { kind: 'yeniden-giris' };

const PROMPT = 'PQ35 Ambient uygulamasını aç';

/**
 * Sunucudan yanıt için beklenen en uzun süre.
 *
 * `auth-js` bağlantı hatasında yenilemeyi 30 saniyeye kadar kendi içinde tekrarlar, yani
 * internet yokken bu sürenin **tamamı** beklenir. Kısa tutulur: ışıklar ve araç bağlantısı
 * internet istemez. Yanıt sonradan gelirse bulut kendiliğinden açılır.
 */
const YANIT_SURESI_MS = 2_500;

/** Kilit açıldı ama sunucuya ulaşılamadı: yeniden denemek için bellekte tutulur. */
let bekleyenAnahtar: string | null = null;

/** Oturum bu cihazda saklanıyor mu? Yenilenen anahtar ancak o zaman yazılır. */
let saklaniyor = false;

/** Yazmalar sırayla yapılır: sil-sonra-ekle iki kez iç içe geçerse girdi kaybolur. */
let yazmaSirasi: Promise<unknown> = Promise.resolve();

function sirayaKoy<T>(is: () => Promise<T>): Promise<T> {
  const sonuc = yazmaSirasi.then(is, is);
  yazmaSirasi = sonuc.catch(() => undefined);
  return sonuc;
}

/**
 * Girişten hemen sonra çağrılır. Korumalı girdiyi ilk kez yazar.
 * Yeni girdi eklemek Face ID sormaz (bkz. secure-keychain.ts).
 *
 * Kayıtlı biyometrisi olmayan cihazda korumalı girdi **oluşturulamaz**. Bu bir giriş
 * hatası değildir: oturum bu açılış için geçerlidir, yalnızca saklanmaz. Eskiden hata
 * yukarı taşınıyor ve başarılı bir Apple girişi "tamamlanamadı" diye bitiyordu.
 *
 * @returns Oturum saklandı mı?
 */
export async function rememberSession(
  session: Session,
  email: string | undefined
): Promise<boolean> {
  if (email) await writePlain(KEYS.lastEmail, email);
  try {
    await sirayaKoy(() => writeProtected(KEYS.refreshToken, session.refresh_token));
    await writePlain(KEYS.hasSession, '1');
    saklaniyor = true;
  } catch (hata) {
    if (__DEV__) console.warn('[kasa] oturum saklanamadı:', hata);
    await deleteKey(KEYS.hasSession);
    saklaniyor = false;
  }
  return saklaniyor;
}

/**
 * Supabase anahtarı arka planda yenilediğinde çağrılır.
 *
 * Yenileme refresh token'ı **döndürür**: eskisi sunucuda geçersiz olur. Yeni değer
 * saklanmazsa bir sonraki açılışta Keychain'den ölü bir anahtar okunur ve kullanıcı
 * sebepsiz yere yeniden giriş yapmak zorunda kalır.
 */
export async function yenilenenAnahtariSakla(session: Session): Promise<void> {
  if (!saklaniyor) return;
  try {
    await sirayaKoy(() => writeProtected(KEYS.refreshToken, session.refresh_token));
  } catch (hata) {
    if (__DEV__) console.warn('[kasa] yenilenen anahtar saklanamadı:', hata);
  }
}

/**
 * Açılışta hangi ekranın gösterileceğine karar verir: kilit mi, giriş mi.
 * Korumalı girdiye dokunmaz, bu yüzden Face ID sormaz.
 */
export async function hasStoredSession(): Promise<boolean> {
  return (await readPlain(KEYS.hasSession)) === '1';
}

/** Açılışta çağrılır. Face ID sorar, oturumu kurar. */
export async function unlock(): Promise<UnlockResult> {
  let stored: string | null;
  try {
    stored = await readProtected(KEYS.refreshToken, PROMPT);
  } catch {
    // Face ID iptal edildi, başarısız oldu veya bu uygulama için kapalı.
    return { kind: 'iptal' };
  }

  if (!stored) {
    // İşaret var, girdi yok: yüz/parmak kaydı değişince iOS girdiyi geçersiz kılar.
    // İşaret de silinir; yoksa her açılışta açılamayan bir kilit ekranı gösterilirdi.
    await forget();
    return { kind: 'yeniden-giris' };
  }

  return yenile(stored);
}

/** Kilit açıkken bağlantıyı yeniden dener. Face ID sormaz, çünkü anahtar zaten açıldı. */
export async function yenidenDene(): Promise<UnlockResult> {
  return bekleyenAnahtar === null ? { kind: 'iptal' } : yenile(bekleyenAnahtar);
}

async function yenile(anahtar: string): Promise<UnlockResult> {
  bekleyenAnahtar = anahtar;
  // Yanıt süre aşımından sonra da gelebilir; o durumda yeni anahtarı
  // `yenilenenAnahtariSakla` yazar (AuthProvider, TOKEN_REFRESHED).
  saklaniyor = true;

  const yanit = await Promise.race([
    oturumIste(anahtar).catch(() => null),
    new Promise<null>((bitir) => setTimeout(() => bitir(null), YANIT_SURESI_MS)),
  ]);

  if (yanit === null) return { kind: 'baglanti-yok' };

  const { data, error } = yanit;
  if (data.session) {
    bekleyenAnahtar = null;
    await yenilenenAnahtariSakla(data.session);
    return { kind: 'ok', session: data.session };
  }
  if (error && gecici(error)) return { kind: 'baglanti-yok' };

  if (__DEV__) console.warn('[kasa] anahtar reddedildi:', error?.message);
  await forget();
  return { kind: 'yeniden-giris' };
}

/** Anahtarla yeni oturum ister. `auth-js`'in iki iç davranışını hesaba katar. */
async function oturumIste(anahtar: string) {
  // Aynı anahtarla alınan son hata 60 saniye saklanır ve istek atılmadan geri verilir:
  // internet geldiği hâlde "Yeniden dene" boşa çıkardı. Bellek boşken yerel çıkış yalnızca
  // o kaydı siler, sunucuya gitmez.
  sessionMemory.clear();
  await supabase.auth.signOut({ scope: 'local' });

  const iste = () => supabase.auth.refreshSession({ refresh_token: anahtar });
  const ilk = await iste();
  // Uygulama öne gelirken kendiliğinden başlayan bir yenilemeye denk gelindiyse, kilit
  // belleği sildiği için onun sonucu atılır. Bu bir bağlantı hatası değildir.
  return ilk.error && isAuthRefreshDiscardedError(ilk.error) ? iste() : ilk;
}

/**
 * Hata anahtardan mı kaynaklanıyor, yoksa bağlantıdan mı?
 *
 * Ayrım önemli: eskiden **her** hatada kayıtlı oturum siliniyordu, yani uygulamayı
 * tünelde ya da uçak modunda açmak kullanıcıyı çıkışa atıyordu.
 */
function gecici(hata: AuthError): boolean {
  if (isAuthRetryableFetchError(hata) || isAuthRefreshDiscardedError(hata)) return true;
  const durum = hata.status ?? 0;
  return durum === 0 || durum === 429 || durum >= 500;
}

/**
 * Uygulama kilitlenince çağrılır.
 * Belleği siler; Keychain girdisi yerinde kalır, bir sonraki açılışta Face ID ile açılır.
 */
export function lock(): void {
  bekleyenAnahtar = null;
  sessionMemory.clear();
}

/**
 * Oturumu sunucuda da kapatır. Yanıt beklenmez: internet yoksa çıkış yine olur.
 *
 * `auth.signOut` bilerek kullanılmıyor. O, yanıt gelince **o anda** bellekte olan oturumu
 * siler; yavaş bağlantıda bu, çıkıştan sonra yeniden açılan oturum oluyordu.
 *
 * `local`: varsayılan `global` hesabın bütün cihazlardaki oturumunu kapatır, yani telefondan
 * çıkmak iPad'i de düşürürdü.
 */
export function sunucudaKapat(session: Session): void {
  void supabase.auth.admin.signOut(session.access_token, 'local').catch(() => undefined);
}

/** Çıkış. Korumalı girdi silinir; bir daha Face ID ile açılacak bir şey kalmaz. */
export async function forget(): Promise<void> {
  saklaniyor = false;
  lock();
  await sirayaKoy(() => deleteKey(KEYS.refreshToken));
  await deleteKey(KEYS.hasSession);
}

/** Kilit ekranındaki ipucu: `o···@···.com`. Tam adres ekrana hiç yazılmaz. */
export async function maskeliEposta(): Promise<string | null> {
  const eposta = await readPlain(KEYS.lastEmail);
  return eposta ? epostayiMaskele(eposta) : null;
}

/** Ekranda tam adres yerine: `o···@···.com`. */
export function epostayiMaskele(email: string): string {
  const [user = '', domain = ''] = email.split('@');
  const tld = domain.includes('.') ? domain.slice(domain.lastIndexOf('.')) : '';
  return `${user.slice(0, 1)}···@···${tld}`;
}
