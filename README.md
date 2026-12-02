# semtecsign

Çoklu kiracılı (multi-tenant) dijital signage / içerik yönetim sistemi. Ekranları (TV/player cihazları) eşleştirip gruplandırabilir, birden fazla ekranı tek bir video duvarında (video wall) birleştirebilir, medya/playlist hazırlayıp zamanlamalarla hangi ekranda ne zaman oynayacağını belirleyebilirsiniz.

## Mimari

Pnpm workspaces monorepo, üç uygulama + bir paylaşılan paket:

| Paket | Açıklama | Stack |
|---|---|---|
| `apps/api` | REST API, kimlik doğrulama, zamanlama motoru | NestJS, Prisma, PostgreSQL |
| `apps/admin` | Yönetim paneli (web) | React, Vite, TypeScript, TailwindCSS |
| `apps/player` | Ekranlarda çalışan player uygulaması | React, Vite, TypeScript |
| `packages/shared` | API ile frontend'ler arası paylaşılan tip tanımları | TypeScript |

**Player neden tek bir web uygulaması olarak yazıldı?** Samsung Tizen, LG webOS, Android TV ve sıradan tarayıcıların hepsi bir web sayfasını tam ekran gösterebilir (Tizen `.wgt`, webOS `.ipk` paketleri de içinde bir web uygulaması çalıştırır). Tek bir player kod tabanı yazıp her platform için ince bir "wrapper" ile paketlemek, her platforma ayrı native uygulama yazmaktan çok daha sürdürülebilir. `apps/player`'ı derleyip (`pnpm build`) çıkan `dist/` klasörünü Tizen Studio / webOS CLI ile paketlemek yeterlidir; player kodu `target: es2018` ile derlenir (bu TV'lerdeki eski WebView motorlarıyla uyumluluk içindir).

## Temel kavramlar

- **Ekran (Screen):** Fiziksel bir TV/player. Player uygulaması ilk açıldığında 6 haneli bir eşleştirme kodu gösterir; bu kod admin panelinde girilerek ekran organizasyona bağlanır ve kendi `deviceToken`'ını alır.
- **Ekran Grubu:** Birden fazla ekranı tek bir zamanlamayla yönetmek için.
- **Video Wall:** Örn. 3 ekranı yan yana dizip (1x3 grid) tek bir büyük görüntü gibi kullanmak. Her ekran, paylaşılan kanvasın kendi hücresine (satır/sütun) düşen kısmını otomatik olarak kırpıp gösterir — içerik tek bir büyük görsel/video olarak hazırlanır, her ekran kendi parçasını oynatır.
- **Medya:** Görsel, video, harici bir web sayfası (URL) veya özel HTML.
- **Playlist:** Medyaların sıralı listesi, her biri için süre ve geçiş efekti.
- **Zamanlama (Schedule):** Bir playlist'i bir ekrana / ekran grubuna / video wall'a; tarih aralığı, haftanın günleri, saat aralığı ve öncelik ile bağlar. Çakışan zamanlamalarda en yüksek öncelikli (ve daha spesifik hedefli) olan kazanır.

## Gereksinimler

- Node.js 20+
- pnpm (`corepack enable` ile gelir)
- PostgreSQL 14+ (yerelde kurulu olabilir ya da repo kökündeki `docker-compose.yml` ile ayağa kaldırılabilir)

## Kurulum

```bash
pnpm install
```

### 1. Veritabanı

Docker kullanıyorsanız:

```bash
docker compose up -d
```

Docker yoksa, yerel bir PostgreSQL'de `semtecsign` kullanıcısı/veritabanını oluşturun ve `apps/api/.env` içindeki `DATABASE_URL`'i buna göre düzenleyin.

### 2. API

```bash
cd apps/api
cp .env.example .env   # gerekirse DATABASE_URL / JWT secret'larını düzenleyin
pnpm prisma migrate dev --name init
pnpm dev                # http://localhost:3000
```

### 3. Admin panel

```bash
cd apps/admin
cp .env.example .env
pnpm dev                # http://localhost:5173
```

Tarayıcıda `http://localhost:5173/register` adresinden ilk organizasyonu ve yönetici hesabını oluşturun.

### 4. Player

```bash
cd apps/player
cp .env.example .env
pnpm dev                # http://localhost:5174
```

Player sayfasını bir ekranda (veya test için bir sekmede) açın, çıkan 6 haneli kodu admin panelinde **Ekranlar → + Ekran Eşleştir** ile girin.

## Uçtan uca akış (örnek: 3 ekranı birleştirme)

1. 3 ayrı cihazda/sekmede player'ı açın, her birinin kodunu not edin.
2. Admin panelinde **Ekranlar** sayfasından üçünü de ayrı ayrı eşleştirin (her birine IP/konum bilgisi de görünür).
3. **Video Wall** sayfasından "1 satır × 3 sütun" bir duvar oluşturun, "Ekranları Ata" ile 3 ekranı sırasıyla hücrelere atayın.
4. **Medya** sayfasından duvarın toplam çözünürlüğüne uygun (örn. 5760×1080) bir görsel/video yükleyin.
5. **Playlistler**'den bu medyayı içeren bir playlist oluşturun.
6. **Zamanlama**'dan hedef türü "Video Wall" seçip bu playlist'i duvara, istediğiniz gün/saat aralığıyla atayın.
7. Her ekran, 15 saniyede bir sunucuyu yoklar ve kendi hücresine düşen kısmı otomatik kırpıp gösterir.

## API genel bakış

Tüm uçlar `apps/api` altında; kimlik doğrulanan uçlar `Authorization: Bearer <accessToken>` ister, cihaz uçları `Authorization: Bearer <deviceToken>` ister.

- `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`
- `GET/POST/PATCH/DELETE /users`
- `GET/POST/PATCH/DELETE /screens`, `/screen-groups`, `POST /screens/claim`
- `GET/POST/PATCH/DELETE /video-walls`, `POST/DELETE /video-walls/:id/cells`
- `GET/POST/PATCH/DELETE /media` (`/media/upload` multipart, `/media/link` URL/HTML)
- `GET/POST/PATCH/DELETE /playlists`, `/playlists/:id/items`, `PUT /playlists/:id/items/reorder`
- `GET/POST/PATCH/DELETE /schedules`
- Cihaz uçları: `POST /player/pairing-code`, `GET /player/pairing-status/:code`, `POST /player/heartbeat`, `GET /player/now-playing`

## Bilinen sınırlamalar / sonraki adımlar

- Zamanlama saat karşılaştırması sunucunun yerel saatine göre yapılır; ekran bazlı saat dilimi desteği eklenebilir.
- Medya dosyaları yerel diske (`apps/api/uploads`) kaydedilir; prodüksiyonda S3 uyumlu bir depolamaya taşınması önerilir.
- Tizen/webOS için gerçek `.wgt`/`.ipk` paketleme adımı bu depoya dahil değildir; `apps/player`'ı derleyip ilgili SDK ile paketlemeniz yeterlidir.
- Gerçek zamanlı içerik güncellemesi şu an kısa aralıklı polling ile yapılır (varsayılan 15 sn); anlık güncelleme gerekiyorsa bir WebSocket katmanı eklenebilir.
