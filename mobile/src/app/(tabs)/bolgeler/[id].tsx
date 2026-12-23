import { Pressable, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';

import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Dugme } from '@/components/ui/dugme';
import { KabinOnizleme } from '@/components/ui/kabin-onizleme';
import { Metin } from '@/components/ui/metin';
import { ToggleRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { YuzdeKaydiraci } from '@/components/ui/slider';
import {
  AYAR_NOTU,
  BOLGE_PARCALARI,
  bolgeOzeti,
  bolgeRengi,
  OLAY_IDS,
  OLAYLAR,
  yananIsiklar,
} from '@/lib/ambiyans';
import { useAmbiyans } from '@/state/ambiyans-context';
import { useTheme } from '@/theme/theme-provider';
import {
  EVENT_COLORS,
  MARKA_ETIKET,
  RADIUS,
  SPACING,
  ZONE_COLORS,
  ZONE_IDS,
  ZONE_LABELS,
  type ZoneId,
} from '@/theme/tokens';

interface HazirRenk {
  readonly deger: string;
  readonly ad: string;
}

/** Bölgelerin kendi renkleri (CLAUDE.md §4), beyaz ve üç ek renk. */
const HAZIR_RENKLER: readonly HazirRenk[] = [
  { deger: '#FFFFFF', ad: 'Beyaz' },
  { deger: ZONE_COLORS.z1, ad: 'Buz mavisi' },
  { deger: ZONE_COLORS.z2, ad: 'Lavanta' },
  { deger: ZONE_COLORS.z3, ad: 'Nane' },
  { deger: ZONE_COLORS.z4, ad: 'Amber' },
  { deger: ZONE_COLORS.z5, ad: 'İndigo' },
  { deger: ZONE_COLORS.z6, ad: 'Pembe' },
  { deger: ZONE_COLORS.z7, ad: 'Turkuaz' },
  { deger: EVENT_COLORS.door, ad: 'Kırmızı' },
  { deger: EVENT_COLORS.turn, ad: 'Sarı' },
  { deger: EVENT_COLORS.reverse, ad: 'Gri mavi' },
];

function bolgeMu(deger: unknown): deger is ZoneId {
  return typeof deger === 'string' && (ZONE_IDS as readonly string[]).includes(deger);
}

export default function BolgeDetayRotasi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ham: unknown = id;
  return bolgeMu(ham) ? <BolgeDetay id={ham} /> : <BolgeBulunamadi />;
}

