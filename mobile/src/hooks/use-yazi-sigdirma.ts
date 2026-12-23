import { useWindowDimensions } from 'react-native';

import { ICERIK_GENISLIGI } from '@/theme/tokens';

/**
 * Yazı boyutuna göre düşünülmüş ekran genişliği: yazı iki kat büyürse ekran yarı yarıya
 * daralmış sayılır. Tek başına yazı ölçeğine bakmak yetmez; aynı yazı iPad'de rahat sığar,
 * küçük bir iPhone'da sığmaz.
 */
function useYaziGenisligi(): number {
  const { width, fontScale } = useWindowDimensions();
  return Math.min(width, ICERIK_GENISLIGI) / fontScale;
}

/** Yan yana duran kısa yazılar (etiket ve değer, segment, kutu) alt alta inmeli mi? */
export function useAltAlta(): boolean {
  return useYaziGenisligi() < 290;
}

/** Bir satırdaki yazı ile anahtar bile yan yana sığmıyor mu? */
export function useCokDar(): boolean {
  return useYaziGenisligi() < 160;
}
