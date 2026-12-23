import {
  EVENT_COLORS,
  BUS_COLORS,
  ZONE_COLORS,
  ZONE_IDS,
  ZONE_LABELS,
  type ZoneId,
} from '@/theme/tokens';

/**
 * Ambiyans ayarlarının modeli: bölgeler, araç olayları ve sahneler.
 * Yan etkisizdir; saklama `state/ambiyans-context.tsx` içindedir.
 */

export interface BolgeAyari {
  readonly acik: boolean;
  /** Bölgenin kendi rengi (`#RRGGBB`). `ortak` açıkken kullanılmaz ama unutulmaz. */
  readonly renk: string;
  /** 0–100. */
  readonly parlaklik: number;
  /** Açıkken bölge kendi rengi yerine `ortakRenk` ile yanar (CLAUDE.md §4, "paylaşımlı"). */
  readonly ortak: boolean;
}

/**
 * Sıra CLAUDE.md §5'teki öncelik yığınıdır: aynı anda iki olay olursa **önce gelen**
 * kazanır. Son ikisi yığında değildir; yarışmaz, taban ışığı ayarlar.
 */
export const OLAY_IDS = ['geri', 'kapi', 'sinyal', 'devir', 'far', 'kilit'] as const;
export type OlayId = (typeof OLAY_IDS)[number];

export interface AmbiyansAyarlari {
  readonly sistemAcik: boolean;
  /** Genel parlaklık, 0–100. Bölge parlaklığının üstüne çarpan olarak biner. */
  readonly parlaklik: number;
  readonly ortakRenk: string;
  readonly bolgeler: Readonly<Record<ZoneId, BolgeAyari>>;
  /** Olay başına tepki veren bölgeler. */
  readonly olaylar: Readonly<Record<OlayId, readonly ZoneId[]>>;
}

export interface OlayTanimi {
  readonly ad: string;
  /** Işık ne yapar? Tek kısa cümle. */
  readonly etki: string;
  readonly renk: string;
  /** Öncelik yığınındaki sıra; yığında değilse `null`. */
  readonly oncelik: number | null;
}

export const OLAYLAR: Readonly<Record<OlayId, OlayTanimi>> = {
  geri: {
    ad: 'Geri vites',
    etki: 'Kabin ışıkları kararır.',
    renk: EVENT_COLORS.reverse,
    oncelik: 1,
  },
  kapi: {
    ad: 'Kapı açık',
    etki: 'Kapı açık kaldığı sürece kırmızı yanar.',
    renk: EVENT_COLORS.door,
    oncelik: 2,
  },
  sinyal: {
    ad: 'Sinyal',
    etki: 'Araç sinyaliyle aynı anda sarı ışık kayar.',
    renk: EVENT_COLORS.turn,
    oncelik: 3,
  },
  devir: {
    ad: 'Yüksek devir',
    etki: 'Devir sınırına yaklaşınca ışıklar uyarır.',
    renk: EVENT_COLORS.redline,
    oncelik: 4,
  },
  far: {
    ad: 'Farlar yanınca',
    etki: 'Işıklar gece için kısılır.',
    renk: BUS_COLORS.info,
    oncelik: null,
  },
  kilit: {
    ad: 'Karşılama',
    etki: 'Kontak açılınca ışıklar yumuşakça yanar.',
    renk: ZONE_COLORS.z2,
    oncelik: null,
  },
};

/** Bölgenin içindeki parçalar; hepsi tek veri hattındadır. */
export const BOLGE_PARCALARI: Readonly<Record<ZoneId, string>> = {
  z1: 'kulp, cep ve şerit',
  z2: 'kulp, cep ve şerit',
  z3: 'sürücü ve yolcu',
  z4: 'göğüs çıtası',
  z5: 'şerit ve cep',
  z6: 'şerit ve cep',
  z7: 'sol ve sağ',
};

/** Işık ekranlarında aynı cümle: ayar nereye gidiyor, nereye gitmiyor? */
export const AYAR_NOTU =
  'Ayarların bu cihazda saklanır. Işıklara gönderme henüz eklenmedi.';

const PARLAKLIK: Readonly<Record<ZoneId, number>> = {
  z1: 72,
  z2: 72,
  z3: 40,
  z4: 55,
  z5: 60,
  z6: 60,
  z7: 35,
};

