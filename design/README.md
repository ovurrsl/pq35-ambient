# design/ — Tasarım kanvası kaynakları

Bu klasör, projenin görsel planını taşıyan **Claude Design kanvasının** kaynak dosyalarıdır.

**Yayınlanmış kanvas:** https://claude.ai/artifact/A9dAecdM4bQbLmXE1Bzchk

> Kanvas varsayılan olarak özeldir. Başkalarının açabilmesi için sayfadaki Share
> menüsünden paylaşılması gerekir.

## Yapı

```
design/project/canvas.json     kanvas indeksi — pano çerçeveleri (x, y, w, h), sıra, grup notları
design/project/*.dc.html       her pano tek başına çalışan bir HTML dosyası
```

Klasör düzeni artifact'teki yolları **birebir yansıtır**, böylece `design/` klasörü olduğu
gibi yeniden yayınlanabilir.

## Panolar

| Grup | Panolar |
|---|---|
| 1 · Sistem ve araç | Kapak ve özet · Araç ağları · Sistem mimarisi · LED bölge haritası |
| 2 · Kurulum ve davranış | Kablolama ve pinout · Güvenli kurulum · Davranış makinesi · Yol haritası |
| 3 · Malzeme, risk ve kodlama | Malzeme ve risk · **Kullanılacak ekipmanlar** · DIY VAG kodlama · Yol B — MIB2 renk keşfi · Ses donanımı — BTL tuzağı |
| 4 · iOS — kontrol ekranları | Bölgeler · Bölge detayı · Renk stüdyosu · Animasyon · Ses tepkili · CAN olayları · Araç (canlı veri) · Performans · Sürüşler · Sürüş detayı · Konum · İletişim · **Egzoz · Hava süspansiyon · Hafıza ve ayarlar · Denge ve kurulum** · Sahneler ve bağlantı · Gizli özellikler |
| 5 · iOS — kimlik, güvenlik ve ayarlar | **Kurulum** · Uygulama kilidi (Face ID) · Giriş · İki adımlı doğrulama (TOTP) · Araçla eşleştirme · Komut onayı · Ayarlar · Güvenlik ayarları · Cihazlar |
| 6 · Bulut, güvenlik ve uzaktan erişim | Güvenlik mimarisi · Yığın mimarisi (Expo · Supabase · araç) · Uzaktan erişim — GSM |
| 7 · Sürüş verisi ve performans | Sürüş kaydı — mimari · Performans ölçümü |
| 8 · Egzoz ve hava süspansiyon | Varex egzoz · Hava mimarisi · Hava kablolama · Sürtme koruması · Denge ve yol tutuş |
| 9 · iPad — geniş ekran | Genel bakış · Konum ve sürüşler · Cihazlar |

Poster panolar 1600 geniş, 1000–1400 yüksek; telefon ekranları 390×844; iPad ekranları
1194×834. Kesin ölçü her zaman `canvas.json`'daki `w`/`h`'dir.
Toplam **53 pano, 9 grup**: 23 poster, 27 iPhone ekranı (18 kontrol + 9 kimlik/ayarlar) ve
3 iPad ekranı.

## Düzenleme kuralları

- Her `.dc.html` kendi kendine yeterlidir: `<script src="./support.js"></script>` satırı
  **birebir korunur**, kök `<div>` boyutu `canvas.json`'daki `w`/`h` ve `$preview` ile aynı olmalıdır.
- Metin düz markup olarak yazılır; `{{...}}` yer tutucusu kullanılmaz.
- Görseller satır içi `<svg>`'dir — harici resim dosyası yoktur.
- Renk ve tipografi token'ları her dosyanın `<helmet><style>` bloğunda tekrarlanır.
- Bir panoyu değiştirdikten sonra hem bu klasörü hem yayınlanmış kanvası güncelle.
- `canvas.json` yalnızca pano eklenir/çıkarılır/taşınır veya notlar değişirse gönderilir;
  `createdOnFiles` alanı olduğu gibi korunur.
