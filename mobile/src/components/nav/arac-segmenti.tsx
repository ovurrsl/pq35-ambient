import { useRouter } from 'expo-router';

import { Segment, type SegmentSecenegi } from '@/components/ui/segment';

export type AracSegmenti = 'canli' | 'surusler' | 'konum';

const SEGMENTLER: readonly SegmentSecenegi<AracSegmenti>[] = [
  { id: 'canli', ad: 'Canlı' },
  { id: 'surusler', ad: 'Sürüşler' },
  { id: 'konum', ad: 'Konum' },
];

const ROTALAR = {
  canli: '/arac',
  surusler: '/arac/surusler',
  konum: '/arac/konum',
} as const satisfies Readonly<Record<AracSegmenti, string>>;

/**
 * Araç sekmesinin segment kontrolü: `Canlı · Sürüşler · Konum` (CLAUDE.md §7.1).
 *
 * Üç ekranda da aynı biçimde çizilir ve `router.replace` ile geçer: segment bir gezinme
 * değil bir seçimdir, geri yığınını derinleştirmez. (Sürüş detayı `push` ile açılır.)
 */
export function AracSegmentKontrolu({ aktif }: { aktif: AracSegmenti }) {
  const router = useRouter();
  return (
    <Segment
      rol="sekme"
      etiket="Araç bölümleri"
      secenekler={SEGMENTLER}
      secili={aktif}
      onSec={(id) => router.replace(ROTALAR[id])}
    />
  );
}