function BolgeDetay({ id }: { id: ZoneId }) {
  const { ayarlar, bolgeyiAyarla, renkSec, ortakRengiKullan, olayBolgesiniAyarla } =
    useAmbiyans();

  const bolge = ayarlar.bolgeler[id];
  const renk = bolgeRengi(ayarlar, id);
  const renkAdi = HAZIR_RENKLER.find((r) => r.deger === renk)?.ad ?? 'Özel renk';
  const ortaklar = ZONE_IDS.filter((z) => ayarlar.bolgeler[z].ortak);

  return (
    <Sayfa>
      <Stack.Screen options={{ title: ZONE_LABELS[id] }} />

      {ayarlar.sistemAcik ? null : (
        <Bilgi baslik="Ambiyans ışıkları kapalı">
          Seçimlerin saklanır. Açmak için Bölgeler sekmesindeki “Ambiyans ışıkları” anahtarını kullan.
        </Bilgi>
      )}

      <Grup not={`Işık, genel parlaklıkla (%${ayarlar.parlaklik}) birlikte kısılır.`}>
        <View style={styles.kabin}>
          <KabinOnizleme isiklar={yananIsiklar(ayarlar)} vurgu={id} genislik={104} />
        </View>
        <ToggleRow
          baslik="Bu bölge yansın"
          altBaslik={`Bu bölgede ${BOLGE_PARCALARI[id]} var`}
          deger={bolge.acik}
          onDegisim={(acik) => bolgeyiAyarla(id, { acik })}
        />
        <YuzdeKaydiraci
          etiket="Parlaklık"
          deger={bolge.parlaklik}
          onDegisti={(parlaklik) => bolgeyiAyarla(id, { parlaklik })}
          kilitli={!bolge.acik}
        />
      </Grup>

      <Grup
        baslik="Renk"
        not={
          bolge.ortak
            ? `Seçtiğin renk ortak rengi kullanan bütün bölgelere uygulanır: ${bolgeOzeti(ortaklar)}.`
            : undefined
        }>
        <View style={styles.renkler}>
          <Metin>{renkAdi}</Metin>
          {/* Akıllı Ters Çevir renkleri çevirmesin: kullanıcı ışığın rengini seçiyor. */}
          <View accessibilityIgnoresInvertColors style={styles.palet}>
            {HAZIR_RENKLER.map((r) => (
              <RenkKaresi
                key={r.deger}
                secenek={r}
                secili={r.deger === renk}
                onSec={() => renkSec(id, r.deger)}
              />
            ))}
          </View>
        </View>
        <ToggleRow
          baslik="Ortak rengi kullan"
          altBaslik="Bu seçenek açık olan bölgeler aynı renkte yanar"
          deger={bolge.ortak}
          onDegisim={(ortak) => ortakRengiKullan(id, ortak)}
        />
      </Grup>

      <Grup
        baslik="Araçta bir şey olunca"
        not="Olay bitince bölge kendi rengine döner. Bütün bölgeleri birlikte ayarlamak için Olaylar sekmesine bak.">
        {OLAY_IDS.map((olay) => (
          <ToggleRow
            key={olay}
            nokta={OLAYLAR[olay].renk}
            baslik={OLAYLAR[olay].ad}
            altBaslik={OLAYLAR[olay].etki}
            deger={ayarlar.olaylar[olay].includes(id)}
            onDegisim={(acik) => olayBolgesiniAyarla(olay, id, acik)}
          />
        ))}
      </Grup>

      <Metin tur="dipnot" style={styles.not}>
        {AYAR_NOTU}
      </Metin>

      <Ayrinti baslik="Bölgenin parçaları">
        {`Bu bölgede ${BOLGE_PARCALARI[id]} var ve hepsi tek veri hattına bağlı. Parçaları ayrı ayrı ayarlamak, şeritler takılıp ölçüldükten sonra eklenecek.`}
      </Ayrinti>
    </Sayfa>
  );
}

function BolgeBulunamadi() {
  const router = useRouter();
  return (
    <Sayfa>
      <Metin tur="altBaslik" accessibilityRole="header" style={styles.ortali}>
        Böyle bir bölge yok
      </Metin>
      <Metin renk="muted" style={styles.ortali}>
        Araçta yedi ışık bölgesi var; açmaya çalıştığın bağlantı bunlardan birine gitmiyor.
      </Metin>
      <Dugme baslik="Bölgelere dön" onPress={() => router.replace('/(tabs)/bolgeler')} />
    </Sayfa>
  );
}

function RenkKaresi({
  secenek,
  secili,
  onSec,
}: {
  secenek: HazirRenk;
  secili: boolean;
  onSec: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={secenek.ad}
      accessibilityState={{ selected: secili }}
      onPress={() => {
        if (secili) return;
        void Haptics.selectionAsync();
        onSec();
      }}
      style={({ pressed }) => [
        styles.renk,
        {
          backgroundColor: secenek.deger,
          borderColor: secili ? colors.text : colors.dim,
          borderWidth: secili ? 3 : 1,
          opacity: pressed ? 0.6 : 1,
        },
      ]}>
      {/* Seçim yalnızca çerçeve rengiyle anlatılmaz; işaret her renkte okunur. */}
      {secili ? (
        <SymbolView
          name="checkmark"
          size={18}
          weight="bold"
          tintColor={MARKA_ETIKET}
          fallback={<View style={styles.isaretYedek} />}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kabin: { paddingVertical: SPACING.lg },
  renkler: { paddingVertical: SPACING.md, gap: SPACING.md },
  palet: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  renk: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  isaretYedek: { width: 12, height: 12, borderRadius: 6, backgroundColor: MARKA_ETIKET },
  not: { paddingHorizontal: SPACING.lg },
  ortali: { textAlign: 'center' },
});
