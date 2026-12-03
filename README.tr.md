# BadgeCross 321

[English](./README.md) · **Türkçe**

> **3-2-1** konseptiyle çalışan, tarayıcıda oynanan bir futbol bilgi ve bağlantı oyunu.

BadgeCross 321'de iki kulübün armaları ekrana gelir; oyuncular bu iki kulübün formasını da giymiş futbolcuları bulmaya çalışır. Zorluğu seç, armaları gör, bağlantıyı kuran oyuncuları say.

![durum](https://img.shields.io/badge/status-beta-yellow) ![lisans](https://img.shields.io/badge/license-MIT-blue)

## Özellikler

- **105 kulüp:** Avrupa, Brezilya, Arjantin, MLS, Rusya ve Suudi Arabistan'dan. **12.700+ oyuncu** ve **4.300+ bağlantılı kulüp çifti** (31.000+ ortak oyuncu kaydı).
- **Çok oyunculu (parti) mod:** Aynı ekranda 2-8 oyuncu. Büyük bir 3-2-1 geri sayımından sonra iki kulüp açılır ve tahmin süresi işler. Süre bitince tur sonucu pop-up'ı *tüm* ortak oyuncuları yıllarıyla listeler; doğru bilenleri işaretlersin (aynı turda birden fazla oyuncu puan alabilir). Hedef skora ilk ulaşan kazanır, beraberlikte uzatma turları oynanır.
- **Solo mod:** Süreye karşı (ya da süresiz) ortak oyuncuların adını yazarsın. İsimler aksan ve yazım hatalarına toleranslı bulanık eşleştirmeyle (Levenshtein, en az %75 benzerlik; tekil soyadı da kabul edilir) kontrol edilir. "Bulunan / toplam" sayacı canlı güncellenir.
- **Zorluk havuzları:** Kolay (Top 5 lig elit takımları), Orta (Avrupa'nın ilk 10 ligi + Kolay), Zor (dünya karması).
- **Dönem filtresi:** Tüm tarih ya da yalnızca modern dönem (iki kulüpten en az birinde 1990 ve sonrasında oynamış oyuncular).
- **Mod B ("ekstra zor"):** Ortak oyuncusu olmasa bile rastgele çiftler gelir; ortak oyuncu yoksa o turda kimse puan alamaz.
- Duyarlı, gece stadyumu temalı arayüz (cam efekti, neon vurgular, Framer Motion), isteğe bağlı ses efektleri ve konfetili podyum.

## Ekran görüntüleri

| | |
| --- | --- |
| ![Lobi (koyu)](docs/screenshots/lobby-dark.png) | ![Lobi (açık)](docs/screenshots/lobby-light.png) |
| ![Oyun ekranı](docs/screenshots/game.png) | ![Tur sonucu](docs/screenshots/round-result.png) |

---

## Teknoloji

| Katman         | Araç                                       |
| -------------- | ------------------------------------------ |
| Derleme / dev  | Vite                                       |
| Arayüz         | React + TypeScript                         |
| Stil           | Tailwind CSS (v4, `@tailwindcss/vite`)     |
| Animasyon      | Framer Motion                              |
| İkonlar        | Lucide React                               |
| Veri hattı     | Python 3.10+ (yalnızca standart kütüphane) |

## Kurulum

```bash
npm install
npm run dev        # geliştirme sunucusunu başlatır
npm run build      # tür denetimi + üretim derlemesi
```

Ortak oyuncu verisi (~4 MB) `public/data/connections.json` dosyasından sunulur ve açılışta bir kez yüklenir; bu sayede JS paketi küçük kalır (~430 kB).

## Proje yapısı

```
badgecross-321/
├── index.html
├── src/
│   ├── main.tsx / App.tsx      # uygulama girişi + lobi/oyun/kazanan yönlendirmesi
│   ├── components/             # Lobby, Game (parti), SoloGame, Winner, TeamLogo, ui
│   ├── game/                   # motor (çift kuyruğu, kazanan kuralı), bulanık eşleştirme, ses
│   ├── index.css               # Tailwind + tema değerleri
│   ├── config.ts               # arma aç/kapat ayarları
│   ├── types/game.ts           # Team, SharedPlayer, ConnectionMap tipleri
│   └── data/
│       ├── index.ts            # loadConnections(), pairKey(), getSharedPlayers(a, b, era)
│       └── teams.json          # ÜRETİLİR - elle düzenleme
├── public/data/
│   └── connections.json        # ÜRETİLİR - çalışma anında geç yüklenir
└── scripts/
    ├── build_database.py       # sınıflandırma, Wikidata çekme, birleştirme + eşleştirme hattı
    ├── check_logo_licenses.py  # arma lisans raporu
    └── data/
        ├── seed_teams.json        # kulüpler (tek doğru kaynak)
        ├── seed_players.json      # elle girilmiş kariyerler (çakışmada bunlar geçerli)
        └── wikidata_players.json  # ÜRETİLİR: Wikidata önbelleği (npm run data:fetch)
```

## Veri modeli

**`teams.json`**

| Alan         | Tür                               | Not                                      |
| ------------ | --------------------------------- | ---------------------------------------- |
| `id`         | `string`                          | snake_case, ör. `real_madrid`            |
| `name`       | `string`                          | Görünen ad                               |
| `shortName`  | `string`                          | 2-4 harflik kısaltma                     |
| `league`     | `string`                          |                                          |
| `country`    | `string`                          |                                          |
| `tier`       | `"easy" \| "medium" \| "hard"`    | Veri hattı atar                          |
| `starRating` | `number`                          | 0,5 - 5, yarım yıldız adımlarıyla        |
| `logoUrl`    | `string`                          | Yalnızca harici Wikimedia URL'si         |

`seed_teams.json` içinde bir kulüp ayrıca `tierOverride` (`"medium"` / `"hard"`) tanımlayarak ülkeye dayalı seviyeyi değiştirebilir.

**`connections.json`** (`public/data/`): anahtar, iki takım id'sinin alfabetik sırayla birleşimidir (`arsenal_chelsea`):

```json
{
  "arsenal_chelsea": [
    { "playerName": "Ashley Cole", "team1Years": "1999–2006", "team2Years": "2006–2014" }
  ]
}
```

`team1Years` her zaman alfabetik olarak ilk id'ye aittir. Id'ler alt çizgi içerdiği için **anahtarları her zaman `pairKey(a, b)` ile üret, anahtarı asla `_` karakterinden bölme.**

### Zorluk seviyeleri

| Seviye   | Kural                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------- |
| `easy`   | Top 5 lig (İngiltere, İspanya, Almanya, İtalya, Fransa) **ve** yıldız puanı ≥ 4,5               |
| `medium` | Avrupa'nın ilk 10 ligindeki diğer kulüpler                                                      |
| `hard`   | Diğer tüm Avrupa ligleri + Brezilya, Arjantin, MLS, Rusya, Suudi Arabistan                      |

Oyun modları birikimli havuz kullanır: *easy* ⊂ *medium* ⊂ *hard*. `tierOverride` ile işaretlenen kulüpler bu kuralın dışındadır.

## Veri hattı

Bağlantılar **türetilir, elle yazılmaz.** Her oyuncu kulüpleriyle birlikte bir kez listelenir; hat, kariyerleri kulüp çiftlerine çevirir ve böylece her çift tutarlı kalır.

```bash
npm run data:fetch     # önbellekte olmayan kulüplerin kariyerlerini Wikidata'dan indirir (hepsi için --refetch-all)
npm run data:build     # elle girilen seed + Wikidata önbelleğini birleştirir, teams.json ve connections.json yazar
npm run data:logos     # eksik arma URL'lerini Wikipedia API ile çözer
npm run data:logo-licenses   # arma lisans durumunu raporlar
python scripts/build_database.py --check         # yalnızca doğrulama
python scripts/build_database.py --source seed   # yalnızca elle girilen seed ile derle
```

Kulüp eklemek için `scripts/data/seed_teams.json` dosyasına ekle (id, adlar, lig, ülke, `wikiTitle`), sonra sırayla `npm run data:logos`, `npm run data:fetch` ve `npm run data:build` komutlarını çalıştır. Bir oyuncuyu düzeltmek ya da eklemek için `scripts/data/seed_players.json` dosyasını düzenleyip yeniden derle (elle girilenler Wikidata'dan önceliklidir).

> Kariyerler küçük bir elle girilmiş seed ile herkese açık **Wikidata** (CC0) verisinden gelir. Wikidata'yı topluluk düzenler: bazı dönemler eksik olabilir, tarihsiz dönemler atlanır ve özellikle az bilinen kulüpler ile yeni transferlerde hatalar olabilir.

## Görsel ve marka politikası

- Bu depoda kulüp arması dosyası tutulmaz. Armalar yalnızca harici, herkese açık Wikimedia URL'leriyle çağrılır (`.gitignore` `*.png` / `*.svg` dosyalarını engeller).
- Proje herhangi bir video oyunu serisi veya yönetim organı markasını kullanmaz ve onlarla bağlantılı değildir.
- Oyuncu adları ve kariyer bilgileri olgusal bilgidir.

## Lisans

Telif (c) 2026 Demir Cem Metin (bortemorte). Kaynak kod [MIT Lisansı](./LICENSE) ile yayımlanmıştır. Lisans yalnızca bu projenin koduna uygulanır; projenin andığı üçüncü taraf isimlerini, armalarını veya markalarını kapsamaz.

---

## Atıflar ve kaldırma talebi

- Oyuncu ve kariyer verisi: [Wikidata](https://www.wikidata.org) (CC0) ve küçük, elle hazırlanmış bir seed.
- Kulüp armaları Wikimedia'dan bağlantıyla gösterilir ve ilgili hak sahiplerine aittir. 1. FC Köln arması Wikimedia Commons kaynaklıdır ve [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) lisanslıdır; atıf, dosyanın Wikimedia Commons sayfasında adı geçen yazara aittir.
- Bir arma ya da başka bir içeriğin kaldırılmasını isteyen hak sahipleri lütfen <https://github.com/bortemorte/badgecross-321/issues> adresinden bir issue açsın. Armalar `src/config.ts` içinde kulüp bazında (`HIDDEN_LOGO_TEAMS`) ya da tamamen (`SHOW_LOGOS`) kapatılabilir.

---

**Sorumluluk reddi:** BadgeCross 321, eğlence ve eğitim amacıyla hazırlanmış bağımsız, ticari olmayan bir hayran projesidir. Tüm kulüp adları, logolar ve oyuncu istatistikleri ilgili sahiplerine aittir ve herkese açık harici bağlantılarla gösterilir.
