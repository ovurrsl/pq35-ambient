import type { AuthDurum } from '@/state/auth-context';

/**
 * Hangi durumda hangi ekran açılabilir? Tek tablo, yan etkisiz.
 *
 * Eskiden bu karar `AuthGate`in içinde dallara dağılmıştı ve üç çıkmaz üretiyordu:
 * eşleştirme ekranı uygulama açıkken hiç açılmıyordu, Ayarlar'daki "Apple ile giriş yap"
 * Bölgeler'e atıyordu, kilit ekranından çıkış yapınca kullanıcı kilitte kalıyordu.
 */

const SEKMELER = ['/bolgeler', '/olaylar', '/arac', '/sahneler', '/ayarlar'] as const;
export type SekmeYolu = (typeof SEKMELER)[number];

const GIRIS_AKISI = ['/giris', '/dogrulama', '/kurulum'] as const;

function altinda(yol: string, kokler: readonly string[]): boolean {
  return kokler.some((kok) => yol === kok || yol.startsWith(`${kok}/`));
}

/** Yolun ait olduğu sekme; sekme dışındaysa `null`. */
export function sekmeKoku(yol: string): SekmeYolu | null {
  return SEKMELER.find((kok) => altinda(yol, [kok])) ?? null;
}

export type Hedef = 'kilit' | 'giris' | 'sekmeler';

/** Geçerli yol bu durumda açılamıyorsa gidilecek yer; açılabiliyorsa `null`. */
export function yonlendir(durum: AuthDurum['ad'], yol: string): Hedef | null {
  switch (durum) {
    case 'baslatiliyor':
      return null;
    case 'kilitli':
    case 'cevrimdisi-kilitli':
      return altinda(yol, ['/kilit']) ? null : 'kilit';
    case 'cikis':
      return altinda(yol, GIRIS_AKISI) ? null : 'giris';
    case 'acik':
      return altinda(yol, [...SEKMELER, '/onay', '/eslestirme']) ? null : 'sekmeler';
    case 'cevrimdisi':
      return altinda(yol, [...SEKMELER, '/onay', '/eslestirme', ...GIRIS_AKISI])
        ? null
        : 'sekmeler';
  }
}
