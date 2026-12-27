# Hamle: Türkçe rehber

Hamle, bitmiş oyunlarını açıklayan bir satranç koçu. Bir oyunu yapıştırırsın; her hamlenin neden iyi ya da kötü olduğunu söyler, daha iyisini sana buldurur ve karşındaki oyuncunun muhtemel cevabını gösterir. Motor (Stockfish 19) cihazının içinde çalışır: oyunların dışarı gitmez, hesap gerekmez.

**[Uygulamayı aç](https://diyargt94.github.io/apps/hamle/)** · **[Taşları 3B gör](https://diyargt94.github.io/apps/hamle/pieces.html)** · **[Proje sayfası](https://diyargt94.github.io/p/2026-12-hamle-chess-coach/)** · [English](README.md)

## Uygulama gibi kurmak

| Cihaz | Nasıl |
|---|---|
| **Mac** | Safari: *Dosya → Dock'a Ekle*. Chrome: adres çubuğundaki *Yükle* simgesi. |
| **iPhone, iPad** | Safari: *Paylaş → Ana Ekrana Ekle* |
| **Android** | Chrome: *⋮ → Uygulamayı yükle* |
| **Windows** | Edge ya da Chrome: *Uygulama olarak yükle* |

İlk açılıştan sonra internetsiz de çalışır. İnternet hiç olmadan kullanmak için depoyu indirip `web/index.html` dosyasına çift tıklaman yeter.

## Oyununu incelemek

1. **chess.com:** biten oyunda *Paylaş → PGN → Kopyala*. **lichess:** *Paylaş ve dışa aktar* → PGN'yi kopyala.
2. Hamle'nin ana ekranındaki kutuya yapıştır, **Analiz et**'e bas. Metnin başında ya da sonunda fazladan yazı olması sorun değil.
3. Hangi tarafta olduğunu seç. *Profil → Kullanıcı adların* kısmına adını bir kez yazarsan yeniden sormaz.
4. **Koç** her hamleyi açıklar; ← → ile ilerle. Metindeki bir hamleye dokununca o devam tahtada açılır.
5. **En iyi hamleyi bul** ile konumu kendin çöz: önce ipucu, istersen çözüm.
6. **Alternatif sonlar**'da motorun devamını, rakibinin tarzıyla olası devamı ve gerçekte olanı yan yana izle.
7. **Rakip** sekmesi karşındaki oyuncunun tarzını anlatır; **Oyna** ekranında onun benzeriyle oynayabilirsin.
8. **Antrenman** kendi hatalarından bulmaca üretir. **Atölye**'de taş, tahta, çerçeve ve kamera seçilir.

> **Adil oyun:** Hamle yalnız bitmiş oyunlar içindir. Oynarken motor kullanmak her sitede hile sayılır.

## Sık sorulanlar

| Durum | Çözüm |
|---|---|
| Motor etiketinde "Hamle Mini" yazıyor | Tarayıcı WebAssembly'yi engelliyor. Güncel Chrome ya da Safari ile daha güçlü motor çalışır. |
| Telefonda 3B tahta yavaş | *Atölye → Kalite: Pil dostu* ya da *Görünüm: 2D* |
| "Geçersiz hamle" uyarısı | Uygulama hangi hamlede takıldığını söyler; PGN büyük olasılıkla eksik kopyalandı. |
| Eski sürüm görünüyor | Sayfayı bir kez yenile; güncelleme arka planda iner. |
| Her şeyi sıfırlamak | *Profil → Dışa aktar* ile yedek al, sonra *Tüm verileri sil*. |

## Kendi kopyanı yayımlamak ve hesaplar

`web/` klasörü derlenmiş hâliyle hazırdır; herhangi bir statik barındırmaya konabilir. İnsanların hesap açabilmesi istenirse ücretsiz bir [Supabase](https://supabase.com) projesi açılır, SQL düzenleyicisinde [`docs/supabase/schema.sql`](docs/supabase/schema.sql) çalıştırılır, *Project URL* ile *anon public* anahtarı [`web/config.js`](web/config.js) dosyasına yazılır. Bu anahtar herkese açık olacak şekilde tasarlanmıştır; verileri veritabanındaki satır düzeyi güvenlik korur. *service_role* anahtarı asla buraya konmaz.

## Kodu değiştirmek

```bash
npm ci           # bir kez
npm run build    # web/js içindeki değişikliklerden sonra
npm test         # 23 test; gerçek motorla, yaklaşık on saniye
npm run serve    # http://localhost:8080
```

Hangi konunun hangi dosyada olduğu [README](README.md#by-topic) tablosunda. Android paketi için [`android/build-apk.sh`](android/build-apk.sh); imza anahtarı `android/keystore/` içinde oluşur, git bu klasörü yok sayar ve anahtar hiçbir zaman depoya konmaz.

Teknik rapor (İngilizce, 62 sayfa): [docs/Hamle_Report.pdf](docs/Hamle_Report.pdf)
