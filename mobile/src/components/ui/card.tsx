import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import { RADIUS, SPACING } from '@/theme/tokens';

import { Metin } from './metin';
import { RowDivider } from './row';

/**
 * İçerik kartı — standart yüzey, **Liquid Glass DEĞİL**.
 *
 * Bir süre camla denendi ve geri alındı. Apple'ın Human Interface Guidelines'ı
 * (Materials) bunu açıkça yasaklıyor: "Don't use Liquid Glass in the content layer."
 *
 * Cam nerede: sekme çubuğu (`NativeTabs` → gerçek UITabBar), yığın başlıkları ve
 * modal sheet'ler. Üçünü de **sistem** kendisi uyguluyor, elle taklit edilmiyor.
 */
export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.kart, styles.dolgu, { backgroundColor: colors.surface }, style]}>
      {children}
    </View>
  );
}

/**
 * Gruplu liste: başlık + satırlar + altında kısa not. iOS Ayarlar'ın kullandığı yapı.
 *
 * Satırların arasındaki çizgi kendiliğinden çizilir. `null` çocuklar atlanır, yani koşullu
 * satır (`{x ? <NavRow/> : null}`) çizgi bırakmaz.
 *
 * HIG (`lists-and-tables.md › Style`): "In iOS and iPadOS… the grouped style uses headers,
 * footers, and additional space to separate groups of data."
 */
export function Grup({
  baslik,
  not,
  children,
}: {
  baslik?: string;
  /** Grubun altındaki açıklama. Tek kısa cümle. */
  not?: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const satirlar = Children.toArray(children);
  return (
    <View style={styles.grup}>
      {baslik ? <SectionLabel>{baslik}</SectionLabel> : null}
      <View style={[styles.kart, { backgroundColor: colors.surface }]}>
        {satirlar.map((satir, i) => (
          <Fragment key={i}>
            {i > 0 ? <RowDivider /> : null}
            <View style={styles.satirDolgu}>{satir}</View>
          </Fragment>
        ))}
      </View>
      {not ? (
        <Metin tur="dipnot" style={styles.kenar}>
          {not}
        </Metin>
      ) : null}
    </View>
  );
}

/**
 * Grup başlığı — kartın üstünde durur, cümle düzeniyle yazılır.
 *
 * `header` rolü taşır: VoiceOver kullanıcısı rotoru "Başlıklar"a alıp bölümler arasında
 * atlayabilir. Eskiden düz metindi ve uzun ekranlarda bu yol kapalıydı.
 */
export function SectionLabel({ children }: { children: string }) {
  return (
    <Metin tur="vurgu" renk="muted" accessibilityRole="header" style={styles.kenar}>
      {children}
    </Metin>
  );
}

const styles = StyleSheet.create({
  kart: { borderRadius: RADIUS.lg, overflow: 'hidden' },
  dolgu: { padding: SPACING.lg, gap: SPACING.md },
  satirDolgu: { paddingHorizontal: SPACING.lg },
  grup: { gap: SPACING.sm },
  kenar: { paddingHorizontal: SPACING.lg },
});