function herBolge<T>(uret: (id: ZoneId) => T): Record<ZoneId, T> {
  return Object.fromEntries(ZONE_IDS.map((id) => [id, uret(id)])) as Record<ZoneId, T>;
}

export const VARSAYILAN_AMBIYANS: AmbiyansAyarlari = {
  sistemAcik: true,
  parlaklik: 72,
  ortakRenk: '#FFFFFF',
  bolgeler: herBolge((id) => ({
    acik: true,
    renk: ZONE_COLORS[id],
    parlaklik: PARLAKLIK[id],
    ortak: false,
  })),
  olaylar: {
    geri: ZONE_IDS,
    kapi: ['z1', 'z2'],
    sinyal: ['z1', 'z2', 'z5', 'z6'],
    devir: ZONE_IDS,
    far: ZONE_IDS,
    kilit: ZONE_IDS,
  },
};

/** Bölgenin şu an yanacağı renk. */
export function bolgeRengi(ayarlar: AmbiyansAyarlari, id: ZoneId): string {
  const bolge = ayarlar.bolgeler[id];
  return bolge.ortak ? ayarlar.ortakRenk : bolge.renk;
}

/** Yanan bir bölge: rengi ve gücü (0–1, genel parlaklık dahil). */
export interface Isik {
  readonly renk: string;
  readonly guc: number;
}
export type Isiklar = Readonly<Partial<Record<ZoneId, Isik>>>;

/** Bu ayarlarla hangi bölge nasıl yanar? Listede olmayan bölge kapalıdır. */
export function yananIsiklar(ayarlar: AmbiyansAyarlari): Isiklar {
  if (!ayarlar.sistemAcik) return {};
  return Object.fromEntries(
    ZONE_IDS.filter((id) => ayarlar.bolgeler[id].acik).map((id) => [
      id,
      {
        renk: bolgeRengi(ayarlar, id),
        guc: (ayarlar.bolgeler[id].parlaklik / 100) * (ayarlar.parlaklik / 100),
      },
    ])
  );
}

/** Seçili bölgeleri okunur bir özete çevirir: "Sol kapı, Sağ kapı" · "Bütün bölgeler". */
export function bolgeOzeti(secili: readonly ZoneId[]): string {
  if (secili.length === 0) return 'Hiçbir bölge';
  if (secili.length === ZONE_IDS.length) return 'Bütün bölgeler';
  return ZONE_IDS.filter((id) => secili.includes(id))
    .map((id) => ZONE_LABELS[id])
    .join(', ');
}

export interface SahneTanimi {
  readonly ad: string;
  readonly aciklama: string;
  /** Sahnede yanan bölgeler ve parlaklıkları; listede olmayanlar kapanır. */
  readonly yanan: Readonly<Partial<Record<ZoneId, number>>>;
}

export const SAHNE_IDS = ['gece', 'yan-yana', 'amber', 'hepsi'] as const;
export type SahneId = (typeof SAHNE_IDS)[number];

export const SAHNELER: Readonly<Record<SahneId, SahneTanimi>> = {
  gece: {
    ad: 'Gece sürüşü',
    aciklama: 'Kısık ışık, yalnızca ayak altları',
    yanan: { z3: 30, z7: 25 },
  },
  'yan-yana': {
    ad: 'Yan yana',
    aciklama: 'Sol taraf mavi, sağ taraf mor ve pembe',
    yanan: { z1: 72, z2: 72, z5: 60, z6: 60 },
  },
  amber: {
    ad: 'Konsol amber',
    aciklama: 'Yalnızca göğüs çıtası',
    yanan: { z4: 55 },
  },
  hepsi: {
    ad: 'Hepsi açık',
    aciklama: 'Yedi bölge, kendi renkleriyle',
    yanan: PARLAKLIK,
  },
};

/** Sahnenin yanan bölgeleri, sabit sırayla. */
export function sahneBolgeleri(id: SahneId): readonly ZoneId[] {
  return ZONE_IDS.filter((bolge) => SAHNELER[id].yanan[bolge] !== undefined);
}

/** Sahnenin önizlemesi: genel parlaklıktan bağımsız, tam güçte. */
export function sahneIsiklari(id: SahneId): Isiklar {
  return Object.fromEntries(
    sahneBolgeleri(id).map((bolge) => [
      bolge,
      { renk: ZONE_COLORS[bolge], guc: (SAHNELER[id].yanan[bolge] ?? 0) / 100 },
    ])
  );
}

