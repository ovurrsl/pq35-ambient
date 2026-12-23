import * as LocalAuthentication from 'expo-local-authentication';

import { canStoreProtected } from './secure-keychain';

/**
 * Cihazın kilit yeteneği.
 *
 * NEDEN BU DOSYA VAR:
 * `expo-secure-store`, `requireAuthentication: true` verildiğinde girdiyi
 * `.biometryCurrentSet` ile korur — bu **yalnızca biyometri** demektir, parolaya
 * düşmez. Yani biyometrisi olmayan (veya kapatılmış) bir cihazda korumalı girdi
 * hiç oluşturulamaz; `canUseBiometricAuthentication()` false döner.
 *
 * Bunu sessizce geçmek yanlış olurdu: kullanıcı "oturum açık kalsın" beklerken
 * her açılışta baştan giriş yapmak zorunda kalır ve nedenini bilmez. Arayüz bu
 * durumu açıkça söyler.
 */

export type KilitTuru = 'face-id' | 'touch-id' | 'iris' | 'parola' | 'yok';

export interface KilitYetenegi {
  tur: KilitTuru;
  /** Kullanıcıya gösterilecek ad — cihazda ne varsa o yazar. */
  ad: string;
  /**
   * Korumalı Keychain girdisi oluşturulabilir mi?
   * `false` ise oturum saklanamaz; her açılışta Apple ile giriş + TOTP gerekir.
   */
  saklanabilir: boolean;
  /**
   * Cihazda Face ID var ama kullanıcı **bu uygulama için** kapatmış.
   * O zaman parola sorulur ve arayüz izni nereden açacağını söyler.
   */
  izinKapali: boolean;
}

const ADLAR: Readonly<Record<KilitTuru, string>> = {
  'face-id': 'Face ID',
  'touch-id': 'Touch ID',
  iris: 'İris',
  parola: 'Cihaz parolası',
  yok: 'Kilit yok',
};

/**
 * Kilidin **SF Symbol** adı. `expo-symbols` gerçek sembol adı ister; uydurma bir ad
 * sessizce hiç çizilmez. Doğru adlar: `faceid` · `touchid` · `opticid` (iris için
 * `irisid` DEĞİL) · parola ve yoksa `lock.shield`.
 */
export function kilitSembolu(
  tur: KilitTuru
): 'faceid' | 'touchid' | 'opticid' | 'lock.shield' {
  switch (tur) {
    case 'face-id':
      return 'faceid';
    case 'touch-id':
      return 'touchid';
    case 'iris':
      return 'opticid';
    default:
      return 'lock.shield';
  }
}

/**
 * "X cihazda yereldir" cümlesinin öznesi.
 *
 * NEDEN AYRI BİR FONKSİYON: `ad`'ı doğrudan cümleye gömmek `yok` durumunda
 * "Kilit yok cihazda yereldir" gibi bozuk Türkçe üretiyor. Özne `tur`'dan türetiliyor.
 */
export function kilitOznesi(yetenek: KilitYetenegi): string {
  return yetenek.tur === 'yok' ? 'Cihaz kilidi' : yetenek.ad;
}

/**
 * Cihazda hangi kilit var? iPad'lerin çoğunda Touch ID, bazılarında Face ID bulunur;
 * hiçbiri yoksa yalnızca parola kalır.
 *
 * NEDEN `getEnrolledLevelAsync`: karar eskiden `hasHardwareAsync()` ile veriliyordu ve
 * o fonksiyon iOS'ta Face ID izni kapalıyken de `false` döner (`biometryNotAvailable`).
 * Sonuç bir **kilit atlamasıydı**: Ayarlar'dan Face ID izni kapatılınca uygulama "bu
 * cihazda kilit yok" sanıp sormadan açılıyordu. Seviye sorgusu parolayı ayrıca gördüğü
 * için artık yalnızca **parolası da olmayan** bir cihaz `yok` sayılıyor.
 */
export async function kilitYetenegi(): Promise<KilitYetenegi> {
  const [seviye, donanim, turler, saklanabilir] = await Promise.all([
    LocalAuthentication.getEnrolledLevelAsync(),
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.supportedAuthenticationTypesAsync(),
    canStoreProtected(),
  ]);

  if (seviye === LocalAuthentication.SecurityLevel.NONE) {
    return { tur: 'yok', ad: ADLAR.yok, saklanabilir: false, izinKapali: false };
  }

  const yuz = turler.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);

  if (seviye === LocalAuthentication.SecurityLevel.SECRET) {
    return { tur: 'parola', ad: ADLAR.parola, saklanabilir: false, izinKapali: yuz && !donanim };
  }

  const tur: KilitTuru = yuz
    ? 'face-id'
    : turler.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
      ? 'touch-id'
      : turler.includes(LocalAuthentication.AuthenticationType.IRIS)
        ? 'iris'
        : 'parola';

  return { tur, ad: ADLAR[tur], saklanabilir, izinKapali: false };
}
