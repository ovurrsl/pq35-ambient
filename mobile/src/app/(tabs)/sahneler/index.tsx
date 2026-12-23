import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { AracDurumu } from '@/components/ui/arac-durumu';
import { Grup } from '@/components/ui/card';
import { Ikon } from '@/components/ui/ikon';
import { KabinOnizleme } from '@/components/ui/kabin-onizleme';
import { Metin } from '@/components/ui/metin';
import { EylemRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import {
  AYAR_NOTU,
  SAHNE_IDS,
  sahneIsiklari,
  sahnedenDonulebilir,
  SAHNELER,
  seciliSahne,
  type SahneId,
} from '@/lib/ambiyans';
import { useAmbiyans } from '@/state/ambiyans-context';
import { HIT_SIZE, SPACING } from '@/theme/tokens';

/**
 * Sahneler: bütün bölgeleri tek dokunuşla değiştiren hazır düzenler.
 *
 * Sahne gerçekten uygulanır: Ambiyans ekranındaki renkler ve anahtarlar da değişir.
 * Dokunuş kullanıcının kendi renklerini değiştirdiği için dönüş yolu da burada durur ve
 * uygulama kapansa da kaybolmaz.
 */
export default function SahnelerEkrani() {
  const { ayarlar, sahneyiUygula, sahnedenOnceyeDon } = useAmbiyans();
  const secili = seciliSahne(ayarlar);

  const uygula = (id: SahneId): void => {
    if (id === secili) return;
    void Haptics.selectionAsync();
    sahneyiUygula(id);
  };

  return (
    <Sayfa>
      <Metin renk="muted" style={styles.giris}>
        Sahne seçince hangi bölgelerin yanacağı, renkleri ve parlaklıkları birlikte değişir.
        İstersen sonra her bölgeyi ayrıca ayarla.
      </Metin>

      <Grup>
        {SAHNE_IDS.map((id) => (
          <SahneSatiri key={id} id={id} secili={id === secili} onSec={() => uygula(id)} />
        ))}
      </Grup>

      {sahnedenDonulebilir(ayarlar) ? (
        <Grup>
          <EylemRow
            ikon="arrow.uturn.backward"
            baslik="Sahneden önceki ayarlarıma dön"
            onPress={sahnedenOnceyeDon}
          />
        </Grup>
      ) : null}

      <AracDurumu aciklama={AYAR_NOTU} />
    </Sayfa>
  );
}

function SahneSatiri({
  id,
  secili,
  onSec,
}: {
  id: SahneId;
  secili: boolean;
  onSec: () => void;
}) {
  const sahne = SAHNELER[id];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sahne.ad}. ${sahne.aciklama}`}
      accessibilityState={{ selected: secili }}
      onPress={onSec}
      style={({ pressed }) => [styles.satir, pressed && styles.basili]}>
      <KabinOnizleme isiklar={sahneIsiklari(id)} genislik={60} />
      <View style={styles.metin}>
        <Metin tur="vurgu">{sahne.ad}</Metin>
        <Metin tur="yardimci">{sahne.aciklama}</Metin>
      </View>
      <View style={styles.isaret}>
        {secili ? <Ikon ad="checkmark" boyut={20} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  giris: { paddingHorizontal: SPACING.lg },
  satir: {
    minHeight: HIT_SIZE + 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  basili: { opacity: 0.6 },
  metin: { flex: 1, minWidth: 0, gap: 2 },
  isaret: { width: 24, alignItems: 'center' },
});
