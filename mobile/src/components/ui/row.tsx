import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import type { SFSymbol } from 'expo-symbols';

import { useAltAlta } from '@/hooks/use-yazi-sigdirma';
import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, SPACING, type ThemeColors } from '@/theme/tokens';

import { Anahtar } from './anahtar';
import { Ikon } from './ikon';
import { Metin } from './metin';

/**
 * Liste satırları. `Grup` içinde kullanılır; araya çizgiyi `Grup` koyar.
 *
 *   NavRow    → başka ekrana gider
 *   EylemRow  → yerinde bir iş yapar
 *   DataRow   → okunur değer
 *   ToggleRow → açma-kapama
 *   MetinRow  → liste içinde düz metin ya da numaralı adım
 */

function SatirMetni({
  baslik,
  altBaslik,
  renk = 'text',
}: {
  baslik: string;
  altBaslik?: string;
  renk?: keyof ThemeColors;
}) {
  return (
    <View style={styles.metin}>
      <Metin renk={renk}>{baslik}</Metin>
      {altBaslik ? <Metin tur="yardimci">{altBaslik}</Metin> : null}
    </View>
  );
}

/**
 * Başka bir ekrana giden satır.
 *
 * `<Link asChild>` bilerek kullanılmıyor: `Link` çocuğun `style`'ını nesne gibi birleştirir,
 * `Pressable`'ın basılma stili ise bir fonksiyondur ve birleşince **boş** kalır. Satır
 * düzenini kaybediyor, ikon, yazı ve ok alt alta düşüyordu.
 */
export function NavRow({
  href,
  baslik,
  altBaslik,
  ikon,
}: {
  href: Href;
  baslik: string;
  altBaslik?: string;
  ikon?: SFSymbol;
}) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={altBaslik ? `${baslik}. ${altBaslik}` : baslik}
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.satir, pressed && styles.basili]}>
      {ikon ? <Ikon ad={ikon} boyut={22} /> : null}
      <SatirMetni baslik={baslik} altBaslik={altBaslik} />
      <Ikon ad="chevron.right" boyut={14} renk="dim" />
    </Pressable>
  );
}

/** Dokununca yerinde bir iş yapan satır. */
export function EylemRow({
  baslik,
  altBaslik,
  onPress,
  ikon,
  tehlike = false,
}: {
  baslik: string;
  altBaslik?: string;
  onPress: () => void;
  ikon?: SFSymbol;
  tehlike?: boolean;
}) {
  const renk = tehlike ? 'danger' : 'accent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={altBaslik ? `${baslik}. ${altBaslik}` : baslik}
      onPress={onPress}
      style={({ pressed }) => [styles.satir, pressed && styles.basili]}>
      {ikon ? <Ikon ad={ikon} boyut={22} renk={renk} /> : null}
      <SatirMetni baslik={baslik} altBaslik={altBaslik} renk={renk} />
    </Pressable>
  );
}

/**
 * Okunur değer satırı.
 *
 * `deger` yoksa (`null`) tire değil **söz** yazılır: ekran okuyucu "—" işaretini ya atlar
 * ya da "uzun tire" diye okur, gören kullanıcı da bunun sıfır mı arıza mı olduğunu bilemez.
 */
export function DataRow({
  etiket,
  deger,
  yok = 'Veri yok',
  altBaslik,
}: {
  etiket: string;
  deger: string | null;
  yok?: string;
  altBaslik?: string;
}) {
  const altAlta = useAltAlta();
  return (
    <View
      accessible
      accessibilityLabel={[`${etiket}: ${deger ?? yok}`, altBaslik].filter(Boolean).join('. ')}
      style={[styles.satir, altAlta && styles.altAlta]}>
      <View style={altAlta ? styles.tamEn : styles.metin}>
        <Metin>{etiket}</Metin>
        {altBaslik ? <Metin tur="yardimci">{altBaslik}</Metin> : null}
      </View>
      <Metin tur="deger" renk="muted" style={altAlta ? undefined : styles.deger}>
        {deger ?? yok}
      </Metin>
    </View>
  );
}

/**
 * Açma-kapama satırı. `kilitli` verildiğinde neden kilitli olduğu `altBaslik`ta yazmalı.
 *
 * Ekran okuyucu satırı tek öğe olarak duyar: ad ve açıklama anahtarın kendisindedir.
 * Eskiden anahtarın adı yoktu; VoiceOver yalnızca "anahtar, açık" diyordu.
 */
export function ToggleRow({
  baslik,
  altBaslik,
  deger,
  onDegisim,
  kilitli = false,
  nokta,
  acikRengi,
}: {
  baslik: string;
  altBaslik?: string;
  deger: boolean;
  onDegisim: (yeni: boolean) => void;
  kilitli?: boolean;
  /** Solda küçük renk noktası: bölge ya da olay kimliği. */
  nokta?: string;
  acikRengi?: string;
}) {
  return (
    <View style={styles.satir}>
      {nokta ? <View style={[styles.nokta, { backgroundColor: nokta }]} /> : null}
      <View
        style={styles.metin}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Metin renk={kilitli ? 'muted' : 'text'}>{baslik}</Metin>
        {altBaslik ? <Metin tur="yardimci">{altBaslik}</Metin> : null}
      </View>
      <Anahtar
        erisimEtiketi={baslik}
        erisimIpucu={altBaslik}
        deger={deger}
        onDegisim={onDegisim}
        kilitli={kilitli}
        acikRengi={acikRengi}
      />
    </View>
  );
}

/** Liste içinde düz metin; `no` verilirse numaralı adım. */
export function MetinRow({ children, no, kod = false }: { children: string; no?: number; kod?: boolean }) {
  return (
    <View accessible accessibilityLabel={no ? `${no}. ${children}` : children} style={styles.satirUst}>
      {no ? <Metin renk="muted">{`${no}.`}</Metin> : null}
      <Metin tur={kod ? 'kod' : 'govde'} renk="text" style={styles.metin}>
        {children}
      </Metin>
    </View>
  );
}

/** Satırları ayıran ince çizgi. `Grup` kendisi koyar. */
export function RowDivider() {
  const { colors } = useTheme();
  return <View style={[styles.cizgi, { backgroundColor: colors.line }]} />;
}

const styles = StyleSheet.create({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: HIT_SIZE + 6,
    paddingVertical: SPACING.md,
  },
  satirUst: { flexDirection: 'row', gap: SPACING.md, paddingVertical: SPACING.md },
  altAlta: { flexDirection: 'column', alignItems: 'flex-start', gap: 2 },
  tamEn: { alignSelf: 'stretch', gap: 2 },
  deger: { maxWidth: '50%', textAlign: 'right' },
  basili: { opacity: 0.6 },
  metin: { flex: 1, minWidth: 0, gap: 2 },
  nokta: { width: 12, height: 12, borderRadius: 6 },
  cizgi: { height: StyleSheet.hairlineWidth, marginLeft: SPACING.lg },
});
