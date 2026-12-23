import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AracDurumu } from '@/components/ui/arac-durumu';
import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Ikon } from '@/components/ui/ikon';
import { Metin } from '@/components/ui/metin';
import { ToggleRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { bolgeOzeti, OLAY_IDS, OLAYLAR, type OlayId } from '@/lib/ambiyans';
import { useAmbiyans } from '@/state/ambiyans-context';
import { HIT_SIZE, SPACING, ZONE_COLORS, ZONE_IDS, ZONE_LABELS } from '@/theme/tokens';

/**
 * Olaylar: araçta bir şey olunca hangi bölgeler tepki versin?
 *
 * Eskiden her olayın altında yedi küçük "Z1 … Z7" kutusu vardı; hangisinin hangi bölge
 * olduğu ezberden biliniyordu ve kutular 44 pt'nin altındaydı. Şimdi satır, seçili
 * bölgeleri adıyla yazar; dokununca adlı anahtarlar açılır.
 */
export default function OlaylarEkrani() {
  const [acik, setAcik] = useState<OlayId | null>(null);

  return (
    <Sayfa>
      <Metin renk="muted" style={styles.giris}>
        Araçta bir şey olduğunda seçtiğin bölgeler tepki verir. Bölgeleri seçmek için olaya dokun.
      </Metin>

      {OLAY_IDS.map((id) => (
        <OlayGrubu
          key={id}
          id={id}
          acik={acik === id}
          onDokun={() => setAcik((o) => (o === id ? null : id))}
        />
      ))}

      <Bilgi baslik="İki olay aynı anda olursa">
        Sırada önde olan kazanır: geri vites, kapı, sinyal, yüksek devir.
      </Bilgi>

      <AracDurumu aciklama="Seçimlerin bu cihazda saklanır. Olaylar henüz çalışmıyor; araç sinyalleri çözülüp ışıklara gönderme eklenince başlayacak." />

      <Ayrinti>
        Olaylar aracın konfor hattından yalnızca dinlenir. Kapı, sinyal, geri vites, far ve kilit
        mesajlarının adresi henüz bilinmiyor; araçtan kayıt alınıp çözülecek. Hız (0x351) ve
        devir (0x353) adresleri topluluk kaynaklıdır, araçta doğrulanacak. Bir mesaj 2 saniye
        gelmezse ışıklar kendi rengine döner.
      </Ayrinti>
    </Sayfa>
  );
}

function OlayGrubu({
  id,
  acik,
  onDokun,
}: {
  id: OlayId;
  acik: boolean;
  onDokun: () => void;
}) {
  const { ayarlar, olayBolgesiniAyarla } = useAmbiyans();
  const olay = OLAYLAR[id];
  const secili = ayarlar.olaylar[id];
  const ozet = bolgeOzeti(secili);

  return (
    <Grup>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${olay.ad}. ${olay.etki} ${ozet}`}
        accessibilityHint={acik ? 'Bölge seçimini kapatır' : 'Bölge seçimini açar'}
        accessibilityValue={{ text: acik ? 'Genişletildi' : 'Daraltıldı' }}
        onPress={onDokun}
        style={({ pressed }) => [styles.baslik, pressed && styles.basili]}>
        <View style={[styles.nokta, { backgroundColor: olay.renk }]} />
        <View style={styles.metin}>
          <Metin tur="vurgu">{olay.ad}</Metin>
          <Metin tur="yardimci">{olay.etki}</Metin>
          <Metin tur="yardimci" renk="text">
            {ozet}
          </Metin>
        </View>
        <Ikon ad={acik ? 'chevron.up' : 'chevron.down'} boyut={14} renk="dim" />
      </Pressable>
      {acik
        ? ZONE_IDS.map((bolge) => (
            <ToggleRow
              key={bolge}
              nokta={ZONE_COLORS[bolge]}
              baslik={ZONE_LABELS[bolge]}
              deger={secili.includes(bolge)}
              onDegisim={(yeni) => olayBolgesiniAyarla(id, bolge, yeni)}
            />
          ))
        : null}
    </Grup>
  );
}

const styles = StyleSheet.create({
  giris: { paddingHorizontal: SPACING.lg },
  baslik: {
    minHeight: HIT_SIZE + 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  basili: { opacity: 0.6 },
  nokta: { width: 12, height: 12, borderRadius: 6 },
  metin: { flex: 1, minWidth: 0, gap: 2 },
});