/** Sahnenin ya da "önceki ayarlara dön"ün değiştirdiği alanlar. */
export type IsikAyarlari = Pick<AmbiyansAyarlari, 'sistemAcik' | 'bolgeler'>;

/** Sahne seçilince değişen alanlar. Olay eşlemesi ve genel parlaklık korunur. */
export function sahneAyarlari(
  id: SahneId,
  onceki: AmbiyansAyarlari
): IsikAyarlari {
  const { yanan } = SAHNELER[id];
  return {
    sistemAcik: true,
    bolgeler: herBolge((bolge) => ({
      acik: yanan[bolge] !== undefined,
      renk: ZONE_COLORS[bolge],
      parlaklik: yanan[bolge] ?? onceki.bolgeler[bolge].parlaklik,
      ortak: false,
    })),
  };
}

/**
 * Şu anki ayarlar bir sahneye birebir uyuyor mu?
 *
 * Seçili sahne ayrıca saklanmaz, ayarlardan hesaplanır: sahneden sonra bir bölgenin
 * rengini değiştirince sahne artık seçili değildir ve bunu ayrıca takip etmek gerekmez.
 */
export function seciliSahne(ayarlar: AmbiyansAyarlari): SahneId | null {
  if (!ayarlar.sistemAcik) return null;
  return (
    SAHNE_IDS.find((id) => {
      const hedef = sahneAyarlari(id, ayarlar).bolgeler;
      return ZONE_IDS.every((bolge) => {
        const simdi = ayarlar.bolgeler[bolge];
        const olmali = hedef[bolge];
        if (simdi.acik !== olmali.acik) return false;
        // Kapalı bölgenin rengi görünmez; eşleşmeyi bozmamalı.
        if (!simdi.acik) return true;
        return (
          !simdi.ortak && simdi.renk === olmali.renk && simdi.parlaklik === olmali.parlaklik
        );
      });
    }) ?? null
  );
}

// ─── Saklanan metni çözme ───────────────────────────────────────────────────────────

function nesne(deger: unknown): Readonly<Record<string, unknown>> {
  return typeof deger === 'object' && deger !== null ? (deger as Record<string, unknown>) : {};
}

function mantiksal(deger: unknown, yedek: boolean): boolean {
  return typeof deger === 'boolean' ? deger : yedek;
}

function yuzde(deger: unknown, yedek: number): number {
  return typeof deger === 'number' && Number.isFinite(deger)
    ? Math.min(100, Math.max(0, Math.round(deger)))
    : yedek;
}

function renk(deger: unknown, yedek: string): string {
  return typeof deger === 'string' && /^#[0-9A-F]{6}$/i.test(deger) ? deger : yedek;
}

/**
 * Saklanan JSON'u okur. Eksik ya da bozuk alan varsayılana düşer; uygulama eski bir
 * sürümün yazdığı ayarla da açılır.
 */
export function ambiyansiCoz(metin: string): AmbiyansAyarlari {
  const v = VARSAYILAN_AMBIYANS;
  let ham: Readonly<Record<string, unknown>>;
  try {
    ham = nesne(JSON.parse(metin));
  } catch {
    return v;
  }
  const bolgeler = nesne(ham.bolgeler);
  const olaylar = nesne(ham.olaylar);
  return {
    sistemAcik: mantiksal(ham.sistemAcik, v.sistemAcik),
    parlaklik: yuzde(ham.parlaklik, v.parlaklik),
    ortakRenk: renk(ham.ortakRenk, v.ortakRenk),
    bolgeler: herBolge((id) => {
      const b = nesne(bolgeler[id]);
      const y = v.bolgeler[id];
      return {
        acik: mantiksal(b.acik, y.acik),
        renk: renk(b.renk, y.renk),
        parlaklik: yuzde(b.parlaklik, y.parlaklik),
        ortak: mantiksal(b.ortak, y.ortak),
      };
    }),
    olaylar: Object.fromEntries(
      OLAY_IDS.map((olay) => {
        const liste = olaylar[olay];
        return [
          olay,
          Array.isArray(liste) ? ZONE_IDS.filter((id) => liste.includes(id)) : v.olaylar[olay],
        ];
      })
    ) as Record<OlayId, readonly ZoneId[]>,
  };
}
