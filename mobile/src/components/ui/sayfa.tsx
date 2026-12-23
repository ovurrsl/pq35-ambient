import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';
import { HIT_SIZE, ICERIK_GENISLIGI, SPACING } from '@/theme/tokens';

import { Metin } from './metin';

/**
 * Her ekranın kabuğu: kaydırma, kenar boşluğu, güvenli alan ve iPad genişliği.
 *
 * `basliksiz` yalnızca sistem başlığı **olmayan** ekranlar için (kilit, giriş, doğrulama…).
 * Diğerlerinde güvenli alanı ve büyük başlığın boşluğunu `contentInsetAdjustmentBehavior`
 * ile sistem kendisi ayarlar; elle de eklemek boşluğu ikiye katlardı.
 */
export function Sayfa({
  children,
  basliksiz = false,
  vazgec,
  ortala = false,
}: {
  children: ReactNode;
  basliksiz?: boolean;
  /**
   * Başlıksız ekranın çıkışı, sol üstte. Bu ekranlarda sistemin geri düğmesi yoktur ve
   * kenardan kaydırma kapalıdır; verilmezse kullanıcı ekranda kalır.
   */
  vazgec?: { readonly baslik: string; readonly onPress: () => void };
  /** Yalnızca `basliksiz` ekranda: kısa içerik ortada durur, uzarsa normal kaydırılır. */
  ortala?: boolean;
}) {
  const { colors } = useTheme();
  const kenar = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentInsetAdjustmentBehavior={basliksiz ? 'never' : 'automatic'}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.kap,
        ortala && styles.orta,
        // Sistem başlıklı ekranda içerik kabı büyütülmez: başlık ve sekme çubuğunun payı
        // üstüne eklenir ve sığan bir sayfa da boşluğa doğru kayar.
        basliksiz && {
          flexGrow: 1,
          paddingTop: kenar.top + (vazgec ? SPACING.sm : SPACING.xl),
          paddingBottom: kenar.bottom + SPACING.xl,
        },
      ]}>
      <View style={styles.icerik}>
        {vazgec ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={vazgec.baslik}
            onPress={vazgec.onPress}
            style={({ pressed }) => [styles.vazgec, { opacity: pressed ? 0.6 : 1 }]}>
            <Metin renk="accent">{vazgec.baslik}</Metin>
          </Pressable>
        ) : null}
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  kap: {
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxl,
  },
  orta: { justifyContent: 'center' },
  vazgec: {
    alignSelf: 'flex-start',
    minHeight: HIT_SIZE,
    minWidth: HIT_SIZE,
    justifyContent: 'center',
  },
  icerik: { width: '100%', maxWidth: ICERIK_GENISLIGI, gap: SPACING.xl },
});
