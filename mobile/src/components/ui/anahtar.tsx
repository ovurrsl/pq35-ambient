import { Switch } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

/**
 * Tek anahtar bileşeni — uygulamadaki her `Switch` bundan geçer.
 *
 * `thumbColor` ve `ios_backgroundColor` bilerek verilmiyor: topuzu ve KAPALI rayı
 * `UISwitch` kendi çizer ve Kontrastı Artır'a kendisi uyar. Eskiden ikisi de elle
 * boyanıyordu ve kapalı durumun kontrastı 1.12:1'e düşüyordu.
 */
export function Anahtar({
  deger,
  onDegisim,
  kilitli = false,
  erisimEtiketi,
  erisimIpucu,
  /**
   * AÇIK track'in rengi. Varsayılan `colors.ok` — "bu açık" demek. Yalnızca renk bir
   * **anlam** taşıdığında değiştir: olay anahtarlarında olayın kendi rengi (kapı kırmızısı,
   * sinyal sarısı) o olayın kimliğidir ve listede satırı tanıtır.
   */
  acikRengi,
}: {
  deger: boolean;
  onDegisim: (yeni: boolean) => void;
  kilitli?: boolean;
  /** Zorunlu: adı olmayan bir anahtarı ekran okuyucu yalnızca "açık" diye okur. */
  erisimEtiketi: string;
  erisimIpucu?: string;
  acikRengi?: string;
}) {
  const { colors } = useTheme();
  return (
    <Switch
      accessibilityRole="switch"
      accessibilityLabel={erisimEtiketi}
      accessibilityHint={erisimIpucu}
      accessibilityState={{ checked: deger, disabled: kilitli }}
      value={deger}
      onValueChange={onDegisim}
      disabled={kilitli}
      trackColor={{ true: acikRengi ?? colors.ok, false: undefined }}
    />
  );
}
