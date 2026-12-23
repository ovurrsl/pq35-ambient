import { StyleSheet } from 'react-native';

import { AracSegmentKontrolu } from '@/components/nav/arac-segmenti';
import { Card, Grup } from '@/components/ui/card';
import { Ikon } from '@/components/ui/ikon';
import { Metin } from '@/components/ui/metin';
import { MetinRow, NavRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { SPACING } from '@/theme/tokens';

interface SurusOzeti {
  readonly id: string;
  readonly baslik: string;
  readonly ozet: string;
}

/** Kayıt cihazı takılana kadar boştur. Örnek sürüş yazılmaz. */
const SURUSLER: readonly SurusOzeti[] = [];

/**
 * Sürüş listesi.
 *
 * Tam kayıt varsayılan olarak buluta gitmez (CLAUDE.md §3.4): 2G taşımaz ve sürüş verisi
 * konumdan daha hassastır. Bu, ekranda kullanıcının sorusuyla anlatılır: kayıtlarım nerede?
 */
export default function SuruslerEkrani() {
  return (
    <Sayfa>
      <AracSegmentKontrolu aktif="surusler" />

      {SURUSLER.length === 0 ? (
        <Card style={styles.bos}>
          <Ikon ad="road.lanes" boyut={36} renk="muted" />
          <Metin tur="altBaslik" accessibilityRole="header" style={styles.ortali}>
            Henüz sürüş yok
          </Metin>
          <Metin renk="muted" style={styles.ortali}>
            Sürüş kaydedici araca takılınca, kontak açıldığında kayıt kendiliğinden başlar.
          </Metin>
        </Card>
      ) : (
        <Grup>
          {SURUSLER.map((s) => (
            <NavRow
              key={s.id}
              href={{ pathname: '/arac/surus/[id]', params: { id: s.id } }}
              baslik={s.baslik}
              altBaslik={s.ozet}
            />
          ))}
        </Grup>
      )}

      <Grup baslik="Kayıtlar nerede duracak?">
        <MetinRow>
          Tam kayıt araçtaki hafıza kartında kalır, istersen Bluetooth ile bu cihaza iner.
        </MetinRow>
        <MetinRow>
          İnternete yalnızca sürüş özeti ve sadeleştirilmiş rota gider. Tam kayıt gönderilmez.
        </MetinRow>
        <MetinRow>Misafir telefonlar sürüşleri göremez.</MetinRow>
      </Grup>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  bos: { alignItems: 'center', paddingVertical: SPACING.xxl },
  ortali: { textAlign: 'center' },
});
