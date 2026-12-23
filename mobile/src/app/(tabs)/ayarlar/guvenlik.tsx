import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { Ayrinti, Bilgi } from '@/components/ui/bilgi';
import { Grup } from '@/components/ui/card';
import { Dugme } from '@/components/ui/dugme';
import { DataRow, MetinRow, ToggleRow } from '@/components/ui/row';
import { Sayfa } from '@/components/ui/sayfa';
import { useKilitYetenegi } from '@/hooks/use-kilit-yetenegi';
import { kilitOznesi, type KilitYetenegi } from '@/lib/biyometri';
import { supabase } from '@/lib/supabase';
import { kilidiDogrula, kilitTercihi, kilitTercihiYaz } from '@/lib/uygulama-kilidi';
import { useAuth } from '@/state/auth-context';

/**
 * Güvenlik ayarları.
 *
 * İki durum var ve ekran ikisini ayırır:
 *   - Hesapla girilmişse kilit **her zaman etkindir**; saklanan oturumu zaten biyometri
 *     açar ve arka planda kilitlenme kapatılamaz (CLAUDE.md §7.1).
 *   - Hesapsız kullanımda kilit bir tercihtir.
 *
 * Eskiden burada ölçülmeyen durumlar ("TOTP açık", "BONDED", "Aktif") yazıyordu. Artık
 * yalnızca sorulup öğrenilen yazılır.
 */
export default function GuvenlikEkrani() {
  const { durum } = useAuth();
  const hesapli =
    durum.ad === 'acik' || (durum.ad === 'cevrimdisi' && durum.hesap === 'beklemede');
  const { kilit } = useKilitYetenegi();

  return (
    <Sayfa>
      {hesapli ? <HesapliKilit kilit={kilit} /> : <KilitTercihi kilit={kilit} />}

      {kilit?.izinKapali ? (
        <>
          <Bilgi ton="uyari" baslik="Face ID bu uygulama için kapalı">
            Açmak için sistem ayarlarında uygulamanın Face ID iznini aç.
          </Bilgi>
          <Dugme
            tur="ikincil"
            baslik="Face ID iznini aç"
            erisimIpucu="Uygulamanın sistem ayarlarına gider"
            onPress={() => void Linking.openSettings()}
          />
        </>
      ) : null}

      {durum.ad === 'acik' ? (
        <IkiAdimliDogrulama kullanici={durum.session.user.id} />
      ) : null}

      <Grup baslik="Bağlantılar nasıl korunuyor?">
        <MetinRow>
          Araç bağlantısını Bluetooth eşleşmesi korur. Araç yakındayken internet gerekmez.
        </MetinRow>
        <MetinRow>
          Konum ve sürüş kayıtlarını Apple hesabın korur. Yalnızca kendi aracının kayıtlarını
          görebilirsin.
        </MetinRow>
        <MetinRow>
          Misafir telefonlar kilit, arama ve kodlama komutlarını kullanamaz.
        </MetinRow>
      </Grup>

      <Ayrinti>
        {`${
          hesapli
            ? `${kilit?.saklanabilir ? kilitOznesi(kilit) : 'Face ID ya da Touch ID'} sunucuya kimliğini kanıtlamaz; oturum anahtarın bu cihazda saklanıyorsa onu açar. Cihaz parolası onu açamaz. Sunucu seni Apple hesabınla tanır. Kayıtlı yüz ya da parmak izi değişirse saklanan anahtar geçersiz olur ve Apple ile yeniden girmen gerekir.`
            : 'Hesapsız kullandığın için saklanan bir oturum yok. Kilit, cihazı eline alan başkası araç denetimlerine ulaşamasın diye uygulamayı kapatır; Face ID ya da Touch ID tanımazsa cihaz parolası sorulur.'
        } Bluetooth eşleşmesi ve şifreleme bu cihaz ile ışık denetleyicisi arasında kurulur.`}
      </Ayrinti>
    </Sayfa>
  );
}

function HesapliKilit({ kilit }: { kilit: KilitYetenegi | null }) {
  return (
    <Grup
      baslik="Uygulama kilidi"
      not="Hesapla girdiğinde kilit kapatılamaz: uygulama arkada 15 saniyeden uzun kalınca kilitlenir.">
      <DataRow
        etiket="Kilit"
        altBaslik={kilit?.saklanabilir ? `${kilit.ad} ile açılır` : undefined}
        deger="Her zaman etkin"
      />
    </Grup>
  );
}

function KilitTercihi({ kilit }: { kilit: KilitYetenegi | null }) {
  const [acik, setAcik] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    let etkin = true;
    void kilitTercihi().then((v) => {
      if (etkin) setAcik(v);
    });
    return () => {
      etkin = false;
    };
  }, []);

  const degistir = useCallback(
    async (yeni: boolean) => {
      if (!kilit) return;
      setHata(null);
      // Açmadan önce bir kez doğrulanır: çalışmayan bir kilit kullanıcıyı dışarıda bırakır.
      if (yeni) {
        const sonuc = await kilidiDogrula(kilit);
        if (sonuc.kind !== 'ok') {
          setHata(
            sonuc.kind === 'iptal'
              ? 'Doğrulama tamamlanmadı. Uygulama kilidi etkinleştirilmedi.'
              : 'Bu cihazda parola kurulu değil. Önce sistem ayarlarından parola kur.'
          );
          return;
        }
      }
      try {
        await kilitTercihiYaz(yeni);
        setAcik(yeni);
      } catch {
        setHata('Ayar saklanamadı. Yeniden dene.');
      }
    },
    [kilit]
  );

  const kurulamaz = kilit?.tur === 'yok';
  return (
    <>
      <Grup
        baslik="Uygulama kilidi"
        not={
          kurulamaz
            ? 'Kilit için önce sistem ayarlarından cihaz parolası, Face ID ya da Touch ID kur.'
            : 'Uygulamayı açarken ve arkada 15 saniyeden uzun kaldıktan sonra sorulur.'
        }>
        <ToggleRow
          baslik={kilit && !kurulamaz ? `${kilit.ad} ile kilitle` : 'Uygulamayı kilitle'}
          deger={acik}
          onDegisim={(v) => void degistir(v)}
          // Kilit açıkken parola sonradan kaldırıldıysa kapatılabilsin.
          kilitli={kilit === null || (kurulamaz && !acik)}
        />
      </Grup>
      {hata ? <Bilgi ton="hata">{hata}</Bilgi> : null}
    </>
  );
}

function IkiAdimliDogrulama({ kullanici }: { kullanici: string }) {
  const { data, isError, isPending } = useQuery({
    queryKey: ['iki-adim', kullanici],
    queryFn: async () => {
      const { data: etkenler, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      return etkenler.totp.length > 0;
    },
  });

  const durum = isPending
    ? 'Denetleniyor…'
    : isError
      ? 'Öğrenilemedi'
      : data
        ? 'Açık'
        : 'Kurulu değil';

  return (
    <Grup
      baslik="İki adımlı doğrulama"
      not={
        data
          ? 'Apple ile girişten sonra doğrulama uygulamandaki 6 haneli kod sorulur.'
          : 'Apple ile girişten sonra 6 haneli kod sorar. Uygulama içinden kurma henüz eklenmedi.'
      }>
      <DataRow etiket="Durum" deger={durum} />
    </Grup>
  );
}
