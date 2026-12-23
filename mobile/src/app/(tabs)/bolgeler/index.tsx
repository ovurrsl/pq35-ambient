import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Anahtar } from '@/components/ui/anahtar';
import { AracDurumu } from '@/components/ui/arac-durumu';
import { Ayrinti } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Ikon } from '@/components/ui/ikon';
import { KabinOnizleme } from '@/components/ui/kabin-onizleme';
import { Metin } from '@/components/ui/metin';
import { ToggleRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { YuzdeKaydiraci } from '@/components/ui/slider';
import { useCokDar } from '@/hooks/use-yazi-sigdirma';
import { AYAR_NOTU, BOLGE_PARCALARI, bolgeRengi, yananIsiklar } from '@/lib/ambiyans';
import { useAmbiyans } from '@/state/ambiyans-context';
import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, SPACING, ZONE_IDS, ZONE_LABELS, type ZoneId } from '@/theme/tokens';

/** Ön ve arka: arka hatlar kapıdan değil eşik triminden gelir (CLAUDE.md §4). */
const ON_BOLGELER = ZONE_IDS.slice(0, 4);
const ARKA_BOLGELER = ZONE_IDS.slice(4);

/**
 * Ambiyans — ana ekran.
 *
 * Renk ve parlaklık uygulamadan seçilir (Yol A, CLAUDE.md §1); araçtan okunan bir renk
 * yoktur. Seçimler `useAmbiyans()` içinde tutulur, böylece bölge detayı, olaylar ve
 * sahneler aynı ayarı gösterir.
 */
export default function BolgelerEkrani() {
  const { ayarlar, sistemiAyarla, genelParlakligiAyarla } = useAmbiyans();

  return (
    <Sayfa>
      <Grup>
        <View style={styles.kabin}>
          <KabinOnizleme isiklar={yananIsiklar(ayarlar)} />
        </View>
        <ToggleRow
          baslik="Ambiyans ışıkları"
          altBaslik={ayarlar.sistemAcik ? 'Açık' : 'Kapalı, hiçbir bölge yanmaz'}
          deger={ayarlar.sistemAcik}
          onDegisim={sistemiAyarla}
        />
        <YuzdeKaydiraci
          etiket="Genel parlaklık"
          deger={ayarlar.parlaklik}
          onDegisti={genelParlakligiAyarla}
          kilitli={!ayarlar.sistemAcik}
        />
      </Grup>

      <AracDurumu aciklama={AYAR_NOTU} />

      <Grup baslik="Ön">
        {ON_BOLGELER.map((id) => (
          <BolgeSatiri key={id} id={id} />
        ))}
      </Grup>

      <Grup baslik="Arka" not="Renk ve parlaklık için bölgeye dokun.">
        {ARKA_BOLGELER.map((id) => (
          <BolgeSatiri key={id} id={id} />
        ))}
      </Grup>

      <Ayrinti baslik="Işıklar nasıl çalışır?">
        Renk ve parlaklık bu uygulamadan seçilir, araçtan okunmaz. Araç hattı yalnızca
        dinlenir ve araca hiçbir şey yazılmaz. Kapı ya da sinyal gibi bir olay olduğunda
        seçtiğin bölgeler tepki verir, sonra kendi rengine döner. Şerit uzunluğu
        ve sigorta montajda ölçülecek.
      </Ayrinti>
    </Sayfa>
  );
}

/**
 * Bölge satırı: dokununca detay açılır, sağdaki anahtar bölgeyi açıp kapatır.
 *
 * Yazı çok büyükse anahtar alt satıra, yine sağ kenara iner; bölgenin adı bölünmez.
 */
function BolgeSatiri({ id }: { id: ZoneId }) {
  const { ayarlar, bolgeyiAyarla } = useAmbiyans();
  const { colors } = useTheme();
  const router = useRouter();
  const dikey = useCokDar();

  const ad = ZONE_LABELS[id];
  const bolge = ayarlar.bolgeler[id];
  const durum = bolge.acik ? `%${bolge.parlaklik}` : 'Kapalı';
  const parcalar = BOLGE_PARCALARI[id];

  return (
    <View style={[styles.satir, dikey && styles.dikey]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${ad}. ${bolge.acik ? `Parlaklık yüzde ${bolge.parlaklik}` : 'Kapalı'}`}
        accessibilityHint="Renk ve parlaklık ayarını açar"
        onPress={() => router.push({ pathname: '/bolgeler/[id]', params: { id } })}
        style={({ pressed }) => [styles.git, !dikey && styles.gitYatay, pressed && styles.basili]}>
        <View
          accessibilityIgnoresInvertColors
          style={[
            styles.renk,
            { backgroundColor: bolgeRengi(ayarlar, id), borderColor: colors.dim },
          ]}
        />
        <View style={styles.metin}>
          <Metin>{ad}</Metin>
          <Metin tur="yardimci">{`${durum}, ${parcalar}`}</Metin>
        </View>
        <Ikon ad="chevron.right" boyut={14} renk="dim" />
      </Pressable>
      <Anahtar
        erisimEtiketi={`${ad} ışığı`}
        deger={bolge.acik}
        kilitli={!ayarlar.sistemAcik}
        onDegisim={(acik) => bolgeyiAyarla(id, { acik })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  kabin: { paddingVertical: SPACING.lg },
  satir: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  dikey: { flexDirection: 'column', alignItems: 'flex-end', paddingBottom: SPACING.md },
  gitYatay: { flex: 1 },
  git: {
    alignSelf: 'stretch',
    minHeight: HIT_SIZE + 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  basili: { opacity: 0.6 },
  renk: { width: 24, height: 24, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  metin: { flex: 1, minWidth: 0, gap: 2 },
});
