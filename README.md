# 🌸 Kazanime — Refactor Multi-Halaman

Refactor dari `index-final-v4.html` (±3.850 baris CSS/HTML/JS campur) menjadi
proyek multi-halaman berbasis **ES Modules**, dengan pemisahan **data ↔ UI**,
satu **format anime yang dinormalisasi**, dan (di Tahap D) **backend scraper**
beradapter.

| Tahap | Isi | Status |
|---|---|---|
| **A** | Pecah struktur halaman + CSS, komponen bersama (navbar, footer, modal, toast), tema | ✅ Selesai |
| **B** | Layer API (`js/api/`: cache, timeout, retry, fallback), auth & bookmark, pencarian, data homepage, jadwal WIB, status API | ✅ Selesai |
| **C** | `watch.html`: satu player + fallback server otomatis, episode, info, download, rekomendasi | ✅ Selesai |
| **D** | Backend Express + adapter `animexin` / `kuramanime` + fallback metadata (satu project Vercel) | ✅ Selesai |
| **D+** | Perbaikan 22 Okt 2026: player memutar server **hasil scraping lebih dulu** untuk semua anime; MegaPlay (`megaplay.buzz`) jadi cadangan; perkiraan jumlah episode saat AniList mati | ✅ Selesai |
| **D++** | Perbaikan 22 Okt 2026 (2): **Samehadaku** (anime Jepang, Sub Indo) menggantikan Kuramanime; tombol **Server 1, 2, …**; **Jadwal Rilis** dari Samehadaku + AnimeXin (`/api/anime/schedule`); poster donghua Kitsu → **Bangumi** → **MangaBaka**; donghua cadangan via Kitsu & bergambar; cadangan Vidnest/TryEmbed | ✅ Selesai |
| **E** | Perbaikan 22 Okt 2026 (3): **Genre & Jadwal di atas** beranda (hasil genre langsung di bawah tombol); server cadangan #2 → **ReAnime**, + tombol **AniZone "Multi Sub"** (player HLS bawaan + proxy); **tombol bookmark kartu** di pojok poster; **ikon** pengganti emoji; font **Figtree + Bricolage Grotesque**; donghua + **Anichin**; Sub Indo + **Otakudesu**, **Anoboy** & **Sakunime** (robots.txt fail-closed) + **hianime.ro**; **Jikan dihapus** | ✅ Selesai — lihat [Batasan Cloudflare](#-batasan-cloudflare-dicek-22-okt-2026) |
| **F+** | Subtitle lokal untuk pemutar HLS: pilih `.srt` / `.vtt` di browser, konversi SRT→WebVTT, ganti/hapus track; tidak diunggah | ✅ Selesai |
| **G** | Penguatan feed Sub Indo 23 Okt 2026: verifikasi beranggaran waktu, batas kandidat per situs, fallback episode sebelumnya, ringkasan & tombol coba lagi per panel, panel gagal ringkas dengan diagnosis tergabung dan tautan "Buka situs" (tanpa bypass) | ✅ Selesai |
| **H** | Pengganti saat sumber gagal 23 Okt 2026: **AnimeKu** (`ww2.animeku.lol`) dan **Oploverz** (`oploverz.ch`, dikenal juga sebagai Animeloverz) sebagai adapter penuh + panel Sub Indo cadangan; bukti Sub Indo tetap per episode | ✅ Selesai |
| **I** | Katalog 23 Okt 2026: panel Sub Indo tinggal **AnimeKu** + **Oploverz** (Samehadaku, Sakunime, Otakudesu, Kuramanime tidak lagi jadi panel); endpoint **`/api/anime/browse`**; halaman baru **Jelajah** (`katalog.html`) dengan tiga tab (AnimeKu / Oploverz / Donghua), bagian berurutan, filter genre, dan Coming Soon dari metadata | ✅ Selesai |
| **J** | 24 Okt 2026: **verifikasi per episode dihapus** — panel beranda menampilkan katalog AnimeKu & Oploverz apa adanya (tanpa batas waktu, tanpa "tanpa bukti"), plus tombol **Tampilkan lebih banyak** di tiap panel; **Jelajah** kembali punya tombol expand per bagian (tetap dengan **Lihat Semua** → `?filter=<bagian>`) | ✅ Selesai |
| **K** | 24 Okt 2026 (lanjutan): **menu genre situs** (±70 chip jadi satu tombol), **Donghua dari AnimeKu & Oploverz**, **auto refresh AnimeKu & Oploverz** (percobaan ulang otomatis untuk timeout/jaringan/5xx, muat ulang saat jaringan kembali/tab aktif/data basi, cadangan lokal `kz:donghua-last`, tombol **Muat ulang** di bagian Donghua), Sub Indo tahan jaringan ponsel | ✅ Selesai |
| **L** | 24 Okt 2026 (putaran 6): **filter genre ringkas** — genre situs (AnimeKu/Oploverz) pindah dari panel ±80 tombol ke satu `<select>` di kartu **Tahun/Musim/Urutkan** (`#genreSite`, `<optgroup>` per situs, daftar baru diminta saat disentuh, cache `kz:site-genres`); **Sub Indo diprioritaskan** — server **AnimeKu & Oploverz** selalu dicoba dan tampil paling depan di daftar server, sumber sudah ada baru menambah keduanya | ✅ Selesai |
| **M** | 24 Okt 2026 (putaran 7): **pencarian header menggabungkan AnimeKu & Oploverz** — grup "AnimeKu & Oploverz" di autocomplete (maks 3 judul/situs, kartu langsung memutar episode) + bagian **"Langsung dari AnimeKu & Oploverz"** di halaman hasil pencarian | ✅ Selesai |
| **N** | 24 Okt 2026 (putaran 8): **genre situs hanya di Jelajah** (`#genreSite` dihapus dari beranda), **status backend tidak nyangkut "Offline"** (tes ulang ikut mengulang sumber `offline`), **sandbox & tombol pop-up dihapus total** diganti **lapisan anti-iklan** satu klik + tombol **Pemutar Eksternal**, dan **dua server Sub Indo berlabel AnimeKu & Animeloverz** di paling depan | ✅ Selesai |
| **O** | 24 Okt 2026 (putaran 9): **tata letak ponsel/Android** — menu akun tidak lagi melayang & terpotong (`overflow-x:clip` + sheet `position:fixed`, ditutup saat digulir), **tombol player tidak saling menimpa** (grid 2 kolom), **panel Server Streaming pindah ke bawah player** dengan tombol berjejer, urutan **server → judul + chip info → episode → sinopsis** | ✅ Selesai |

---

## 📁 Struktur folder (final)

Tanda: ✅ sudah ada & berfungsi · 🅒 baru/diubah di Tahap C · 🅓 baru/diubah di Tahap D · 🅔 baru/diubah di Tahap E (22 Okt 2026) ·
🅕 baru/diubah di Tahap F — Subtitle Indonesia (AI) · 🅖 subtitle lokal browser (22 Okt 2026) ·
🅗 feed Sub Indo per sumber (23 Okt 2026, verifikasi dihapus 24 Okt 2026) · 🅘 katalog Jelajah (23 Okt 2026) ·
🅙 permintaan 24 Okt 2026: pencarian per sumber, Donghua AnimeKu, semua genre, halaman Bookmark, lapisan efek, proteksi pop-up
🅚 permintaan 24 Okt 2026 (lanjutan): **Jadwal & Genre di paling atas**, paragraf pengantar Sub Indo dihapus, **sort Tahun/Musim/Urutan** di genre, genre **AnimeKu** (23 slug) & **Oploverz** (80 genre + 24 musim), Donghua di **kedua** situs
🅛 putaran 6 (24 Okt 2026): genre situs jadi **satu `<select>`** di kartu filter (beranda ringan) + **server Sub Indo AnimeKu & Oploverz** diprioritaskan di player
🅜 putaran 7 (24 Okt 2026): pencarian header & halaman hasil juga memakai **AnimeKu & Oploverz** (bukan hanya AniList/Kitsu)
🅝 putaran 8 (24 Okt 2026): **genre situs pindah ke Jelajah saja**, **sandbox/pop-up dihapus** → lapisan anti-iklan + pemutar eksternal, **2 server Sub Indo berlabel** (AnimeKu & Animeloverz), status backend bisa dites ulang
🅞 putaran 9 (24 Okt 2026): **tata letak ponsel** — menu akun, tombol player, dan panel server dirapikan (server di bawah player, episode di bawahnya)
🅠 24 Okt 2026: **tab Donghua diperluas** — Donghua di **HiAnime** (7 benih terverifikasi) & **Donghua di AnimeXin** (katalog situs)
🅟 putaran 10 (24 Okt 2026): **akun tahan banting** (nama tanpa beda huruf, cadangan otomatis, cadangan/pulihkan berkas + kode), **server akun opsional** (file/Redis), foto avatar terverifikasi, **judul di atas player**, tab **AnimeKu/Oploverz** di pencarian
🅠 putaran 12 (24 Okt 2026): **Mode Aman dihapus** → **penahan tab baru selalu aktif** (sandbox tanpa `allow-popups`), **layar penuh standar pemutar** (berputar lanskap + rotasi CSS bila kunci orientasi ditolak), **Sub Indo konsisten tiap episode** (cache padanan per sesi + coba ulang sumber Sub Indo)
🅢 putaran 14 (24 Okt 2026): **baris “Cek pilihan subtitle” dihapus** (nomor episode kini chip kecil di bawah judul), **polesan tampilan desktop** halaman nonton (judul + aksi sejajar, panel server/details lebih lega), **tombol “Suka” dengan hitungan live (“Jejak”)** — satu suka per pengunjung per episode, `GET/POST /api/reactions`, penyimpanan file/Redis/off, tetap jalan dengan jejak lokal bila server mati
🅣 putaran 15 (24 Okt 2026): **sandbox hanya untuk server Sub Indo** (AnimeKu & Oploverz) — server luar (AniList/Kitsu, ReAnime, AniZone) dimuat **tanpa sandbox** supaya video Sub English muncul, dan tiap server luar punya tombol **“Matikan blokir”** (`#btnAdBlockToggle`, diingat di `kz:adblock-off`)
🅤 putaran 16 (24 Okt 2026): **tombol Sub Indo selalu tampil** (AnimeKu & Animeloverz) — bila sumber tidak terjangkau, tombol bertanda **“tidak terjangkau”** dan bisa diklik untuk **mencari ulang** (tanpa memuat ulang halaman)
🅥 putaran 17 (24 Okt 2026): **AniZone (“Multi Sub”) & ReAnime dihapus** — backend selalu ditolak Cloudflare 403 sehingga dua tombol itu tidak pernah bisa memutar; server cadangan kini **MegaPlay, Vidnest, TryEmbed**
🅡 putaran 13 (24 Okt 2026): **tawaran pelepas pengaman dihapus** (tautan “Muat ulang tanpa pengaman” + ingatan host `kz:no-sandbox` — sekali klik dulu membuat iklan bisa membuka tab lagi), **daftar blokir iklan diperluas** (70 host / 13 pola, klien = server), **server berisiko ditaruh paling belakang** supaya pemutaran otomatis memakai host bersih

```
kazanime/
├── index.html                 ✅🅔🅚🅝 homepage: hero, JADWAL, GENRE (filter Tahun/Musim/Urutan + hasil + 19 genre AniList; genre situs hanya di katalog.html), SUB INDO (per sumber, + kolom cari), ongoing, populer, baru rilis, donghua
├── watch.html                 ✅🅒🅞🅣 halaman nonton: watch.html?title=...&ep=1&mal=...&anilist=...[&kitsu=][&slug=&src=] (panel server `.server-bar` di bawah player, daftar episode di sidebar, tombol **Matikan blokir** `#btnAdBlockToggle` khusus server luar)
├── search.html                ✅ ?q=... · ?browse=ongoing|popular|new|donghua · ?genre=Action (+ &sort= &format= &source=)
├── katalog.html               ✅🅘🅙🅚 Jelajah: ?source=…&genre=<slug>&year=<yyyy>&season=<winter|spring|summer|fall>&filter=<bagian>&q=<kata kunci>; bagian berurutan + expand + Lihat Semua + kolom cari
├── bookmark.html              🅙 halaman Bookmark sendiri: cari, urutkan, hapus dari daftar (menggantikan section beranda & tautan navbar)
├── README.md                  ✅🅓
├── package.json               🅓🅔 dependency backend (cheerio/Express/Undici/fetch-socks/tough-cookie; Playwright opsional), skrip dev/start/test/check:sources
├── package-lock.json          🅓
├── vercel.json                ✅🅓🅕 header keamanan + rewrite /api/* → Function + maxDuration 60 dtk (bagian subtitle AI)
├── .env.example               🅔🅕🅟 semua environment variable (opsional) beserta default-nya (+ GEMINI_*, ACCOUNT_STORE, nilai kosong)
├── .gitignore                 🅔🅟 (node_modules, .env, .vercel, .scraper-data, .data)
├── api/
│   └── index.js               🅓 Vercel Function: `export default createApp()`
├── assets/
│   └── avatars/               🅟 7 ilustrasi avatar 320×320 (JPG) + 7 kartu SVG cadangan; dipakai bila foto Kitsu tidak tersedia/offline
├── css/
│   ├── base.css               ✅🅔 reset, variabel (+ --font-body/--font-display), 7 tema, ikon .ic, keyframes, partikel tema
│   ├── components.css         ✅ navbar, dropdown, card, skeleton, modal, toast, API status, footer, keterangan section, panel Sub Indo per sumber (+ status & retry)
│   ├── home.css               ✅🅚🅝 hero, genre (+filter Tahun/Musim/Urutan; gaya `#genreSite`/`.genre-filter--site` dihapus), jadwal
│   ├── search.css             ✅ tab sumber, filter, muat lagi
│   ├── katalog.css            ✅🅘🅙 blok bagian, tombol expand, tautan "Lihat Semua" (.see-all), pemilih genre, kolom cari
│   ├── bookmark.css           🅙 toolbar cari/urutkan halaman Bookmark (variabel tema)
│   └── watch.css              ✅🅒🅝🅞 player, `.server-bar` berjejer 2 kolom, episode, info, download, platform legal (+ urutan mobile putaran 9), lapisan anti-iklan `.player-ad-shield`
├── js/
│   ├── theme-preload.js       ✅ script klasik di <head>: pasang tema sebelum render (anti-kedip)
│   ├── config.js              ✅🅓🅔🅕🅙 konstanta UI + API_CONFIG (backend.enabled: true), CACHE_TTL, SCHEDULE + STREAMING_SERVERS, PLAYER (hls, aiSubtitle, adShield, siteLabels AnimeKu/Animeloverz, subtitlePriority/referrerPolicy) & SUB_INDO (24 hasil, 6 kartu cuplikan), GENRES (18 genre AniList + Isekai)
│   ├── routes.js              ✅🅒 pembuat/pembaca URL watch & search (filter di URL, batas nomor episode)
│   ├── data/
│   │   └── fallback.js        ✅ data cadangan offline (format ternormalisasi)
│   ├── api/                   ← SATU-SATUNYA tempat request jaringan
│   │   ├── normalize.js       ✅🅒 KONTRAK format Anime (+ field detail) + helper label, isSameAnime, airedEpisodeCount
│   │   ├── http.js            ✅🅓 fetchJSON: timeout, retry, cache Map+sessionStorage, dedupe, throttle, circuit breaker
│   │   ├── retry.js           ✅🅚 denganAutoRetry: percobaan ulang khusus kegagalan sementara (timeout/jaringan/5xx/circuit) — 403/429/challenge tidak pernah diulang
│   │   ├── anilist.js         ✅🅒 GraphQL (homepage gabungan, search, jadwal) + detail+rekomendasi dalam 1 query
│   │   ├── kitsu.js           ✅🅒 Kitsu (JSON:API, simple GET) + detail dengan mapping id MAL/AniList
│   │   ├── sources.js         ✅🅓🅔🅕 klien backend /api/anime/* + /api/stream/servers + /api/stream/subai (aktif; mati otomatis bila /api tidak ada) + normalisasi server/download
│   │   ├── streams.js         🅒🅓🅔 server streaming per episode (config + slot penyedia + SEMUA situs backend yang cocok), link download
│   │   ├── subindo.js         ✅🅗 katalog Sub Indo per sumber tanpa verifikasi episode (24 Okt 2026): pengelompokan, dedupe, `sourceIds`, batas 24
│   │   ├── accounts.js        🅟 klien `/api/accounts/*` — status, register, login, me, sync; token Bearer di localStorage
│   │   └── index.js           ✅🅓 FASAD untuk UI: rantai fallback (donghua: backend → AniList CN) + getWatchData + getSubIndoHomeSources
│   ├── services/
│   │   ├── storage.js         ✅ localStorage aman
│   │   ├── theme.js           ✅ 7 tema + partikel
│   │   ├── hash.js            ✅ SHA-256 (Web Crypto + cadangan JS murni untuk akses via IP LAN)
│   │   ├── auth.js            ✅ login/daftar/avatar (kompatibel data lama, password di-hash + migrasi otomatis)
│   │   ├── bookmark.js        ✅ bookmark per akun (format lama tetap terbaca) + event lintas tab
│   │   ├── account-backup.js  🅟 cadangkan/pulihkan akun: bundel .json + kode sinkron KZ1-/KZ1Z- (batas 50 akun, 5 MB)
│   │   ├── account-sync.js    🅟 lokal dulu → server bila aktif: dorong/tarik bookmark & avatar, tombol Sinkron Sekarang
│   │   └── history.js         🅒 riwayat tontonan lokal (penanda episode yang sudah ditonton)
│   ├── ui/
│   │   ├── dom.js             ✅ html`` ber-escape otomatis, delegate, fallback gambar
│   │   ├── layout.js          ✅ app shell bersama: menyambungkan UI ↔ auth/bookmark
│   │   ├── navbar.js          ✅
│   │   ├── footer.js          ✅ (+ tombol "📡 Status API")
│   │   ├── modal.js           ✅ manajer modal (Esc, backdrop, focus trap)
│   │   ├── theme-modal.js     ✅
│   │   ├── auth-modal.js      ✅ UI modal masuk/daftar/ganti avatar
│   │   ├── account-modal.js   🅟 modal Cadangkan/Pulihkan akun (unduh berkas, kode sinkron, pratinjau pemulihan)
│   │   ├── toast.js           ✅
│   │   ├── card.js            ✅🅒 (+ episode tujuan per kartu: "Baru Rilis" → episode terbaru)
│   │   ├── hero.js            ✅
│   │   ├── skeleton.js        ✅
│   │   ├── schedule.js        ✅ jadwal (link + nomor episode, kerangka loading)
│   │   ├── notice.js          ✅ keterangan "data cadangan" + tombol Coba lagi
│   │   ├── search-dropdown.js ✅🅔🅜 autocomplete AniList + Kitsu + **AnimeKu & Oploverz** (bertahap, bisa dibatalkan, keyboard, ARIA)
│   │   ├── search-suggest.js  🅜 pengelompokan saran pencarian (metadata vs situs) — murni, bisa diuji tanpa DOM
│   │   ├── api-status.js      ✅ widget status sumber data
│   │   ├── player.js          🅒🅔🅕🅖🅝🅣 SATU player: iframe (sandbox HANYA untuk server Sub Indo; server luar tanpa sandbox) ATAU video HLS (hls.js / HLS native), lapisan anti-iklan `#playerAdShield` + tombol **Matikan blokir** khusus server luar (`#btnAdBlockToggle`), `externalUrl()`/`currentServerName()`, mirror, status, tombol server, fallback otomatis, postMessage, subtitle AI & lokal
│   │   ├── ai-subtitle.js     🅕 "Subtitle Indonesia (AI)": track AI (TextTrack/VTTCue) per bagian, subtitle bawaan disembunyikan, pilihan pengguna dihormati
│   │   ├── local-subtitle.js  🅖 pilih .srt/.vtt lokal, konversi SRT→WebVTT, track browser + cleanup object URL; tanpa upload
│   │   ├── icons.js           🅔 ikon garis Lucide (ISC) pengganti emoji: icon() + hydrateIcons() untuk HTML statis
│   │   ├── episode-list.js    🅒 tombol episode (link asli), tab rentang >100 ep, input manual, penanda ditonton
│   │   └── download-list.js   🅒🅓 daftar link download per kualitas (+ format & bahasa subtitle dari backend)
│   ├── vendor/
│   │   └── hls.min.js         🅔 hls.js 1.7.3 (Apache-2.0, LICENSE-hls.js.txt) — dimuat malas saat server HLS diputar
│   ├── home.js                ✅🅓🅔🅗🅚🅝 homepage (feed Sub Indo: ringkasan + coba lagi per panel; genre AniList → hasil di bawah tombol + filter Tahun/Musim/Urutan; panel Donghua AnimeKu & Oploverz + **auto refresh**; kartu donghua backend → episode terbaru)
│   ├── search.js              ✅🅓 pencarian & "Lihat Semua"
│   ├── katalog.js             ✅🅘🅙🅚🅠 Jelajah: tab AnimeKu/Oploverz/Donghua (bagian boleh menunjuk sumber lain, mis. HiAnime/AnimeXin), bagian ringkas 6 kartu + expand + Lihat Semua, Muat Lagi, genre + Tahun/Musim (Oploverz), pencarian per sumber, percobaan ulang otomatis
│   ├── bookmark.js            🅙 halaman Bookmark: baca services/bookmark.js, cari & urutkan, ajakan login
│   └── watch.js               ✅🅓🅕🅝 halaman nonton (dua server Sub Indo berlabel AnimeKu/Animeloverz dulu lewat `firstPerSite`, lalu Multi Sub & lainnya; tombol Pemutar Eksternal) + getAiSubtitlePart ke player
└── server/                    🅓 backend Node.js + Express
    ├── app.js                 createApp(): /api/health, /api/bot, /api/anime/*, /api/stream/*, error handler, rate limit masuk (+ klien Gemini bila GEMINI_API_KEY ada 🅕)
    ├── index.js               server LOKAL: API + file frontend (`npm run dev`)
    ├── config.js              semua konstanta backend (+ override lewat env; AI_SUBS 🅕)
    ├── routes/
    │   ├── anime.js           5 endpoint + validasi + header cache CDN
    │   ├── stream.js          🅔🅕 /api/stream/servers (ReAnime + AniZone) · /hls (proxy HLS bertanda tangan) · /sub (ASS/SRT → WebVTT) · /subai (Subtitle Indonesia AI)
    │   └── accounts.js        🅟 /api/accounts/status|register|login|me|sync|logout (503 + alasan bila ACCOUNT_STORE kosong)
    ├── lib/
    │   ├── fetcher.js         SATU-SATUNYA request keluar: allowlist+redirect aman, robots, proxy, throttle/concurrency, cookies, timeout/retry terbatas; challenge berhenti tanpa retry
    │   ├── proxy-manager.js   proxy HTTP(S)/SOCKS4a/5/5h, health TCP, rotasi terkonfigurasi, cooldown; tanpa direct fallback bila proxy mati
    │   ├── cookie-manager.js  jar tough-cookie per sumber/domain, persistensi AES-256-GCM opsional
    │   ├── fingerprint-manager.js BrowserContext stabil & transparan (UA bot, tanpa stealth)
    │   ├── browser-automation.js Playwright opsional, host allowlist; hanya rendering JS eksplisit, bukan fallback challenge
    │   ├── request-manager.js cache TTL yang ada, backoff terbatas, throttle + semaphore per host
    │   ├── challenge-handler.js deteksi CAPTCHA/403/429/security challenge dan cooldown tanpa solver/retry
    │   ├── stream-proxy.js    🅔 tanda tangan HMAC URL proxy, penulisan ulang playlist m3u8, konversi ASS/SRT → WebVTT
    │   ├── anx-signer.js      tanda tangan AnxGuard untuk animasi API Anime X Nonton (HKDF `h91b`, AES-256-GCM, cert-lock) — hanya dipakai mode `live`, lihat `docs/ANIMEXNONTON.md`
    │   ├── account-store.js   🅟 penyimpanan akun server: file JSON atomik / Redis REST (Upstash, Vercel KV) / memory; scrypt + token HMAC
    │   ├── reaction-store.js  🅢 hitungan "Suka/Jejak" per episode: file JSON atomik / Redis REST / memory / off; satu suka per pengunjung
    │   ├── gemini.js          🅕 klien Gemini API (generateContent): model utama → cadangan, pendinginan kuota/key, thinking minimal
    │   ├── subtitle-ai.js     🅕 VTT → bagian (±2 per episode), prompt "nomor|teks", validasi jawaban, cache & dedupe per instance
    │   ├── robots.js          parser & pencocok robots.txt (RFC 9309) + cache; dipakai hanya saat mode enforce/warn
    │   ├── subtitle-evidence.js bukti Sub Indo per episode (track/judul/download/label/deskripsi) — wajib sebelum `lang: 'id'`
    │   ├── rate-limit.js      throttle per host, circuit breaker, rate limit per IP
    │   ├── cache.js           cache TTL + LRU + dedupe + stale-if-error
    │   ├── concurrency.js     🅚 mapLimit(): tugas async paralel berbatas, hasil tetap urut (pencarian donghua)
    │   ├── anime.js           makeAnime()/makeEpisode(): format SERAGAM untuk frontend
    │   ├── slug.js            slug "sumber~path" (animexin~soul-land-2…)
    │   ├── text.js            helper urai teks (episode, status, format, URL, judul)
    │   └── errors.js          error bertipe → status HTTP & pesan ramah
    ├── sources/
    │   ├── index.js           registry + aggregator + fallback (menambah sumber = 1 file + 1 baris)
    │   ├── animexin.js        adapter AnimeXin — donghua (katalog + `browseDonghua` = `latest`) + mirror HTML/Base64/URL/meta (tidak fetch hoster) + jadwal
    │   ├── samehadaku.js      adapter Samehadaku — anime Jepang Hardsub Indonesia; embed publik + fallback player_ajax yang eksplisit
    │   ├── animeonsen.js      adapter API AnimeOnsen — OAuth/search token/episode + HLS/native video dan subtitle soft; opt-in fail-closed
    │   ├── kusonime.js        pencarian paket download terpisah — kandidat Romaji + cocok judul exact; hanya halaman lewat robots gate
    │   ├── anoboy.js          adapter Anoboy — anime Jepang, server dari `data-url`; klaim Sub Indo dari bukti halaman episode
    │   ├── sakunime.js        adapter Sakunime — anime Jepang, `data-default` eksplisit; `serverId` opaque diabaikan; bukti dari judul episode
    │   ├── otakudesu.js       🅔 adapter Otakudesu — anime Jepang Hardsub Indonesia (diblokir Cloudflare untuk IP pusat data, lihat batasan)
    │   ├── animeku.js         adapter AnimeKu — kartu rilis terbaru → slug seri; judul episode tanpa "Sub Indo" tidak diklaim Indonesia
    │   ├── animexnonton.js    ⚪ adapter API Anime X Nonton (sumber APK Miku Moe 3.6) — **default `off`**: `capture` membaca snapshot tangkapan sendiri, `live` menunggu `ANX_CANONICAL_TEMPLATE`; peta: `docs/ANIMEXNONTON.md`
    │   ├── oploverz.js        adapter Oploverz (Animeloverz) — kartu `article.bs`, daftar episode `.eplister`, server `#embed_holder`; tanpa klaim bahasa otomatis — peta lengkap: `docs/OPLOVERZ.md`
    │   ├── hianime.js         🅔 adapter hianime.ro — anime Jepang, subtitle Inggris (REST otakuthemes)
    │   └── metadata.js        fallback API publik Kitsu → AniList (Jikan dihapus) + poster Kitsu → Bangumi → MangaBaka
    ├── providers/             🅔 penyedia server berbasis id/judul (bukan katalog)
    │   ├── index.js           registry + cache + status per penyedia
    │   ├── reanime.js         ReAnime: /api/flix/<id AniList>/<ep> → embed flixcloud (Sub English)
    │   ├── anizone.js         AniZone: pencarian → halaman episode → HLS + subtitle multi-bahasa
    │   └── match.js           pencocokan judul (2nd Season = Season 2 = II)
    ├── scripts/
    │   ├── check-sources.js   `npm run check:sources [-- --live]`: laporan robots/ToS/kesehatan sumber
    │   └── check-subtitle-evidence.js `npm run check:subindo`: bukti Sub Indo per halaman episode (fixture, offline)
    └── test/                  `npm test` (node:test) + fixtures/ (HTML/JSON asli dipangkas; Otakudesu anime/episode = rekonstruksi struktur)
```

---

## ▶️ Menjalankan secara lokal

> ⚠️ **Jangan buka lewat `file://`** (klik dua kali file HTML). ES Modules diblokir
> browser di `file://`, dan AniList menolak request tanpa header `Referer`
> (halaman `file://` tidak mengirim Referer). Gunakan server lokal.

**Lengkap (frontend + backend scraper)** — butuh **Node.js ≥ 20.18**:

```bash
cd kazanime
npm install
npm run dev        # → http://localhost:3000  (auto-restart saat file server/ berubah)
# npm start        # sama, tanpa watch
# PORT=3001 npm run dev   # bila port 3000 terpakai (PowerShell: $env:PORT=3001; npm run dev)
```

Satu server melayani halaman (`index.html`, `watch.html`, `search.html`, `katalog.html`, `css/`, `js/`) **dan** `/api/*`.
Sumber default tidak membutuhkan API key. AnimeOnsen opsional memerlukan kredensial resmi dan allowlist host media yang dikonfirmasi operator; lihat `.env.example`.

**Frontend saja (tanpa Node)** — tetap berjalan normal, fitur backend mati otomatis:

```bash
python -m http.server 5500          # atau: npx serve -l 5500 .  · atau VS Code Live Server
```

Server statis membalas 404 (non-JSON) untuk `/api/...` → frontend menandai backend "tidak ada"
untuk halaman itu (1 request), section Donghua memakai AniList, bagian download menampilkan
"belum tersedia" tanpa pesan error. Ingin Live Server **dan** backend sekaligus? Jalankan
`CORS_ORIGINS=http://127.0.0.1:5500,http://localhost:5500 npm run dev`, lalu isi `API_CONFIG.backend.baseUrl`
dengan `'http://localhost:3000'` di `js/config.js`.

Yang bisa dicoba (Tahap D):
- `/` → section **Donghua** berisi rilis terbaru AnimeXin (via backend); klik kartu → episode terbaru diputar dengan Multi Sub lebih dulu bila tersedia, bahasa lain tetap sebagai opsi + link download
- `/api/anime/latest` · `/api/anime/search?q=soul%20land` · `/api/anime/animexin~soul-land-2-the-peerless-tang-clan` · `/api/anime/animexin~soul-land-2-the-peerless-tang-clan/episode/175`
- `/api/health` (status sumber, robots, circuit, cache) · `/api/bot` (info bot untuk admin situs sumber)
- `npm run check:sources -- --live` → laporan robots.txt/ToS + uji ambil data tiap sumber
- `npm run check:subindo` → bukti Sub Indo **per halaman episode** dari fixture: judul/deskripsi yang dikutip,
  label download, label server — plus kontrol negatif dari situs yang sama (offline)
- `npm test` → 340 unit test backend + helper UI frontend (tanpa internet)

Yang bisa dicoba (Tahap C):
- klik kartu mana pun → `watch.html`: player, daftar episode asli, info + sinopsis, rekomendasi
- `/watch.html?title=One%20Piece&ep=1100&anilist=21&mal=21` — 1000+ episode → tab rentang 1–100, 101–200, ...
- `/watch.html?mal=52991` — hanya id MAL → server 2 langsung diputar, id AniList dicari otomatis
- `/watch.html?title=Frieren` — hanya judul → id dicari lewat AniList → Jikan → Kitsu
- pilih episode / ◀ ▶ / ⟳ Server Lain, centang **Auto-next**, bookmark dari halaman nonton

Yang bisa dicoba (Tahap B):
- `/` — homepage dengan data live, genre, jadwal WIB (scroll ke bawah), bookmark setelah login
- ketik di kotak cari (min. 2 huruf) → dropdown MAL + Kitsu + AniList; ↑/↓ lalu Enter
- `/search.html?q=one piece` — tab sumber, urutan, filter format, "Muat Lebih Banyak", + bagian **Langsung dari AnimeKu & Oploverz** (24 Okt 2026, putaran 7)
- `/search.html?browse=ongoing` · `?browse=new` · `?browse=donghua` · `?genre=Isekai`
- `/katalog.html` — **Jelajah**: AnimeKu (Terbaru → New Anime Populer → Top Favorit → Coming Soon → Complete),
  tiap bagian ringkas 6 kartu + tombol **Tampilkan lebih banyak** + tautan **Lihat Semua**; tab **Oploverz** (Terbaru → Populer → Rating Tertinggi →
  Ongoing → Completed → Movie) dengan **filter genre**; tab **Donghua** (rilis terbaru)
- footer → **📡 Status API** untuk mengecek ulang semua sumber

Membuka dari HP di jaringan yang sama (`http://192.168.x.x:5500`) juga didukung: login tetap
bekerja karena hash password memakai cadangan JavaScript bila Web Crypto tidak tersedia.

**Menguji fallback:** DevTools → Network → klik kanan request `graphql.anilist.co` →
*Block request domain* → reload. Section otomatis pindah ke Kitsu; blokir semua
domain API untuk melihat data cadangan + tombol "Coba lagi".
Cache tersimpan di **sessionStorage** (hilang saat tab ditutup); untuk memaksa data baru,
tutup tab atau hapus kunci `kz:cache:*` di DevTools → Application.

---

## 🔌 Lapisan data (Tahap B)

```
UI (home.js, search.js, ui/*)
      │  hanya memanggil fungsi di js/api/index.js, menerima objek Anime
      ▼
api/index.js  ── rantai fallback: AniList → Kitsu → data statis   (Jikan/MAL dihapus 22 Okt 2026)
      │
anilist.js · kitsu.js · sources.js   (normalisasi → createAnime())
      │
api/http.js  ── fetchJSON(): satu-satunya fetch()
```

| Fitur | Detail |
|---|---|
| Timeout | AbortController sungguhan (AniList 8 dtk, Kitsu 7 dtk, autocomplete 6 dtk) |
| Retry | 1× untuk error jaringan / 5xx / 429 (hormati `Retry-After`); timeout tidak diulang |
| Cache | Map + sessionStorage, berisi data yang **sudah dinormalisasi** (kecil). Homepage 15 mnt, jelajah/cari 10 mnt, jadwal 60 mnt |
| Dedupe | Hero + 4 section homepage memakai **1 request AniList** yang sama |
| Circuit breaker | Sumber yang gagal dilewati 90 dtk (juga di halaman lain) → fallback instan; tombol "Coba lagi" membukanya |
| Pesan error | `friendlyError()` → kalimat Bahasa Indonesia (offline, timeout, 403, 429, 5xx, ...) |
| Status API | Diambil dari request yang benar-benar dipakai; hanya sumber yang belum terpakai yang di-ping ringan |

Jumlah request saat membuka homepage pertama kali: **1 AniList** (+1 ping ringan Kitsu untuk
widget status, sekali per sesi). Reload / kembali ke homepage: **0 request** (cache).
File asli: ±12 request setiap kali dibuka, login, atau logout.

**Menambah sumber metadata baru:** buat `js/api/<sumber>.js` yang mengembalikan
`{ items: Anime[], hasNext }` lewat `createAnime()`, lalu tambahkan langkahnya di rantai
yang relevan di `js/api/index.js`. UI tidak perlu diubah.

---

## 🌸 Feed Sub Indo di beranda

Section **Anime Jepang Sub Indo** tepat di bawah hero tetap dipisah per situs.
`GET /api/anime/latest-subindo` mengirim judul terbaru **AnimeKu** dan **Oploverz**;
beranda menampilkannya apa adanya, tanpa pemeriksaan episode.

> **24 Okt 2026 — verifikasi per episode dihapus** (permintaan pengguna: *"hapus fitur ini,
> tidak perlu pencocokan filter; AnimeKu & Oploverz sudah situs Sub Indo dengan
> ekosistemnya sendiri"*). Panel tidak lagi memanggil endpoint episode, tidak punya batas
> waktu, dan tidak menyembunyikan judul "tanpa bukti". `SUB_INDO` (`js/config.js`) kini
> hanya berisi `resultLimit: 24` dan `previewLimit: 6`.

| Aspek | Perilaku |
|---|---|
| **Sumber panel** | Hanya **AnimeKu** lalu **Oploverz** (`SUB_INDO_LATEST_SOURCE_ORDER`). Samehadaku, Sakunime, dan Otakudesu tidak lagi menjadi panel (adapter mereka masih ada sebagai opt-in); **Kuramanime & Anichin sudah dihapus** (putaran 20). `js/home.js` juga menyaring `PANEL_SOURCE_IDS` = `animeku`/`oploverz` sebagai jaring pengaman untuk respons lama di cache CDN/browser. |
| **Tampilan panel** | **6 kartu** (`SUB_INDO.previewLimit`) + tombol **Tampilkan lebih banyak (24)** yang langsung membuka sisa judul yang sudah dimuat (tanpa request baru; tombol berubah jadi **Tampilkan lebih sedikit**) + tautan **Lihat Semua** (`.see-all`) menuju `katalog.html?source=<situs>`. |
| Ringkasan | "N situs · N judul" dihitung dari respons backend, bukan teks statis; daftar feed di intro juga dari backend. |
| **Tanpa pemeriksaan** | `groupSubIndoSources()` hanya mengelompokkan, membuang duplikat (slug/judul), dan memotong ke `resultLimit`. Tidak ada `getEpisode`, `timeBudgetMs`, `maxChecks`, atau label "terverifikasi"/"tanpa bukti". |
| Coba lagi per panel | Tombol **Coba lagi** mengambil katalog baru (`refresh` → `force` + `noCache`, termasuk `cache: no-store`) hanya untuk situs itu (`sourceIds`); panel lain tidak ikut dimuat ulang. |
| Panel kosong/gagal | Situs tanpa judul tampil sebagai **satu baris** (ikon + diagnosis + tindakan), bukan kotak kosong besar. Diagnosis hanya ditulis sekali: pesan yang sama untuk beberapa situs digabung pada keterangan global ("Penyebab: … (AnimeKu, Oploverz)"). |
| Label jujur | `blocked`/`policy`/`rate_limited`/`robots` diberi label **Akses dibatasi** (kita sengaja berhenti), sedangkan `parse`/`network` tetap **Sumber bermasalah**. Tidak ada kesan situsnya "rusak" saat penyebabnya kebijakan. |
| Buka situs | Panel kosong/gagal menyertakan tautan `homeUrl` (`target="_blank"`, `rel="noopener noreferrer"`, hanya `http(s)`). Ini tautan biasa — **bukan** upaya menembus Cloudflare/robots, dan tidak ada stealth, solver CAPTCHA, atau rotasi proxy. |
| Tanpa backend | Section menampilkan pesan yang bisa dicoba lagi; tidak ada judul metadata cadangan yang diklaim Sub Indo. |

Bukti subtitle tetap ada di sisi server: `server/lib/subtitle-evidence.js` menandai
`subtitleEvidence` pada data episode (dipakai halaman nonton dan `npm run check:subindo`),
tetapi beranda tidak lagi memakainya untuk menyaring judul.

Tes offline: `server/test/subindo-home.test.js` (pengelompokan per situs, dedupe, batas
24, `sourceIds`, fallback, tanpa request episode), `server/test/subindo-ui.test.js`
(markup ringkasan, tombol expand, Lihat Semua, konstanta config, CSS), dan
`server/test/subindo-state.test.js` (label status, diagnosis, penggabungan penyebab,
validasi `homeUrl`, helper verifikasi lama sudah hilang). `server/test/frontend-media.test.js`
juga menguji fasad Sub Indo tanpa pemeriksaan episode dan `browse` per sumber.
`server/test/subtitle-evidence.test.js` tetap menguji deteksi bukti sisi server.

## 🔁 Sumber pengganti: AnimeKu & Oploverz (23 Okt 2026)

Saat sumber lama kosong karena `403`, batas waktu, atau robots.txt yang tidak terbaca, dua situs
berikut dipakai sebagai **sumber pengganti** (kini keduanya sumber utama panel Sub Indo).

| Sumber | Id | Alamat default | Yang diambil | Batas |
|---|---|---|---|---|
| **AnimeKu** | `animeku` | `https://ww2.animeku.lol` (`ANIMEKU_BASE_URL`) | Beranda (`article.aku-sel` untuk seri, `article.aku-rel-sel` untuk rilis terbaru), halaman seri `.aku-eplist`, halaman episode `/play/<slug>/` | Situs membalas **403** untuk User-Agent browser dari IP pusat data, tetapi **200** untuk User-Agent bot jujur (`KazanimeBot/1.0 …`) — jadi adapter memakai UA bot bawaan proyek (`SCRAPER_USER_AGENT`). 403 tetap dilaporkan sebagai `blocked` dan **tidak** diulang, diakali, atau dilewati dengan stealth/proxy/solver. |
| **Oploverz** (Animeloverz) | `oploverz` | `https://oploverz.ch` (`OPLOVERZ_BASE_URL`) | Beranda `article.bs`, halaman seri `/series/<slug>/` + `.eplister`, halaman episode `#embed_holder` | Snapshot halaman episode tidak memuat daftar unduhan/mirror, jadi `downloads` dikirim kosong (tidak dikarang). Player yang tampil hanya iframe yang benar-benar ada di HTML. |

**Bukti Sub Indo tetap per episode.** AnimeKu menyebut "Nonton … Sub Indo HD" di halaman episode
(judul + deskripsi); Oploverz memakai judul "… Episode N Subtitle Indonesia". Bila penanda itu
dihapus dari halaman yang sama, server tetap bisa diputar tetapi judulnya **tidak** dihitung
Sub Indo — lihat baris kontrol negatif `animeku`/`oploverz` pada `npm run check:subindo`.

**Mematikan:** hapus `animeku` dan/atau `oploverz` dari `SCRAPER_SOURCES` (atau dari
`SOURCES.enabled` di `server/config.js`). Keduanya juga ikut di pencarian halaman nonton
(`/?s=<judul>`) tanpa mengubah urutan sumber lama.

## 🧭 Halaman Jelajah / katalog (23 Okt 2026)

`katalog.html` (menu **Jelajah**) menampilkan katalog per bagian, tanpa perlu mengetik
pencarian. Ada tiga tab:

| Tab | Bagian (urutan tetap) | Filter genre |
|---|---|---|
| **AnimeKu** | Terbaru (`baru`) → New Anime Populer (`populer`) → Top Favorit (`favorit`) → Coming Soon → Complete (`selesai`) → Donghua di AnimeKu (`donghua`) | ✅ 23 genre slug terverifikasi (`/genre/aksi/`), tanpa musim |
| **Oploverz (Animeloverz)** | Terbaru (`update`) → Populer (`popular`) → Rating Tertinggi (`rating`) → Ongoing → Completed → Movie → Donghua di Oploverz (`donghua`) | ✅ 80 genre + **Tahun/Musim** (`season[]`, 24 musim) dari form `/series/` |
| **Donghua** | Feed Donghua Kazanime → **Donghua di HiAnime** (7 benih terverifikasi) → **Donghua di AnimeXin** (katalog situs) → **Donghua di AnimeKu** (Douluo Dalu 7 + Doupo Cangqiong 5) → **Donghua di Oploverz** (katalog situs, benih judul tetap dipakai walau metadata mati) | — |

**Tampilkan lebih banyak + Lihat Semua.** Setiap bagian tampil ringkas **6 kartu** dengan
dua jalan untuk melihat sisanya:

- **Tampilkan lebih banyak (n)** — membuka semua judul yang **sudah dimuat** di dalam bagian
  itu (tanpa request baru); tombol berubah menjadi **Tampilkan lebih sedikit**. Setelah
  terbuka, **Muat Lagi** mengambil halaman berikutnya (`page` 1..500) tanpa mengacak urutan.
- **Lihat Semua** (`.see-all`, seperti section *Ongoing Anime* / *Anime Populer* di beranda) —
  membuka halaman yang sama dalam mode daftar penuh (`?filter=<bagian>`), dengan
  **Muat Lagi** dan tautan **← Semua bagian** untuk kembali.

Keduanya kompak di kepala bagian pada layar lebar dan menumpuk rapi di layar sempit.
Kartu katalog tidak pernah diklaim Sub Indo — klaim itu hanya milik panel beranda.

**Hemat request.** Bagian dimuat saat mendekati layar (`IntersectionObserver`, `rootMargin`
400 px); bagian pertama langsung dimuat. Fetcher tetap menahan 1 request/detik/host, jadi enam
bagian tidak menembak bersamaan.

**Bagian turunan & batas situs (dicek 23 Okt 2026).**

| Keinginan | Kenyataan di situs | Yang dipakai |
|---|---|---|
| AnimeKu "New Anime Populer" | tidak ada halaman populer | token `populer` = halaman **Baru** (rilis terbaru) diurutkan skor tertinggi pada halaman itu |
| AnimeKu "Coming Soon" | `/upcoming/`, `/jadwal/`, `/jadwal-rilis/`, `/schedule/` → **404**; tidak ada sitemap | bagian **Coming Soon** memakai metadata **AniList** (`status: NOT_YET_RELEASED`, cadangan Kitsu) dan kartunya diberi label sumber + "Segera" |
| AnimeKu "Filter Genre" | `/genre/` → **404**, tetapi arsip genre **bisa dibuka lewat slug**: `/genre/aksi/` dialihkan situs ke `/genre/aksi-<token>/` (30 kartu + paginasi, dicek 24 Okt 2026). 5 slug 404 (`sci-fi`, `mahou-shoujo`, `kehidupan-sehari-hari`, `sekolah`, `laga`) dan `josei` kosong | `GENRE_CATALOG` berisi **23 slug** yang benar-benar 200 + ada kartu; genre di luar daftar → `400` (tidak ada URL tebakan) |
| AnimeKu "Donghua" | tidak ada kategori donghua: `/donghua/` → **404**, `/negara/china-n5z6n97/` → **200 tetapi 0 kartu**, dan seri donghua pun dilabeli "Negara: Japan"; pencarian situs **hanya mengenali romanisasi China** (24 Okt 2026: `Doupo Cangqiong` → 5 seri, `Battle Through the Heavens` → daftar umum) | bagian **Donghua di AnimeKu** = benih romanisasi (Douluo Dalu, Doupo Cangqiong) + judul donghua tayang (metadata AniList, negara CN) yang dicari di halaman pencarian situs; kartu yang tidak cocok dibuang. Jelas ditulis sebagai deteksi, bukan kategori situs |
| Oploverz "Donghua" | `?type=donghua` & `?genre[]=donghua` → **0 kartu**, `/donghua/` → **404**, tidak ada genre donghua | bagian **Donghua di Oploverz** = judul donghua tayang (metadata) dicari di `?s=`, hanya kartu yang cocok dipakai; tab **Donghua** tetap feed Donghua Kazanime |
| HiAnime "Donghua" | tidak punya kategori donghua, tetapi pencarian `?s=` mengenali judul China dengan baik (24 Okt 2026: Soul Land → 5 seri, BTTH → 3, Douluo Dalu → 4, Perfect World → 2, Renegade Immortal → 2, Throne of Seal → 1, Anhe Zhuan → 1) | bagian **Donghua di HiAnime** = 7 benih dicari (maks 3 paralel), hanya kartu yang judulnya cocok yang ditampilkan; subtitle HiAnime berbahasa Inggris |
| AnimeXin "Donghua" | situsnya memang khusus donghua China (katalog + `/schedule/`) | bagian **Donghua di AnimeXin** = `latest()` apa adanya, **tanpa request tambahan** ke situs |
| APK **Miku Moe 3.6** (24 Okt 2026) | tab Animeku **dan** Animeloverz di aplikasi itu memakai host yang sama, `apps.animekita.org/api/v1.2.5/`; host tersebut kini **403** di semua path API dan halaman depannya menampilkan vandalisme (`MEMEK EUR`); header aplikasi `Dart/3.9 (dart:io)` tidak ditiru | tidak ada endpoint baru yang diterapkan — lihat [`docs/DONGHUA.md`](docs/DONGHUA.md) §2.4 |
| Oploverz "Coming Soon" | `?status=upcoming` valid tetapi **0 kartu** saat dicek | tidak ditampilkan; tab Oploverz memakai Ongoing/Completed |

Tidak ada URL atau kategori yang dikarang: setiap token filter yang dipakai sudah diuji ke halaman
aslinya (`server/test/animeku.test.js`, `server/test/oploverz.test.js`).

**State URL.** `katalog.html?source=animeku|oploverz|donghua&genre=<slug>&year=<yyyy>&season=<winter|spring|summer|fall>&filter=<bagian>`
(disimpan dengan `history.replaceState`, jadi refresh/berbagi tautan tetap sama; `filter`
hanya diterima bila bagian itu memang ada di sumber yang dipilih). Kartu memakai varian `catalog`
(badge sumber + nomor episode terakhir) dan membuka **episode terbaru** begitu detail dimuat; kartu
di sini **tidak** mengklaim Sub Indo — klaim itu hanya datang dari panel beranda yang memeriksa
halaman episode.

**🔎 Pencarian di dalam sumber (24 Okt 2026).** Kolom **Cari** di atas daftar bagian mencari
langsung di situs yang sedang dibuka (`?s=` AnimeKu/Oploverz), bukan di metadata. Hasilnya satu
blok **Hasil untuk “<kata kunci>”** (maks. 60 judul, tanpa paginasi); kata kunci < 2
karakter ditolak dengan pesan yang jelas, dan pemilih genre disembunyikan selama mode pencarian.
Panel Sub Indo di beranda juga punya kolom cari sendiri yang meneruskan kata kunci ke halaman
Jelajah dengan tab sumber itu (`katalog.html?source=animeku&q=…`). Kata kunci disimpan di URL
(`?q=`), jadi refresh/berbagi tautan tetap sama.

**Endpoint.** `GET /api/anime/browse?source=<id>&filter=<token>&genre=<slug>&year=<yyyy>&season=<winter|spring|summer|fall>&page=<n>&q=<kata kunci>`
→ `{ source, data: { items, page, hasNext, filters, genres, seasons, filter, genre, query }, fallback: false, stale, errors }`.
`year`/`season` hanya dipakai Oploverz (`season[]=<musim>-<tahun>`; tahun saja = empat musim diminta);
AnimeKu mengabaikannya dan panel menyembunyikan pemilih musim. `GET /api/anime/genres` mengirim
`{ data: { sources: [{ id, name, genres, seasons }] } }` untuk panel genre di beranda.
Dengan `q` (2–100 karakter) endpoint memakai pencarian adapter dan `hasNext` selalu `false`.
Validasi: token/parameter asing → `400`, sumber tanpa halaman daftar → `400`, sumber tidak dikenal → `404`.

**🐉 Donghua di AnimeKu.** Bagian tambahan di tab AnimeKu menjawab pertanyaan "AnimeKu punya
donghua?" — ya, dan situsnya **tidak** memberinya kategori (lihat tabel di atas). Backend
mengambil 20 judul donghua tayang dari metadata (`metadata.latestDonghua()`, AniList negara CN),
lalu adapter mencari **3 judul pertama** di `/?s=` AnimeKu (jeda 1 detik/host, hasil di-cache)
dan hanya memakai kartu yang judulnya cocok (dinormalisasi: tanpa tanda baca & penanda season).
Kartu ditandai `country: 'CN'`; bila tidak ada yang cocok, bagian menampilkan pesan kosong —
tidak ada judul karangan. Batasnya jujur: donghua lama yang tidak sedang tayang bisa belum
tercakup.

**🐉 Tab Donghua diperluas (24 Okt 2026).** Tab **Donghua** di Jelajah kini berisi lima bagian:
feed Donghua Kazanime, **Donghua di HiAnime**, **Donghua di AnimeXin**, Donghua di AnimeKu, dan
Donghua di Oploverz. HiAnime dilayani `browseDonghua()` baru (`server/sources/hianime.js`) yang
mencari **ketujuh benih** (`Soul Land`, `Battle Through the Heavens`, `Perfect World`,
`Douluo Dalu`, `Throne of Seal`, `Renegade Immortal`, `Shaonian Ge Xing`) dengan
`mapLimit(…, 3)` — jadi tidak lebih dari 7 request per 10 menit (di-cache) — lalu **hanya** kartu
yang judulnya cocok yang dipakai, tanpa judul karangan. AnimeXin memakai `latest()` apa adanya
(situsnya memang khusus donghua; tanpa request tambahan). Detail: [`docs/DONGHUA.md`](docs/DONGHUA.md)
§5. Bagian yang menunjuk sumber lain tidak mewarisi genre/tahun/musim tab, dan tautan
"Lihat Semua" hanya muncul bila tab tujuan memang ada.

**🔖 Halaman Bookmark (24 Okt 2026).** Daftar bookmark keluar dari navbar yang sempit dan dari
beranda: sekarang ada `bookmark.html` (menu profil → **Bookmark Saya**, dan tautan di footer).
Halaman ini menampilkan semua bookmark akun (sumber data tetap `services/bookmark.js`), punya
kolom cari (judul utama & alternatif) dan urutan **Terakhir disimpan / Judul A–Z / Rating
tertinggi**, serta ajakan masuk bila belum login. Tombol bookmark di kartu tetap berfungsi
(hapus langsung dari halaman ini). Beranda kini hanya menyinkronkan status tombol bookmark.

**🎨 Lapisan efek tema (24 Okt 2026).** `.visual-effects` turun ke `z-index: 0`; `.main-content`
dan `.footer` naik ke `z-index: 1` (player tetap `z-index: 2` + `isolation: isolate`). Jadi
kelopak/salju/gelembung tetap terlihat di ruang kosong, tetapi **tidak pernah** menembus kartu,
foto, atau video.

**🛡️ Penahan iklan player + pemutar eksternal (24 Okt 2026, putaran 8–15).** Sandbox iframe dan
tombol **Pop-up diblokir/Pop-up diizinkan** sudah **dihapus** — justru sandbox itulah yang membuat
host menampilkan *“Sandbox Not Allowed”* dan video tidak jalan. **Putaran 12 mengembalikan sandbox
sebagai penahan tab baru** (tanpa `allow-popups`/`allow-top-navigation*`) dan **tanpa tawaran pelepas**
(putaran 13). **Putaran 15 membatasinya: sandbox hanya untuk server Sub Indo (AnimeKu & Oploverz).**
Server luar — AniList/Kitsu (MegaPlay, Vidnest, TryEmbed) dan embed scraping lain — dimuat **tanpa sandbox**
supaya embed Sub English bisa diputar, dan mendapat tombol **Matikan blokir** per server. Lihat bagian
**putaran kedua belas**, **ketiga belas**, dan **kelima belas** di bawah.
Selain itu, di atas iframe diberi lapisan bening `#playerAdShield` yang menangkap klik pertama
(`preventDefault` + `stopPropagation`, `{once:true}`) supaya klik iklan di area player tidak
membuka tab baru. Lapisan dilepas setelah satu klik, jadi **klik berikutnya diteruskan ke player** —
iklan lanjutan di dalam iframe tetap di luar kendali halaman (batas jujur). Karena itu tersedia
tombol **Pemutar Eksternal** yang membuka embed server aktif dengan
`window.open(url, '_blank', 'noopener,noreferrer')`; server `kind: 'hls'|'video'` memakai `<video>`
sendiri sehingga tidak terpengaruh. Flag lama `kz:popup-guard` dibersihkan saat halaman dimuat.

## 🎬 Halaman nonton (Tahap C)

Satu implementasi player (`ui/player.js`) menggantikan **dua** salinan di file asli
(modal `#playerModal` + "streaming page" yang saling override).

```
watch.html?title=...&ep=3&anilist=...&mal=...[&alt=judul romaji]
   │  1. cari episode di situs backend aktif lewat judul (default: AnimeXin, Anoboy, hianime.ro, AnimeKu, Oploverz;
   │     Anoboy hanya berjalan jika robots.txt eksplisit mengizinkan),
   │     judul alternatif & judul tanpa season → Multi Sub diprioritaskan bila tersedia; bahasa lain tetap jadi opsi
   │  2. tidak ada / gagal / > PLAYER.scrapeWaitMs (8 dtk) → server cadangan sesuai urutan config
   │     (MegaPlay, Vidnest, TryEmbed — semuanya berbasis id AniList), lalu server lain hasil scraping
   ▼
getWatchData()  AniList by id/idMal ── 1 request: detail + episode berikutnya + rekomendasi
                 └ gagal → Kitsu by id (mapping id MAL/AniList) → AniList lagi lewat id hasil mapping
                 └ hanya judul → pencarian AniList → Kitsu  ("S2" → "Season 2")
                 └ semua gagal → data dari URL / data cadangan + keterangan & "Coba lagi"
```

| Fitur | Detail |
|---|---|
| Server | Hasil scraping backend dulu (`PLAYER.serverOrder = 'scrape-first'`); jika tersedia, **Multi Sub didahulukan** (bila sumber mengirimnya), lalu server bahasa lain. Cadangan statis = **MegaPlay, Vidnest, TryEmbed** (id AniList). Tombol tampil **"Server 1, 2, …"** + badge bahasa subtitle (MULTI SUB / SUB INDO / SUB ENG) — nama penyedia/situs tidak ditampilkan. Server yang belum tersedia tampil dengan ikon gembok dan dilewati; tombol **Sub Indo** yang sumbernya tidak terjangkau memberi tanda "tidak terjangkau" dan bisa diklik untuk mencari ulang |
| Fallback otomatis | iframe tidak selesai dimuat dalam `PLAYER.loadTimeout` (15 dtk) **atau** player mengirim event `error` → server berikutnya + toast. Semua gagal → pesan + Bstation/YouTube + "Coba lagi" |
| Batas browser | Halaman error **di dalam** iframe lintas-domain (mis. "video tidak ditemukan") tidak bisa dibaca JavaScript → tombol **⟳ Server Lain** |
| Episode | Jumlah dari API (episode yang **sudah tayang**, bukan angka 24 tetap). Bila sumber tidak memberi nomor episode (mis. Kitsu saat AniList mati) → **perkiraan tayang mingguan** dari tanggal mulai (maks. 26 episode, dibatasi total). > 100 episode → tab rentang. Tetap tidak diketahui → input nomor manual. Belum tayang → jadwal episode 1 |
| Ganti episode | Tanpa reload, URL ikut berubah (`replaceState`) → bisa di-share. Tombol episode = link asli (klik-tengah = tab baru) |
| Auto-next | Event `complete` dari player (postMessage, atau `ended` di player HLS) → episode berikutnya. Bisa dimatikan (tersimpan). Episode terakhir → "Selesai!" / jadwal episode berikutnya |
| Keamanan postMessage | Hanya dari iframe aktif / origin server terdaftar (dulu: dari origin mana pun) |
| Riwayat | Episode yang sudah dibuka ditandai (`localStorage kz:history`, per browser) |
| Download | Dari backend (Tahap D): per kualitas + format + bahasa subtitle. Tanpa backend: keterangan jujur, tanpa tombol palsu. URL non-http(s) dibuang |
| Rekomendasi | Ikut di query detail AniList (0 request tambahan) → se-genre → populer (cache homepage) |

Jumlah request saat membuka halaman nonton dari kartu: **1 AniList** (detail + rekomendasi).
Ganti episode: **0 request**. Membuka ulang anime yang sama dalam 30 menit: **0 request** (cache).

### ▶️ Urutan server: hasil scraping dulu (perbaikan 22 Okt 2026)

Urutan sejak 22 Okt 2026 (bagian 3) — `servers()` di `js/watch.js`, slot cadangan diatur `STREAMING_SERVERS`:

| Urutan | Sumber | Isi | Subtitle |
|---|---|---|---|
| 1 | **Samehadaku** · **Otakudesu** (backend) | anime Jepang — server per episode + link download | Bahasa mengikuti server; beberapa sumber berisi Hardsub Indonesia |
| 1 | **AnimeXin** (backend) | donghua — ±11–16 server per episode (OK.ru, Dailymotion, Rumble, Odysee, …) + link download | Variatif; badge mengikuti bahasa yang dinyatakan sumber |
| 2 | **MegaPlay** `megaplay.buzz` (cadangan pertama) | hampir semua anime Jepang | Inggris |
| 3 | **Vidnest** · **TryEmbed** (cadangan, via id AniList) | pustaka HiAnime yang sama | Inggris |
| 4 | **hianime.ro** (backend) | server "Fast" (player blogger hianime.ro) & "mega" (megaplay.su) — embed berbasis id yang sudah ada di atas tidak diulang | Inggris |

Bila tersedia, server Multi Sub didahulukan; server dengan bahasa tunggal tetap ditampilkan sebagai pilihan berikutnya. Urutan dan
jumlah tombol akhir bergantung pada hasil setiap episode.

Contoh nyata (22 Okt 2026): *The Apothecary Diaries Season 3* ep 2 dicocokkan ke Samehadaku "Kusuriya no
Hitorigoto Season 3". Label bahasa mengikuti hasil tiap sumber.

> **24 Okt 2026 (putaran 17):** AniZone dan ReAnime dihapus dari tabel ini. Kedua situsnya masih hidup, tetapi
> backend kita **selalu** dijawab Cloudflare dengan HTTP 403 (`status: blocked`), sehingga tombolnya hanya bisa
> tampil sebagai tempat kosong dan tidak pernah bisa memutar apa pun.

- **Pencocokan judul.** Anime yang dibuka dari kartu AniList/MAL/Kitsu tidak punya slug situs sumber, jadi
  `js/api/streams.js` mencarinya di `/api/anime/search` dengan judul utama **dan** judul alternatif (romaji —
  ikut di URL sebagai `alt`). Cocok bila judulnya sama persis, atau sama setelah penulisan season disamakan
  ("3rd Season" = "Season 3" = "S3"; format AnimeXin "Pinyin [English]" dipecah). Nomor season harus sama,
  jadi season lain tidak ikut tercocokkan. Hasil API metadata (saat semua scraper gagal) tidak dipakai.
- **Menunggu.** Selama mencari, player menampilkan "Mencari server Multi Sub atau pilihan bahasa lain untuk Episode N..."
  (maks. `PLAYER.scrapeWaitMs`, default 8 dtk; biasanya 1–3 dtk, lalu ter-cache). Hasil yang datang setelah
  cadangan diputar tetap ditambahkan sebagai tombol server tanpa memutus video.
- **Samehadaku menggantikan Kuramanime sebagai sumber anime Jepang default.** Adapter Kuramanime sudah **dihapus** pada
  putaran 20 (24 Okt 2026) setelah gagal di beberapa uji akses (Cloudflare 403 termasuk `robots.txt`); player memakai token anti-bot — tidak di-bypass.
  Samehadaku (`v2.samehadaku.how`, atur lewat `SAMEHADAKU_BASE_URL`) bisa diakses bot, robots.txt hanya melarang
  `/wp-admin/`, dan server videonya ada di HTML publik (`data-embed`). Kuronime juga terjangkau tetapi player-nya
  dimuat lewat loader terenkripsi → tidak dipakai. hianime.ro terjangkau, tetapi isinya subtitle Inggris dan
  servernya MegaPlay/Vidnest/TryEmbed (berbasis id) → tiga embed itu dipakai langsung sebagai cadangan, tanpa scraping.
- **MegaPlay (cadangan).** Host di file asli, `animeplay.cfd`, adalah mirror MegaPlay yang kini di-suspend (semua URL
  → `/cgi-sys/suspendedpage.cgi` = halaman "Account Suspended" di dalam player). Diganti domain utamanya
  `megaplay.buzz` (pola path sama, dicek: episode 1–3 *Kusuriya no Hitorigoto* S3 ada). MegaPlay memutar pustaka
  HiAnime → subtitle **Inggris**, hanya mau diputar bila iframe mengirim header Referer (`PLAYER.referrerPolicy:
  'origin'`), dan episode yang belum dipetakan menampilkan "Oops! Something went wrong" di dalam iframe →
  pakai **⟳ Server Lain**.
- **Pengaturan** (`js/config.js`): `PLAYER.serverOrder = 'static-first'` → perilaku Tahap D (statis dulu).
  Hanya ingin server hasil scraping → `enabled: false` pada keempat server cadangan (anime yang tidak ada di
  situs sumber lalu tidak bisa diputar).
- **Pencarian WordPress.** Samehadaku & AnimeXin mewajibkan SEMUA kata ada, jadi "Kusuriya no Hitorigoto 3rd Season"
  tidak menemukan "… Season 3". Karena itu judul tanpa penanda season ikut dicari (maks. 4 kata kunci, di-cache);
  pencocokan tetap memakai judul lengkap sehingga season lain tidak ikut tercocokkan.

### 📅 Jadwal Rilis (perbaikan 22 Okt 2026)
Rantai: **backend** `GET /api/anime/schedule` → AniList (jam tayang Jepang → WIB) → data contoh (MAL dihapus).
Sejak 22 Okt 2026 (bagian 3) section Jadwal ada **di atas** beranda (setelah Genre). Putaran 20 menghapus
**Anichin**, jadi jadwal donghua kini hanya dari **AnimeXin** (tanpa jam). Anime & donghua dihitung terpisah per hari
(maks. 8 anime + 5 donghua) supaya donghua berjam tidak menggeser jatah anime Sub Indo.
- Backend menggabungkan `/jadwal-rilis/` **Samehadaku** (jam rilis Sub Indo dalam WIB — dicek: Kikansha S2 terjadwal
  Kamis 03:15, episode 3 terbit Kamis 01:38 WIB) dan `/schedule/` **AnimeXin** (hari rilis donghua, tanpa jam → "—").
  Di-cache 1 jam (`CACHE_SCHEDULE_SEC`). Per hari maks. 8 anime berjam + 4 donghua.
- Klik judul → `watch.html?...&ep=latest&slug=…` → halaman nonton menunggu detail lalu membuka **episode terbaru
  yang ada di situs sumber** (tanpa memutar episode 1 dulu).
- Dulu jadwal hanya dari AniList; karena API AniList sedang menolak semua request, yang tampil selalu "Jadwal contoh".

### 🐉 Donghua & poster (perbaikan 22 Okt 2026)

> **Kenapa katalog donghua di aplikasi Animeku/Animeloverz terlihat berbeda?**
> Kedua aplikasi itu tidak membaca situs publik yang kita scraping. Probe 24 Okt 2026 (dijalankan di
> GitHub Actions, UA bot jujur) menunjukkan `ww2.animeku.lol/genre/donghua/` → **404**,
> `/negara/china-*` → 200 tapi **0 kartu**, `oploverz.ch/genres/donghua/` → **404**, dan tiga judul
> donghua dari aplikasi (*Summer Punch*, *Divine Manifestation*, *King of Loose Cultivators*) →
> **0 hasil** di Oploverz. API aplikasi Animeku (`apps.animekita.org`) membalas **403** bahkan dari
> Actions. Jadi katalog donghua aplikasi berasal dari API khusus aplikasi yang menolak kita — bukan
> dari situs yang bisa di-scrape. Rincian bukti + pilihan lanjutan: **`docs/DONGHUA.md`**.

- Rantai section Donghua: panel **Donghua di AnimeKu** + **Donghua di Oploverz** (katalog situs, 24 Okt 2026) → backend (rilis terbaru AnimeXin; Anichin dihapus di putaran 20) → AniList CN → **Kitsu** (ONA/TV yang sedang tayang dan
  berjudul pinyin — bekerja tanpa backend & saat AniList mati) → data cadangan. Data cadangan kini **bergambar**
  (poster Kitsu/Bangumi yang dicek HTTP 200), bukan kotak gradasi.
- Poster AnimeXin dilindungi hotlink → backend mencari poster pengganti: **Kitsu** (judul persis) → **Bangumi**
  (judul Mandarin dari halaman seri AnimeXin, nama harus persis sama) → **MangaBaka** (cover manhua, judul persis,
  pilihan terakhir). Hasil live: 14 dari 16 rilis terbaru bergambar; 2 sisanya tidak ada di database mana pun →
  placeholder (lebih baik daripada gambar anime lain). Atur lewat `METADATA_POSTER_SOURCES`.
- Screenshot sebelumnya menampilkan data cadangan karena saat itu backend tidak terhubung **dan** AniList mati.

```js
// js/config.js — contoh menambah server (pola URL dari penyedia yang kamu pakai)
Object.freeze({
    id: 'server-3', flag: '🌐', name: 'Server 3', description: 'Cadangan',
    needs: 'mal', lang: 'en', enabled: true, origins: Object.freeze([]),
    url: ({ mal, ep }) => `https://penyedia-kamu.example/embed/${mal}/${ep}`,
}),
```

---

### 📄 Subtitle lokal (.srt / .vtt)

Pada server yang diputar di video bawaan Kazanime (HLS/native), tombol **Sub Lokal** membuka pemilih berkas di perangkat. Berkas `.srt` dikonversi ke WebVTT di browser; header `.vtt` diperiksa, lalu track dipilih otomatis dan tetap bisa diganti lewat menu CC. Tombol **×** melepas track dan menghapus subtitle lokal dari memori player.

- Batas ukuran **10 MB**. File hanya dibaca browser dan dipasang sebagai Blob URL lokal — **tidak diunggah atau dikirim ke backend**.
- Subtitle dipertahankan di memori saat berganti server pada episode yang sama, tetapi dibersihkan saat pindah episode, menghapusnya, atau menutup player. Object URL/track dilepas saat sumber video berubah.
- Embed iframe pihak ketiga (lintas-domain) tidak dapat diberi track lokal; kontrol hanya muncul untuk player HLS/native milik Kazanime. File tidak disimpan setelah halaman dimuat ulang.

### 🤖 Subtitle Indonesia (AI) — Tahap F (22 Okt 2026)

Permintaan pemilik proyek: bila subtitle Indonesia tidak ada, terjemahkan dengan Gemini Flash lalu matikan subtitle bawaan.

| | |
|---|---|
| Berlaku untuk | Server **AniZone "Multi Sub"** saja — satu-satunya server yang memakai player video kita sendiri (subtitle berupa berkas terpisah). Server iframe (MegaPlay, ReAnime, Vidnest, TryEmbed, hianime.ro, server Sub Indo hasil scraping) **tidak bisa**: video & subtitle ada di dalam player situs lain (lintas-domain, sebagian hardsub) |
| Kapan | Hanya bila episode **tidak** punya subtitle Indonesia **dan** `GEMINI_API_KEY` diisi di server. Terjemahan baru dimulai saat video **benar-benar diputar** (bukan saat halaman dibuka) |
| Sumber | Inggris (non-SDH) → Inggris SDH → Melayu → bahasa lain yang tersedia |
| Tampilan | Track **"Indonesia (AI)"** aktif otomatis, subtitle bawaan disembunyikan (mode `hidden`, tetap termuat). Subtitle asli tetap bisa dipilih di menu subtitle player (ikon CC / menu titik tiga). Bila penonton sudah memilih subtitle lain selama menunggu, pilihannya tidak ditimpa |
| Model | `gemini-3.6-flash` (utama, thinking `minimal` → cepat) → `gemini-3.5-flash-lite` (cadangan bila kuota habis / overload / model tidak ada). Bisa diganti lewat `GEMINI_MODEL`, mis. `gemini-3.8-flash` (Flash terbaru; thinking `low`) |
| Pembagian | Subtitle dibagi per ±220 baris unik → **±2 request per episode TV**; bagian yang sedang ditonton didahulukan (seek ikut mengubah urutan) |
| Cache (pilihan A, tanpa layanan baru) | Respons `/subai` di-cache **CDN Vercel 30 hari** + **browser 7 hari** + memori instance; satu episode cukup diterjemahkan sekali untuk semua penonton selama cache CDN masih ada. Cache CDN bisa hilang saat deploy ulang / beda region → episode diterjemahkan ulang (memakai kuota) |
| Gagal | Kuota harian habis / key ditolak / AI mati → subtitle asli tetap tampil + toast penjelasan. Gagal sementara → diulang (Retry-After dihormati). Baris yang tidak diterjemahkan model tetap **bahasa asli** (dihitung `untranslated`), tidak pernah diisi teks karangan |

**Cara mengaktifkan (pemilik situs):**
1. Buat API key di Google AI Studio (aistudio.google.com/apikey). **Jangan** tempel key di chat/issue/commit —
   repo ini publik; key yang pernah terlihat publik sebaiknya dihapus dan dibuat ulang.
2. Vercel → Project → **Settings → Environment Variables** → `GEMINI_API_KEY` = key tadi (Production + Preview) → **Redeploy**.
3. Cek `https://<domain>/api/health` → `data.aiSubtitles.enabled: true` dan status tiap model (`ready` / `quota-day` / …).
4. Buka episode AniZone yang tidak punya subtitle Indonesia → tekan play → track "Indonesia (AI)" muncul dalam belasan–puluhan detik.

**Kuota & biaya.** Tier gratis Gemini: batasnya tidak lagi dipublikasikan sebagai angka tetap — lihat AI Studio
(per *project*, reset tengah malam waktu Pasifik ≈ 14.00–15.00 WIB). Laporan developer per Sept 2026: ±20 request/hari
untuk Gemini 3.x Flash, ±500/hari untuk Flash-Lite. Tanpa billing aktif, kuota habis = error 429 (tanpa biaya).
Di tier gratis, Google boleh memakai teks yang dikirim untuk memperbaiki produknya. Secara hukum fitur ini sama
abu-abunya dengan proxy AniZone (menerjemahkan subtitle milik pihak lain); hasilnya selalu diberi label "(AI)".

**Yang sudah diuji:** 22 unit test (Gemini tiruan dengan format respons & error resmi) + uji end-to-end lokal di
Chromium 153 headless: backend & frontend asli, hls.js memutar stream HLS H.264/AAC lewat proxy, CDN & Gemini **tiruan**
(tidak ada akses internet ke Google dari sandbox). Terbukti: tidak ada request sebelum video diputar; track AI tampil
& subtitle bawaan tersembunyi; posisi sign `{\an8}` terjaga; 3 bagian urut p0 → p2 → p1 saat penonton lompat ke akhir;
pilihan "subtitle mati" penonton dihormati; kuota habis → subtitle asli + pesan; menu titik tiga Chrome menampilkan
"Captions: Indonesia (AI)". **Belum diuji:** panggilan Gemini sungguhan (butuh key di Vercel), Safari/iOS.

## 🕷️ Backend scraper (Tahap D)

```
Browser (js/api/sources.js) ── GET /api/anime/... (origin sama → tanpa CORS)
      │
Vercel CDN  ── cache s-maxage 10 mnt + stale-while-revalidate 30 mnt (kebanyakan kunjungan berhenti di sini)
      ▼
api/index.js → server/app.js (Express 5)
      │   rate limit masuk 60/menit/IP · batas waktu total 10 dtk · validasi slug/q/ep
      ▼
server/sources/index.js  (registry + aggregator)
      │   latest/search: semua scraper paralel → gabung + dedupe  ─┐ semua gagal
      │   latest-subindo: daftar per sumber (tanpa merge/fallback)   │
      │   detail/episode: dirutekan lewat prefix slug               ├──────────────→ metadata.js
      ▼                                                             │                (Kitsu → AniList)
animexin · anoboy · animeku · oploverz · hianime · samehadaku · otakudesu · sakunime ── makeAnime()/makeEpisode() → format SERAGAM
      │
server/lib/fetcher.js  ── allowlist + validasi redirect → circuit breaker → mode robots (enforce/warn/off) → throttle/concurrency
                          → proxy operator (bila dikonfigurasi) + User-Agent bot + cookie jar sumber
                          → timeout + retry terbatas untuk error jaringan/5xx; 403/429/CAPTCHA/challenge berhenti & cooldown

Browser (watch.js) ── GET /api/stream/servers?ep=&anilist=&title=   (22 Okt 2026)
      ▼
server/providers/  reanime.js (API JSON → embed flixcloud) · anizone.js (pencarian → halaman episode → HLS)
      │
server/routes/stream.js ── /api/stream/hls  : proxy HLS AniZone (URL ditandatangani HMAC, host media di allowlist,
                           playlist ditulis ulang, segmen/key diteruskan + Range; CDN cache lama)
                       ├── /api/stream/sub  : subtitle ASS/SRT → WebVTT (challenge/403/429 tidak diulang)
                       └── /api/stream/subai: (Tahap F) bagian ke-p subtitle diterjemahkan Gemini → JSON cue
                                              (lib/subtitle-ai.js → lib/gemini.js → fetcher; cache CDN 30 hari)
```

### Endpoint & format respons

| Endpoint | Isi `data` |
|---|---|
| `GET /api/anime/latest` | daftar anime (rilis terbaru semua sumber; animexin = episode terbaru tiap seri) |
| `GET /api/anime/latest-subindo` | grup `{ id, name, items, stale, browse, error? }` untuk homepage; tiap sumber tetap terpisah, tanpa fallback metadata. Panel hanya **AnimeKu** lalu **Oploverz** (`SUB_INDO_LATEST_SOURCE_ORDER`, 23 Okt 2026); `browse` menandai sumber yang punya halaman daftar (dipakai tautan "Lihat Semua"). Sejak 24 Okt 2026 homepage **tidak** memeriksa endpoint episode: katalog ditampilkan apa adanya (6 kartu + expand + Lihat Semua); judul yang sama dari situs berbeda tetap menjadi kartu terpisah. Anoboy belum memiliki rute latest terverifikasi; AnimeIndo masih lookup-only. |
| `GET /api/anime/browse?source=&filter=&genre=&year=&season=&page=&q=` | katalog per sumber untuk halaman **Jelajah**: `{ source, data: { items, page, hasNext, filters, genres, seasons, filter, genre, query }, fallback: false, stale, errors }`. `source` wajib punya `supportsBrowse` (AnimeKu, Oploverz); token filter/genre divalidasi → `400`, sumber asing → `404`. Token AnimeKu: `baru`, `populer`, `favorit`, `coming`, `selesai`, `ongoing`, `film`, `donghua`; Oploverz: `update`, `popular`, `rating`, `ongoing`, `completed`, `movie`, `donghua` + 80 genre + 24 musim. `year` (1950–2100) & `season` (winter|spring|summer|fall) opsional |
| `GET /api/anime/genres` | **(baru, 24 Okt 2026)** `{ data: { sources: [{ id, name, genres: [{ id, label }], seasons: [{ id, label, season, year }] }] } }` — AnimeKu 23 genre (musim kosong), Oploverz 80 genre + 24 musim. Satu sumber gagal tidak menggagalkan yang lain (`errors[]`) |
| `GET /api/anime/search?q=` | daftar anime (2–100 karakter) |
| `GET /api/anime/downloads/kusonime?title=<romaji>` | paket unduhan Kusonime yang judul detailnya cocok persis setelah normalisasi (dapat mengirim beberapa `title`). Diakses hanya dari bagian unduhan; hasil bisa berupa satu season/seri, bukan episode tunggal. Mirror tidak di-fetch atau di-decode. |
| `GET /api/anime/schedule` | **(baru, 22 Okt 2026)** `{ timezone: "Asia/Jakarta", days: { 0..6: [{ title, time, slug, source, url, image, country }] } }` — 0 = Minggu; `time` = jam rilis WIB atau `null` (donghua). Didaftarkan **sebelum** `/:slug` |
| `GET /api/anime/:slug` | satu anime + `episodeList: [{ number, title, released, url }]` |
| `GET /api/anime/:slug/episode/:ep` | `{ episode, title, released, url, servers: [{ name, url, lang, subtitleType?, kind?: 'hls'|'video', subtitles? }], downloads: [...] }`. AnimeOnsen media memakai URL proxy same-origin bertanda tangan; respons episode `no-store`. |
| `GET /api/anime/:slug/subtitles?from=&to=` | **(baru, 24 Okt 2026)** Sub Indo **per episode** untuk badge di daftar episode: `{ slug, source, from, to, episodes: [{ number, sub: 'id' \| '' \| null, evidence }] }`. `id` = ada bukti (daftar episode / server / judul episode), `''` = sudah diperiksa tanpa bukti, `null` = belum bisa diperiksa (tanpa badge). Maks **24** episode per panggilan, diperiksa maks 3 permintaan bersamaan, hasil di-cache `CACHE_SUBTITLE_MAP_SEC` (default 30 menit). |
| `GET /api/stream/servers?ep=&anilist=&title=&title=&year=` | **(baru, 22 Okt 2026)** `{ episode, servers: [{ provider, kind: 'embed', name, label, lang, url } \| { provider, kind: 'hls', name, lang: 'multi', url: '/api/stream/hls?…', direct, poster, subtitles: [{ label, lang, default, url: '/api/stream/sub?…' }], ai: { url: '/api/stream/subai?…', from, sourceLabel, label } \| null }], status: { reanime, anizone } }` — status: `ok` / `not_found` / `blocked` / `error` / `stale`. `ai` (Tahap F) hanya ada bila episode **tidak** punya subtitle Indonesia dan `GEMINI_API_KEY` diisi |
| `GET /api/stream/hls?u=&s=&p=` | proxy media bertanda tangan (HLS, MP4/WebM). Tanpa `p` = provider AniZone; `p=animeonsen` hanya untuk URL yang ditandatangani adapter dan exact hostname dalam `ANIMEONSEN_MEDIA_HOSTS`. Playlist ditulis ulang, segmen/key diteruskan; AnimeOnsen memakai `private, no-store` dan robots gate per URL. |
| `GET /api/stream/sub?u=&f=&s=&p=` | ASS/SSA/SRT/VTT dikonversi ke WebVTT. `p=animeonsen` diverifikasi dalam tanda tangan, hostname exact + robots gate; respons no-store. |
| `GET /api/stream/subai?u=&f=&l=&v=&s=&p=` | **(Tahap F)** `{ part, parts, ranges: [[mulai, akhir]…], lang: 'id', label: 'Indonesia (AI)', model, untranslated, cues: [[mulai, akhir, teks, pengaturan]…] }` — hanya URL bertanda tangan dari `ai.url`; parameter lain ditolak. Error: `503 AI_DISABLED` / `AI_QUOTA` (+ `Retry-After`) / `AI_CONFIG`, `504 AI_TIMEOUT`, `502 AI_UPSTREAM` / `AI_BAD_OUTPUT` / `AI_BLOCKED`, `409 AI_STALE` |
| `GET /api/accounts/status` | 🅟 `{ data: { enabled, provider: 'file'\|'redis'\|'memory'\|'none', persistent, accounts, reason } }` — `no-store`; tidak pernah melempar error walau fitur mati |
| `POST /api/accounts/register` \| `login` | 🅟 body `{ username, password, avatar?, bookmarks? }` → `{ data: { token, user } }`. Password di-hash **scrypt + salt**; `409` username server sudah dipakai, `401` password salah, `404` tidak ada (pesan tidak membocorkan hash). `503` bila `ACCOUNT_STORE` kosong |
| `GET /api/accounts/me` \| `POST /api/accounts/sync` | 🅟 `Authorization: Bearer <token>` (HMAC-SHA256, 30 hari). `sync` menggabungkan bookmark (union by id/judul+episode) dan memakai avatar dengan `updatedAt` terbaru; `401` token kedaluwarsa/palsu |
| `GET /api/health` | status backend, User-Agent, TTL/cache, robots/circuit, concurrency, status proxy (tanpa host/kredensial), ringkasan cookie (tanpa nilai), status browser & `aiSubtitles` (key tidak ditampilkan) |
| `GET /api/bot` | penjelasan bot **jujur sesuai mode robots aktif** (mode `off` menyatakan bahwa robots.txt tidak ditegakkan dan meminta admin memakai alamat kontak) |

```jsonc
// sukses
{ "ok": true, "source": "animexin", "fallback": false, "stale": false,
  "errors": [{ "source": "samehadaku", "kind": "timeout", "message": "..." }],   // sumber lain yang gagal (opsional)
  "generatedAt": "2026-10-21T17:11:07.546Z", "data": [ /* anime */ ] }
// gagal
{ "ok": false, "error": "Episode 999 belum tersedia di AnimeXin.", "code": "NOT_FOUND" }
```

- **Item anime** memakai field yang sama dengan `createAnime()` di frontend:
  `title, titleAlt, image, banner, description, episodes, latestEpisode, genres, score, status,
  format, year, popularity, country, ids, slug, source, studios, duration, season, nextAiring` (+ `url` halaman asli).
- **Slug menyertakan sumber**: `animexin~soul-land-2-the-peerless-tang-clan`, `samehadaku~kusuriya-no-hitorigoto-season-3`
  (karakter `[a-zA-Z0-9._~-]`, lolos sanitasi `routes.js`). Frontend cukup mengirim slug, tanpa tahu sumbernya.
- `fallback: true` = semua scraper gagal, data dari API metadata publik. `stale: true` = sumber gagal,
  dipakai cache lama (maks 1 jam).
- Status HTTP: `400` input salah · `404` tidak ada (di-cache 5 mnt) · `429` rate limit ·
  `502/503/504` sumber error/diblokir/timeout (+ `Retry-After` bila ada). Pesan error internal tidak pernah bocor.

### Kepatuhan & sopan santun scraper

| Aturan | Implementasi |
|---|---|
| robots.txt | **Mode diatur `SCRAPER_ROBOTS_MODE`** (23 Okt 2026): `off` *(default proyek, permintaan pemilik)* = robots.txt tidak diminta sama sekali; `warn` = dibaca untuk diagnosis tetapi tidak memblokir; `enforce` = perilaku lama (RFC 9309: grup `KazanimeBot`/`*`, kecocokan terpanjang, `*` & `$`, `Crawl-delay`; 4xx = boleh, 5xx/jaringan = dilarang sementara; blokir Cloudflare = **blocked**). Mode aktif tampil di `/api/health` (`robotsMode`) dan `/api/bot` |
| ToS | Hasil peninjauan per sumber di `POLICY.tos` adapter (`allowed` / `unknown` / `forbidden`). `forbidden` → adapter tidak pernah dipanggil. `unknown` → tetap boleh dicoba (gerbang robots tidak lagi memblokir). Data episode tetap membawa bukti subtitle Indonesia sisi server (`subtitleEvidence`), sedangkan panel beranda menampilkan katalog AnimeKu/Oploverz apa adanya — lihat [Feed Sub Indo di beranda](#-feed-sub-indo-di-beranda) |
| User-Agent | `KazanimeBot/1.0 (+https://<domain>/api/bot; <BOT_CONTACT>)` yang deskriptif; tidak meniru browser. Opsi `headers` hanya untuk kebutuhan protokol terdokumentasi (mis. Origin/Referer media), bukan fingerprint spoofing |
| Rate limit keluar | maks 1 request/detik per host (Crawl-delay bisa memperbesar), antrean > 6 dtk ditolak |
| Rate limit masuk | 60 request/menit per IP untuk `/api/anime/*` (header `RateLimit-*`) |
| Cache | memori per instance: latest 10 mnt, search/detail/episode 15 mnt, dedupe request identik, stale-if-error 1 jam; CDN Vercel `s-maxage` |
| Timeout & retry | 6 dtk per request; retry exponential-backoff terbatas hanya untuk error jaringan & 5xx; timeout tidak diulang. 403/429/CAPTCHA/challenge langsung berhenti; 429 memakai `Retry-After` terbatas dan circuit/cooldown |
| Circuit breaker | 2 gagal beruntun → sumber diistirahatkan 60 dtk; semua 403/challenge membuka cooldown tanpa retry; 429 dihentikan dengan cooldown dari `Retry-After` yang dibatasi |
| Anti-SSRF | hanya host allowlist (+ CDN AniZone `xin-cdn.xyz` dan exact hostname AnimeOnsen yang diisi operator); setiap redirect divalidasi sebelum diikuti, redirect robots harus tetap satu origin, header rahasia/cookie tidak diteruskan lintas origin; respons > 3 MB ditolak (segmen maks 40 MB) |
| Proteksi bot | Profil BrowserContext stabil/transparan dengan User-Agent bot; tidak ada stealth/solver. Cookie/proxy hanya untuk request normal sesuai konfigurasi sumber/operator. Challenge tidak memicu retry, rotasi proxy, refresh cookie, atau fallback Playwright; circuit dibuka dan fallback dipakai. Proxy media tetap bertanda tangan + allowlist host |
| Gemini (subtitle AI) | API resmi ber-key (header `x-goog-api-key`, bukan di URL); robots.txt tidak berlaku. Hanya subtitle yang ditawarkan `/servers` (URL bertanda tangan) yang bisa diterjemahkan → key tidak bisa dipakai pihak lain sebagai penerjemah gratis. Rate limit 20/menit/IP untuk request yang lolos cache CDN |
| Proxy stream | `/api/stream/hls` dan `/api/stream/sub` hanya menerima URL bertanda tangan (HMAC, `STREAM_SECRET`) serta host media allowlisted → bukan open proxy. Respons proxy media AnimeOnsen `private, no-store` dan client credentials tidak dikirim ke browser; CDN media tetap memerlukan `ANIMEONSEN_MEDIA_HOSTS` + robots allow. Rate limit terpisah 900/menit/IP. **Memakai bandwidth Vercel** |
| Gambar | poster animexin dilindungi hotlink (403 + `Cross-Origin-Resource-Policy: same-origin`) → diganti poster **Kitsu** → **Bangumi** (judul Mandarin) → **MangaBaka**, hanya bila judul cocok persis (maks 2,5 dtk; sisanya dicari di belakang & respons diberi cache CDN 60 dtk). Poster Samehadaku boleh ditampilkan langsung. Tidak ada proxy gambar |

`npm run check:sources` mencetak laporan ini untuk setiap sumber (tambahkan `-- --live` untuk uji ambil data).

### Status sumber (dicek 21–22 Okt 2026)

| Sumber | Status | Catatan |
|---|---|---|
| **AnimeXin** | ✅ aktif, diverifikasi live | robots.txt mengizinkan semua; tidak ada ToS (DMCA & Privacy Policy tanpa larangan bot). Latest = beranda + `/anime/?order=update` (2 request, slug asli digabung lewat ID seri). 16 server per episode (Dailymotion, OK.ru, Odysee, Rumble, Mega, …) + link download Sub Indo/English |
| **Samehadaku** | 🟡 adapter & fixture teruji; baseline terbaru homepage di-challenge | ToS tidak tertaut → `unknown`. Adapter menyediakan anime terbaru, pencarian, detail, server episode, unduhan, dan jadwal; klaim Sub Indo sekarang dari bukti halaman episode (deskripsi/judul/label), bukan nama situs. Fallback `player_ajax` hanya memakai data-post/data-nume/data-type yang ada di markup dan berhenti pada challenge |
| **AnimeOnsen** | ⚪ opt-in, belum live-tested | Implementasi berdasarkan source extension upstream (Apache-2.0); `supportsLatest=false` (katalog popular tidak dilabeli latest). API/auth/search/robots/ToS dan host CDN belum diverifikasi live. Harus diberi `ANIMEONSEN_CLIENT_ID` + `ANIMEONSEN_CLIENT_SECRET` dari akses resmi, `ANIMEONSEN_MEDIA_HOSTS` berisi hostname CDN yang dikonfirmasi (exact match), serta robots.txt yang terbaca dan mengizinkan host/path site/API/auth/search/CDN media. Tidak ada secret OAuth upstream yang disalin; media di-proxy melalui URL bertanda tangan + `no-store`, tanpa field URL CDN mentah di payload. |
| **Anoboy** | 🟡 default-enabled | Adapter dan fixture offline dari snapshot pengguna (22 Okt 2026). ToS belum ditinjau → `unknown`. Server diambil dari `.aspd-server[data-url]`; label Sub Indo hanya bila judul episode menyatakan "Subtitle Indonesia". Belum live-tested |
| **Sakunime** | 🟡 default-enabled | Adapter dan fixture offline dari snapshot pengguna (22 Okt 2026). ToS belum ditinjau → `unknown`. Hanya `#playerShell[data-default]` eksplisit; `serverId` opaque tidak di-resolve. Bukti Sub Indo dari `data-ep-title`/judul halaman; belum live-tested |
| **hianime.ro** | ✅ aktif, diverifikasi live | (22 Okt 2026) robots.txt hanya melarang /wp-admin/; tanpa Cloudflare challenge. Recently Updated, pencarian, detail, daftar episode & server lewat REST `wp-json/v1/otakuthemes` — server "Fast" & "mega" (Sub English) |
| **Otakudesu** | 🔴 adapter ada, diblokir | (22 Okt 2026) domain resmi `otakudesu.blog`: robots.txt, beranda, halaman anime/episode → 403 "Attention Required! \| Cloudflare" untuk IP pusat data; hanya pencarian yang lolos. Adapter mengklasifikasikan server Sub Indo sebagai Hardsub sesuai konfirmasi pemilik proyek; sumber tetap ditandai *blocked*, tanpa data palsu. Gunakan hanya bila pemilik sumber memberi akses/allowlist, selain itu fallback dipakai |
| **ReAnime** (penyedia stream) | 🟡 parser diverifikasi dgn JSON asli | (22 Okt 2026) robots.txt mengizinkan semua; `/api/flix/<id AniList>/<ep>` publik. Dari IP pusat data sering di-challenge Cloudflare |
| **AniZone** (penyedia stream) | 🟡 parser & proxy diverifikasi dgn data asli | (22 Okt 2026) robots.txt mengizinkan semua. Halaman episode → HLS + 17 subtitle (termasuk Indonesia). CDN video 200/206 tanpa Referer; halaman & berkas subtitle sering di-challenge dari IP pusat data |
| **Anime X Nonton (API)** | ⚪ adapter terpasang, **default `off`** | (24 Okt 2026) Sumber JSON milik aplikasi Android Miku Moe 3.6: `POST https://api.wincamp.web.id/animexnonton/new_api/*` (19 path, tanda tangan **AnxGuard**). Server menolak klien luar: `GET` → **403 nginx**, tanda tangan salah → `{"status":"error","message":"app only"}`. Karena itu adapter hanya hidup sebagai `ANX_MODE=capture` (snapshot hasil tangkapan perangkat sendiri) atau `live` bila `ANX_CANONICAL_TEMPLATE` diisi; **default `off` = tidak terdaftar sama sekali**. Tidak ada bypass. Peta sumber & cara pakai: `docs/ANIMEXNONTON.md` |
| ~~Kuramanime~~ | ❌ dihapus (putaran 20) | 24 Okt 2026: adapter, konfigurasi, fixture, dan test dihapus setelah gagal di beberapa uji akses (Cloudflare 403 termasuk robots.txt). Grup unduhan memang membedakan Hardsub/Softsub, tetapi halaman tidak menulis bahasa — tidak pernah diklaim Sub Indo. Token player tidak dipecahkan |
| ~~Anichin~~ | ❌ dihapus (putaran 20) | 24 Okt 2026: adapter & test dihapus; donghua tetap tersedia dari AnimeXin + panel AnimeKu/Oploverz |
| **Kusonime (download saja)** | 🟡 aktif | Cari paket saat membuka halaman nonton dengan kandidat judul Latin/Romaji; detail harus cocok persis setelah normalisasi. Struktur parser diamati dari [scraper MIT publik](https://github.com/Zmy71/Kusonime-Scraper/tree/8f8e7098f1161d6451471f5c28bdf32fa29aad49), bukan dari live check. ToS/robots/markup belum diverifikasi live; gerbang robots mengikuti `SCRAPER_ROBOTS_MODE` (default `off`). Link mirror tidak di-fetch, di-decode, atau ditebak; dapat berupa paket satu season/seri. Matikan dengan `KUSONIME_DOWNLOADS_ENABLED=0` |
| Bangumi · MangaBaka | ✅ poster pengganti | `api.bgm.tv` (robots hanya melarang /pic/ /img/ /js/) & `api.mangabaka.org/v1` (robots mengizinkan /v1/) |
| Kitsu | ✅ fallback utama | bisa dijangkau server; mapping id MAL/AniList; poster pengganti |
| AniList | ⚠️ fallback berikutnya | dari sandbox: AniList 403 "temporarily disabled" (juga dengan Referer) — di Vercel bisa berbeda; circuit breaker membuatnya cepat dilewati |
| ~~Jikan~~ | ❌ dihapus | 22 Okt 2026 atas permintaan pemilik proyek (frontend & backend) |

### Environment variable (semua opsional)
Lihat `.env.example`. Yang paling berguna: `BOT_CONTACT` (email/URL kontak di User-Agent),
`SCRAPER_SOURCES` (urutan/aktifkan sumber, default `animexin,anoboy,hianime,animeku,oploverz`; `samehadaku`/`otakudesu`/`sakunime` opt-in; `animeonsen` auto-enabled hanya bila kredensial + allowlist media disediakan),
`SAMEHADAKU_BASE_URL` / `ANOBOY_BASE_URL` / `SAKUNIME_BASE_URL` / `OTAKUDESU_BASE_URL` / `HIANIME_BASE_URL` / `ANIMEKU_BASE_URL` / `OPLOVERZ_BASE_URL` (domain sering berganti; satu domain per deployment, tanpa failover otomatis), `KUSONIME_BASE_URL` / `KUSONIME_DOWNLOADS_ENABLED` (lookup paket Romaji; terpisah dari `SCRAPER_SOURCES`, robots wajib mengizinkan),
`ANIMEONSEN_CLIENT_ID` / `ANIMEONSEN_CLIENT_SECRET` (authorized credentials, server-side only) dan `ANIMEONSEN_MEDIA_HOSTS` (allowlist operator-confirmed; kosong = no playback),
`CACHE_*_SEC` (termasuk `CACHE_SCHEDULE_SEC` dan `CACHE_SUBTITLE_MAP_SEC` untuk peta Sub Indo per episode), `RATE_LIMIT_PER_MIN`, `METADATA_ORDER`, `METADATA_POSTER_SOURCES`.
Penyedia stream: `STREAM_PROVIDERS` (default `reanime,anizone`), **`STREAM_SECRET`** (≥ 16 karakter acak — isi di
Vercel; tanpa ini secret proxy diturunkan dari ID deployment), `STREAM_PROXY_RATE_LIMIT_PER_MIN`,
`ANIZONE_MEDIA_HOSTS`, `REANIME_EMBED_HOSTS`. Subtitle AI (Tahap F): **`GEMINI_API_KEY`** (kosong = fitur mati),
`GEMINI_MODEL` (default `gemini-3.6-flash`), `GEMINI_FALLBACK_MODEL` (default `gemini-3.5-flash-lite`; `none` = tanpa
cadangan), `AI_SUBTITLES=0` (matikan walau key ada), `AI_SUBTITLE_PART_LINES` / `AI_SUBTITLE_PART_CHARS` /
`AI_SUBTITLE_TIMEOUT_MS` / `AI_SUBTITLE_RATE_LIMIT_PER_MIN`.
Hitungan “Suka/Jejak” (putaran 14): `REACTION_STORE` (`off` / `file` / `redis` / `memory`; kosong = otomatis
redis bila `KV_REST_API_URL`/`UPSTASH_REDIS_REST_URL` ada, kalau tidak `file` — kecuali di Vercel yang memakai
`memory`), `REACTION_DATA_DIR` (default `.data`, berkas `reactions.json`), `REACTION_RATE_LIMIT_PER_MIN` (default 60).
Tanpa penyimpanan tetap, angka shared hilang saat instance berhenti — tombol tetap jalan dengan jejak lokal.
Runtime scraper: `SCRAPER_PROXY_URLS` / `SCRAPER_PROXY_URL` (HTTP(S), SOCKS4a/5/5h; credentials URL-encoded; bila
kosong, satu `HTTPS_PROXY`/`HTTP_PROXY`/`ALL_PROXY` dikenali), `SCRAPER_PROXY_ROTATION` (`round-robin`/`sticky`/
`disabled`), timeout/health/cooldown `SCRAPER_PROXY_*`, `SCRAPER_MAX_CONCURRENCY_PER_HOST`,
`SCRAPER_COOKIES_ENABLED`, `SCRAPER_COOKIE_STORE_KEY` (≥32 byte), `SCRAPER_COOKIE_STORE_PATH`,
`SCRAPER_BROWSER_ENABLED`, `SCRAPER_BROWSER_SETTLE_MS`, `PLAYWRIGHT_EXECUTABLE_PATH`, serta per-sumber
`SAMEHADAKU_RENDER_JAVASCRIPT` / `OTAKUDESU_RENDER_JAVASCRIPT` / `KURAMANIME_RENDER_JAVASCRIPT` dan `*_COOKIES`.
Proxy hanya egress operator yang diizinkan; challenge tidak memicu rotasi atau retry. Cookie persistent dienkripsi
AES-256-GCM di `.scraper-data/cookies.enc`; filesystem Vercel bersifat sementara/per-instance. `playwright-core`
tidak mengunduh browser: ikuti instruksi `.env.example` hanya bila kebutuhan JS rendering sudah diverifikasi.
Lokal: `node --env-file=.env server/index.js`.

### Menambah / mengganti sumber
1. Buat `server/sources/<nama>.js` → factory `create<Nama>({ network, createClient, baseUrl })` yang
   mengembalikan `{ id, name, baseUrl, policy, parseRef, titleHint, latest, search, getAnime, getEpisode }`
   (+ opsional `schedule()` untuk Jadwal Rilis),
   semua hasil lewat `makeAnime()` / `makeEpisode()`. Isi `policy.tos` setelah membaca ToS situsnya.
2. Daftarkan di `FACTORIES` (`server/sources/index.js`) + konfigurasi server-only di `server/config.js`.
3. Tambahkan nama ke `SCRAPER_SOURCES`. Adapter embed biasa tidak perlu mengubah UI; stream langsung/HLS memerlukan kontrak player/proxy yang tervalidasi seperti AnimeOnsen.

### Tes
```bash
npm test                          # unit test: robots, cache, throttle/concurrency, proxy/cookies/fingerprint/browser,
                                  # fetcher (server HTTP lokal, redirect, challenge fail-fast, stream biner), parser semua adapter (fixture;
                                  # Otakudesu anime/episode = rekonstruksi struktur), ReAnime & AniZone (JSON/HTML asli),
                                  # proxy HLS (playlist asli, Range, tanda tangan), ASS/SRT → VTT, jadwal, metadata, routes,
                                  # subtitle AI (Gemini tiruan: format respons & error resmi, kuota, fallback model, /subai,
                                  # pengendali track di frontend dengan TextTrack/VTTCue tiruan)
npm run check:sources -- --live   # uji langsung ke situs sumber (±5 request per sumber)
```

### 🧱 Batasan Cloudflare (dicek 22 Okt 2026)
Diukur dari runner GitHub Actions (IP pusat data, mirip Vercel): **hianime.ro** selalu lolos, tetapi **Anichin, AniZone,
ReAnime, AnimeXin, Samehadaku** di-challenge Cloudflare *kadang-kadang* — request yang sama beberapa detik kemudian
sering lolos, dan pada run lain semuanya diblokir selama beberapa menit. **Otakudesu** memblokir permanen untuk IP pusat data.

Pemeriksaan baseline non-evasif tersedia lewat `npm run check:reachability` dan workflow GitHub Actions
`Upstream reachability baseline`. Runner mengirim User-Agent KazanimeBot yang transparan: satu GET `robots.txt`, lalu
satu GET `/` hanya jika robots.txt terbaca dan mengizinkan (termasuk `Crawl-delay`). Skrip mandiri ini selalu
memeriksa robots.txt dan **tidak** mengikuti `SCRAPER_ROBOTS_MODE` — ia hanya melaporkan keadaan situs. Redirect tidak diikuti; tidak ada
fingerprint browser, cookie, proxy, retry, atau solver challenge. Hasilnya hanya menunjukkan akses biasa saat pemeriksaan,
bukan izin penggunaan konten atau cara untuk melewati proteksi.

Baseline terbaru (22 Okt 2026, 12:16 UTC; suffix `cf-ray` SJC): kedua `robots.txt` membalas 200, tetapi homepage AniZone
dan Samehadaku membalas 403 Cloudflare challenge. Cek ini hanya meminta `/`; endpoint katalog/episode tidak diuji.

**Catatan 23 Okt 2026 — gerbang robots.txt dimatikan atas permintaan pemilik proyek.** Default
`SCRAPER_ROBOTS_MODE=off`: server tidak lagi mengambil `robots.txt` sebelum request. Set
`SCRAPER_ROBOTS_MODE=enforce` untuk mengembalikan perilaku lama, atau `warn` untuk tetap membaca
robots.txt sebagai diagnosis tanpa memblokir. Yang **tidak** berubah: User-Agent tetap jujur,
rate limit per host tetap 1 request/detik, dan 403/429/CAPTCHA tetap berhenti tanpa retry, tanpa rotasi
proxy, tanpa solver, tanpa stealth. Halaman `/api/bot` menyatakan mode ini apa adanya agar admin situs
sumber bisa memakai alamat kontak, bukan robots.txt, untuk meminta penghentian.

- Semua adapter dan jalur media menghentikan 403/429/CAPTCHA/security challenge tanpa retry. Pengaturan retry yang masih ada
  hanya berlaku untuk error jaringan/5xx; proxy tidak dirotasi sebagai respons challenge, cookie tidak di-refresh, dan
  Playwright tidak dipanggil sebagai fallback WAF. Cooldown + cache/fallback yang tersedia dipakai tanpa data palsu.
- Proxy, cookie jar, serta rendering JS adalah konfigurasi operator untuk akses normal yang diizinkan; bukan cara
  menghindari proteksi. Jika sumber memblokir bot, minta akses/allowlist resmi atau biarkan adapter/fallback berhenti.

---

## 🚀 Deploy ke Vercel (lewat GitHub)

Frontend statis (tanpa build) + backend Express sebagai **Vercel Function** di project yang
sama — `/api/...` satu domain dengan halaman, jadi tanpa CORS. `vercel.json`, `package.json`
dan `.gitignore` sudah disiapkan:

| Bagian | Cara Vercel menjalankannya |
|---|---|
| `index.html`, `watch.html`, `search.html`, `css/`, `js/` | file statis di CDN |
| `/api/*` | `rewrites` → `api/index.js` (Express; `req.url` tetap path asli) — `maxDuration` 60 dtk (satu bagian terjemahan subtitle AI bisa butuh puluhan detik; endpoint lain tetap selesai secepatnya) |
| `npm install` | otomatis dari `package.json` (dependensi: `express`, `cheerio`) |
| Node.js | `engines.node` `>=20.18.1` → Vercel memakai versi Node yang didukung |
| `/server/*`, `/package*.json` | di-redirect ke `/` (kode backend tidak ikut disajikan sebagai file) |

### 1. Upload ke GitHub
**Cara A — lewat browser (tanpa install git):**
1. github.com → **New repository** → nama `kazanime` → Private/Public → **Create** (tanpa centang "Add README").
2. Klik **"uploading an existing file"** → seret **ISI** folder `kazanime/` (bukan foldernya),
   sehingga `index.html` berada di akar repo → **Commit changes**.

**Cara B — lewat terminal:**
```bash
cd kazanime
git init
git add .
git commit -m "Tahap D: backend scraper + adapter animexin/samehadaku"
git branch -M main
git remote add origin https://github.com/USERNAME/kazanime.git
git push -u origin main
```

### 2. Import di Vercel
vercel.com → login dengan GitHub → **Add New… → Project** → pilih repo `kazanime` → **Import**:

| Pengaturan | Isi |
|---|---|
| Framework Preset | **Other** (`vercel.json` sudah berisi `"framework": null`) |
| Root Directory | `./` (isi `kazanime` jika yang ter-upload adalah foldernya) |
| Build Command | kosongkan |
| Output Directory | kosongkan |
| Install Command | biarkan default (`npm install`) |
| Environment Variables | opsional — disarankan `BOT_CONTACT` (email/URL kontakmu), `STREAM_SECRET` (≥ 16 karakter acak), dan `GEMINI_API_KEY` bila ingin Subtitle Indonesia (AI) |

Klik **Deploy** → situs aktif di `https://<nama-project>.vercel.app`. Cek: buka
`https://<nama-project>.vercel.app/api/health` → harus `{"ok":true,...}`.
Setiap `git push` ke `main` otomatis deploy ulang; branch lain (mis. `tahap-c`) mendapat
**Preview URL** sendiri untuk dicek sebelum di-merge.

**Tanpa GitHub (alternatif):** `npm i -g vercel` → `cd kazanime` → `vercel` → `vercel --prod`.

### Catatan
- `Referrer-Policy: strict-origin-when-cross-origin` di `vercel.json` **jangan diganti** ke
  `no-referrer`: AniList menolak request tanpa header `Referer`.
- Paket **Hobby** (gratis) hanya untuk pemakaian pribadi non-komersial. Pasang iklan / monetisasi
  → butuh paket Pro. Bila kuota Hobby terlampaui, project dijeda.
- Backend memakai header CDN (`s-maxage=600, stale-while-revalidate=1800`) sebagai cache utama,
  karena memori serverless tidak bertahan antar-instance. Rate limit per IP & throttle bersifat
  per instance (best effort) — perlindungan utama untuk situs sumber tetap cache CDN.
- Hobby: function invocation & bandwidth terbatas per bulan; dengan cache CDN, satu kunjungan
  homepage biasanya tidak memanggil function sama sekali.
- IP Vercel bisa saja diblokir situs sumber (seperti Kuramanime pada baseline lama). Backend tidak mencoba
  melewatinya: sumber ditandai "blocked" dan cache/fallback yang tersedia dipakai.

---

## 🧭 Aturan arsitektur (wajib diikuti saat menambah fitur)

1. **Data terpisah dari UI.** Hanya `js/api/http.js` yang memanggil `fetch`; modul sumber
   memakai `fetchJSON()`. UI hanya mengimpor dari `js/api/index.js` dan tidak pernah fetch sendiri.
2. **Satu format anime.** Semua sumber diubah lewat `createAnime()` di
   `js/api/normalize.js`. UI hanya mengenal bentuk itu.
3. **Setiap request punya timeout, cache, dan jalur gagal** (fallback / pesan ramah + coba lagi).
4. **Tanpa `onclick` inline.** Pakai `addEventListener` / `delegate()`.
5. **HTML selalu lewat `html```** dari `ui/dom.js` (nilai di-escape otomatis → aman XSS).
   `raw()` hanya untuk markup tepercaya (ikon SVG statis).
6. **Komponen bersama dipasang `initLayout()`**, bukan disalin ke tiap halaman.
7. **Link antar halaman lewat `routes.js`** (`watchUrl()`, `searchUrl()`, `browseUrl()`, `genreUrl()`).
8. **Services tanpa UI.** `auth.js`/`bookmark.js`/`history.js` hanya menyimpan & mengirim event;
   toast/modal diurus `ui/layout.js` / halaman.
9. **Penyedia video hanya di satu tempat.** Pola URL embed ada di `config.STREAMING_SERVERS`
   (atau adapter/penyedia backend: `server/sources/`, `server/providers/`); urutan server cadangan
   (MegaPlay, Vidnest, TryEmbed) diatur di `STREAMING_SERVERS`; `ui/player.js` hanya menerima daftar
   server jadi dari `js/api/streams.js`.
10. **Backend: satu pintu keluar.** Hanya `server/lib/fetcher.js` yang melakukan request ke situs lain
    (allowlist/redirect, mode robots `enforce|warn|off`, proxy terkonfigurasi, cookies per sumber,
    throttle/concurrency, UA, timeout, retry terbatas).
    Adapter di `server/sources/` hanya mengurai HTML/JSON dan WAJIB mengembalikan `makeAnime()` / `makeEpisode()`.
    BrowserContext stabil/transparan hanya untuk rendering JS yang diminta eksplisit; tidak ada stealth atau solver.
    Challenge tidak diulang dan tidak memicu rotasi proxy/browser. Proxy stream hanya untuk URL bertanda tangan
    + host media di allowlist.
11. **Ikon, bukan emoji, untuk UI.** Pakai `icon('nama')` dari `js/ui/icons.js` (template JS) atau
    `<span class="ic-slot" data-icon="nama"></span>` (HTML statis). Emoji hanya untuk konten pilihan pengguna
    (tema, avatar). Font lewat `var(--font-body)` / `var(--font-display)` — jangan hardcode nama font.

---

## ✅ Checklist fitur lama

### Sudah dipindahkan & berfungsi
**Tahap A**
- [x] 7 tema + efek partikel + tersimpan + **tanpa kedip** saat pindah halaman (+ sinkron antar tab)
- [x] Modal pilih tema
- [x] Navbar: logo, link (smooth scroll di homepage; dari halaman lain → `index.html#section`), Ctrl/⌘+K, Enter → `search.html`
- [x] **Pencarian di mobile ≤480px** (dulu tersembunyi total → sekarang tombol 🔍)
- [x] Footer + kredit pembuat
- [x] Toast (bertumpuk, tidak saling menimpa)
- [x] Kartu anime → **link ke `watch.html`**, skeleton loading
- [x] Modal Masuk/Daftar/Ganti Avatar (UI), profile dropdown
- [x] Platform streaming legal (Bstation, Muse, Ani-One, Vidio)

**Tahap B**
- [x] Login / daftar / logout / ganti avatar (preset & upload foto) — **akun lama tetap bisa login**
- [x] Password disimpan **SHA-256 + salt**; password polos akun lama dikonversi otomatis saat login
- [x] Bookmark: kartu, hero, halaman watch, section "Bookmark Saya", badge jumlah — bookmark lama tetap tampil
- [x] Bookmark saat belum login → modal login, lalu otomatis tersimpan setelah login
- [x] Sinkron antar tab (login, logout, bookmark)
- [x] Homepage data live: hero trending, ongoing, populer, baru rilis (episode yang benar-benar baru tayang), anime Jepang Sub Indo per sumber, dan donghua (backend → AniList CN)
- [x] Rantai fallback AniList → Jikan → Kitsu → data statis, dengan keterangan jujur + tombol "Coba lagi"
- [x] Filter genre (bug variabel GraphQL diperbaiki, Isekai sebagai tag) + "Lihat Semua" per genre
- [x] Dropdown autocomplete 3 sumber (urutan & batas sama: MAL 4, Kitsu 3, AniList 3; tanpa duplikat)
- [x] Halaman pencarian: tab sumber (masing-masing benar), urutan, filter format (gabung dengan tab), muat lebih banyak, filter tersimpan di URL
- [x] "Lihat Semua" → `search.html?browse=ongoing|popular|new|donghua`
- [x] Jadwal rilis **asli dari AniList dalam WIB** (7 hari mulai hari ini, link ke episode), cadangan Jikan (JST→WIB) lalu jadwal statis
- [x] Widget status API (+ tombol cek ulang di footer)
- [x] Login/logout tidak lagi memuat ulang seluruh data

**Tahap C**
- [x] **Satu** player untuk seluruh situs (modal player + streaming page lama digabung)
- [x] Pilihan server + fallback **otomatis** ke server berikutnya (timeout / event error) — di file asli fallback tidak pernah jalan
- [x] Server tanpa id yang dibutuhkan otomatis dilewati (🔒) + toast sama seperti asli
- [x] Daftar episode dari API (episode yang sudah tayang), tab rentang untuk >100 episode, input manual bila tidak diketahui
- [x] ◀ Sebelumnya / ⟳ Server Lain / Berikutnya ▶, ganti episode tanpa reload + URL bisa di-share
- [x] Auto-next via postMessage (bisa dimatikan) + progres tonton di status bar
- [x] Info anime: poster, judul alternatif, sinopsis (Selengkapnya), genre (link ke halaman genre), skor, status, musim, durasi, studio, jadwal episode berikutnya (WIB)
- [x] Bookmark dari halaman nonton (pakai data detail lengkap)
- [x] Rekomendasi asli (AniList → MAL → genre → populer)
- [x] Platform streaming legal + tombol Bstation/YouTube saat streaming tidak tersedia
- [x] Penanda episode yang sudah ditonton
- [x] Bagian download siap menerima data backend (Tahap D); tanpa link palsu
- [x] Mobile: daftar episode langsung di bawah judul (dulu paling bawah halaman)

**Tahap D**
- [x] Backend Node.js + Express: `/api/anime/latest`, `/search?q=`, `/:slug`, `/:slug/episode/:ep` (+ `/api/health`, `/api/bot`)
- [x] Adapter pattern `server/sources/` (animexin, samehadaku, metadata) — satu format anime, menambah sumber tanpa menyentuh frontend
- [x] robots.txt (RFC 9309) + peninjauan ToS per sumber + skrip `check:sources`
- [x] Rate limit keluar (1 req/dtk/host + Crawl-delay) & masuk (60/menit/IP), cache 10–15 mnt + CDN, User-Agent jelas, timeout, retry terbatas, circuit breaker
- [x] Fallback ke API metadata publik (Kitsu → Jikan → AniList) bila scraper gagal
- [x] Section Donghua homepage dari rilis terbaru AnimeXin (kartu → episode terbaru), cadangan AniList CN
- [x] Server streaming & link download per episode dari backend di `watch.html` (Multi Sub diprioritaskan bila tersedia; bahasa lain tetap ditampilkan)
- [x] Player memutar server hasil scraping **lebih dulu** untuk semua anime (pencocokan judul + judul alternatif), MegaPlay jadi cadangan otomatis
- [x] Host embed cadangan diganti `megaplay.buzz` (`animeplay.cfd` suspended) + Vidnest & TryEmbed
- [x] Samehadaku (Sub Indo) menggantikan Kuramanime sebagai sumber anime Jepang (adapter + fixture asli + 8 test)
- [x] Tombol server "Server 1, 2, …" + badge bahasa subtitle, tanpa nama penyedia/database
- [x] Jadwal Rilis live dari Samehadaku + AnimeXin (`/api/anime/schedule`), klik → episode terbaru (`ep=latest`)
- [x] Poster donghua: Kitsu → Bangumi (judul Mandarin) → MangaBaka; section Donghua bisa dari Kitsu tanpa backend; data cadangan bergambar
- [x] Frontend tetap normal di hosting statis tanpa backend (deteksi otomatis, tanpa pesan error)
- [x] Satu project Vercel: frontend CDN + Express sebagai Function (`api/index.js`)

### Belum / di luar cakupan
- [x] Adapter Kuramanime tetap tersedia tetapi nonaktif default; klaim bahasa hanya bila halaman episode menyebutnya, token player tidak di-bypass; Samehadaku tetap sumber anime Jepang default

### Perubahan perilaku kecil (Tahap C)
- Kartu **"Baru Rilis"** (homepage & `search.html?browse=new`) membuka episode yang baru tayang (label "EP 9" → episode 9). Kartu lain tetap episode 1.
- Label episode kartu untuk anime berstatus tidak diketahui kini kosong (dulu "Completed" walau belum tentu tamat).
- Izin iframe `camera`, `microphone`, `display-capture` tidak lagi diberikan ke penyedia embed.
- CSS `.server-buttons` (flex-wrap) dipulihkan — hilang saat migrasi Tahap A sehingga tombol server bertumpuk.

### Perubahan perilaku kecil (Tahap D)
- Section **Donghua** kini dari backend (rilis terbaru AnimeXin) dan kartunya membuka episode terbaru (sama seperti "Baru Rilis"). Bila backend tidak ada/gagal → AniList CN seperti sebelumnya.
- Anime dari backend (URL membawa `slug`): player menunggu server situs sumber dulu, jumlah episode mengikuti daftar episode situs itu (tanpa toleransi +2), dan bila judulnya cocok di AniList/MAL, info & id diambil dari sana tetapi jumlah/status episode tetap dari situs sumber.
- Detail download menampilkan format & bahasa subtitle dari backend (default tetap "MP4 • Sub Indo").
- Pesan "sumber sedang dilewati" kini menyebut penyebab terakhir (mis. 403 → "dibatasi oleh penyedianya").
- `watch.html?slug=...` tanpa judul kini didukung (dulu "Anime tidak ditemukan").

### Perubahan perilaku (perbaikan 22 Okt 2026)
- Semua anime: player menunggu server hasil scraping dulu (maks. 8 dtk), baru server MegaPlay. Sebelumnya hanya anime dari kartu backend.
- URL nonton membawa judul alternatif latin (`&alt=...`) agar pencarian di situs sumber langsung memakai judul romaji. URL lama tanpa `alt` tetap jalan (judul dari detail dipakai mencari ulang).
- Status player menyebut bahasa subtitle server yang diputar (MegaPlay = "Sub English", dulu selalu tertulis "Sub Indo").
- Anime ongoing tanpa nomor episode dari sumber (Kitsu / Jikan saat AniList mati) kini mendapat daftar episode perkiraan mingguan, bukan input manual.

### Perubahan perilaku (perbaikan 22 Okt 2026 — bagian 2)
- Tombol server tampil "Server 1, 2, …" (urutan putar) + badge SUB INDO / SUB ENG; status player "✅ Server 1 | Episode 2 | Sub Indo". Nama MegaPlay/AniList/MAL/situs sumber tidak lagi tampil di tombol, tooltip, maupun pesan menunggu.
- Server cadangan: 4 (MegaPlay ×2, Vidnest, TryEmbed), dulu 2.
- Anime dari situs sumber (slug): episode terbaru = milik situs sumber (dulu nilai terbesar antara situs sumber & metadata, sehingga bisa menunjuk episode yang belum ada subtitle Indonesianya).
- Jadwal Rilis: Samehadaku + AnimeXin dulu (jam rilis Sub Indo), AniList/MAL hanya cadangan. Item donghua tanpa jam tampil "—".
- Section Donghua tanpa backend & tanpa AniList → Kitsu; data cadangan bergambar.
- Endpoint backend bertambah satu: `GET /api/anime/schedule`.

### Perubahan perilaku (perbaikan 22 Okt 2026 — bagian 3, Tahap E)
- Beranda: **Genre** lalu **Jadwal Rilis** tepat di bawah hero; klik genre menampilkan hasil **langsung di bawah
  tombol genre** (dulu memfilter section Populer). Klik genre aktif atau tombol tutup untuk menyembunyikan; tombol
  "Semua" tidak diperlukan lagi. Section Populer selalu berisi anime populer.
- Halaman nonton: server cadangan #2 **MegaPlay-MAL → ReAnime**; tombol baru **AniZone "Multi Sub"** (player video
  bawaan, pilih subtitle lewat tombol CC). Server Sub Indo dari **semua** situs backend yang cocok digabung
  (dulu hanya satu situs); server Sub Eng hasil scraping (hianime.ro) di urutan paling belakang.
- Kartu anime: tombol bookmark di **pojok kanan atas poster, selalu terlihat** (dulu di tengah poster & hanya saat
  hover); label kualitas pindah ke kiri bawah poster. Badge sumber pencarian: titik warna, tanpa emoji.
- Emoji di UI diganti **ikon garis Lucide** yang mengikuti warna tema; status player & toast tanpa emoji (toast
  memakai ikon per jenis). Emoji tema & avatar tetap.
- Font: **Figtree** (teks/UI, sama dengan referensi AniZone) + **Bricolage Grotesque** (judul), menggantikan Poppins.
- **Jikan/MyAnimeList dihapus**: tab & grup saran MAL hilang, pencarian = AniList + Kitsu, fallback metadata
  backend = Kitsu → AniList. Tautan lama `?mal=` tetap dibuka lewat AniList (idMal). Tombol tautan luar "Cari di
  MAL" di hasil kosong tetap ada (hanya link ke situs MyAnimeList, bukan API).
- Donghua: + **Anichin** (Sub Indo, jadwal berjam). Anime Sub Indo: + **Otakudesu** (diblokir Cloudflare dari IP
  pusat data) & **hianime.ro** (Sub English).
- `npm test` diperbaiki untuk Node 22 (`node --test server/test/*.test.js`; dulu argumen folder hanya jalan di Node 20).

### Perubahan perilaku (Tahap F — Subtitle Indonesia AI, 22 Okt 2026)
- Server AniZone "Multi Sub": bila episode **tidak** punya subtitle Indonesia, subtitle Inggris diterjemahkan Gemini saat
  video mulai diputar; track **"Indonesia (AI)"** tampil otomatis dan subtitle bawaan disembunyikan (tetap bisa dipilih
  di menu subtitle player). Episode yang sudah punya subtitle Indonesia tidak berubah. Server iframe tidak terpengaruh.
- Status player menampilkan keadaan terjemahan ("menerjemahkan 1/2", "Indonesia (AI)", "siap di menu subtitle");
  toast saat aktif / gagal (mis. kuota harian habis → subtitle asli tetap dipakai).
- `vercel.json`: `maxDuration` 30 → 60 dtk. Endpoint baru `GET /api/stream/subai`; `/api/stream/servers` membawa `ai`.

### Perubahan perilaku (24 Okt 2026 — permintaan pengguna)
- **Sumber default backend** kini `animexin, anichin, anoboy, hianime, animeku, oploverz`; Samehadaku, Sakunime,
  Otakudesu, dan Kuramanime **dimatikan sebagai default** (adapter tetap ada dan bisa diaktifkan lewat `SCRAPER_SOURCES`).
- **Pencarian di dalam sumber**: kolom cari di tab AnimeKu/Oploverz halaman Jelajah dan di tiap panel Sub Indo beranda
  (`katalog.html?source=…&q=…`), memakai halaman pencarian situs (`?s=`), bukan metadata.
- **Donghua AnimeKu** ditampilkan sebagai bagian sendiri dengan penjelasan bahwa situs tidak punya kategori donghua;
  judulnya dicocokkan dari daftar donghua tayang (AniList CN) lewat pencarian situs.
- **Genre beranda** dari 10 menjadi **18 genre AniList + Isekai** (seluruh genre yang disediakan AniList).
- **Bookmark** pindah ke halaman sendiri (`bookmark.html`, menu profil + footer) dengan pencarian & urutan; section
  bookmark di beranda dan tautannya di daftar navbar dihapus.
- **Efek tema** tidak lagi menembus konten: `.visual-effects` di `z-index: 0`, `.main-content`/`.footer` di `z-index: 1`.
- **Proteksi pop-up player**: iframe embed memakai sandbox tanpa `allow-popups`/`allow-top-navigation`, dengan tombol
  pelepas (tersimpan per browser) bila player menolak diputar. (**Diganti putaran 8**: sandbox + tombol itu dihapus,
  lihat “Penahan iklan player + pemutar eksternal”. **Putaran 12**: penahan tab baru aktif lagi tanpa tombol —
  sandbox dipasang otomatis; **putaran 13** menghapus tawaran pelepasnya.)

### Perubahan perilaku (24 Okt 2026 — putaran kedua)
- **Urutan beranda**: **Jadwal Rilis → Jelajahi Genre** langsung di bawah hero; panel **Anime Jepang Sub Indo**
  turun ke bawahnya (tetap sebelum Ongoing/Populer/Baru Rilis/Donghua).
- **Paragraf pengantar panel Sub Indo dihapus** (permintaan pengguna). Yang tersisa hanya baris status
  ringkas (“AnimeKu · Oploverz — 2 situs · 48 judul”) dan panel kartu; ringkasan feed terpisah ikut dihapus.
- **Sort Tahun / Musim / Urutan** di bagian Genre: pilihan tahun 1990–tahun depan, musim Winter/Spring/Summer/Fall,
  serta urutan Terpopuler / Rating Tertinggi / Terbaru. Untuk genre AniList filter dikirim ke
  `season`+`seasonYear`+`sort`; untuk genre situs, Oploverz memakai `season[]` (`fall-2024`) dan AnimeKu
  memakai arsip genrenya (tanpa musim — panel memberi tahu bila filter tahun diminta).
- **Genre AnimeKu**: 23 slug `GENRE_CATALOG` yang diverifikasi 200 + berisi kartu (`/genre/aksi/`), dipakai
  tombol genre di beranda (grup “AnimeKu”) dan pemilih genre di tab AnimeKu halaman Jelajah.
- **Genre Oploverz**: 80 genre + **24 musim** dibaca dari form `/series/`; pemilih **Tahun** & **Musim**
  muncul di halaman Jelajah hanya untuk tab Oploverz.
- **Donghua di kedua situs**: selain “Donghua di AnimeKu”, tab Oploverz kini punya “Donghua di Oploverz”
  dengan cara yang sama (judul donghua tayang dari metadata → dicari di `?s=` situs, hanya kartu yang cocok).
- **Endpoint baru** `GET /api/anime/genres` untuk daftar genre + musim per sumber, dipakai panel genre beranda.
- **Semua genre di beranda**: 19 genre AniList + seluruh genre situs yang belum terwakili (dedupe lewat
  padanan istilah, mis. *aksi* = *Action*), masing-masing mengambil data nyata (AniList untuk genre AniList,
  arsip situs untuk genre situs) — bukan tombol dekoratif.

### Perubahan perilaku (24 Okt 2026 — putaran ketiga: player, subtitle, badge per episode)
- **Sandbox iframe player DEFAULT MATI** (*putaran 8 sandbox dihapus total; **putaran 12 dipasang lagi sebagai penahan tab baru yang selalu aktif**, lihat bagian putaran kedua belas — catatan di bawah hanya sejarah*). Sejak mode blokir pop-up dinyalakan, banyak embed menolak
  berjalan di dalam sandbox dan hanya menampilkan pesannya sendiri —
  *“Opss! Sandboxed our player is not allowed. Remove sandbox to use it.”* — sehingga area player hitam,
  tanpa video dan tanpa subtitle. Sekarang iframe dimuat **tanpa** `sandbox` secara default, dan tombol di
  bawah player berubah menjadi **“Pop-up diizinkan”**. Mode ketat tetap tersedia (klik → “Pop-up diblokir”,
  disimpan di `localStorage` `kz:popup-guard = 'on'`); host yang terbukti menolak sandbox otomatis
  dikecualikan (`sandboxFor`/`sandboxRefused`) dan iframe ber-sandbox yang gagal dimuat dicoba ulang tanpa
  sandbox untuk server yang sama — bukan langsung “Streaming Tidak Tersedia”.
- **Subtitle di Chrome (iPad & macOS).** Tiga perbaikan: (1) `<track>` default kini juga ditulis sebagai
  atribut `default` dan modenya dipaksa `showing` setelah `loadedmetadata` (Chrome tidak selalu menyalakan
  track yang dipasang dinamis); (2) di WebKit + **ManagedMediaSource** (iPadOS 17.1+) episode yang punya
  subtitle diputar lewat hls.js/MSE karena HLS native WebKit tidak menampilkan `<track>` inline;
  (3) bila hls.js tidak tersedia, pemutar kembali ke HLS native lewat proxy alih-alih menggagalkan server.
- **Badge “Sub Indo” per episode.** Endpoint baru `GET /api/anime/:slug/subtitles` memeriksa **setiap**
  episode pada rentang yang diminta; `js/ui/episode-list.js` menampilkan badge kecil di tombol episode.
  Bukti diambil dari daftar episode situs bila ada (Oploverz menulis “Episode N Subtitle Indonesia”),
  sisanya dari halaman episode (AnimeKu). Episode tanpa bukti **tidak** diberi badge — tidak ada klaim
  Sub Indo tanpa bukti, dan episode yang gagal diperiksa dibiarkan `null`.
- **Batas & biaya:** maks 24 episode per permintaan (frontend `PLAYER.subtitleMapLimit`, backend
  `SUBTITLES.maxEpisodes`), 3 pemeriksaan bersamaan, hasil di-cache 30 menit
  (`CACHE_SUBTITLE_MAP_SEC`). Episode di luar daftar situs tidak diperiksa; episode >24 tetap bisa
  ditonton, badge-nya menyusul saat episode itu dibuka.

### Perubahan perilaku (24 Okt 2026 — putaran keempat: genre situs, Donghua, Sub Indo di ponsel)
- **Genre situs jadi tombol menu.** ±70 chip Oploverz + 6 chip AnimeKu tidak lagi dijajarkan di beranda
  (5 baris). Chip genre AniList tetap terlihat; genre situs dibuka lewat tombol **“Genre situs”**
  (`#genreMenuBtn` → `#genreMenu`) yang berisi grup per situs, **kotak cari** di dalam panel, tombol tutup,
  klik-di-luar, dan `Esc`. Panel bisa dibuka-tutup (`aria-expanded`), jumlah genre tampil di badge, dan
  pemilihan genre langsung menutup panel lalu menampilkan hasil di bawahnya. Pembersihan render tetap
  memakai kunci `[data-site-genres]`.
- **Filter tahun/musim/urutan ikut ke situs.** Tahun & musim diteruskan ke `browse` (Oploverz mendukung
  `season[]`; AnimeKu tidak punya filter itu dan diberi catatan), urutan memakai token Oploverz
  (`order=popular|rating|update`), dan tautan **Lihat Semua** membawa `source+genre+year+season`.
- **Donghua dari AnimeKu & Oploverz di beranda.** Bagian Donghua kini punya panel per situs
  (`#donghuaSites`) yang memanggil `GET /api/anime/browse?source=…&filter=donghua`; grid metadata AniList
  tetap ada di bawahnya sebagai pelengkap, tidak lagi satu-satunya sumber.
  - Bagian Donghua AnimeKu sebelumnya **kosong** di produksi (0 item) karena hanya mengandalkan judul
    metadata yang sedang tayang. Adapter kini membawa **seed** franchise donghua (`DONGHUA_SEEDS`:
    Douluo Dalu, Perfect World, Battle Through the Heavens) yang dikirim registry sebelum judul metadata;
    `Douluo Dalu` sudah dicocokkan dengan hasil pencarian asli situs (7 seri). Kegagalan feed metadata
    tidak lagi membatalkan permintaan dan tidak lagi senyap — masuk ke `errors`.
  - Panel donghua situs dimuat **saat bagiannya mendekati layar** (`whenVisible`) supaya dua permintaan
    katalog tidak berebut jaringan dengan hero/section di awal halaman.
  - **Batas Oploverz (jujur):** situs ini tidak punya kategori donghua dan pencariannya fuzzy
    (kueri “Battle Through the Heavens” dijawab “Kingdom 6th Season”). Bagian Donghua Oploverz bisa kosong;
    UI menjelaskannya dan tidak mengarang judul.
- **Sub Indo di ponsel.** Tidak ada aturan CSS yang menyembunyikan panel (dijaga tes regresi), jadi
  perbaikannya di sisi perilaku:
  - status teks **selalu** terisi saat memuat (`Memuat katalog AnimeKu & Oploverz…`), bukan kotak kosong;
  - tombol **“Muat ulang”** global (`#subIndoRefresh`, ikon berputar saat bekerja) di samping tombol
    “Coba lagi” per panel;
  - **satu percobaan ulang otomatis** saat `timeout`/`network`, dengan status “Jaringan lambat — mencoba
    sekali lagi…”;
  - hasil sukses terakhir disimpan di `localStorage` (`kz:subindo-last`, hanya judul+poster+slug) dan
    dipakai bila feed live gagal — panel tetap terisi dengan label “cache” dan catatan “data tersimpan”.
- **Perbaikan kecil:** filter pencarian Jelajah tidak lagi mengirim `filter=hasil` (id bagian sintetis) ke
  backend; label + tombol muat ulang Sub Indo dibungkus `.subindo-header-actions` agar tidak berdesakan
  di layar kecil.

### Perubahan perilaku (24 Okt 2026 — putaran kelima: auto refresh AnimeKu & Oploverz)
Permintaan pengguna: *"tambahkan auto refresh nya untuk animeloverz dan animeku agar tidak gagal memuat"*.
Empat lapis pengaman, semuanya tanpa menembus pembatasan situs:

1. **Percobaan ulang otomatis** (`js/api/retry.js`, `withAutoRetry`). Panel donghua AnimeKu/Oploverz,
   panel Sub Indo, dan bagian katalog Jelajah mencoba **sekali lagi** (jeda 0,9 dtk) bila gagal karena
   `timeout`, jaringan putus, HTTP 5xx, atau circuit breaker yang baru terbuka. Percobaan kedua memakai
   `refresh: true` supaya circuit breaker 90 dtk tidak langsung menolak. **403, 429, challenge keamanan,
   robots.txt, dan permintaan yang dibatalkan tidak pernah diulang** — itu sama dengan menerobos situs.
2. **Muat ulang otomatis (auto refresh).** Bagian AnimeKu/Oploverz yang gagal, kosong, atau datanya lebih
   tua dari **15 menit** dimuat ulang sendiri saat: koneksi kembali (`online`), tab dibuka lagi
   (`visibilitychange`), atau tiap **5 menit** (`setInterval`). Pemuatannya **quiet**: panel yang sudah
   terisi tidak dikosongkan lebih dulu, hasil baru menggantikan setelah datang.
3. **Jeda bertahap setelah gagal:** 15 dtk → 45 dtk → 2 mnt (maksimum tiga kali), lalu menyerah ke
   penjadwalan 5 menit. Klik **Muat ulang** manual mengembalikan jatah percobaan.
4. **Cadangan lokal** `kz:donghua-last`: hasil sukses terakhir panel Donghua disimpan (judul + poster +
   slug) dan dipakai bila kedua situs benar-benar tidak bisa dihubungi — dengan catatan
   "Menampilkan data tersimpan dari <waktu>", bukan kotak kosong. Panel Sub Indo sudah memakai cara yang
   sama lewat `kz:subindo-last`.

**Tombol “Muat ulang” di bagian Donghua** (`#donghuaRefresh`,`.subindo-refresh`) memakai pola yang sama
dengan Sub Indo: ikon berputar, tombol nonaktif selama bekerja, lalu aktif kembali. Situs yang gagal juga
punya tombol **Coba lagi** di catatan `#donghuaNote`.

**Akar masalah di sisi server juga dipangkas.** Pacing sopan `SCRAPER_MIN_INTERVAL_MS` (1 dtk/permintaan
per host) membuat lima kueri pencarian donghua berurutan memakan ~7–8 dtk — melewati batas waktu klien
(12 dtk) dan terlihat sebagai “gagal memuat”. Sekarang:

- kueri donghua dijalankan **paralel berbatas** (`server/lib/concurrency.js`, `mapLimit`, maks 3) dengan
  urutan hasil yang tetap sama;
- AnimeKu memakai **3 kueri** (tiga seed) alih-alih 5, jadi respons pertama ~3–5 dtk dan sesudah itu
  dilayani cache `browse:donghua:<sumber>`;
- satu kueri gagal tidak lagi menggagalkan permintaan selama kueri lain memberi hasil.

**Batas jujur.** Auto refresh hanya membantu kegagalan **sementara**. Kalau situs mengirim 403/429 atau
halaman berubah struktur, setelah percobaan habis panel tetap menampilkan pesan + “Buka situs”, tanpa
percobaan tanpa henti. Di sandbox pengembangan (tanpa akses keluar ke AnimeKu/Oploverz) jalur ini hanya
diuji dengan respons tiruan (happy-dom) dan uji unit; bukti produksi menyusul setelah deploy.

### Perubahan perilaku (24 Okt 2026 — putaran keenam: filter genre ringkas & Sub Indo diprioritaskan)

Permintaan pengguna: *"untuk genre home page yg bagian animeku dan oploverz buat seperti ini agar web
tidak berat"* dan *"prioritaskan data anime streamingnya ke Sub Indo yg sudah tersedia di ke 2 web itu,
tambahkan server dari animeku dan oploverz untuk opsi stream"*.

1. **Genre situs jadi satu pilihan di kartu filter.** Panel menu (±80 tombol + kotak cari) dan chip
   genre situs dihapus dari beranda. Sekarang `#genreSite` — satu `<select>` di dalam `.genre-filters`
   bersama **Tahun / Musim / Urutkan**, seperti kartu filter di screenshot:
   - isi awal hanya `Semua genre situs`; setelah daftar datang, `<optgroup>` per situs (AnimeKu/Oploverz)
     dengan genre yang belum ada di chip AniList (genre kembar tidak ditampilkan dua kali);
   - daftar genre **tidak diminta saat beranda dibuka** — baru saat pilihan disentuh/difokus
     (`pointerdown`/`focus`/`keydown`), lalu disimpan di `sessionStorage` (`kz:site-genres`);
   - memilih genre menjalankan jalur yang sama seperti sebelumnya: hasil di bawah kartu filter, filter
     tahun/musim ikut terkirim, dan **Lihat Semua** membuka `katalog.html?source=…&genre=…&year=…&season=…`;
   - pilihan **tidak pernah** di-`disabled` (elemen disabled tidak mengirim event, sehingga daftar genre
     tidak akan pernah termuat).
2. **Server AnimeKu & Oploverz selalu jadi opsi dan diputar lebih dulu.**
   - `SUB_INDO_SOURCES = ['animeku', 'oploverz']` di `js/api/streams.js` (di-ekspor lewat `js/api/index.js`).
   - `getEpisodeExtras()` selalu mencari padanan di kedua situs itu; bila sumber asal sudah punya server
     Sub Indo, pencarian dibatasi ke dua situs tersebut (tidak menarik semua situs lagi), bila belum,
     semua padanan dipakai.
   - Urutan server: **AnimeKu → Oploverz → Multi Sub → bahasa lain → server cadangan → Sub Eng**
     (`js/watch.js`). Server statis ber-Sub Eng kini juga di urutan akhir, tidak lagi terselip di blok
     cadangan.
   - Padanan hasil pencarian diurutkan dengan peringkat yang sama (`subIndoRank`) sehingga dua situs
     Sub Indo berada di depan.
3. **Batas jujur.** Prioritas hanya mengubah **urutan**; kalau AnimeKu/Oploverz tidak punya judul atau
   episode itu, server lain tetap dipakai seperti biasa. Tidak ada penerobosan pembatasan situs.
   Deploy produksi putaran ini masih tertahan batas build Vercel (masih build putaran 3).

### Perubahan perilaku (24 Okt 2026 — putaran ketujuh: pencarian header memakai AnimeKu & Oploverz)

Permintaan pengguna: *"gabungkan pencarian data yg di top header jangan dari kitsu dan anilist saja,
gunakan yg di anime ku dan oploverz juga"*.

1. **Autocomplete header (`js/ui/search-dropdown.js`).** Kotak pencarian navbar kini punya tiga grup:
   **AnimeKu & Oploverz** (paling atas), **AniList**, **Kitsu**. Grup situs memakai satu panggilan
   backend (`/api/anime/search?q=`) yang sudah dipakai halaman Jelajah, jadi tidak ada endpoint baru.
   - Maksimal **3 judul per situs** (AnimeKu dulu) supaya dropdown tetap ringkas; sumber situs lain
     (hianime, anoboy, …) tidak ditampilkan di sini.
   - Tiap item situs diberi badge nama situs + **Sub Indo** dan langsung membuka
     `watch.html?…&slug=<situs>~…&src=<situs>` — tidak lewat halaman metadata.
   - Judul yang sama **tetap muncul** di grup situs walau sudah tampil dari AniList/Kitsu: tujuannya
     berbeda (putar langsung vs halaman anime), jadi tidak dibuang oleh dedupe metadata.
   - Footer menampilkan **"Cari di situs →"** (katalog dengan kata kunci) saat ada hasil situs.
   - Aturan pengelompokan dipisah ke `js/ui/search-suggest.js` (fungsi murni) sehingga bisa diuji
     tanpa browser.
2. **Halaman hasil pencarian (`search.html`).** `searchAnime()` kini mengenal sumber `backend`;
   halaman pencarian meminta AniList + Kitsu + situs sekaligus lalu menampilkan bagian
   **"Langsung dari AnimeKu & Oploverz"** di bawah grid metadata (maks **8 judul per situs**).
   - Hasil situs **tidak** dicampur ke tab/merge metadata dan tidak ikut "Muat Lebih Banyak"
     (situs tidak punya paginasi).
   - Subjudul menyebut jumlahnya (`… · situs (2)`), dan bagiannya menyembunyikan diri bila kosong.
   - Bila backend pencarian gagal (bukan sekadar nonaktif), bagian itu menjelaskannya, bukan menghilang
     tanpa kabar.
3. **Batas jujur.** Hasil situs mengikuti apa yang dikembalikan pencarian situs itu (judul Indonesia,
   ejaan situs, dan bisa saja tidak lengkap); urutan/filter format tetap hanya berlaku untuk AniList
   dan Kitsu. Tidak ada penerobosan pembatasan situs.

### Perubahan perilaku (24 Okt 2026 — putaran kedelapan: genre pindah, sandbox dihapus, 2 server Sub Indo)

Permintaan pengguna: *"hapus Genre dari Animeloverz di bagian home page … muncul hanya di halaman katalog
saja"*, *"bug Scraper backend offline tapi pas di test lagi … Online"*, *"benar benar memprioritaskan
untuk sub indo dlu"*, *"hapus Tombol Pop Up block dan Izinkan karna sudah tidak bekerja bertuliskan
Sandbod Not Allowed"*, *"kalau bisa ditambahkan pemutar eksternal"*, *"iklan dari host streaming jangan
membuka tab baru"*, *"pilihan server sub indo tolong dibuat 2 dan tuliskan dari web Animeloverz dan animeku"*.

1. **Genre situs hanya di halaman Jelajah.** Blok `#genreSite` (pemilih genre AnimeKu/Animeloverz beserta
   cache `kz:site-genres`, `SITE_GENRE_ALIASES`, `ensureSiteGenres`, `selectSiteGenre`) dihapus dari
   `index.html`, `js/home.js`, dan `css/home.css`. Beranda tinggal **19 chip genre AniList** + kartu
   **Tahun/Musim/Urutkan/Reset**; pemilih genre per situs tetap ada di `katalog.html`
   (`#katalogGenreWrap` / `#katalogGenre`, muncul saat sumber mengirim daftar genre). Request
   `/api/anime/genres` tidak lagi dipanggil dari beranda.
2. **Status backend tidak lagi nyangkut "Offline".** Dua penyebab ditutup: (a) `ping()` di
   `js/api/sources.js` kini memakai `withAutoRetry(..., { attempts: 2, delay: 600 })` dengan timeout
   15 detik, jadi satu request yang meleset tidak langsung menyimpulkan "offline"; (b) tombol status di
   bagian bawah kini menguji ulang sumber berstatus **`unknown` *atau* `offline`** — sebelumnya hanya
   `unknown`, sehingga sumber yang sudah dicap offline tidak pernah diuji lagi dan label "Offline" menetap
   walau backend hidup.
3. **Sandbox & tombol pop-up dihapus, diganti penahan iklan.** *(Putaran 12: sandbox dipasang lagi otomatis sebagai penahan tab baru, tanpa tombol mode — lihat putaran kedua belas.)* Atribut `sandbox` dan tombol
   **Pop-up diblokir/Pop-up diizinkan** (`#btnPopupGuard`, `PLAYER.sandbox`, `storePopupGuard`) hilang.
   Sebagai gantinya `#playerAdShield` (`css/watch.css`) menutup area player setelah iframe `load` dan
   menelan **satu** klik pertama supaya klik iklan tidak membuka tab baru; setelah itu lapisan dilepas dan
   player bisa dipakai normal. Flag lama `localStorage['kz:popup-guard']` dibersihkan otomatis
   (`dropLegacyGuardFlag()`). Batas jujur: iklan yang muncul **setelah** klik pertama dan skrip di dalam
   iframe lintas-domain tetap tidak bisa diblokir dari halaman Kazanime.
4. **Pemutar eksternal.** Tombol **Pemutar Eksternal** (`#btnExternalPlayer`) di baris kontrol
   `watch.html` membuka embed server aktif di tab baru dengan `noopener,noreferrer`. URL diambil dari
   `player.externalUrl()`: `direct`/`url` untuk server `hls|video`, `url` untuk embed — hanya `http(s)`.
5. **Dua server Sub Indo berlabel.** `servers()` di `js/watch.js` sekarang memakai
   `firstPerSite(backendServers.filter(isSubIndoSource))`: **tepat satu tombol AnimeKu** dan **tepat satu
   tombol Animeloverz**, keduanya di posisi pertama dan kedua dengan nama situs (bukan "Server 1/2") dari
   `PLAYER.siteLabels`. Sisa server tetap bernomor dan diurutkan Multi Sub → bahasa lain → cadangan →
   Sub Eng. Badge `Sub Indo · Hardsub/Softsub` dan keterangan “diputar langsung dari <situs>” tetap ada.
6. **Regresi ikut diperbaiki.** `js/home.js` ternyata memakai `getSourceBrowse` untuk panel Donghua tanpa
   mengimpornya (panel selalu gagal dengan *"getSourceBrowse is not defined"*) — impor dikembalikan dan
   dibuktikan lewat smoke happy-dom.

### Perubahan perilaku (24 Okt 2026 — putaran kesembilan: tata letak ponsel & halaman nonton)

Permintaan pengguna: *"untuk akun malah seperti gif di atas"*, *"posisi server jangan di bawah
harusnya kesamping berjejer di bawah player"*, *"keterangan tamat rating dsb … lebih baik di atasnya
sinopsis"*, *"urutanya Server dlu dibawahnya baru eps"*.

1. **Menu akun di Android.** Akar masalahnya bukan ukuran teks, melainkan
   `.navbar-inner{overflow-x:hidden}` di ≤768px: nilai itu memaksa `overflow-y` menjadi `auto`,
   sehingga navbar menjadi kotak gulir. Menu profil yang `position:absolute` di dalamnya menambah
   area gulir → Chrome Android menggeser isi navbar (logo hilang, avatar terdorong keluar layar) dan
   memotong menu di tepi bawah navbar. Perbaikan: `overflow-x:clip` (memotong tanpa pernah membuat
   kotak gulir; `hidden` tetap ditulis lebih dulu sebagai cadangan), menu menjadi **sheet
   `position:fixed`** tepat di bawah navbar dengan lebar layar, `max-height` + gulir sendiri, dan
   `text-size-adjust:100%` agar Chrome tidak membesarkan teks sendiri. Menu juga **menutup otomatis
   saat halaman digulir** supaya tidak menetap di atas konten.
2. **Tombol di bawah player tidak menimpa.** Dulu keempat tombol dipaksa `flex:1` sehingga
   "Pemutar Eksternal" menimpa "Berikutnya" dan "Server Lain" terpotong. Di ≤600px kini grid dua
   kolom dengan urutan **Sebelumnya → Berikutnya → Server Lain → Eksternal**, dan label panjang
   "Pemutar Eksternal" diganti "Eksternal" (teks penuh tetap ada untuk desktop dan pembaca layar).
3. **Panel Server Streaming pindah ke bawah player.** Panel `.server-bar` kini menjadi baris penuh
   tepat setelah tombol player (sebelum judul), bukan lagi di dalam sidebar. Di desktop ia membentang
   selebar kolom detail di atas grid; di ponsel tombol server tampil **berjejer dua kolom**.
4. **Urutan ponsel.** player → tombol player → **Server Streaming** → judul + tombol bookmark →
   chip info (rating, Tamat, TV, musim, jumlah episode, durasi, studio, Multi Sub, Multi-Server) →
   **daftar episode** → sinopsis → download → platform legal → rekomendasi. Jadi chip info tetap
   **di atas sinopsis** dan server selalu **di atas daftar episode**.

### Perubahan perilaku (24 Okt 2026 — putaran kesepuluh: akun, cadangan, server akun, judul, tab pencarian)

Permintaan pengguna: *"kadang pengguna tidak ditemukan tolong perbaiki lagi"*, *"beberapa foto profil
tidak terdeteksi hanya icon bawaan"*, *"tombol Cadangkan/Pulihkan akun"*, *"cari solusi agar ada server
akun … alternative agar tetap terpakai"*, *"posisi judul anime sebaiknya pindah keatas"*, *"kategori yg
muncul hanya 2 anilist dan kitsu … tambahkan juga agar terorganisir"*.

1. **"Pengguna tidak ditemukan" — akar masalah & perbaikan.** Tiga bug berbeda diperbaiki:
   (a) `getCurrentUser()` dulu mencari kunci **persis**, sementara register menyimpan nama asli →
   akun `"Rully"` bisa "hilang" setelah reload ketika pointer berisi `"rully"`; sekarang semua
   pembacaan memakai `findKey()` (trim + lowercase) dan pointer lama dirapikan otomatis.
   (b) `register`/`login` membaca daftar akun → `await` hash → **menulis ulang seluruh objek**; bila
   tab lain menyimpan bookmark di sela itu, akun baru tertimpa. Sekarang data **dibaca ulang setelah
   await** sebelum ditulis. (c) Kegagalan `localStorage` (kuota penuh/mode privat) dulu ditelan diam-diam;
   sekarang dilaporkan dan kuota dibersihkan dari cache API. Ditambah **cadangan otomatis**
   (`kazanime-users-backup`): data utama korup/hilang → dipulihkan otomatis, salinan rusak disimpan di
   `kazanime-users-corrupt`. Sinkron antar-tab memakai `storage` + `visibilitychange`/`pageshow`/`focus`
   karena event `storage` tidak selalu datang di Chrome Android.
2. **Foto profil tidak muncul.** URL avatar dulu **disusun otomatis**
   (`.../characters/images/<id>/original.jpg`), padahal Kitsu memakai akhiran berbeda per karakter
   (Zero Two `.jpeg`, Marin ber-hash) dan sebagian ID tidak ada → 404 → yang tampil hanya emoji bawaan.
   Sekarang setiap URL **disalin dari respons API** (`filter[id]=…`) dan sudah diverifikasi; tujuh
   karakter yang tidak ada di Kitsu memakai ilustrasi lokal 320×320 di `assets/avatars/` (tanpa
   jaringan). Urutan cadangan: **foto → kartu SVG lokal → emoji** (`data-fallback` berantai), dan
   unggahan foto kini menerima **sampai 12 MB** (foto kamera ponsel) lalu dikecilkan ±180 KB dengan
   orientasi EXIF dihormati.
3. **Cadangkan / Pulihkan akun** (menu profil → tiga item baru). *Cadangkan*: unduh `kazanime-akun-YYYY-MM-DD.json`
   **atau** buat **kode sinkron** `KZ1-…` / `KZ1Z-…` (base64url, dipadatkan `deflate-raw`) untuk
   disalin lewat chat. *Pulihkan*: unggah berkas atau tempel kode, lihat pratinjau jumlah akun,
   konfirmasi, lalu akun digabung (**yang lebih baru menang**, bookmark digabung, akun lama tidak
   dihapus) dan langsung masuk. Batas: 50 akun/berkas 5 MB. Kode/berkas memuat hash password —
   UI memperingatkan agar disimpan seperti kata sandi.
4. **Server akun opsional (jalur nyata, bukan janji).** Backend Kazanime tetap **tanpa basis data**,
   jadi ditambahkan `server/lib/account-store.js` + `server/routes/accounts.js`:
   `ACCOUNT_STORE=file` (server sendiri, JSON atomik di `.data/`), `ACCOUNT_STORE=redis`
   (Upstash/Vercel KV lewat REST — **satu-satunya pilihan untuk Vercel**, filesystem-nya read-only),
   atau `memory` (demo). Endpoint: `GET /api/accounts/status`, `POST /register|login|sync|logout`,
   `GET /me`; password di-hash **scrypt + salt**, token sesi **HMAC-SHA256** (30 hari, `ACCOUNTS_SECRET`).
   Frontend **lokal dulu**: register mengirim salinan ke server (best-effort), login lokal yang gagal
   mencoba server, tombol **"Sinkron Sekarang"** hanya tampil bila `/api/accounts/status` menjawab
   `enabled:true`, dan bila `ACCOUNT_STORE` kosong semua endpoint tulis menjawab **503 + alasan** tanpa
   mengganggu fitur lokal. Sinkronisasi menggabungkan bookmark (union, tanpa duplikat) dan memakai
   avatar dengan stempel terbaru.
5. **Judul di atas player.** Blok judul + label episode + tombol bookmark dipindah dari dalam
   `.streaming-main` ke **atas `#playerWrapper`** (`watch-title-row--top`), dengan padding mengikuti
   player di desktop (40px) dan ponsel (16px).
6. **Tab pencarian AnimeKu & Oploverz.** Halaman pencarian kini punya lima tab berurutan
   **Semua · AnimeKu · Oploverz · AniList · Kitsu**, masing-masing dengan **hitungan**; tab situs
   menampilkan judul siap-tonton (langsung ke episode) tanpa paginasi, dan subjudul menyebut jumlah
   per sumber: `Ditemukan N di katalog · AnimeKu (a) + Oploverz (b) — AniList (c) + Kitsu (d)`.

### Perubahan perilaku (24 Okt 2026 — putaran kesebelas: iklan yang memaksa tab baru & DNS AdGuard)

Permintaan pengguna: *"iklan masih saja muncul dan memaksa new tab tolong gunakan dns seperti ini
atau terapkan di web saya agar tidak ada iklan muncul ++https://dns.adguard.com/dns-query++"*,
dengan tangkapan layar player yang berubah menjadi halaman JSON
`{"success":false,"reject_reason":"iclick link error"}`.

1. **Kenapa masih ada iklan.** Iklan itu **bukan** elemen Kazanime: ia dimuat di dalam dokumen
   iframe milik server video pihak ketiga (atau mengalihkan iframe ke gateway klik `…/iclick?…`
   yang menjawab JSON di atas). Halaman web **tidak bisa** mengubah DNS perangkat pengunjung, jadi
   tidak ada satu baris kode pun yang bisa "mematikan semua iklan" dari sisi situs. Yang bisa
   dikerjakan — dan sekarang dikerjakan — ada empat lapis.
2. **Lapis 1 — URL iklan tidak pernah dipasang.** `server/lib/adblock.js` berisi 57 domain jaringan
   iklan/popunder/tracker dan 10 pola URL gateway klik (`iclick`, `adclick`, `popunder`,
   `popads`, `directlink`, `/ad(s|v|vert)/click|…`, query `aff_id`/`zoneid`/…). Server membuang
   server streaming yang URL-nya cocok (`/api/stream/servers` menyertakan `blockedByAdFilter`,
   `makeEpisode` menyaring lebih awal), dan klien menyaring lagi di `player.load()`/`setServers()`
   serta `js/api/sources.js` (muatan cache lama ikut bersih). Ini yang dulu menampilkan halaman
   "iclick link error" di dalam player.
3. **Lapis 2 — AdGuard DNS (DoH) benar-benar dipakai, tetapi sebagai *pemeriksa reputasi*.**
   `server/lib/dns.js` mengirim **DNS query biner (DoH wireformat RFC 8484, POST
   `application/dns-message`)** ke `https://dns.adguard.com/dns-query` — endpoint yang diminta
   pengguna memang wireformat, bukan JSON (permintaan `?name=…` ke sana dijawab
   *"no 'dns' query parameter found"*, yang sempat membuat pemeriksaan selalu gagal). Bila endpoint
   itu menolak, server otomatis memakai JSON AdGuard `https://dns.adguard.com/resolve?name=…&type=A`.
   Query & jawaban DNS dirakit/diurai sendiri (tanpa dependensi) untuk host server yang tampil. Jawaban `Status≠0`, tanpa `Answer`, atau `0.0.0.0`/`::` = host
   ada di daftar blokir AdGuard → tombol server diberi tanda ⚠. **Server tetap bisa dipilih**
   (host video sah kadang terdaftar; memblokir otomatis berisiko menghilangkan server yang
   berfungsi). Cache 6 jam, cooldown 10 menit setelah gagal, **fail-open**: DoH tidak terjangkau →
   `blocked: null` dan situs jalan seperti biasa. Endpoint: `GET /api/ads/status`,
   `GET /api/ads/check?host=a,b` (maks 20), `GET /api/ads/blocklist`; `/api/health` menampilkan
   `adFilter`. Env: `ADS_DNS_CHECK`, `ADS_DNS_ENDPOINT`, `ADS_DNS_JSON_ENDPOINT`,
   `ADS_DNS_TIMEOUT_MS`, `ADS_GUIDE_URL`.
4. **Lapis 3 — sandbox penahan tab baru.** *Putaran 11 memakai tombol **Mode Aman** opt-in;
   **putaran 12 menghapus tombol itu** dan memasang sandbox tanpa `allow-popups` /
   `allow-top-navigation*` secara **otomatis untuk semua embed** (lihat putaran kedua belas).*
   `window.open()` iklan gagal dan tab Kazanime tidak bisa dialihkan; embed yang menolak sandbox
   dilepas per host pada sesi itu juga (otomatis setelah 12 detik atau lewat tautan manual).
5. **Lapis 4 — pemulihan saat iklan membajak pemutar.** Setiap navigasi ulang iframe dihitung
   (event `load` ganda dalam 1,2 detik diabaikan). Navigasi kedua → bilah **"Iklan memindahkan
   pemutar"** muncul di bawah area video (bukan layar penuh yang menutupi player) dengan tombol
   **Pulihkan pemutar · Server lain · Cara blokir iklan**. Navigasi berulang
   (`PLAYER.adTakeover.maxTakeovers = 2`) menandai server itu gagal dan pindah otomatis.
6. **Panduan AdGuard DNS di aplikasi** (`js/ui/ad-guide.js`, tombol **Panduan blokir iklan** di
   bawah daftar server). Berisi langkah Android (DNS Pribadi `dns.adguard-dns.com`), iPhone/iPad,
   Windows 11 (DoH `https://dns.adguard.com/dns-query`), macOS, router, dan ekstensi peramban, plus
   tombol **Salin** untuk DoH / DoT / IPv4 (`94.140.14.14`, `94.140.15.15`) / IPv6. Ditulis jujur:
   DNS diatur di perangkat/router, bukan oleh halaman web, dan iklan hardsub tidak bisa dihapus.

### Perubahan perilaku (24 Okt 2026 — putaran kedua belas: penahan tab baru, layar penuh, Sub Indo)

Permintaan pengguna: *"iklan masih ada terbukti tidak bekerja lalu untuk logika eps tidak konsisten
Saat eps 1 dia ada pilihan sub indo namun saat pindah ke eps lain kadang hanya sub inggris tolong di
perbaiki hapus saja mode aman dan block iklan nya dengan cara melarang new tab block nya sekilaa
langsung menutup lalu saat full screen dia tidak rotate tolong perbaiki lalu untuk mode full screen
nya harus benar standar player."*

1. **Mode Aman dihapus, penahan tab baru selalu aktif.** `#btnSafeMode`, `PLAYER.safeFrame`,
   `STORAGE_KEYS.safeFrame`, `syncSafeModeButton`, dan event `safeFrame` hilang. Setiap iframe embed
   kini otomatis dipasang `sandbox` **tanpa** `allow-popups`, `allow-popups-to-escape-sandbox`, dan
   `allow-top-navigation*` (`PLAYER.frameGuard.policy`, lihat `js/config.js`) — `window.open()` iklan
   **tidak menghasilkan tab baru sama sekali** (lebih tegas daripada "menutup tab": tidak ada tab
   yang sempat terbuka), dan tab Kazanime tidak bisa dialihkan ke situs iklan. Izin yang dibutuhkan
   pemutar sah tetap ada: `allow-scripts`, `allow-same-origin`, `allow-forms`, `allow-presentation`,
   `allow-orientation-lock`, `allow-downloads`, `allow-fullscreen`.
2. **Pemutaran tidak dikorbankan.** *(Versi awal putaran 12 melepas sandbox otomatis setelah 12
   detik dan menyediakan tautan “Muat ulang tanpa pengaman”; **putaran 13 menghapus keduanya** —
   lihat bagian putaran ketiga belas.)* Sekarang sandbox tidak pernah dilepas: embed yang menolak
   sandbox tidak mengirim `load`, server itu dianggap gagal, dan server berikutnya dicoba dengan
   pengaman tetap aktif.
3. **Layar penuh standar pemutar.** Tombol baru **Layar Penuh** (`#btnFullscreen`, di antara *Server
   Lain* dan *Pemutar Eksternal*). `requestFullscreen({ navigationUI: 'hide' })` dipanggil pada
   **wadah player** (`.streaming-player-wrapper`, bukan iframe) sehingga video mengisi layar tanpa
   letterbox 16:9; CSS `:fullscreen` menambahkan `inset:0`, `object-fit:contain`, dan menyembunyikan
   navbar/footer/sidebar. **Rotasi:** `screen.orientation.lock('landscape')` dikunci saat masuk
   (Android Chrome/Firefox) dan dilepas saat keluar/Esc; bila peramban menolak kunci orientasi
   (iOS Safari, Samsung Internet), panggung **diputar 90°** lewat kelas `.is-fs-rotated` selama
   perangkat tegak dan kembali normal saat perangkat diputar. Tombol **Keluar** (`#playerFsExit`,
   `z-index: 10001`) tersedia karena peramban ponsel kadang menyembunyikan UI-nya; `Esc` juga
   menutup (event `fullscreenchange` menyinkronkan tombol halaman). Tidak ada API `screen.orientation`
   di iOS → fallback fullscreen bawaan `<video>` (`webkitEnterFullscreen`).
4. **Sub Indo konsisten di setiap episode.** Dua penyebab ditutup:
   - **Cache padanan per sesi** (`js/api/streams.js`, `sessionStorage` `kz:matches:v1`, TTL 30 menit):
     daftar situs (AnimeKu/Animeloverz/dll.) yang pernah cocok dipakai ulang untuk episode berikutnya.
     Bila semua pencarian gagal (throttle/offline), daftar tersimpan tetap dipakai — Sub Indo tidak
     "hilang" hanya karena pencarian ulang gagal.
   - **Coba ulang sumber Sub Indo** (satu kali, jeda 700 ms): sumber asal (AnimeKu/Animeloverz) dan
     situs padanan yang gagal dimuat dicoba lagi; `getEpisodeExtras()` mengembalikan `failedSubIndo`
     (daftar situs) sehingga `js/watch.js` tahu kapan harus **memuat ulang sekali lagi** setelah
     1,6 detik. Status `subIndoSeen`/`subIndoRetryFor` memastikan percobaan ulang hanya sekali per
     episode dan direset saat pindah episode.
   - Urutan server tetap: AnimeKu → Animeloverz → Multi Sub → Sub Indo lain → Sub Inggris, dengan dua
     tombol berlabel situs di paling depan.
5. **Panduan iklan tetap ada.** Tombol **Cara blokir iklan** (`#btnAdGuide`) dan `js/ui/ad-guide.js`
   dipertahankan (isi diperbarui: penahan pop-up selalu aktif, tidak ada lagi tombol Mode Aman), dan
   bilah pemulihan iklan memakai tombol **Pulihkan pemutar · Server lain · Cara blokir iklan**.
6. **Tes.** `server/test/round12-ads-fullscreen.test.js` menjaga kebijakan sandbox, layar penuh +
   rotasi, cache padanan Sub Indo, dan percobaan ulang. Uji runtime `happy-dom` memverifikasi:
   sandbox tanpa `allow-popups`; fullscreen menargetkan wadah + `lock('landscape')`; rotasi CSS aktif
   saat kunci orientasi tidak ada.

### Perubahan perilaku (24 Okt 2026 — putaran ketiga belas: hapus tawaran pelepas, perluas blokir iklan)

Permintaan pengguna: *"cek lagi saya sudah merge ya baru coba kamu optimal kan hapus tawaran buka
tombol mode aman saat ada di layar stream itu membuat iklan keluar lagi optimisasi lagi"*.

1. **Tawaran melepas pengaman dihapus seluruhnya.** Putaran 12 meninggalkan tautan **“Video tidak
   muncul? Muat ulang tanpa pengaman”** (`#playerFrameHint`) dan ingatan host
   (`sessionStorage kz:no-sandbox`). Sekali diklik, sandbox dilepas **dan host itu diingat sampai tab
   ditutup**, sehingga semua episode berikutnya dimuat tanpa penahan pop-up — persis penyebab iklan
   bisa membuka tab lagi. Yang dihapus: `mountFrameHint`, `removeFrameHint`, `releaseFrameGuard`,
   `frameHint`, `hintTimer`, `guardTimer`, `hostRefusesSandbox`, `rememberNoSandboxHost`,
   `PLAYER.frameGuard.releaseAfterMs/hintAfterMs/memoryLimit`, CSS `.player-frame-hint*`, dan
   `STORAGE_KEYS.noSandboxHosts`. `applyFramePolicy(iframe)` kini hanya punya satu tugas: memasang
   sandbox. **Tidak ada jalur kode yang memanggil `removeAttribute('sandbox')`.**
2. **Embed yang menolak sandbox → server berikutnya.** Bila iframe tidak mengirim `load` dalam
   `PLAYER.loadTimeout`, server itu ditandai gagal (`fail(server, 'timeout')`) dan server berikutnya
   dicoba **dengan sandbox tetap aktif** (server tidak dibuang, episode tidak berhenti).
3. **Sisa data lama dibersihkan otomatis** (`dropLegacyGuardFlag`): `kz:no-sandbox` di
   **localStorage dan sessionStorage** serta `kz:safe-frame` dibuang saat halaman dibuka. Tanpa ini,
   pengguna yang pernah menekan tautan lama akan terus memutar tanpa perlindungan (host "diingat").
4. **Daftar blokir iklan diperluas & disamakan.** `server/lib/adblock.js` dan cermin klien
   `js/services/adblock.js` kini berisi **70 host** (tambah `aniview.com`, `adskeeper.com`,
   `bidvertiser.com`, `content.ad`, `zedo.com`, `adform.net`, `trafficstars.com`, `tsyndicate.com`,
   `magsrv.com`, `clksite.com`, `profitableratecpm.com`, `highperformanceformat.com`, `popin.cc`)
   dan **13 pola** (tambah `/adserver|adserv|adsrv/`, `smartlink|direct-link`, `newtab|new-tab|popup`).
   Daftar tetap **konservatif**: URL pemutar sungguhan (`puterin.biz/e/…`, `putarin.xyz/e/…`,
   `blogger.com/video.g?token=…`, `play.xtwap.top/cepat2.php?…`) **tidak** diblokir — dijaga tes.
5. **Server berisiko tidak lagi tampil paling depan.** Host yang ada di daftar blokir lokal langsung
   diberi ⚠ (tanpa menunggu DoH), lalu **ditaruh paling belakang** oleh `demoteAdRisk()`
   (`js/services/adblock.js`) — pemutaran otomatis memakai server bersih lebih dulu. Server itu
   **tetap ada dan tetap bisa dipilih manual** (host video sah kadang terdaftar di daftar blokir);
   tidak ada penyaringan otomatis yang menghilangkan server.
6. **Panduan iklan diperbarui** (`js/ui/ad-guide.js`): menegaskan penahan pop-up *tidak bisa
   dimatikan* (tidak ada tombol maupun tautan pelepas) dan bahwa embed penolak sandbox diganti
   server lain.
7. **Tes & verifikasi.** `server/test/round13-no-release.test.js` (11 tes baru) menjaga: tidak ada
   sisa tautan/fungsi pelepas (kode dibaca tanpa komentar), sandbox tidak pernah dilepas, pembersihan
   kunci lama, perluasan daftar blokir, URL pemutar sah tetap lolos, klien = server, dan urutan
   `demoteAdRisk`. Total `npm test` **492 tes lulus**. Uji runtime `happy-dom`: kunci lama
   (`kz:no-sandbox`, `kz:safe-frame`) terhapus saat modul dimuat; host yang dulu pernah dilepas tetap
   memakai sandbox; setelah **16 detik** tanpa `load` sandbox **masih terpasang**, server berganti ke
   server berikutnya; tidak ada elemen `#playerFrameHint`/`[data-frame-action]` dan tidak ada teks
   "tanpa pengaman" di DOM; 0 galat runtime di halaman `watch.html`.

### Perubahan perilaku (24 Okt 2026 — putaran keempat belas: hapus baris subtitle, polesan desktop, tombol Suka “Jejak”)

Permintaan pengguna: *"Untuk judul sudah benar dalam posisi. tapi ada kalimat Cek Pilihan Subtitle
nya Tolong pindah kan ditempat yang benar baik nya dihapus/di pindahkan optimalkan juga untu
tampilan desktop agar bagus lalu tambahkan tombol Like/Count Live Untuk Jejak jika memungkinkan dan
optimalisasi lagi."*

1. **Judul tidak dipindah lagi.** Posisi judul di atas player (putaran 10) **dipertahankan** —
   string `class="watch-title-row watch-title-row--top"` dan selektornya tidak disentuh.
2. **Baris “Cek pilihan subtitle” dihapus, bukan dipindah.** Kalimat itu dulu menempel di bawah
   judul (`#watchEpisodeLabel` → `Episode 1 • Cek pilihan subtitle`) dan hanya mengulang hal yang
   sudah dijelaskan panel server. Posisi yang benar untuk info episode adalah **chip kecil**
   (`<span class="watch-ep-chip">Episode 1</span>`) tepat di bawah judul, tanpa kalimat tambahan.
   Bila tautan episode tidak lengkap, chip berbunyi “Link tidak lengkap” dan tombol Suka dinonaktifkan.
3. **Polesan desktop** (`@media(min-width:1025px)` di `css/watch.css`): judul + tombol aksi dalam
   satu baris yang sejajar, `letter-spacing` judul dirapatkan, chip meta (status/rating/Tamat) jadi
   pil yang lebih rapat, `.server-bar` dan `.player-statusbar` diberi padding lebih lega,
   panel details/sidebar/episode diberi jarak napas, ringkasan lebih nyaman dibaca. Ponsel tetap
   memakai tata letak putaran 9 (tombol suka menyusut jadi ikon + angka, label “Suka” disembunyikan
   secara visual tapi tetap terbaca pembaca layar).
4. **Tombol “Suka” + hitungan live (“Jejak”).** Di baris judul ada `#watchLikeBtn`
   (`.ic-slot[data-icon="heart"]` + label “Suka” + `#watchLikeCount`), bersebelahan dengan tombol
   simpan. Nilai disimpan **per episode** dengan kunci `slug~epN`, satu suka per pengunjung
   (`localStorage kz:visitor`, id acak) per episode — klik berulang, refresh, atau dua perangkat
   dengan pengunjung sama tidak menggandakan hitungan.
5. **API `GET/POST /api/reactions`.** `GET /api/reactions?keys=a~ep1,b~ep2` → hitungan beberapa
   episode sekaligus (maks 20 key), `GET /api/reactions/status` → mode penyimpanan,
   `POST /api/reactions/<key>` body `{liked, visitor}` → hitungan terbaru. Semua `Cache-Control:
   no-store`, batas 60 permintaan/menit/IP, body 8 kb. Penyimpanan dipilih lewat `REACTION_STORE`:
   `file` (default di server sendiri, `.data/reactions.json`, tulis atomik + antrean), `redis`
   (Upstash / Vercel KV otomatis bila `KV_REST_API_URL` + `KV_REST_API_TOKEN` ada), `memory`
   (default di Vercel tanpa KV), atau `off`.
6. **Tidak ada jalur gagal yang merusak halaman.** Bila server tidak tersedia atau
   `REACTION_STORE=off`, tombol tetap bekerja dengan **jejak lokal** (`kz:likes`, batas 500 episode)
   dan pengguna diberi tahu sekali lewat toast: *“Suka tersimpan di perangkat ini. Hitungan bersama
   belum tersedia dari server.”* Hitungan diperbarui tiap **30 detik** saat tab terlihat
   (`visibilitychange`), jadi angka terasa live tanpa membebani server.
7. **Tes & verifikasi.** `server/test/round14-reactions.test.js` (15 tes baru) menjaga: normalisasi
   key/pengunjung menolak path traversal, satu pengunjung hanya dihitung sekali, batal suka,
   penyimpanan nonaktif tidak melempar galat, GET/POST/status + `no-store`, batas 20 key, validasi
   body, dan pernyataan statis (tidak ada “Cek pilihan subtitle” di `watch.html`/`js/watch.js`; chip
   episode + `#watchLikeBtn`/`#watchLikeCount` ada; CSS punya aturan desktop & ponsel untuk tombol
   suka, kurung kurawal seimbang). Total `npm test` **507 tes lulus**. Uji runtime `happy-dom`:
   label episode “Episode 2” (chip), hitungan awal 41 dari server, klik → 42 + `aria-pressed="true"`
   + `is-on` + 1 POST, klik lagi → batal (`kz:likes` kosong), 0 galat runtime.

### Perubahan perilaku (24 Okt 2026 — putaran kelima belas: sandbox hanya Sub Indo, tombol “Matikan blokir” untuk server luar)

Permintaan pengguna: *"oke dah ketemu kesalahan dimana server Yang sub English tidak boleh ada
sandbox saya sarankan untuk semua server selain dari anime ku dan oploverz ada tombol matikan fitur
block nya khusus server luar seperti anilist dan kitsu. perbaiki. lagi"*.

1. **Sandbox hanya untuk AnimeKu & Oploverz.** `PLAYER.frameGuard.subIndoSources =
   ['animeku','oploverz']`. Player memeriksa situs asal server (`source` → `siteOf()`): dua situs itu
   tetap memakai sandbox tanpa `allow-popups`/`allow-top-navigation*` dan **tanpa tombol pelepas**
   (aturan putaran 13 tetap berlaku). Semua server lain — **AniList/Kitsu** (MegaPlay, Vidnest,
   TryEmbed), **ReAnime**, **AniZone**, dan hasil scraping bahasa lain — dimuat **tanpa atribut
   `sandbox`** (`iframe.dataset.frameGuard = 'off'`) supaya embed yang menolak sandbox tidak lagi
   menampilkan *“Sandboxed our player is not allowed”*.
2. **Tombol “Matikan blokir” khusus server luar** (`#btnAdBlockToggle`, ikon `shield-off`). Tombol
   muncul di baris kontrol **hanya** saat server yang diputar bukan AnimeKu/Oploverz dan bukan
   pemutar HLS/native. Menekannya mematikan **lapisan anti-iklan** (`#playerAdShield`) untuk server
   itu saja — klik pertama kembali diteruskan ke embed — lalu menyimpannya di localStorage
   `kz:adblock-off` (`{ "server-id": true }`, maks 40 entri). Menekan lagi menyalakan proteksi dan
   memasang lapisan kembali tanpa memuat ulang video. Server HLS/native (AniZone) tidak diberi
   tombol karena memang tidak memakai iframe/lapisan.
3. **Batas yang jujur.** Tanpa sandbox, embed server luar **bisa** membuka tab baru — itu konsekuensi
   teknis yang tidak bisa dihindari browser. Karena itu: (a) toast memperingatkan saat blokir
   dimatikan/dinyalakan, (b) petunjuk di panel server menjelaskan aturan ini, dan (c) tombol
   **Pemutar Eksternal** tetap jadi jalan paling aman (embed dibuka di tab baru, tab Kazanime tidak
   bisa dibajak).
4. **Tidak ada regresi pengaman Sub Indo.** AnimeKu & Oploverz tetap ber-sandbox penuh; fungsi
   `applyFramePolicy` tetap satu-satunya pemasang sandbox dan **tidak ada** `removeAttribute('sandbox')`
   di mana pun. Server luar juga tetap melewati penyaring URL iklan (`filterAdServers`) dan penanda
   host berisiko (⚠), jadi server yang URL-nya jaringan iklan tetap dibuang.
5. **Tes & verifikasi.** `server/test/round15-external-sandbox.test.js` (9 tes baru) menjaga: daftar
   sumber ber-sandbox tepat dua (AnimeKu & Oploverz), kebijakan `externalGuard` (tanpa sandbox,
   lapisan tetap, `maxServers: 40`), jalur kode `if (isSubIndoServer(server)) applyFramePolicy(iframe)`
   vs `else iframe.dataset.frameGuard = 'off'`, tombol yang hanya tampil untuk server luar,
   penyimpanan `kz:adblock-off`, serta tidak kembalinya tautan pelepas gaya putaran 12–13. Dua tes
   lama (putaran 12 & 13) diperbarui agar menyatakan aturan baru, bukan “sandbox untuk setiap iframe”.
   Total `npm test` **516 tes lulus**. Uji runtime `happy-dom` memakai `createPlayer().load()`:
   server Sub Indo → atribut `sandbox` ada, tombol tersembunyi, lapisan anti-iklan terpasang;
   server luar (MegaPlay) → `sandbox` **null**, `frameGuard="off"`, tombol “Matikan blokir” tampil;
   klik → label “Nyalakan blokir”, `aria-pressed="false"`, `kz:adblock-off` terisi, lapisan hilang;
   muat ulang server yang sama → tetap tanpa lapisan (pilihan diingat); klik lagi → lapisan kembali
   dan penyimpanan kosong; kembali ke server Sub Indo → sandbox kembali dan tombol tersembunyi.

### Perubahan perilaku (24 Okt 2026 — putaran keenam belas: tombol Sub Indo tidak pernah hilang)

Permintaan pengguna: *"mana server sub indo nya kembalikan"* (pilih: **tombol AnimeKu & Animeloverz
selalu tampil walau sumber mati**, dengan status “sumber tidak terjangkau” + tombol coba ulang).

**Penyebab sebenarnya.** Fitur Sub Indo tidak pernah dihapus. Dua tombolnya dibangun dari server
hasil scraping: bila backend tidak bisa menjangkau AnimeKu/Oploverz — jaringan sandbox, situs
sedang down, episode belum punya tautan, atau respons 502 `UPSTREAM_UNREACHABLE` — daftar server
hanya berisi server luar, sehingga AnimeKu & Animeloverz **seolah hilang**. Perilakunya benar
secara data, salah secara tampilan.

1. **Slot Sub Indo yang permanen** — modul baru `js/services/subindo-slots.js`:
   `SUB_INDO_SITES = ['animeku','oploverz']`, `fillSubIndoServers(list, { sites })` menjamin daftar
   selalu berisi **tepat satu entri per situs, AnimeKu dulu**. Server asli dipakai apa adanya; situs
   yang tidak mengirim server diisi `subIndoPlaceholder(site)`:
   `{ id: 'subindo-animeku-offline', available: false, placeholder: true, url: null, lang: 'id',
   source: 'backend:animeku', kind: 'embed', origins: [] }` dengan alasan
   *“Sumber sedang tidak terjangkau. Klik untuk mencari ulang server Sub Indo.”*
2. **Dipasang di kedua jalur `servers()`** (`js/watch.js`): jalur normal
   `numbered([...fillSubIndoServers(subIndo), ...multi, ...local, ...otherFallback, ...english])` dan
   jalur *static-first* `[...fallback, ...fillSubIndoServers(subIndoStatic), ...server lain]`.
   `numbered()` memberi placeholder badge **“tidak terjangkau”** + keterangan tanpa menghilangkan
   dua aturan lama: satu server per situs (`firstPerSite`) dan Sub Indo paling depan.
3. **Tombol yang jelas bisa diklik** (`js/ui/player.js`). Placeholder dirender dengan kelas
   `server-btn is-offline` — **tanpa** gembok 🔒, `aria-disabled="false"`, border putus-putus kuning
   (`#f59e0b`) dan badge `.server-badge--offline` “tidak terjangkau”; badge generik tidak dirender
   dua kali untuk tombol yang sama. Server yang benar-benar tidak tersedia tetap memakai gaya lama
   (`is-disabled` + gembok), jadi kedua keadaan tidak tertukar. Petunjuk di `watch.html`
   (`p.server-hint`) menjelaskan: tombol AnimeKu/Animeloverz selalu ada, klik bila bertanda
   “tidak terjangkau”.
4. **Klik = cari ulang, bukan error.** Delegasi klik `[data-server]` mengirim
   `player.emit('retrysubindo')` untuk placeholder (bukan toast *“tidak tersedia untuk anime ini”*).
   `retrySubIndo()` di `js/watch.js` memanggil `retrySourcesNow()` →
   `await loadExtras(ep, { refresh: true })` → `player.setServers(servers())`: **tanpa memuat ulang
   halaman**, video yang sedang berjalan tidak diputus, dan klik berulang dijaga `subIndoRetrying`
   (toast *“Pencarian ulang server Sub Indo masih berjalan…”*). `refresh` diteruskan sampai
   `getBackendEpisode()` (`force: true, noCache: true`, `js/api/sources.js`) dan ke **setiap**
   permintaan episode di `getEpisodeExtras()` (sumber asal, ulangan, padanan, ulangan padanan) —
   tanpa itu klik bisa mengembalikan hasil cache lama dan tombol tetap “tidak terjangkau”. Bila masih
   gagal, tombol tetap ada — pengguna bisa mencoba lagi nanti.
5. **Tidak ada regresi keamanan/putar otomatis.** Placeholder `available:false` sehingga tidak
   pernah diputar otomatis (`available()`/`keepPlayable` melewatinya), tidak punya `url` sehingga
   tidak ada permintaan jaringan dan tidak bisa dibuka; `filterAdServers` aman terhadap `url:null`.
   Server Sub Indo **asli** tetap ber-sandbox penuh sesuai putaran 15 (`applyFramePolicy` satu-satunya
   pemasang sandbox, tanpa `allow-popups`, tanpa tombol pelepas), dan server luar tetap tanpa sandbox
   + tombol “Matikan blokir”.
6. **Tes & verifikasi.** `server/test/round16-subindo-visible.test.js` (12 tes) mengunci: dua slot
   selalu ada untuk input kosong/`null`/bukan-array, server asli dipertahankan & satu per situs,
   hanya satu badge, `retrysubindo` terpasang, `refresh` diteruskan ke semua permintaan episode, dan
   CSS `.server-btn.is-offline` tidak menyamakan tombol dengan server mati. Dua tes lama (putaran 6 &
   8) diperbarui ke literal baru `fillSubIndoServers(subIndo)` tanpa mengubah jaminan urutan. Total
   `npm test` **528 tes lulus**.
   Uji runtime `happy-dom` (backend episode disetel 502 `UPSTREAM_UNREACHABLE`, kondisi sandbox):
   daftar tombol =
   `AnimeKu tidak terjangkau | Animeloverz tidak terjangkau | Server 1 Multi Sub | Server 2–5 Sub Eng`;
   tidak ada `<iframe>` video yang dibuat; klik AnimeKu menambah request episode (bukan toast
   “tidak tersedia”), muncul toast “Mencari ulang server Sub Indo…”, dan dua tombol Sub Indo tetap
   ada setelah pencarian ulang gagal. **Skenario pulih:** sumber dihidupkan lalu tombol diklik lagi →
   AnimeKu berubah menjadi `AnimeKu Sub Indo` yang bisa diputar (`sandbox` terpasang, tanpa
   `allow-popups`, tombol “Matikan blokir” tetap tersembunyi), Animeloverz tetap tampil sebagai
   “tidak terjangkau”, dan jumlah tombol Sub Indo tetap dua (tidak dobel). Di produksi (sumber hidup)
   kedua tombol tetap tampil normal dengan server aslinya — tidak ada perubahan pada pemutaran.

### Perubahan perilaku (24 Okt 2026 — putaran ketujuh belas: AniZone & ReAnime dihapus)

Permintaan pengguna: *"server 1 dan 3 nampaknya sudah mati jika benar hapus saja tidak akan berguna
juga klo dugaan saya salah koreksi kembali jika benar langsung merge aja"*.

**Pemeriksaan (produksi, 24 Okt 2026).** Halaman nonton menampilkan
`AnimeKu Sub Indo | Animeloverz Sub Indo | Server 1 Multi Sub | Server 2–5 Sub Eng`; Server 1 = **AniZone**
dan Server 3 = **ReAnime**. `GET /api/stream/servers?anilist=…&ep=…&title=…` menjawab
`servers: []`, `status: { reanime: 'blocked', anizone: 'blocked' }`, dengan pesan
*“mengirim CAPTCHA atau challenge keamanan (HTTP 403); akses dihentikan tanpa percobaan ulang.”*
— sama untuk judul lain. Artinya **backend tidak pernah mendapat server** dari keduanya, sehingga dua
tombol itu selalu tampil sebagai tempat kosong 🔒. Dugaan pengguna **benar untuk aplikasi ini**: kedua
situsnya masih hidup (API ReAnime menjawab normal dari jaringan biasa), tetapi backend Kazanime
**selalu** ditolak Cloudflare — dan kita **tidak** melewati challenge (tanpa retry 403/429, tanpa
headless/stealth). Jadi tombolnya memang tidak berguna.

1. **Dihapus dari daftar server** (`js/config.js`): entri `anizone` (“Multi Sub”, HLS) dan `reanime`
   (embed flixcloud). `STREAMING_SERVERS` kini berisi **MegaPlay, Vidnest, TryEmbed** — ketiganya
   berbasis id AniList dan dicek hidup 24 Okt 2026 (halaman pemutarnya memuat player + sumber video).
   Halaman nonton kini menampilkan `Server 1 Sub Eng | Server 2 Sub Eng | Server 3 Sub Eng` setelah dua
   tombol Sub Indo.
2. **Slot penyedia dibersihkan** — `withProviderServers()` di `js/api/streams.js` (dan cabang
   `provider`/`pending` di `listStreamServers()`) dihapus, `js/api/index.js` tidak mengekspornya lagi,
   dan `js/watch.js` **tidak lagi memanggil `/api/stream/servers`** (`loadProviders`, `providerResult`,
   `providerCtrl`, `providerKey` hilang). Efeknya: satu request lebih sedikit per episode dan tidak ada
   lagi tombol “mencari…” yang tidak pernah selesai.
3. **Backend sengaja DIPERTAHANKAN** (`server/providers/*`, `GET /api/stream/servers`, proxy HLS/subtitle).
   Endpoint itu masih bisa dipakai manual/untuk integrasi, dan `server/test/*` tetap menguji parser serta
   penyaring iklannya. Pemutar HLS bawaan (`kind: 'hls'`/`'video'`) **tidak dihapus** karena masih dipakai
   sumber scraping lain (mis. AnimeOnsen) dan subtitle lokal/AI.
4. **Tidak ada regresi pengaman.** Server Sub Indo tetap ber-sandbox penuh (putaran 15), server luar
   (MegaPlay/Vidnest/TryEmbed) tetap **tanpa sandbox** + tombol **Matikan blokir** (`kz:adblock-off`),
   dan tidak ada `removeAttribute('sandbox')`.
5. **Teks yang menyesatkan dibersihkan.** Petunjuk panel server tidak lagi menjanjikan “Server Multi Sub:
   pilih bahasa lewat tombol CC”; panduan iklan (`js/ui/ad-guide.js`) menyebut MegaPlay/Vidnest/TryEmbed.
   Tagline situs “Multi Sub” tetap karena server hasil scraping masih bisa membawa beberapa bahasa.
6. **Tes & verifikasi.** `server/test/round17-dead-servers.test.js` (7 tes) mengunci: daftar server statis
   tepat tiga, `listStreamServers()` menghasilkan 3 server siap pakai tanpa `pending`, tidak ada
   `withProviderServers`/`loadProviders`/`getStreamServers` di halaman nonton, dan pemutar HLS tetap ada.
   Dua tes lama disesuaikan (putaran 6: literal import; multisub: server cadangan pertama). Total
   `npm test` **535 tes lulus**. Smoke `happy-dom` di preview lokal: tombol =
   `AnimeKu tidak terjangkau | Animeloverz tidak terjangkau | Server 1 Sub Eng | Server 2 Sub Eng | Server 3 Sub Eng`,
   tanpa `anizone`/`reanime`; klik Server 1 memuat iframe **tanpa `sandbox`** (`data-frame-guard="off"`),
   tombol “Matikan blokir” tampil, klik → label “Nyalakan blokir” + `kz:adblock-off = {"megaplay-anilist":true}`.

### Perubahan perilaku (24 Okt 2026 — putaran kedelapan belas: popup iklan yang sama tidak muncul lagi)

Permintaan pengguna: *"Perbaiki Bagian Untuk Block ads yg Animeku dan Oploverz iklan cukup pola yang
sama setelah saya test kita perbaiki lagi dengan sedikit perkuat agar popup yg sama tidak muncul"*.
Setelah diuji, pengguna memastikan gejalanya: **"(a) muncul setelah di tutup"** — popup iklan yang
sama kembali lagi setelah ditutup, bukan hanya saat pindah episode.

**Akar masalah.** Embed AnimeKu & Oploverz tetap memuat halaman yang sama; setiap **muat ulang**
iframe menjalankan lagi skrip iklannya, sehingga popup yang sudah ditutup muncul kembali. Penanganan
lama berhenti di bilah **“Pulihkan pemutar”**; menekannya memuat ulang embed yang sama (popup yang sama
kembali), dan pembajakan berulang hanya menandai server *gagal* untuk satu episode — episode berikutnya
memilih server itu lagi.

**Pola iklan tidak diubah** (sesuai permintaan “cukup pola yang sama”): `AD_HOSTS` tetap 70 entri dan
`AD_URL_PATTERNS` tetap 13 pola di `js/services/adblock.js` (cerminnya `server/lib/adblock.js`), DoH
AdGuard tetap dipakai. Yang diperkuat adalah perilaku saat popup **berulang**:

1. **Hitung per server** (`js/ui/player.js`): `adTakeovers` menyimpan waktu pembajakan per `server.id`
   dalam jendela `PLAYER.adTakeover.repeatWindowMs` (120 dtk, maks 8 entri per server). Pembajakan
   pertama tetap menampilkan bilah pemulihan; begitu jumlahnya mencapai `maxTakeovers` (2) dalam
   jendela itu, server ditandai `adBlocked` + `failed` dan bilah dilepas.
2. **Pindah server, bukan muat ulang.** Server bertanda tidak dipilih otomatis lagi selama sesi
   (`pickAuto()`, `nextCandidate()`, `load()`, `setServers()`); pemutar langsung pindah ke server bersih
   berikutnya. Bila tidak ada, status berbunyi *“Iklan muncul lagi di server ini. Pilih server lain atau
   Pemutar Eksternal.”* Tombol server bertanda **tetap ada dan tetap bisa dipilih manual** (permintaan
   putaran 16) — tetapi bila dipilih manual dan membajak lagi, pembajakan pertama langsung memindahkan
   pemutar (tidak ada kesempatan kedua untuk popup yang sama).
3. **“Pulihkan pemutar” tidak lagi memuat ulang embed yang sudah membajak** (`adRepeatSeen()`/
   `adBlocked`): aksi itu menandai server dan memutar server bersih lain, lalu mengirim
   `adblock {type:'recover', server, next}`. `retry()` (tindakan eksplisit pengguna) mengosongkan
   `adBlocked`/`adTakeovers`.
4. **Halaman nonton** (`js/watch.js`) memberi pesan khusus: *“Iklan yang sama muncul lagi di … — server
   itu tidak dicoba otomatis lagi.”* dan *“Beralih ke … supaya popup yang sama tidak terulang.”* Petunjuk
   panel server (`watch.html`) menjelaskan aturan ini.
5. **Tidak ada pelonggaran pengaman.** Sandbox Sub Indo (putaran 15) tidak berubah: tidak ada
   `removeAttribute('sandbox')`, tidak ada `allow-popups`/`allow-top-navigation`, dan tombol
   “Matikan blokir” tetap tersembunyi untuk AnimeKu/Oploverz. Daftar host/pola iklan tidak dilebarkan.
6. **Tes & verifikasi.** `server/test/round18-adblock-repeat.test.js` (9 tes) mengunci: pola tetap
   70/13, `repeatWindowMs`/`blockRepeatServer` ada, penghitungan per server, perpindahan otomatis,
   penyaringan `adBlocked` pada pemilihan otomatis (manual tetap boleh), aksi “Pulihkan” yang tidak
   memuat ulang, `retry()` yang membersihkan ingatan, serta pesan UI. Total `npm test` **544 tes lulus**.
   Smoke `happy-dom` (19 pemeriksaan pada modul pemutar): pembajakan pertama → bilah pemulihan; klik
   “Pulihkan” → pindah ke Animeloverz + AnimeKu bertanda; Animeloverz membajak 2× → pindah ke MegaPlay;
   episode berikutnya tidak memakai server bertanda; memilih manual server bertanda → pembajakan
   pertama langsung pindah. Smoke halaman `watch.html` (8 pemeriksaan): 5 tombol, sandbox aktif untuk
   AnimeKu, server Inggris tetap tanpa sandbox, hint tampil.

### Perubahan perilaku (24 Okt 2026 — putaran kesembilan belas: AnimeKu diperkuat)

Permintaan pengguna: *"perkuat lagi untuk yang di animeku"* — setelah penguatan putaran 18 (popup yang
sama tidak muncul lagi), AnimeKu masih memunculkan iklan, jadi situs itu mendapat lapisan tambahan.

**Penting — pola iklan TIDAK berubah dan tetap SATU daftar** untuk AnimeKu & Oploverz: `AD_HOSTS` 70
entri dan `AD_URL_PATTERNS` 13 pola di `js/services/adblock.js` (cermin `server/lib/adblock.js`), DoH
AdGuard tetap. Yang diperkuat adalah **kebijakan iframe dan perilaku** khusus AnimeKu:

1. **Sandbox lebih ketat** (`PLAYER.frameGuard.strictSources = ['animeku']` + `strictPolicy`):
   `allow-forms` dan `allow-downloads` dibuang — dua jalur yang dipakai lapisan iklan untuk membuka
   tab/jendela baru. Token yang dibutuhkan pemutar (`allow-scripts`, `allow-same-origin`,
   `allow-presentation`, `allow-orientation-lock`) tetap ada. **Oploverz tetap memakai `policy` dasar**,
   jadi tidak ada regresi pada server Sub Indo lainnya.
2. **Dilewati pada pembajakan pertama** (`strictMaxTakeovers: 1`): AnimeKu tidak lagi mendapat
   "kesempatan kedua" saat `noteFrameReload` mendeteksi iframe membajak — server langsung ditandai,
   bilah pemulihan tidak ditampilkan, dan pemutar pindah ke server bersih berikutnya.
3. **Lapisan anti-iklan dipasang ulang** setiap AnimeKu membajak (`strictRemountShield`), supaya klik
   berikutnya tidak diteruskan ke embed yang sedang menampilkan iklan — termasuk saat tidak ada server
   lain sehingga pemutar tetap di sana.
4. **Ingatan antar-halaman** (`persistSources: ['animeku']`, `persistMs` 6 jam, localStorage
   `kz:adrepeat`): setelah AnimeKu terbukti memunculkan iklan, **halaman berikutnya tidak memutar
   AnimeKu otomatis** dan tombolnya diberi badge merah **iklan**. Tombol AnimeKu **tetap ada dan tetap
   bisa diklik manual** (permintaan putaran 16). Tanda dilepas otomatis bila AnimeKu berputar normal
   20 detik (`healthyClearMs`) atau saat pengguna menekan **Coba lagi**.
5. **Pengawas popup** (`PLAYER.popupWatch`, khusus AnimeKu): popup yang lolos sebagai jendela baru
   selalu mencuri fokus tab ini lalu mengembalikannya saat ditutup. Pola `blur → focus` dihitung
   sebagai popup bila (a) durasi blur 0,35–60 detik, (b) terjadi dalam 45 detik pertama pemutaran,
   dan (c) dokumen masih `visibilityState === 'visible'` — jadi **pindah tab tidak dihitung**. Tab
   baru yang Kazanime buka sendiri (**Pemutar Eksternal**) juga dikecualikan (`noteOwnTabOpen()`,
   6 detik). Dua kejadian dalam 2 menit menandai AnimeKu & memindahkan pemutar, dengan pesan
   *"Popup iklan terbuka dari AnimeKu — server itu dilewati otomatis…"*.
6. **Tidak ada pelonggaran pengaman.** Sandbox tidak pernah dilepas, tidak ada `allow-popups`/
   `allow-top-navigation`/`allow-modals`, tombol "Matikan blokir" tetap tersembunyi untuk AnimeKu &
   Oploverz, dan seluruh daftar server (termasuk tombol "tidak terjangkau") tidak berubah.
7. **Batas jujur.** Iklan yang dirender **di dalam** iframe lintas-domain tidak bisa dibaca atau
   dihapus dari halaman induk; yang bisa dilakukan Kazanime adalah mencegah popup/tab baru, memperketat
   sandbox, dan berhenti memakai embed itu secara otomatis setelah terbukti bermasalah. Pengawas popup
   adalah heuristik: bila perangkat menandai AnimeKu karena Anda sempat membuka aplikasi lain, tanda
   itu hilang sendiri setelah AnimeKu berputar normal 20 detik.
8. **Tes & verifikasi.** `server/test/round19-animeku-strict.test.js` (13 tes) mengunci kebijakan
   sandbox ketat (dan Oploverz yang tetap dasar), batas pembajakan per situs, ingatan antar-halaman
   dengan TTL, pengawas popup beserta penyaringnya, perisai yang dipasang ulang, badge tombol, dan
   pengaman putaran 15/16. Total `npm test` **557 tes lulus**. Smoke `happy-dom`: 18 pemeriksaan pada
   modul pemutar (sandbox ketat AnimeKu vs kebijakan dasar Oploverz, pembajakan pertama langsung
   pindah, `kz:adrepeat` terisi, halaman baru melewati AnimeKu tetapi tombolnya tetap bisa diklik,
   perisai dipasang ulang), 11 pemeriksaan pengawas popup (dua siklus blur→focus menandai server,
   pindah tab tidak dihitung, tanda dilepas setelah 20 detik sehat), dan 10 pemeriksaan halaman
   `watch.html` (5 tombol, AnimeKu sandbox ketat, Animeloverz kebijakan dasar, tombol "Matikan blokir"
   tetap tersembunyi untuk Sub Indo).

### Perubahan sumber (24 Okt 2026 — putaran kedua puluh: Anichin & Kuramanime dihapus)

Permintaan pengguna: *"kuramanime dan anichin hapus saja karna memang tidak bekerja dibeberapa test"*
dan *"setau saya Animeloverz dan Animeku mengandung donghua apa benar jika iya tolong bantu
tambahkan donghua dari sana"*.

1. **Dihapus, bukan dimatikan.** `server/sources/anichin.js` dan `server/sources/kuramanime.js`
   dibuang bersama fixture (`anichin-*.html`, `kuramanime-*.html`), test masing-masing, entri
   `FACTORIES`, konfigurasi `SOURCES`, dan variabel `.env.example`. `SCRAPER_SOURCES=anichin` atau
   `kuramanime` sekarang hanya menghasilkan peringatan *"adapter tidak dikenal — dilewati"*.
   `/api/health` dan log start tidak lagi menyebut keduanya.
2. **Sumber yang bekerja tidak ikut hilang.** Default tetap `animexin, anoboy, hianime, animeku,
   oploverz`. Samehadaku, Otakudesu, dan Sakunime tetap ada sebagai **opt-in** (factory & config
   dipertahankan) karena ketiganya hanya dimatikan, bukan gagal permanen.
3. **Donghua: benar, keduanya punya.** AnimeKu & Oploverz masing-masing punya `browseDonghua` dan
   panel **"Donghua di AnimeKu" / "Donghua di Oploverz"** di beranda + tab katalog (sudah ada sejak
   putaran 4–5; AniList hanya pelengkap). Putaran ini menambah **`DONGHUA_SEEDS` di Oploverz**
   (4 judul: Perfect World, Battle Through the Heavens, Soul Land, Renegade Immortal) supaya panel
   tetap terisi ketika metadata AniList (negara CN) gagal — sebelumnya hanya AnimeKu yang punya benih,
   jadi saat metadata mati panel Oploverz kosong. Benih hanya **kueri pencarian**; kartu yang judulnya
   tidak cocok dibuang, jadi tidak ada judul palsu dan tidak ada klaim Sub Indo baru.
4. **Katalog & beranda tidak berubah.** `DONGHUA_SITE_IDS` tetap `['animeku', 'oploverz']`, tombol
   "Lihat Semua" tetap menuju `katalog.html?source=<situs>&filter=donghua`.
5. **Hasil live (24 Okt 2026, dari produksi Vercel setelah merge).**
   - `GET /api/anime/browse?source=animeku&filter=donghua` → **200, 7 judul** (Douluo Dalu + 6
     spin-off: Hanhai Qian Kun, Xiaowu Juebie, Hao Tian Yang Wei, Qian Hua Xi Jin, Xingdou Xian Ji
     Pian, Jingying Sai). AnimeKu memang punya donghua.
   - `GET /api/anime/browse?source=oploverz&filter=donghua` → **200, 0 judul** (peta sumber lengkap:
     `docs/OPLOVERZ.md`). Dicek langsung ke
     situsnya: `/series/perfect-world/` → 404, `?s=Douluo` → "Not Found", `?s=Martial Universe` →
     "Not Found", `?s=Perfect World` → hasil tak nyambung (Tenmaku no Jaadugar, dll.),
     `?s=Battle Through the Heavens` → "Kingdom 6th Season". Jadi **oploverz.ch (yang di aplikasi
     disebut Animeloverz) saat ini hanya memuat anime Jepang**, bukan donghua.
   - Sandbox pengembangan tetap tidak bisa menjangkau kedua situs (502 `UPSTREAM_UNREACHABLE`);
     angka di atas berasal dari deployment Vercel, bukan dari sandbox.
6. **Tes.** `server/test/round20-sources-donghua.test.js` (6 tes) mengunci: adapter/fixture/test
   Anichin & Kuramanime benar-benar tidak ada, sumber yang bekerja tetap lengkap, kedua adapter
   punya benih donghua, dan beranda/katalog tetap menautkan kedua panel. `server/test/oploverz.test.js`
   menambah 1 tes benih Oploverz. Total `npm test` **548 tes lulus**.

### Perubahan perilaku (29 Okt 2026 — putaran kedua puluh enam: deteksi Sub Indo diperkuat)

Permintaan pengguna: *"tolong perbaiki Deteksi Anime Untuk Sub Indo Kadang Tidak Terdeteksi
Perkuat Deteksi Dan Pencocokan Judul dan Fokus terhadap sub indo nya dlu apapun yang terjadi
Harus bekerja."*

Empat penyebab "anime ada di AnimeKu/Animeloverz tetapi Sub Indo tidak terdeteksi" diperbaiki:

1. **Pencocokan judul memakai skor, bukan kesamaan huruf** (`js/api/normalize.js`).
   `titleSignature()` memecah judul menjadi kata isi + nomor season + tahun + penanda jenis
   karya. Kata tambahan situs (`Sub Indo`, `Batch`, `1080p`, `BD`, `TV`, `Uncensored`) dibuang,
   angka Romawi (`Mushoku Tensei II`) dan `Part`/`Cour` dibaca sebagai musim, dan
   `Season 2` = `2nd Season` = `S2`. `titleMatchScore()` lalu memberi skor 0–1:
   - kata isi & musim sama → **1.0**;
   - salah ketik/romanisasi berbeda (`Shingeki no Kyoujin`) → kemiripan bigram, ≥ 0.84;
   - musim, arc, film, atau `Final Season` yang berbeda → **0** (tidak boleh salah pilih
     season: `Sousou no Frieren` ≠ `… 2nd Season`, `Jujutsu Kaisen` ≠ `Jujutsu Kaisen 0`,
     `One Piece` ≠ `One Piece Film: Red`, `Naruto` ≠ `Naruto Shippuden`).
   `matchBackendItem()` sekarang memilih **skor tertinggi** (ambang `TITLE_MATCH_THRESHOLD` = 0.8),
   bukan kandidat pertama yang kebetulan cocok. Dibuktikan dengan 22 kartu hasil pencarian
   **produksi** 29 Okt 2026 (Frieren, Solo Leveling, Mushoku Tensei II/III, Kimetsu arc Hashira):
   pilihan situs tidak berubah, dan kasus yang dulu gagal (judul Anoboy tanpa penanda season)
   sekarang ikut cocok.
2. **Kata kunci pencarian diperbanyak & diselang-seling** (`titleQueryVariants()` +
   `searchQueries()` di `js/api/streams.js`). Pencarian WordPress situs sumber mewajibkan
   **semua** kata ada, jadi tiap judul dicoba dalam beberapa gaya: judul utuh, tanpa penanda
   season, tanpa angka Romawi, bagian sebelum titik dua, tanpa keterangan dalam kurung, dan
   gaya season lain (`2nd Season` → `Season 2`). Varian judul utama & judul alternatif
   (romaji) diselang-seling supaya romaji tidak pernah terlewat.
3. **Pencarian ulang khusus Sub Indo** (`js/api/streams.js` + `?sources=` di backend).
   Bila tahap pertama belum menemukan AnimeKu/Animeloverz, backend dipanggil lagi **hanya**
   untuk dua situs itu (maks 3 kata kunci cadangan), lalu satu percobaan terakhir **tanpa cache**
   (sekali per anime per sesi; tombol "cari ulang" mengulanginya). Endpoint
   `GET /api/anime/search?q=…&sources=animeku,oploverz` memfilter adapter di
   `registry.search(q, ctx, { sources })` sehingga situs lain tidak dibebani.
4. **Hasil yang kehilangan Sub Indo tidak lagi di-cache.** Dulu satu kegagalan AnimeKu
   (403/429/5xx sesaat) tersimpan **±15 menit** di CDN dan cache peramban → Sub Indo seolah
   hilang. Sekarang route mengirim `Cache-Control: no-store` bila `errors` memuat AnimeKu/
   Oploverz (`server/routes/anime.js`), dan `searchBackend()` memakai opsi `cacheable` baru di
   `js/api/http.js` agar respons yang sama tidak disimpan di memori/sessionStorage. Daftar
   `errors` kini ikut diteruskan ke pemanggil, dan cache padanan dinaikkan ke `kz:matches:v2`
   supaya entri lama (yang mungkin tanpa Sub Indo) tidak dipakai.

Batas yang dijaga: tidak ada UA palsu, solver, proxy, atau percobaan ulang setelah
`403/429/challenge`; pengulangan hanya untuk kegagalan sesaat dan dibatasi jumlahnya. Bila
anime memang tidak ada di AnimeKu/Animeloverz, tombol Sub Indo tetap tampil sebagai
"tidak terjangkau" dengan alasannya (aturan putaran 16) — bukan disembunyikan, bukan diklaim ada.

Berkas yang berubah: `js/api/normalize.js`, `js/api/streams.js`, `js/api/sources.js`,
`js/api/http.js`, `server/sources/index.js`, `server/routes/anime.js`,
`server/test/round26-subindo-detection.test.js` (24 tes), `server/test/round12-ads-fullscreen.test.js`
(pola cache `v2`). Tes: **616/616**.

### Perubahan perilaku (22 Nov 2026 — putaran kedua puluh tujuh: stream yang selalu buffering)

Permintaan pengguna: *"Perbaiki Web Error kembali Stream selalu bufering"*.

Diagnosa dari produksi (22 Nov 2026, `https://kazanime.vercel.app`):

| Bukti | Akar masalah |
| --- | --- |
| `GET /api/stream/servers?ep=1&anilist=154587…` → `servers: []`, `status:{reanime:'error', anizone:'blocked'}` dengan error reanime `policy` "redirect menuju host/protokol yang tidak diizinkan" | `reanime.to` **menolak koneksi TLS untuk semua jalur** (termasuk `/`). Situsnya pindah ke **`reanime.cz`** — `/api/flix/<id>/<ep>` di sana menjawab normal |
| Embed statis (MegaPlay/VidNest) membalas `load` walau isinya `This video file cannot be played (Error Code: 232011)` | `state='playing'` dipasang begitu iframe mengirim `load`; tidak ada yang memeriksa apakah video benar-benar bergerak |
| `AbortSignal.timeout(20 dtk)` di `fetcher.combineSignals` berlaku untuk **seluruh** body segmen | Segmen 1080p lambat diputus di tengah → hls.js mengulang segmen yang sama terus-menerus |

Perbaikan:

1. **Pengawas pemutaran** `js/ui/playback-watch.js` (murni, diuji tanpa browser). `load` iframe
   hanya berarti "dokumen pemutar selesai dimuat"; pengawas menunggu kemajuan nyata
   (`timeupdate`/`postMessage` progres). Batasnya di `PLAYER.buffering`:
   - `startupMs` 20 dtk → pemulihan pertama, `hardStallMs` tambahan → **pindah server**;
   - video yang sempat berjalan lalu berhenti → `stallMs` 12 dtk → pulihkan dulu, baru pindah;
   - `pause`/`play`/`seeking` dari `<video>` men-suspend hitungan, jadi **video yang dijeda
     pengguna tidak pernah dianggap macet**;
   - embed lintas-domain (`autoRecover:false`) **tidak** dimuat ulang otomatis — kita tidak bisa
     membedakan buffering, video dijeda, dan embed yang tidak melapor; pengawas hanya memberi
     petunjuk di status bar. Keputusan tetap di pengguna (tombol server / Server Lain).
2. **hls.js disetel ulang**: `maxBufferLength` 30→40 dtk, `maxMaxBufferLength` 120,
   `maxBufferSize` 60 MB, `startFragPrefetch`, `nudgeMaxRetry` 5, `manifestLoadPolicy` &
   `fragLoadPolicy` dengan batas waktu/ retry lebih sabar, `abrEwmaDefaultEstimate` 800 kbps.
   Error non-fatal dicatat untuk diagnosa; error fatal tetap memicu pindah server.
3. **Timeout proxy berbasis kemajuan** (`server/lib/fetcher.js`): `timeoutMs` = batas **tanpa
   kemajuan** — timer direset setiap chunk — sehingga transfer lambat yang tetap mengalir selesai
   utuh. `STREAM_PROXY_MAX_DURATION_MS` (default 45 dtk, di bawah batas fungsi Vercel 60 dtk)
   mencegah request menggantung. Satu segmen lambat **tidak lagi membuka circuit breaker**
   (dulu circuit terbuka = semua segmen berikutnya gagal = buffering permanen).
4. **Batas segmen realistis**: `STREAMS.maxSegmentBytes` 40 MB → 4 MB, sesuai batas respons
   fungsi Vercel (±4,5 MB); segmen lebih besar tidak akan pernah sampai utuh ke browser.
5. **ReAnime pindah domain**: `STREAMS.reanime.baseUrl` = `https://reanime.cz`, dengan
   `fallbackBaseUrl` `https://reanime.to` yang **hanya** dipakai untuk kegagalan jaringan/timeout.
   403/429/challenge tidak pernah memicu percobaan kedua (tanpa retry/bypass).
6. **Bilah "Video belum berjalan di server ini?"** (`#playerPlaybackHint`, `css/watch.css`)
   muncul untuk embed yang termuat tetapi tidak menunjukkan kemajuan — tidak menutupi gambar,
   dengan tombol **Muat ulang** (server yang sama, pengawas dilanjutkan) dan **Server lain**.
   Ini penting karena embed lintas-domain tidak bisa dibaca isinya (banyak yang tidak mengirim
   `postMessage` progres), sehingga pemulihan otomatis justru berisiko.
7. **Layar "tidak ada server" menjelaskan penyebab** ("Sumber Sub Indo biasanya pulih beberapa
   menit lagi — tekan Coba lagi…"), bukan spinner yang berputar selamanya.
8. Aset `watch.html` memakai `?v=20261122a` supaya perbaikan tidak tertahan cache lama.
9. **Tes**: `server/test/round27-stream-buffering.test.js` (17 tes) mengunci pengawas, tuning
   hls.js, batas idle fetcher (transfer 720 ms dengan batas idle 250 ms tetap utuh; body yang
   benar-benar diam tetap diputus tanpa membuka circuit), segmen lewat `/api/stream/hls`, dan
   perpindahan domain ReAnime. Total `npm test` **634 tes lulus**.

### Peta putaran 32–63 (poster donghua & keselarasan angka, Des 2026)

Bagian-bagian di bawah ditulis berurutan saat tiap perbaikan dikerjakan, jadi nomornya tidak selalu
berurutan di dokumen. Peta ini menyusunnya menurut urutan sebenarnya:

| Putaran | Inti | Hasil terukur |
| --- | --- | --- |
| 32 | TVmaze sebagai sumber poster pengganti; kartu tanpa poster dihapus | poster 7/12 → 12/16 |
| 33 | Poster terisi lewat cache & anggaran yang cukup | 4/5 pada 5 judul yang sebelumnya kosong (WDQK baru tertutup di putaran 36) |
| 36 | Kueri TVmaze tanpa penanda season | WDQK ketemu (`488/1222032.jpg`) |
| 37 | Respons "tipis" tidak dibekukan CDN 10 menit | dingin 7–8/16 → hangat 14/16 cepat |
| 38 | Panel yang seluruhnya tanpa poster disebut, bukan hilang diam-diam | 0 panel hilang tanpa keterangan |
| 40 | Placeholder tema (`kosong.png`) bukan poster | `Dbs` → `image: null` |
| 41 | Angka tab = kartu yang tampil | tab "AnimeKu (3)" → (2) |
| 43 | Tab "Semua" = isi grid tab itu (regresi dari 41) | "Semua (5)" → (3) |
| 44 | Grid kosong selalu punya penjelasan (pencarian & katalog) | pesan muncul, angka = kartu tampil |
| 45 | Panel Sub Indo = kartu tampil + diagnosis dibedakan | "3 judul" → (2); "situs kosong" → "tanpa poster" |
| 46 | Flag `partial` tidak menyala palsu | cache CDN tidak dipersingkat tanpa sebab |
| 47 | Katalog memakai kartu yang benar-benar tampil | pratinjau 3 → 6 kartu; catatan 10 → 7 judul |
| 48 | Panel Sub Indo memotong dari kartu yang tampil | panel kosong tanpa pesan → 6 kartu |
| 49 | Cache Donghua menyimpan kartu, bukan slot kosong | setelah reload 2 → 10 kartu |
| 50 | `partial` sampai ke route lewat jalur browse | cache 600 → 60 detik saat poster menyusul |
| 51 | Dua angka mentah terakhir di catatan UI | "5 hasil" → 1; "4 judul" → 2 |
| 52 | Kartu tidak mengarang kualitas | badge "1080p" palsu → tanpa badge |
| 53 | Badge "Sub Indo" hanya untuk sumber berbahasa ID | HiAnime tak lagi diklaim Sub Indo |
| 54 | Percobaan ulang otomatis menghormati batasnya | 1 panel gagal → retry; gagal total → berhenti di 3× |
| 55 | Pilihan "matikan blokir" disimpan per server, bukan satu kunci | matikan di 1 server → server lain tetap terlindungi |
| 56 | Sinkronisasi bookmark memakai aturan anime yang sama | 1 anime dengan ID AniList & MAL → 1 entri, bukan 2 |
| 57 | Panel "Langsung dari situs" = kartu yang tampil | semua hasil tanpa poster → panel hilang + sebabnya |
| 58 | Domain sah tidak dicap terblokir | CNAME saja → tidak diblokir; server sehat tidak diturunkan |
| 59 | Judul non-Latin tidak lagi jadi kunci kosong | 4 anime CJK berbeda → tetap 4 di jadwal, bukan 1 |
| 60 | Sinkron bookmark server tidak menghapus anime lain | `anilist:12345` ≠ `mal:12345`; data lama tidak dobel |
| 61 | Batas bookmark ditegakkan saat menambah | bookmark ke-301 ditolak + diberitahu, bukan dipangkas saat sync |
| 62 | Tombol Suka berfungsi untuk anime berjudul non-Latin | judul CJK → key valid, tidak lagi kosong/ditolak |
| 63 | Kunci judul klien mempertahankan huruf non-Latin | dedupe CJK tanpa ID jalan di frontend; slot kueri pencarian tetap khusus Latin |

Yang **tidak** berubah sepanjang putaran ini: kebijakan `imagePolicy: 'blocked'` untuk AnimeXin,
tanpa proxy gambar dan tanpa spoof Referer. Poster TVmaze (CC BY-SA) tetap dikreditkan di footer
lewat `js/ui/footer.js`, yang dirender `initLayout()` di **semua** halaman.

### Perubahan perilaku (9 Des 2026 — putaran ketiga puluh delapan: panel tanpa poster tidak hilang diam-diam)

Aturan *"jika tidak bisa diperbaiki maka remove saja"* diterapkan di dua tempat dengan **ukuran
yang berbeda**:

```js
const filled  = panels.filter((panel) => visibleCount(panel.items) > 0);   // jumlah TAMPIL
const missing = panels.filter((panel) => !panel.items.length);             // panjang MENTAH
```

Akibatnya sumber yang **semua** judulnya tanpa poster tidak dirender **dan** tidak disebut di
catatan: `items.length` = 3 membuatnya dianggap "ada", padahal 0 kartu yang tampil. Panelnya lenyap
tanpa penjelasan, sementara daftar sumber yang sama terlihat di halaman lain.

**Perbaikan.** Kedua daftar kini memakai satu ukuran (`visibleCards().length`) lewat
`summarizePanels()` di `js/ui/card.js`. Panel yang datanya ada tetapi seluruhnya tersaring disebut
di catatan: *"N sumber berisi judul tanpa poster, jadi tidak ditampilkan."* Teks untuk panel yang
gagal dimuat tetap sama.

| Keadaan panel | Ditampilkan | Disebut di catatan |
| --- | --- | --- |
| 3 kartu, 3 berposter | ya | tidak |
| 2 kartu, 1 berposter | ya (1 kartu) | tidak |
| 3 kartu, 0 berposter | **tidak** | **ya** ← dulu hilang diam-diam |
| gagal dimuat | tidak | ya |

**Verifikasi.** `npm test` **683 tes lulus** (2 tes baru). Fungsi murni dipindah ke `js/ui/card.js`
supaya bisa diimpor tanpa DOM — `home.js` melempar `window is not defined` di Node, yang membuat
aturan ini sebelumnya tidak pernah diuji dengan angka. Mutasi kembali ke `items.length` mentah →
gagal: *"panel yang seluruhnya tanpa poster WAJIB disebut di catatan"*.

### Perubahan perilaku (15 Des 2026 — putaran keenam puluh tiga: kunci judul klien mempertahankan huruf non-Latin)

`titleKey()` klien (`js/api/normalize.js`) adalah salinan dari rumus server yang diperbaiki pada
putaran 59, tetapi salinannya tidak ikut diubah: ia tetap memakai `replace(/[^a-z0-9]/g, '')`,
sehingga judul Mandarin/Kanji/Hangul/Kiril/Arab menghasilkan kunci **kosong** di frontend.
Untuk anime CJK tanpa ID pembanding, akibatnya:

| Kasus | Sebelum | Sesudah |
| --- | --- | --- |
| `dedupeKeys()` di `mergeAnimeLists()`, rekomendasi, dan saran pencarian | kunci `[]` → duplikat lintas sumber tidak terdeteksi; anime yang sedang dibuka tidak bisa dikeluarkan dari rekomendasi | kunci `t:<judul>` sendiri → duplikat dibuang, anime CJK yang berbeda tetap tampil |
| `isSameAnime()` (bookmark/riwayat tanpa ID sejenis yang bisa dibandingkan) | judul CJK yang identik tetap `false` | cocok lewat kunci judul, sesuai kontrak fungsinya |
| `titleQueryVariants()` | varian judul CJK dibuang (`!key` pada kunci kosong) | varian dipertahankan |

Perbaikannya meniru rumus server persis (NFKD + buang diakritik + huruf/angka aksara apa pun),
sehingga kedua sisi menghasilkan kunci yang sama:

```js
// js/api/normalize.js (sebelumnya hanya .replace(/[^a-z0-9]+/g, ''))
.normalize('NFKD')
.replace(/[\u0300-\u036f]+/g, '')
.toLowerCase()
.replace(/[^\p{L}\p{N}]+/gu, '')
```

Satu konsekuensi yang dijaga: `uniqueTitles()` di `js/api/streams.js` selama ini menyaring judul
CJK dari kata kunci pencarian situs *secara tidak sengaja*, lewat kunci kosong itu. Setelah
`titleKey()` mempertahankan huruf CJK, saringan Latin ditulis **eksplisit**
(`/\p{Script=Latin}/u`) — sama seperti `server/providers/match.js` sejak putaran 59 — supaya
judul CJK tidak memakan slot kueri (`MAX_SEARCH_TITLES`) dan mendorong judul Latin terakhir keluar
dari pencarian utama. Kunci Latin polos tidak berubah (`ONE PIECE` → `onepiece`); huruf beraksen
kini sama dengan server (`Pokémon` → `pokemon`). Kunci judul tidak pernah disimpan, jadi tidak ada
data lama yang terdampak.

Bukti: `server/test/round63-client-title-key.test.js` (6 tes: kunci, `dedupeKeys`,
`mergeAnimeLists`, `isSameAnime`, `titleQueryVariants`, dan pencarian padanan situs lewat
`findBackendMatches()` dengan fetch stub). Dua mutasi diuji dan keduanya tertangkap: regex
Latin-only lama dikembalikan → 5 tes gagal; saringan Latin di `streams.js` dihapus → 1 tes gagal
(padanan "Perfect World" tidak lagi ditemukan). `npm test` **741 tes lulus**. Sekalian header
tanggal pada tes putaran 62 diselaraskan dengan bagian di bawahnya (14 Des 2026).

### Perubahan perilaku (14 Des 2026 — putaran keenam puluh dua: tombol Suka berfungsi untuk judul non-Latin)

Key episode untuk hitungan "Suka" disusun klien (`episodeKey()`) lalu divalidasi server
(`normalizeKey()`). Keduanya memakai penyaring yang **hanya** mengenal `[a-z0-9~._:-]`, dengan
tiga akibat berbeda:

| Kasus | Sebelum | Sesudah |
| --- | --- | --- |
| Judul Mandarin/Kanji/Hangul/Kiril | base **kosong** → `refreshLikes()` berhenti di `if (!key) return`; tombol Like tidak pernah berfungsi, **tanpa pesan** | key valid, Like jalan |
| Judul diawali `_` / `~` / `:` (mis. `_One Piece`) | klien hanya membuang `-`/`.` → server menolak key | awal/akhir dipangkas sampai alfanumerik |
| Satu key buruk di antara yang sah | `readKeys()` melempar `badRequest` → **seluruh** hitungan dalam permintaan ikut gagal | key sah tetap dipakai, yang buruk dilewati |

Perbaikannya memakai pola yang sama dengan `titleKey()` putaran 59 — huruf dari aksara apa pun
diterima, di **kedua** sisi:

```js
// klien
.replace(/[^\p{L}\p{N}~._:-]+/gu, '-')
.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')   // backend wajib alfanumerik di tepi
// server
if (!/^[\p{L}\p{N}][\p{L}\p{N}~._:-]{0,119}$/u.test(key)) return null;
```

Key bentuk lama (`animeku~naruto~ep1`) **tidak berubah**, jadi hitungan yang sudah ada tetap sahih.

Bukti: `server/test/round62-reaction-key.test.js` (4 tes) menguji klien dan server sekaligus,
termasuk lewat `readKeys()` yang sebenarnya. Empat mutasi diuji dan semuanya tertangkap:
penyaring klien dikembalikan (1 tes gagal), pemangkasan tepi dikembalikan (1 gagal), penyaring
server dikembalikan (2 gagal), `readKeys` kembali melempar (1 gagal).

### Perubahan perilaku (13 Des 2026 — putaran keenam puluh satu: batas bookmark ditegakkan saat menambah)

Batas jumlah bookmark ada di tiga tempat, tetapi hanya dua yang menegakkannya:

| Tempat | Batas |
| --- | --- |
| `toggleBookmark()` — saat pengguna menambah | **tidak ada** |
| `mergeBookmarks()` — saat sinkronisasi | 300 (`slice(-max)`) |
| `account-store.js` — saat menyimpan di server | 300 (`slice(-MAX_BOOKMARKS)`) |

Akibatnya pengguna bisa menyimpan **305** bookmark, lalu sinkronisasi akun berikutnya
memangkas **5 yang paling lama** tanpa pesan apa pun — bookmark tampak "hilang sendiri".
`mergeBookmarks()` bahkan melaporkan `changed: true` padahal tidak ada yang ditambahkan,
hanya dipangkas, sehingga pemangkasan itu ikut tersimpan permanen.

Sekarang penambahan **ditolak** saat batas tercapai, dengan alasan yang bisa ditampilkan UI:

```js
if (list.length >= MAX_MERGED_BOOKMARKS) { penuh = true; return; }
...
if (penuh) return { ok: false, reason: 'limit', limit: MAX_MERGED_BOOKMARKS };
```

Pesan di `js/ui/layout.js`: *"Bookmark sudah penuh (300 judul). Hapus beberapa dulu untuk
menambah yang baru."* Batasnya diimpor dari `MAX_MERGED_BOOKMARKS` supaya ketiga tempat tidak
bisa menyimpang lagi.

Penuh **bukan** terkunci: penghapusan tetap berjalan (ia melewati pemeriksaan batas), dan
begitu ada ruang, penambahan diterima kembali.

Bukti: `server/test/round61-bookmark-limit.test.js` (3 tes) memakai shim `localStorage` untuk
menguji perilaku nyata sampai tepat 300 entri. Tiga mutasi diuji dan semuanya tertangkap:
batas dihapus (2 tes gagal), alasan `limit` diganti `storage` (1 gagal), pengembalian `limit`
dihapus (1 gagal).

### Perubahan perilaku (12 Des 2026 — putaran keenam puluh: sinkronisasi akun tidak lagi menghapus bookmark)

`sync()` di `server/lib/account-store.js` menggabungkan bookmark milik klien ke data server.
Kunci identitasnya dulu diambil dari **satu** ID mentah:

```js
const id = item.ids?.anilist || item.ids?.mal || item.ids?.kitsu || item.id;
if (id) return `id:${id}`;
```

AniList, MAL, dan Kitsu punya ruang ID yang **bertumpang tindih**, dan `item.id` di klien sudah
ber-namespace sementara `item.ids` masih mentah. Dua akibat, keduanya merusak data pengguna:

| Kasus | Sebelum | Sesudah |
| --- | --- | --- |
| AniList `12345` vs MAL `12345` — dua anime **berbeda** | sama-sama `id:12345` → dianggap satu, yang lebih lama **DIHAPUS dari server** | dua kunci berbeda, keduanya tersimpan |
| Anime sama, satu entri punya `ids` dan satu hanya `id` | `id:12345` ≠ `id:anilist:12345` → anime yang sama **tersimpan dua kali** | bertemu di kunci yang sama, satu entri |

Perbaikannya memakai aturan yang **sudah dipakai klien**: bandingkan per jenis ID, jangan
pernah mencampurnya.

```js
for (const kind of ['anilist', 'mal', 'kitsu']) {
    const value = ids[kind];
    if (value !== undefined && value !== null && value !== '') return `${kind}:${value}`;
}
// item.id ber-namespace (`anilist:130003`) dibaca sebagai ID jenisnya sendiri.
```

Putaran 56 sudah memperbaiki logika yang sama di klien (`js/services/bookmark-merge.js` memakai
`isSameAnime`), tetapi salinan di server tertinggal. Sekarang keduanya konsisten.

Bukti: `server/test/round60-account-bookmark-key.test.js` (4 tes) memakai adapter memori untuk
menguji `sync()` langsung. Tiga mutasi diuji dan semuanya tertangkap: rumus lama dikembalikan
(2 tes gagal), `item.id` tidak dinormalisasi (1 gagal), prefiks jenis ID dihapus (1 gagal).

### Perubahan perilaku (11 Des 2026 — putaran kelima puluh sembilan: judul non-Latin tidak lagi jadi kunci kosong)

`server/lib/text.js` — `titleKey()` dipakai seluruh adapter sebagai kunci pembanding judul.
Rumusnya lama:

```js
String(text || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '');
```

`[^a-z0-9]` membuang **semua** huruf di luar a-z. Judul berhuruf Mandarin, Kanji, Hangul,
Kiril, atau Arab karenanya menghasilkan string **kosong** — dan pemanggil yang memakai hasilnya
sebagai kunci dedupe/pencocokan lalu saling menimpa. Dua akibat yang bisa dilihat pengguna:

| Tempat | Sebelum | Sesudah |
| --- | --- | --- |
| Jadwal rilis (`getSchedule()`) — 4 anime CJK berbeda | hanya **1** bertahan, 3 judul **hilang** | keempatnya tampil |
| Rilis terbaru Animeku — episode CJK dipetakan ke kartu seri | semua seri menyusut jadi satu kunci `''`; episode anime **lain** memakai slug/judul kartu pertama, kartu itu membuka anime **yang salah** | tiap seri cocok ke kartunya sendiri |

Perbaikannya mempertahankan huruf dari aksara apa pun, bukan hanya a-z:

```js
.normalize('NFKD')
.replace(/[\u0300-\u036f]+/g, '')   // diakritik tetap dibuang: 'Pokémon' → 'pokemon'
.toLowerCase()
.replace(/[^\p{L}\p{N}]+/gu, '');   // sisakan huruf & angka, aksara apa pun
```

Perilaku Latin **tidak berubah** — `'Pokémon'` = `'Pokemon'`, `'ONE PIECE'` = `'one piece'` —
jadi cache dan pencocokan yang sudah ada tetap sahih.

Satu tempat justru butuh kebalikannya. `server/providers/match.js::uniqueTitles()` memilih kata
kunci untuk **mesin pencari situs sumber**. Dulu judul CJK terbuang dengan sendirinya karena
kuncinya kosong; setelah perbaikan di atas judul itu akan lolos dan **memakan slot kueri**
(`n=2` di anizone/reanime), mendorong keluar judul Latin yang justru bisa ditemukan. Karena itu
saringan Latin sekarang ditulis **eksplisit** di sana, tidak lagi bergantung pada kebetulan
rumus `titleKey`.

Yang **tidak** diubah: `uniqueTitles()` di klien (`js/api/streams.js`) tetap membuang judul tanpa
huruf Latin — situs sumber memang tidak bisa dicari dengan judul CJK, jadi membuangnya di sana
adalah perilaku yang benar.

Bukti: `server/test/round59-cjk-title-key.test.js` (3 tes) menguji kunci, jadwal lewat
`createRegistry`, dan saringan kueri. Tiga mutasi diuji dan semuanya tertangkap: rumus lama
kembali (2 tes gagal), NFKD dibuang (2 gagal), saringan Latin dihapus (1 gagal).

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh delapan: domain sah tidak lagi dicap "terblokir")

Pemeriksaan reputasi host memakai AdGuard DNS (DoH). Parser menjawab → `isBlockedResult()`:

```js
export const isBlockedResult = (status, answers, addresses) => status !== 0
    || !answers
    || addresses.every((ip) => ['0.0.0.0', '::', '::1'].includes(String(ip).trim()));
```

Dua kesalahan di satu baris:

1. **`addresses.every(...)` bernilai `true` untuk array KOSONG.** Banyak domain sah menjawab
   `NOERROR` dengan bagian answer berisi **CNAME saja**; parser hanya mengumpulkan A/AAAA,
   jadi `addresses = []` → domain itu dicap "Ada di daftar blokir AdGuard DNS".
2. **`!answers`** menganggap `ancount = 0` sebagai blokir. `NOERROR` tanpa jawaban bukan bukti
   apa pun — hanya berarti tidak ada A/AAAA (mis. domain dengan AAAA saja).

Dampaknya sampai ke layar, bukan sekadar label:

```
/api/ads/check → { blocked: true, source: 'adguard-dns' }
  → js/services/adblock.js annotateRisk()  → server.adRisk = true
  → js/watch.js guardAdServers()           → demoteAdRisk() menaruh server itu PALING BELAKANG
```

Server video yang sehat kehilangan giliran (pemutaran otomatis memakai server lain), dan
pengguna melihat peringatan yang salah.

**Perbaikan.** Blokir hanya bila jawabannya negatif (NXDOMAIN/SERVFAIL/REFUSED) atau **semua**
alamat yang terbaca memang alamat penolakan. Tanpa alamat terbaca hasilnya "tidak tahu"
(`false`) — lebih baik tidak menandai daripada menurunkan server yang berfungsi.

```js
if (status !== 0) return true;
const list = Array.isArray(addresses) ? addresses : [];
if (!list.length) return false;
return list.every((ip) => ['0.0.0.0', '::', '::1'].includes(String(ip).trim()));
```

| Keadaan | Sebelum | Sesudah |
| --- | --- | --- |
| `NOERROR` + IP normal | tidak diblokir | tidak diblokir |
| `NOERROR` + hanya CNAME (tanpa A/AAAA) | **diblokir** (salah) | tidak diblokir |
| `NOERROR` + `ancount = 0` | **diblokir** (salah) | tidak diblokir |
| `NOERROR` + `0.0.0.0` | diblokir | diblokir |
| `NXDOMAIN` / `SERVFAIL` | diblokir | diblokir |
| Campuran IP asli + `0.0.0.0` | tidak diblokir | tidak diblokir |

**Verifikasi.** `npm test` **721 tes lulus** (2 tes baru, 1 tes lama diperbarui). Tes menyusun
paket DNS tiruan berisi **CNAME saja** dan menjalankannya lewat filter lengkap
(`createDnsFilter`), jadi yang diuji adalah rantai nyata, bukan hanya fungsi pembandingnya.
Tes lama yang berbunyi `isBlockedResult(0, 0, []) === true` dengan komentar *"tanpa Answer =
diblokir daftar"* ternyata **mengunci bug** dan sudah diperbaiki. Mutasi: logika lama
dikembalikan → 2 tes gagal; hanya array kosong yang diperbaiki (ancount 0 masih blokir) →
2 tes gagal.

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh tujuh: panel "Langsung dari situs" diukur dari kartu yang tampil)

Panel **"Langsung dari AnimeKu & Oploverz"** di halaman hasil pencarian memutuskan
tampil/sembunyi dari panjang **mentah**:

```js
siteWrap.hidden = items.length === 0 && !problem;
…
renderCards(siteGrid, items, { variant: 'source', … });
```

Grid itu dirender dengan `variant: 'source'`, dan `renderCards()` membuang kartu tanpa poster
lewat `visibleCards()` (aturan *"jika tidak bisa diperbaiki maka remove saja"*, putaran 32).
Bila situs mengembalikan judul tetapi **semuanya** tanpa poster — keadaan yang memang terjadi
(`Dbs`, `Gu An`) — panel tetap TAMPIL berisi judul bagian, catatan per situs, dan **grid kosong
tanpa satu pun penjelasan**. Pengguna tidak bisa membedakan "pencarian gagal", "sedang
berjalan", dan "memang tidak ada hasil".

Putaran 44 sudah menambahkan pesan untuk keadaan ini di grid **utama**, dan putaran 45/48
membedakan "situs kosong" dari "judulnya ada tetapi belum ada poster" di beranda. Tempat ini
terlewat — pola yang sama, di layar yang sama, dua panel berdampingan.

**Perbaikan.** Aturannya dipindah ke modul murni `js/ui/site-panel-state.js` (pola
`subindo-state.js`) supaya bisa diuji tanpa DOM:

```js
export function sitePanelState({ items = [], problem = null, show }) {
    const aman = show(items);                       // produksi: visibleCards(list, 'source')
    const posterless = items.length > 0 && aman.length === 0 && !problem;
    const hidden = aman.length === 0 && !problem;
    …
    return { hidden, items: aman, note, posterless };
}
```

`js/search.js` merender `panel.items` (daftar yang sudah disaring) dan memakai `panel.hidden`,
sehingga ukuran, catatan, dan grid berasal dari daftar yang sama.

| Keadaan | Sebelum | Sesudah |
| --- | --- | --- |
| Judul ada, semua tanpa poster | panel tampil kosong tanpa pesan | panel hilang, sebabnya ditulis |
| Sebagian ada poster | tampil (benar) | tampil (benar) |
| Situs benar-benar kosong | panel hilang | panel hilang (sama) |
| Permintaan gagal | panel tampil + alasan | panel tampil + alasan (sama) |
| Gagal **dan** judul tanpa poster | — | alasan galat yang menang, bukan "tanpa poster" |

**Verifikasi.** `npm test` **720 tes lulus** (2 tes baru, 1 tes lama diperbarui). Tes memakai
bentuk data nyata dan penyaring yang sama dengan produksi (`visibleCards(list, 'source')`).
Mutasi: `sitePanelState` kembali mengukur `items` mentah → gagal; syarat `!problem` dicabut →
gagal; `search.js` merender `items` mentah → dua tes gagal.

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh enam: sinkronisasi bookmark memakai aturan anime yang sama)

Sinkronisasi akun (`services/account-sync.js`) punya aturan pencocokan sendiri saat menarik
bookmark dari server:

```js
const keyOf = (item) => {
    const id = item.ids?.anilist || item.ids?.mal || item.ids?.kitsu || item.id;
    return id ? `id:${id}` : (item.title ? `t:${String(item.title).toLowerCase()}|${item.episode ?? ''}` : null);
};
```

Aturan itu mengambil **satu** id saja, padahal seluruh aplikasi memakai `isSameAnime()`
(`js/api/normalize.js`) yang membandingkan **per jenis**: AniList dengan AniList, MAL dengan
MAL. Dua akibat nyata:

**1. Satu anime tersimpan dua kali.** Satu perangkat menyimpan dari AniList
(`Bocchi the Rock!`, `anilist:130003`); perangkat lain menyimpannya dari MAL (`mal:47917`).
Kuncinya `id:130003` vs `id:47917` → berbeda, jadi keduanya masuk daftar. Halaman Bookmark
menampilkan judul yang sama dua kali, dan tombol hapus tidak bisa menghapus keduanya
sekaligus (tombol itu memakai `isSameAnime`, yang menganggap keduanya satu anime).

**2. Bookmark yang lebih baru dari server tidak pernah tersimpan.**

```js
if (next.length !== (record.bookmarks || []).length) {   // ← hanya saat JUMLAH berubah
    record.bookmarks = next;
    updated += 1;
}
```

Bookmark yang sama tetapi diperbarui di server (judul/poster diperbaiki, `addedAt` baru)
menghasilkan jumlah entri yang sama → dianggap "tidak ada perubahan". `push()` yang berjalan
sesudah `pull()` lalu mengirim balik data lokal yang **lama**, menimpa perbaikan itu.

**Perbaikan.** `js/services/bookmark-merge.js` (baru, murni tanpa DOM) memakai `isSameAnime()`
dan menghitung perubahan dari **isi**, bukan panjang daftar:

```js
export function mergeBookmarks(local, remote, { max = 300, same = isSameAnime } = {}) { … }
// → { list, changed, added, replaced }
```

`account-sync.js` sekarang hanya menulis bila `merged.changed`. Perbandingan isi
(`differentContent`) membuat penggabungan daftar dengan dirinya sendiri tetap `changed:false`,
sehingga membuka halaman tidak menulis ulang record tanpa sebab.

| Keadaan | Sebelum | Sesudah |
| --- | --- | --- |
| Anime sama, ID AniList di satu perangkat & MAL di perangkat lain | 2 entri (judul ganda) | 1 entri |
| Bookmark sama, isi lebih baru di server | dibuang, lalu ditimpa `push()` | entri terbaru menang |
| Tidak ada perubahan | record tetap ditulis saat panjang sama | tidak ditulis (`changed:false`) |
| ID benar-benar berbeda | 2 entri | 2 entri (tidak berubah) |

**Verifikasi.** `npm test` **718 tes lulus** (3 tes baru). Tes memakai bentuk data nyata
(`anilist:130003` vs `mal:47917`) dan memeriksa `changed` untuk perubahan yang tidak mengubah
jumlah. Mutasi: `keyOf` lama dikembalikan → tes 12 gagal; `changed` kembali dihitung dari
panjang → tes 12 & 13 gagal; `account-sync` berhenti memakai merge → tes 14 gagal.

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh lima: "matikan blokir" hanya untuk server yang dipilih)

Tombol **"Matikan blokir"** di bawah pemutar menyimpan pilihan pengguna per server. Kuncinya
dulu diambil langsung dari `server.id`:

```js
writeAdBlockOff(server.id, off);                                    // tulis
if (Object.prototype.hasOwnProperty.call(saved, server.id)) …       // baca
```

Masalahnya, **hanya server statis** dari `config.js` yang punya `id`. Server hasil scraping
situs — Oploverz, AnimeKu, AnimeIndo, Samehadaku, dan seterusnya — dibuat di
`server/sources/*.js` tanpa field itu:

```js
servers.push({ name: clip(name, 40) || `Server ${servers.length + 1}`, url });
```

Jadi `server.id` bernilai `undefined` untuk **semua** server backend. Satu kunci `"undefined"`
di `localStorage` dipakai bersama: pengguna menekan "Matikan blokir" di satu mirror Oploverz,
lalu lapisan anti-iklan Kazanime ikut mati di setiap server backend lain — termasuk situs yang
berbeda — tanpa pernah diminta, dan tanpa cara melihatnya dari UI (label tombol hanya
menyebut server yang sedang aktif).

**Perbaikan.** Kunci dihitung dari identitas yang selalu ada, di modul murni baru
`js/ui/adblock-key.js`:

```js
export function adBlockKeyOf(server) {
    if (!server) return '';
    const id = String(server.id || '').trim();
    if (id) return `id:${id}`;                        // server statis: kunci lama dipertahankan
    const parts = [server.source, server.url, server.name]
        .map((value) => String(value || '').trim())
        .filter(Boolean);
    return parts.length ? `srv:${parts.join('|')}` : '';
}
```

`source` + `url` + `name` menunjuk satu server tertentu dan stabil antar-halaman, karena
`js/api/streams.js` sudah menyaring URL duplikat lewat `seenUrl`. Server statis tetap memakai
`id:` sehingga pilihan yang sudah tersimpan tidak hilang. `withAdBlockChoice()` juga membuang
kunci warisan `undefined`/kosong, jadi pilihan lama dari versi sebelumnya tidak diwarisi
diam-diam oleh server mana pun.

| Keadaan | Sebelum | Sesudah |
| --- | --- | --- |
| Matikan di 1 server Oploverz | semua server backend ikut mati | hanya server itu yang mati |
| Situs lain (AnimeKu, AnimeIndo) | ikut mati tanpa diminta | tetap terlindungi |
| Server statis ber-`id` | tersimpan di `id` | tetap sama (pilihan lama tidak hilang) |
| Server tanpa identitas | menulis kunci `undefined` | tidak menulis apa pun |

**Verifikasi.** `npm test` **715 tes lulus** (3 tes baru, 3 tes lama diperbarui). Tes mengimpor
`js/ui/adblock-key.js` dan memakai bentuk server yang sebenarnya (tanpa `id`), lalu memastikan
empat server berbeda menghasilkan empat kunci berbeda dan pilihan di satu server tidak
menyentuh yang lain. Mutasi: kunci dikembalikan ke `server.id` mentah → *"server backend tanpa
`id` memakai kunci sendiri"* gagal; penghapusan kunci warisan dicabut → tes warisan gagal;
tombol kembali menulis `server.id` → dua tes gagal.

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh empat: percobaan ulang otomatis menghormati batasnya)

Panel beranda punya percobaan ulang otomatis bertahap (15 dtk → 45 dtk → 2 mnt, lalu tick
5 menit). Dua kesalahan logika membuatnya bekerja **kebalikannya**.

**1. `every()` untuk keadaan "sebagian gagal".** Komentarnya menyatakan maksudnya dengan jelas:

```js
// Sebagian situs gagal (bukan gagal total): beri kesempatan muat ulang otomatis.
if (sections.every((source) => source.error || source.stale)) scheduleAutoRefresh();
```

`every()` = **semua** gagal, bukan sebagian. Akibatnya bila satu panel gagal (mis. Oploverz
timeout, AnimeKu sukses) tidak ada percobaan ulang sama sekali — dan karena `subIndoLastOkAt`
sudah diperbarui, `sectionNeedsRefresh()` juga diam sampai 15 menit. Panel yang gagal tertinggal
kosong lengkap dengan tombol "Coba lagi".

**2. Reset streak tanpa syarat.** `autoRetryStreak = 0` dijalankan tepat sebelum penjadwalan,
sehingga hitungan tiga percobaan tidak pernah bertambah. Kegagalan **total** justru memicu
percobaan ulang tiap 15 detik **selamanya** — beban ke situs sumber, dan bertentangan dengan
komentar `AUTO_RETRY_PLAN_MS` sendiri (*"berhenti setelah tiga kali"*).

**Perbaikan.** Pada kedua jalur (Sub Indo & Donghua):

```js
const healthy = sections.every((source) => !source.error && !source.stale);
if (healthy) autoRetryStreak = 0;
else scheduleAutoRefresh();
```

| Keadaan | Sebelum | Sesudah |
| --- | --- | --- |
| 1 dari 2 panel gagal | tidak ada percobaan ulang | jadwal 15 dtk → 45 dtk → 2 mnt |
| Semua gagal, terus-menerus | ulang tiap 15 dtk selamanya | berhenti setelah 3 kali (tick 5 mnt) |
| Semua sehat | streak direset | streak direset |

**Verifikasi.** `npm test` **712 tes lulus** (2 tes baru). Tes pertama mensimulasikan logika
penjadwalan dengan angka nyata (bukan mencocokkan pola kode); tes kedua memeriksa kedua jalur
sumber. Mutasi mengembalikan kedua pola lama → kedua tes gagal.

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh tiga: badge "Sub Indo" hanya untuk sumber berbahasa Indonesia)

Badge bahasa di kartu data situs diberikan seragam:

```js
if (variant === 'source') quality = 'Sub Indo';
```

Panel **"Donghua di HiAnime"** juga memakai varian itu, padahal hint bagian tersebut sendiri
menyatakan *"Subtitle HiAnime berbahasa Inggris"*. Jadi satu layar memuat dua klaim yang
bertentangan, dan kartunya yang menang — karena badge itulah yang dibaca pengguna saat memilih.

**Perbaikan.** Label ditentukan per sumber (`sourceQualityLabel`):

| Sumber | Badge |
| --- | --- |
| AnimeKu, Oploverz, AnimeXin, Otakudesu, Samehadaku, AnimeIndo, Sakunime | "Sub Indo" |
| **HiAnime** | **tanpa badge** (subtitlenya bahasa Inggris) |
| AnimeOnsen, Anime X Nonton, sumber tak dikenal | tanpa badge (tidak diklaim) |

Sumber yang tidak punya bukti bahasa tidak lagi mendapat label. Ini sejalan dengan aturan bukti
per episode di `server/lib/subtitle-evidence.js`, yang sejak awal melarang menyimpulkan bahasa
dari nama situs.

**Verifikasi.** `npm test` **710 tes lulus** (2 tes baru). Mutasi mengembalikan label seragam →
**3 tes gagal** (termasuk tes katalog lama yang menjaga aturan "Sub Indo eksklusif").

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh dua: kartu tidak lagi mengarang kualitas)

Setiap kartu anime menampilkan badge kualitas. Untuk judul yang tidak punya data kualitas, badge
itu berbunyi **"1080p"** — hasil dari nilai cadangan:

```js
let quality = anime.quality || '1080p';
```

`quality` hanya diisi oleh data contoh (`js/data/fallback.js`). AniList & Kitsu tidak pernah
mengirimnya (`normalize.js` → `quality: p.quality || null`), jadi **setiap kartu beranda,
pencarian, dan bookmark** mengklaim "1080p" tanpa bukti apa pun — termasuk untuk judul yang
hanya tersedia 480p atau 720p di situs sumbernya.

**Perbaikan.** Badge hanya dirender bila ada datanya. Varian yang memang punya label sendiri
tidak berubah:

| Varian | Badge |
| --- | --- |
| `default`, `bookmark` | **tidak ada** bila `quality` kosong (dulu: "1080p") |
| `source` | "Sub Indo" |
| `catalog` | "Ep N" / "Katalog" / "Segera" |
| `search` | format ("TV", "Movie", …) |
| Ada `quality` asli | ditampilkan apa adanya ("720p") |

**Verifikasi.** `npm test` **708 tes lulus** (2 tes baru). Mutasi mengembalikan `'1080p'` →
kedua tes gagal.

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh satu: dua angka mentah terakhir di catatan UI)

Dua catatan teks masih menjumlah daftar mentah, padahal gridnya menyaring kartu tanpa poster.
Keduanya **celah dari perbaikan sebelumnya** — bukan bug baru.

**1. Catatan katalog mode cari** (`js/katalog.js`). Putaran 47 memperbaiki cabang browse
(`total`), tetapi cabang `state.query` terlewat:

```
catatan : "5 hasil untuk “swallowed” di AnimeKu"
grid    : 1 kartu
```

Sekarang memakai `visibleCount(runtime.items, 'catalog')` — varian yang sama dengan render.

**2. Catatan panel "Langsung dari AnimeKu & Oploverz"** (`js/search.js`). Hitungan tab
(putaran 39/41/43) dan ringkasan tab situs (putaran 45) sudah benar; hanya panel ini terlewat:

| | Catatan | Kartu |
| --- | --- | --- |
| Sebelum | `AnimeKu (3) + Oploverz (1)` = 4 | 2 |
| Sesudah | `AnimeKu (1) + Oploverz (1)` = 2 | 2 |

**Verifikasi.** `npm test` **706 tes lulus** (2 tes baru). Mutasi mengembalikan kedua pola lama →
kedua tes gagal.

### Perubahan perilaku (10 Des 2026 — putaran kelima puluh: flag `partial` sampai ke route lewat jalur browse)

Putaran 46 memperbaiki **kapan** `partial` dipasang. Putaran 50 menemukan bahwa flag itu **tidak
pernah sampai** ke route pada tiga jalur `browse`:

```js
const safe = await withSafeImages(raw);
const items = [...safe];            // partial tidak ikut tersalin
return { data: { items }, ... };    // tanpa `partial`
```

`withSafeImages` memasang flag dengan `Object.defineProperty` (non-enumerable), sedangkan array
spread menyalin lewat **iterator** — hanya indeks, tanpa properti apa pun. Flag-nya hilang, route
membaca `Boolean(undefined) = false`, dan respons yang posternya baru terisi sebagian dibekukan
`s-maxage=600` alih-alih 60 detik. Itu **regresi persis putaran 37**.

| Jalur | Bagian UI yang terkena |
| --- | --- |
| `browse?q=` | pencarian di dalam satu situs |
| `browse?filter=donghua` | tab Donghua → "Donghua di AnimeXin" |
| `browse` (berpaginasi) | halaman katalog situs |

Jalur ini nyata dipakai: animexin adalah **satu-satunya** sumber `imagePolicy: 'blocked'`, dan
bagian "Donghua di AnimeXin" di `js/katalog.js` memanggilnya langsung.

**Perbaikan.** Ketiga jalur membaca flag dari array **asli**:
`partial: Boolean(safe.partial)`.

Membuat `partial` enumerable **tidak** menyelesaikannya — spread tetap membuangnya (diuji).

**Verifikasi.** `npm test` **704 tes lulus** (1 tes baru, 4 bagian). Tes menguji mekanisme spread,
efeknya pada `Cache-Control` (`600` vs `60`), perilaku ujung-ke-ujung lewat `registry.browse()`
dengan adapter `blocked` + anggaran habis, dan kode sumber ketiga jalur. Mutasi membuang ketiganya →
gagal.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh sembilan: cache Donghua menyimpan kartu, bukan slot kosong)

Akar yang sama seperti putaran 47–48, tetapi di panel **Donghua** dan di tiga jalur sekaligus.

`DONGHUA_SITE_LIMIT = 12`, dan `renderCards(..., 'source')` membuang kartu tanpa poster. Ketiga
jalur di `js/home.js` memotong daftar **mentah**:

| Jalur | Kode lama |
| --- | --- |
| `fetchDonghuaPanel` | `res.items.slice(0, DONGHUA_SITE_LIMIT)` |
| `readDonghuaCache` | `panel.items.slice(0, DONGHUA_SITE_LIMIT)` |
| `writeDonghuaCache` | `panel.items.slice(0, DONGHUA_SITE_LIMIT)` |

Karena yang di-cache adalah 12 **judul** pertama — termasuk yang tanpa poster — kartu yang berposter
di urutan belakang tidak pernah tersimpan. 20 judul dengan 10 tanpa poster di awal:

| Keadaan | Kartu tampil |
| --- | --- |
| Render langsung | 10 |
| Setelah reload (cache lama) | **2** |

Delapan kartu lenyap setelah reload tanpa penjelasan apa pun, lalu muncul lagi bila cache
kedaluwarsa — persis gejala "poster berubah-ubah" yang sudah beberapa kali dilaporkan.

**Perbaikan.** Ketiga jalur menyaring dulu (`visibleCards(items, 'source')`), baru memotong 12.
Cache kini berisi kartu yang benar-benar tampil, jadi jumlahnya sama sebelum dan sesudah reload.

**Verifikasi.** `npm test` **703 tes lulus** (2 tes baru). Mutasi mengembalikan ketiga pola lama →
gagal: *"potong daftar mentah ke cache = bug lama"*.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh delapan: panel Sub Indo tidak lagi kosong tanpa penjelasan)

`renderSubIndoSources()` memotong daftar **mentah** lebih dulu, lalu `renderCards(..., 'source')`
membuang kartu tanpa poster:

```js
const items = expanded ? all : all.slice(0, SUB_INDO_HOME_LIMIT);   // previewLimit = 6
```

Judul tanpa poster **memakan jatah pratinjau**. Kasus terburuk — 12 judul, 6 pertama tanpa poster:

| Yang dilihat pengguna | Nilai |
| --- | --- |
| Header panel + ringkasan atas | **6 judul** |
| `all.slice(0, 6).length` | 6 → masuk cabang `renderCards`, bukan pesan kosong |
| Kartu yang benar-benar dirender | **0** |
| `canExpand = 6 > 6` | `false` → tidak ada tombol membuka sisa |

Panel tampil **kosong tanpa satu pun pesan**, sementara header menjanjikan 6 judul; enam judul
berposter yang ada di data tidak bisa dijangkau sama sekali. Varian lebih ringan: 14 judul dengan
5 tanpa poster di awal hanya menghasilkan 1 kartu (5 slot terbuang).

**Perbaikan.** Saring dulu (`visibleCards(all, 'source')`), baru potong — saringan yang sama dengan
yang dipakai angka `shown` di header dan ringkasan. Isi grid kini selalu memenuhi angka yang
dijanjikan, dan panel yang seluruh judulnya tanpa poster tetap mendapat diagnosis `renderSubIndoEmpty`.

Komentar putaran 45 yang menyebut pemotongan daftar mentah sebagai perilaku sengaja ikut dikoreksi.

**Verifikasi.** `npm test` **701 tes lulus** (2 tes baru). Mutasi mengembalikan `all.slice(...)` →
gagal: *"potong daftar mentah = bug lama"*.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh tujuh: katalog memakai kartu yang benar-benar tampil)

Dua angka di halaman **Jelajah** masih dihitung dari daftar mentah, padahal grid merender lewat
`visibleCards()` yang membuang kartu tanpa poster (putaran 32). Akibatnya angka dan isi berbeda.

**1. Catatan halaman.** `updateNote()` menjumlah `item.items.length` mentah:

```
catatan  : "3/3 bagian · 6 judul dimuat"
bagian   : "2 judul" + "1 judul" + "0 judul" = 3
```

Tiga judul yang tidak pernah dirender ikut dihitung, dan catatan itu bertentangan dengan angka
tiap bagian **di halaman yang sama**. Sekarang memakai `visibleCount(item.items, 'catalog')` —
varian yang sama dengan render.

**2. Jatah pratinjau.** `paintSection()` memotong daftar mentah lebih dulu:

```js
const visible = expanded ? runtime.items : runtime.items.slice(0, PREVIEW);
```

Judul tanpa poster **memakan jatah** `PREVIEW` (6). Dari 10 judul dengan 3 tanpa poster di urutan
awal, hanya 3 kartu yang tampil; `hasMore` melihat 10 > 6 sehingga tombol Expand muncul, tetapi
setelah dibuka pun sisa judul berposter tidak terjangkau karena penyaringan terjadi belakangan.
Sekarang saring dulu (`visibleCards`), baru potong.

| Keadaan (10 judul, 3 tanpa poster di awal) | Lama | Sekarang |
| --- | --- | --- |
| Kartu di pratinjau | 3 | 6 |
| Catatan halaman | 10 judul | 7 judul |

**Verifikasi.** `npm test` **699 tes lulus** (2 tes baru). Mutasi mengembalikan kedua pola lama →
kedua tes gagal: *"catatan halaman harus memakai visibleCount(varian catalog)"* dan
*"potong daftar mentah = bug lama"*.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh enam: flag `partial` tidak lagi menyala palsu)

`withSafeImages()` menandai hasilnya `partial` bila poster belum lengkap. Tanda itu dipakai route
untuk mempersingkat cache CDN menjadi **60 detik** — jadi kalau salah, CDN tidak pernah "tenang".

Pembandingnya salah:

```js
if (results.size < pending.length) partial = true;
```

- `pending` = **semua** judul yang belum ada di cache (bisa 16),
- `results` = hanya judul yang **dijadwalkan** di tahap terakhir (`stillMissing`, sisa setelah
  tahap 1 & 2 — biasanya 2–5).

Fungsi ini sudah `return` lebih awal bila `stillMissing` kosong, jadi baris itu hanya dieksekusi
saat **masih ada sisa**. Artinya `results.size < pending.length` hampir **selalu** benar: `partial`
menyala bahkan ketika semua sisa berhasil dicarikan poster.

**Perbaikan.** Dibandingkan dengan pekerjaan yang benar-benar dijadwalkan:
`results.size < stillMissing.length`.

| Keadaan | Lama | Sekarang |
| --- | --- | --- |
| Semua judul sudah berposter di cache | `partial` (palsu) | — (return lebih awal) |
| 5 sisa, kelimanya berhasil | `partial` **palsu** | tidak `partial` |
| 5 sisa, 2 tertinggal karena anggaran | `partial` | `partial` |

**Verifikasi.** `npm test` **697 tes lulus** (1 tes baru, 5 keadaan angka). Mutasi mengembalikan
`pending.length` → gagal: *"partial harus dibandingkan dengan pekerjaan yang dijadwalkan"*.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh lima: panel Sub Indo = kartu tampil)

Pola yang sama untuk terakhir kalinya di beranda. Panel Sub Indo dirender dengan
`variant: 'source'` (kartu tanpa poster dibuang), tetapi **lima** angka/percabangan memakai
`all.length` mentah:

| Tempat | Dulu | Sekarang |
| --- | --- | --- |
| Ringkasan "{n} situs · {n} judul" | `items.length` | jumlah kartu tampil |
| Label panel "{n} judul" | `sourceStatusLabel(source, all.length)` | `sourceStatusLabel(source, shown)` |
| Syarat tombol "Tampilkan lebih banyak" | `all.length > limit` | `shown > limit` |
| Angka di tombol itu | `(${all.length})` | `(${shown})` |
| Penanda `is-empty` | `all.length ? '' : ' is-empty'` | `shown ? '' : ' is-empty'` |

**Kasus terburuknya bukan angka, melainkan diagnosis.** Panel yang datanya ADA tetapi seluruh
judulnya tanpa poster jatuh ke `renderSubIndoEmpty()` dan diberi kalimat *"Situs tidak mengirim
judul untuk panel ini"* — pengguna mengira situsnya kosong padahal judulnya ada, hanya posternya
belum ketemu. Sekarang dua keadaan itu dibedakan:

| Keadaan | Pesan |
| --- | --- |
| Situs benar-benar tidak mengirim judul | *"Situs tidak mengirim judul untuk panel ini…"* |
| Judul ada, semua tanpa poster | *"Judulnya ada di situs, tetapi belum ada yang punya poster…"* |
| Ada galat / data stale | pesan galat & cache tetap menang atas keduanya |

**Bug sampingan yang ikut ditemukan.** `home.js` punya deklarasi **lokal** `visibleCount(items)`
yang menutupi versi `card.js`. Fungsi lokal itu mengabaikan argumen kedua, jadi pemanggilan
`visibleCount(list, 'source')` tetap "berhasil" tetapi memakai implementasi lain. Deklarasi
ganda itu dihapus; sekarang hanya ada satu implementasi, dengan `variant` eksplisit.

**Verifikasi.** `npm test` **696 tes lulus** (2 tes baru). Tiga mutasi diuji dan semuanya gagal:
label panel kembali ke `all.length`, total kembali ke panjang mentah, dan kalimat diagnosis
kembali generik.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh empat: grid kosong selalu punya penjelasan)

Sisa dari pola yang sama, di dua halaman sekaligus. Pemicu empty-state memakai daftar **mentah**
sedangkan render membuang kartu tanpa poster:

```js
// js/search.js — tab situs
if (!list.length) renderSearchEmpty();          // list berisi judul, poster belum tentu ada
renderCards(grid, list, { variant: 'source' }); // membuang kartu tanpa poster
```

```js
// js/katalog.js — tiga tempat
countEl.textContent = `${runtime.items.length} judul`;      // "3 judul"
`Tampilkan lebih banyak (${runtime.items.length})`;         // "3"
if (!runtime.items.length) gridMessage(...);                // pemicu kosong
renderCards(grid, visible, { variant: 'catalog' });         // 2 kartu
```

Akibatnya, bila **semua** hasil sebuah tab/bagian tanpa poster: grid kosong **tanpa pesan apa
pun** — pengguna tidak bisa membedakan "sedang memuat", "gagal", dan "tidak ada hasil". Di
katalog, angka juga menunjuk ke kartu yang tidak ada.

**Perbaikan.** Pemicu kosong dan angka memakai jumlah kartu yang benar-benar tampil
(`visibleCards()`), sama seperti hitungan tab di putaran 41/43. Tab situs juga membedakan dua
sebab yang berbeda:

| Keadaan | Pesan |
| --- | --- |
| Situs tidak punya judulnya | *"Tidak ada hasil di {situs}"* |
| Judul ada, semuanya tanpa poster | *"Hasil di {situs} belum berposter"* |
| Satu saja berposter | grid dirender normal |

**Verifikasi.** `npm test` **694 tes lulus** (3 tes baru). Mutasi mengembalikan pemicu/angka lama
→ gagal. Tes katalog versi pertama saya **lolos mutasi** karena regex-nya hanya cocok bila
ekspresinya berada dalam satu baris; setelah diperbaiki (menguji keberadaan `visibleCount` dan
menolak `runtime.items.length` untuk angka), mutasi tertangkap.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh tiga: tab "Semua" = isi grid tab itu)

Perbaikan putaran 41 (angka tab = kartu yang tampil) membawa satu regresi buatan sendiri. Saat
menyeragamkan semua hitungan ke `visibleCount()`, tab "Semua" ikut ditambahi hasil situs:

```js
if (key === 'all') value = state.merged.length + visibleCount(state.siteItems, 'source');
```

Padahal tab "Semua" **hanya** merender `state.merged`:

```js
return state.source === 'all' ? state.merged : state.bySource[state.source] || [];
```

Hasil situs punya tab sendiri (`AnimeKu`, `Oploverz`) dan tidak pernah muncul di grid "Semua".
Akibatnya tab menjanjikan **5** judul sementara gridnya berisi **3**.

**Perbaikan.** Tab "Semua" kembali memakai panjang daftar yang benar-benar dirender di tab itu.
Tab situs tetap memakai `visibleCount()` (jumlah kartu tampil), jadi keduanya konsisten dengan
gridnya masing-masing.

| Tab | Angka | Isi grid |
| --- | --- | --- |
| Semua | `state.merged.length` (3) | 3 kartu |
| AnimeKu | `visibleCount(...)` (2 dari 3) | 2 kartu (1 tanpa poster dibuang) |

**Verifikasi.** `npm test` **691 tes lulus** (2 tes baru). Mutasi mengembalikan rumus gabungan →
gagal: *"tab \"Semua\" tidak boleh menjumlahkan siteItems yang tidak dirender di sana"*.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh satu: angka tab = kartu yang tampil)

Halaman pencarian menampilkan jumlah judul di tiap tab, tetapi angkanya dihitung dari daftar
**mentah**:

```js
// hitungan tab
value = state.siteItems.filter(...).length;
// grid di bawahnya
renderCards(grid, list, { variant: 'source' });   // → visibleCards() membuang kartu tanpa poster
```

Karena tab situs merender dengan `variant: 'source'`, kartu tanpa poster **dibuang** dari grid
tetapi **tetap dihitung** di tab. Tab menulis "AnimeKu (5)" padahal hanya 4 kartu yang tampil.

Selisih ini bukan teori: `/api/anime/browse?source=animeku` mengirim judul `Dbs` dengan
`image: null` — satu judul tanpa poster yang tetap ikut dihitung.

**Perbaikan.** `visibleCount(list, variant)` ditambahkan di `js/ui/card.js` sebagai satu sumber
kebenaran, dan dipakai untuk hitungan `Semua`, tiap tab situs, ringkasan per situs, serta subtitle.
Angka dan isi grid kini berasal dari fungsi yang sama, jadi tidak bisa berbeda lagi.

| Tempat | Sebelum | Sesudah |
| --- | --- | --- |
| Tab situs | `filter(...).length` (3) | `visibleCount(...)` (2) |
| Ringkasan "· AnimeKu (n)" | mentah | jumlah tampil |
| Subtitle "{site} — n judul" | mentah | jumlah tampil |

**Verifikasi.** `npm test` **687 tes lulus** (2 tes baru). Tes memakai data bentuk nyata
(3 judul, 1 dengan `image: null`): tab harus menulis **2**, bukan 3. Mutasi mengembalikan panjang
mentah → gagal: *"panjang mentah untuk tab situs sudah tidak boleh dipakai"*.

### Perubahan perilaku (10 Des 2026 — putaran keempat puluh: placeholder tema bukan poster)

Sumber situs tidak selalu punya poster. AnimeKu lalu mengirim URL gambar "kosong" milik temanya
sendiri — terlihat langsung di produksi (`/api/anime/search?q=swallowed&sources=animeku`):

```
"title": "Dbs"
"image": "https://ww2.animeku.lol/wp-content/themes/animekulol/assets/kosong.png"
```

URL itu **truthy**, jadi `visibleCards()` menganggap kartunya berposter. Dua akibatnya:

1. Kartu tampil sebagai **kotak kosong** — persis yang ingin dicegah aturan *"remove saja"*.
2. Enrichment **tidak pernah mencari poster pengganti**, karena `image` sudah dianggap terisi.
   Poster yang sebenarnya tersedia di TVmaze tidak pernah dicari.

**Perbaikan.** `server/lib/placeholder-image.js` menormalkan URL seperti itu menjadi `null` di
sisi server, dipakai `imageSrc()` di AnimeKu & Oploverz. Karena datanya sudah bersih di hulu,
seluruh jalur hilir (filter kartu, enrichment, hitungan tab) otomatis benar — tidak perlu
menambal tiap tempat.

| Pola | Dibuang |
| --- | --- |
| `…/assets/kosong.png` (folder tema) | ya |
| `no-image.png`, `noimage.jpg`, `blank.gif` | ya |
| `placeholder.png` | ya |
| `the-placeholder-hero.jpg` (poster asli) | **tidak** |

Pola sengaja sempit: versi pertama saya membuang setiap nama berkas yang memuat kata
`placeholder`, dan tes menangkapnya sendiri (`the-placeholder-hero.jpg` ikut hilang). Pola yang
terlalu lebar akan mengosongkan katalog, jadi yang dibuang hanya `placeholder.<ekstensi>`.

**Verifikasi.** `npm test` **685 tes lulus** (2 tes baru). Delapan URL poster nyata dari produksi
(TVmaze, AniList, MangaBaka, Kitsu, Bangumi, AniPop, Oploverz, Anime-Planet) diperiksa:
**0 terbuang**. Mutasi mengembalikan `imageSrc` lama → gagal:
*"animeku: imageSrc harus membuang placeholder"*.

**Hasil di produksi setelah deploy** (`2026-12-10T03:47Z`): judul `Dbs` yang sebelumnya membawa
`…/assets/kosong.png` kini dikirim dengan `"image": null`. Kartunya tidak lagi tampil sebagai kotak
kosong, dan pencarian poster penggantinya akhirnya bisa berjalan. Judul lain di respons yang sama
tidak berubah satu pun (`static.anipop.xyz`, `oploverz.ch/wp-content/uploads/`, dsb. tetap utuh) —
bukti bahwa pola tidak terlalu lebar. Kebetulan respons itu juga memuat
`oploverz.ch/wp-content/uploads/2024/07/…jpg` yang **tidak** dibuang meski berada di jalur
`wp-content`: hanya `/themes/<tema>/assets/` yang dianggap aset tema.

### Perubahan perilaku (9 Des 2026 — putaran ketiga puluh tujuh: respons "tipis" tidak dibekukan CDN)

Setelah poster terisi 16/16, sisa masalahnya ada di **cache**, bukan di pencarian. Respons **dingin**
(cache kedaluwarsa / deploy baru) hanya sempat mengisi sebagian judul — terukur 7–8 dari 16 karena
`METADATA_ENRICH_BUDGET_MS` 4,5 dtk. Respons itu sudah punya gambar, jadi lolos syarat
`noImagesYet` dan **langsung di-cache CDN `s-maxage=600`**: grid bolong separuh disajikan ulang
selama 10 menit.

Itu gejala yang sama dengan keluhan awal (*"thumbnail hanya sebagian yang muncul"*), hanya saja
penyebabnya sekarang cache CDN.

**Perbaikan.** Respons `partial` yang baru terisi **kurang dari separuh** ikut dipersingkat
(`s-maxage ≤ 60`). Setelah separuh terisi, cache normal dipakai lagi supaya CDN tidak terus-menerus
membuang cache untuk judul yang memang tidak punya padanan di katalog mana pun.

| Gambar terisi | `s-maxage` |
| --- | --- |
| 0/3 (belum ada) | ≤ 60 |
| 1/3 (tipis) | ≤ 60 |
| 2/3, 3/3 | 600 (normal) |

**Verifikasi.** `npm test` **681 tes lulus** pada saat putaran 37 (jalankan `npm test` untuk angka terkini). `setCacheHeaders` kini diekspor sebagai
`cacheHeadersFor` supaya perilakunya diuji dengan ANGKA (bukan pola regex), untuk empat keadaan
0/1/2/3 gambar. Mutasi kembali ke syarat lama → tes gagal dengan pesan
*"1/3 gambar (tipis) harus CDN pendek (dapat s-maxage=600)"*.

**Hasil di produksi setelah deploy** (`2026-12-09T12:18Z`, ±45 dtk setelah permintaan pertama):
**14/16 berposter** dengan **5 dari TVmaze**, dan sisa 2 (`Spirit Cage: No Regrets`,
`Gu An [One Slash to the Heavens]`) hilang dari grid lewat `visibleCards()`. Angka ini dicapai
cepat karena respons tipis tidak lagi dibekukan 10 menit — sebelumnya grid bolong bertahan
selama `s-maxage=600` sebelum sempat diperbaiki. Efek sampingnya, `Swallowed Star Season 5`
yang sebelumnya kosong kini terisi dari TVmaze (`286/715165.jpg`).

### Perubahan perilaku (9 Des 2026 — putaran ketiga puluh enam: kueri TVmaze tanpa penanda season)

Satu judul donghua masih kosong meski datanya **ada** di TVmaze: `[Martial Universe] Wu Dong Qian
Kun Season 7`. Ini bukan kegagalan pencocokan — `baseKeys` sudah memuat `wudongqiankun` — melainkan
**kueri yang dikirim**.

Katalog TVmaze tidak menamai seri per season (diverifikasi langsung ke API):

| Kueri | Hasil |
| --- | --- |
| `Wu Dong Qian Kun Season 7` | `[]` — kosong |
| `Wu Dong Qian Kun` | show **48793**, poster `488/1222032.jpg` |

Kode lama hanya mencoba **dua** kueri pertama, dan keduanya berbentuk panjang:
`[Martial Universe] Wu Dong Qian Kun Season 7` (tidak ada di TVmaze) lalu `Martial Universe`
(judul **lain** — live-action). Bentuk yang sebenarnya cocok tidak pernah terkirim.

**Perbaikan.** Bentuk **tanpa penanda season** (`stripSeason`) dikirim lebih dulu, baru bentuk
panjang; batas kueri dinaikkan 2 → 3. Pencocokan **tidak** dilonggarkan: nama show, AKA, atau judul
Mandarin tetap harus sama persis, jadi mencari dengan judul pendek tidak membuat poster judul lain
ikut terpakai (ada tes khusus untuk itu).

**Hasil terukur** dengan data TVmaze nyata: `[Martial Universe] Wu Dong Qian Kun Season 7` →
poster `488/1222032.jpg`; `Wu Dong Qian Kun Season 7` → idem. Mutasi (kembali ke kueri panjang,
batas 2) → **2/4 kosong**, persis gejala produksi.

**Verifikasi.** `npm test` **687 tes lulus** saat putaran itu (jalankan `npm test` untuk angka terkini; 2 tes baru: kueri tanpa-season terkirim, dan judul
mirip tidak memakai poster judul lain). Mutasi perilaku lama → 1 tes gagal.

### Perubahan perilaku (9 Des 2026 — putaran ketiga puluh tiga & empat: poster akhirnya benar-benar terisi)

Sesudah putaran 32, TVmaze sudah terpasang dan tesnya hijau — tetapi **di produksi posternya tetap
kosong**. Verifikasi produksi (`/api/anime/browse?source=animexin&filter=donghua`) menunjukkan
**12/16** berposter dan **0 URL** `static.tvmaze.com`. Empat bug berlapis menutupi satu sama lain;
masing-masing harus dibuka untuk menemukan yang berikutnya.

| # | Bug | Gejala | Perbaikan |
| --- | --- | --- | --- |
| 1 | URL **relatif** (`tvmaze.json('/search/shows')`) | `TypeError: Invalid URL`; permintaan tak pernah keluar, dan kegagalannya ditelan `quiet()` | URL absolut `${config.tvmaze.baseUrl}/...` |
| 2 | TVmaze dijalankan **sesudah** AniList | AniList dijeda 2,1 dtk/request melewati anggaran 4,5 dtk → TVmaze tak pernah tercapai | dijalankan bersamaan |
| 3 | `Promise.all` menunggu yang **paling lambat** | TVmaze selesai 0,3 dtk, tetapi hasilnya tidak pernah dicatat karena worker masih menunggu AniList | "yang cepat menang" |
| 4 | Rantai berjalan **per judul** | Beberapa judul menyandera semua worker; judul di antrean belakang tak pernah mulai | enrich **tiga tahap** |

**Arsitektur akhir (`withSafeImages`, satu anggaran `METADATA_ENRICH_BUDGET_MS`):**

1. **Tahap 1** — rantai murah (Kitsu → Bangumi → MangaBaka, **tanpa** AniList) untuk *semua* judul.
2. **Tahap 2** — khusus judul yang masih kosong: **TVmaze dan rantai penuh (termasuk AniList)
   dijalankan bersamaan**, lalu dipakai yang lebih dulu menemukan poster.
3. **Tahap 3** — sisa anggaran untuk judul yang belum selesai.

**Dua jebakan yang sempat terjadi dan penting untuk tidak diulang:**

- Menjalankan TVmaze untuk **semua** judul. Jeda 500 ms/request × 16 judul ≈ 8 dtk — melebihi
  anggaran dan justru mengosongkan judul yang tadinya terisi.
- Menjalankan AniList **sesudah** TVmaze. AniList hanya kebagian sisa ~0,7 dtk, padahal jedanya
  wajib 2,1 dtk, sehingga judul yang sebelumnya terisi lewat AniList (Swallowed Star S5, Gu An)
  menjadi kosong.

**Fungsi baru di `server/sources/metadata.js`:**

- `lookupImageFast(title)` — khusus TVmaze, **hanya menyimpan hit** ke cache. Miss sengaja *tidak*
  di-cache: TTL miss 6 jam akan memblokir tahap berikutnya dan menghilangkan poster berjam-jam.
- `lookupImage(title, ctx, { skipAnilist: true })` — rantai murah untuk tahap 1, dengan perilaku
  cache yang sama. Keduanya tetap lewat `cache.wrap` agar **dedup in-flight** berlaku (satu
  permintaan jaringan per judul).

**Hasil terukur** (simulasi produksi: 16 judul, 12 sudah ada di Kitsu, AniList 2,1 dtk/request,
TVmaze 500 ms, anggaran 4500 ms):

| Arsitektur | Poster | Dari TVmaze |
| --- | --- | --- |
| rantai lama (per judul) | 12/16 | 0 |
| tiga tahap berurutan | 14/16 | 3 |
| **tiga tahap, tahap 2 bersamaan** | **15/16** | **3** |

Di produksi (`/api/anime/browse?source=animexin&filter=donghua`, 16 judul): permintaan **dingin**
memberi ~7–8/16 karena anggaran 4,5 dtk belum cukup untuk semua judul, lalu **hangat 11–12/16**
tergantung isi cache — TVmaze menyumbang **5–7 poster** di antaranya. Setelah perbaikan kueri
putaran 36 (lihat bagian itu), verifikasi produksi `2026-12-09T11:41Z` mencapai **16/16** dengan
**7 poster dari TVmaze** dan **0 kartu kosong**. `Dao of the Bizarre Immortal`
akhirnya tampil setelah bertahan empat percobaan, dan `Against the Sky Supreme` ikut terisi.

Judul yang tetap tanpa padanan di katalog mana pun (`Swallowed Star Season 5`, `Gu An [One Slash to
the Heavens]`, `A Record Of Mortal's Journey To Immortality New`, kadang `Spirit Cage: No Regrets`)
**dihapus dari grid** oleh `visibleCards()` sesuai instruksi pengguna, bukan ditampilkan sebagai
kotak kosong. `[Martial Universe] Wu Dong Qian Kun Season 7` **tidak** termasuk di sini: padanannya
ada di TVmaze (show 48793) dan berhasil ditemukan setelah perbaikan putaran 36.

**Kebijakan tidak berubah:** `imagePolicy: 'blocked'` untuk AnimeXin tetap utuh, tanpa proxy gambar
dan tanpa spoof Referer. Kegagalan sumber cadangan tetap tidak membatalkan hasil.

**Verifikasi.** `npm test` **679 tes lulus** pada saat putaran 33 (jalankan `npm test` untuk angka terkini). Mutasi yang diuji: mengembalikan URL relatif →
**4 tes gagal** (persis seperti putaran 32); membuat tahap 2 berurutan → **1 tes gagal**
(`round35`, lihat bagian cakupan tes di bawah). Bukti DOM: 16 item → **12 kartu dirender,
0 tanpa poster**.

**Cakupan tes atas urutan tahap 2 (putaran 35).** Sempat ditulis di sini bahwa urutan tahap 2
belum bisa dikunci tes karena stub tidak punya jeda waktu. Itu sudah ditutup.

Percobaan pertama gagal karena mengukur hal yang salah: hasil akhirnya **selalu** terisi, sebab
tahap 3 (`stillMissing`) mencoba ulang apa pun yang belum dapat poster. Jadi "ada poster atau
tidak" tidak bisa membedakan kedua implementasi. Yang membedakan adalah **waktu**:

| Tahap 2 | Waktu | Poster |
| --- | --- | --- |
| bersamaan | **813 ms** | ada |
| berurutan | 1615 ms | ada (lewat tahap 3, hampir 2× lebih lambat) |

Tes `round35` karena itu mengukur waktu dengan ambang **1100 ms** (di antara kedua nilai) memakai
stub deterministik tanpa jaringan. Diverifikasi dengan mutasi: mengubah tahap 2 menjadi berurutan
→ tes gagal (`butuh 1612 ms`), dipulihkan → hijau. Ini regresi yang sebelumnya lolos ke produksi
dan hanya ketahuan dari verifikasi manual, jadi sekarang dijaga tes.

### Perubahan perilaku (9 Des 2026 — putaran ketiga puluh dua: sumber poster pengganti + hapus yang kosong)

Permintaan pengguna: *"harus ganti dengan yang lain dan jika tidak bisa diperbaiki maka remove saja"*.

Kebijakan situs sumber **tidak dilonggarkan**. Yang diubah: sumber poster pengganti diperluas, lalu
kartu yang tetap tidak punya poster **dihapus** dari grid (bukan ditampilkan sebagai kotak abu-abu).

**Sumber baru: TVmaze.** Dipilih karena memenuhi semua syarat, bukan sekadar "ada API":

| Pemeriksaan | Hasil |
| --- | --- |
| Dokumentasi resmi | *"You are free to directly link (hotlink) to our image CDN"* — hotlink **diizinkan eksplisit** |
| Header gambar (`static.tvmaze.com`) | `HTTP 200`, `Access-Control-Allow-Origin: *`, **tanpa** `Cross-Origin-Resource-Policy` |
| Lisensi data | CC BY-SA → atribusi + tautan balik ditampilkan di footer |
| robots.txt | Hanya `/stats`, `/offer`, `/users/*/followed`, `/users/*/watched` yang dilarang |
| Rate limit | ≥ 20 permintaan / 10 detik → jeda klien **500 ms** (300 ms terlalu rapat) |

Urutan di `METADATA_POSTER_SOURCES` masih menaruh TVmaze paling belakang, tetapi **urutan daftar
itu tidak lagi menentukan kapan ia dipanggil** — sejak putaran 33/34 TVmaze dijalankan di tahap
khusus (lihat bagian berikutnya). Poster Kitsu/Bangumi tetap diprioritaskan karena lebih spesifik
seri, sedangkan TVmaze memuat donghua yang tidak ada di katalog lain. Pencocokan tetap **ketat**:
nama show, **AKA**, atau judul Mandarin harus sama persis — inilah yang membuat
`"Renegade Immortal"` cocok ke show **`"Xian Ni"`** dan `"Dao of the Bizarre Immortal"` ke
**`"Dao Gui Yi Xian"`**. Tidak ada tebakan "hasil teratas".

**Hasil pada 5 judul yang sebelumnya kosong.** Saat itu hanya **4/5** yang benar-benar berposter:
`Dao of the Bizarre Immortal`, `Beyond Time's Gaze`, `A Good Day to Ascend`, `Renegade Immortal`.
`[Martial Universe] Wu Dong Qian Kun Season 7` **gagal di produksi** — dulu sempat ditulis 5/5,
padahal penyebabnya baru ditemukan di putaran 36 (lihat bagian itu): kueri yang dikirim berbentuk
panjang (`"… Season 7"`), sedangkan TVmaze menamai serinya tanpa penanda season.

**Bagian "remove".** Kartu tanpa poster **tidak dirender** untuk daftar dari situs sumber
(`variant: 'source' | 'catalog'`) — `visibleCards()` menyaringnya di `renderCards` **dan**
`appendCards`, dan hitungan "N judul" di panel memakai jumlah yang benar-benar tampil. Daftar
AniList/Kitsu **tidak** terpengaruh, dan `placeholderImage` tetap dipakai sebagai cadangan bila
URL gambar gagal dimuat (koneksi lambat/blokir).

**Verifikasi.** `npm test` **674 tes lulus** (7 tes baru) pada saat putaran ini. Uji mutasi:
mematikan TVmaze di rantai → **4 tes gagal**; menghapus penyaringan kartu → 1 tes gagal; pulih →
hijau. Bukti DOM: 3 item → 2 kartu (yang tanpa poster tidak dirender), daftar AniList tetap 3.
Audit halaman: 5/5 HTML bersih, 6/6 pemeriksaan render lulus.

### Perubahan perilaku (8 Des 2026 — putaran ketiga puluh satu: "masih blank beberapa")

Lanjutan putaran 30. Setelah perbaikannya ter-deploy, pengguna mengirim tangkapan layar: **11 dari
12 kartu masih placeholder**, hanya satu yang berisi poster. Jadi masalahnya belum selesai.

**Bukti header (diperiksa langsung, bukan dugaan).**

| URL | Status | Header penting |
| --- | --- | --- |
| `animexin.dev/wp-content/uploads/…` | **403 Forbidden** | `Cross-Origin-Resource-Policy: same-origin`, `Cf-Mitigated: challenge` |
| `lain.bgm.tv/pic/cover/…` (Bangumi) | 200 | tanpa CORP → aman dipakai lintas situs |
| `media.kitsu.app/…` | host hidup | tanpa CORP → aman |

Artinya putaran 30 **salah arah**: mempertahankan URL asli tidak menolong sama sekali, karena
browser menolaknya; hasil visualnya identik dengan `null`. Pembuangan URL asli dikembalikan.

**Dua perbaikan sebenarnya:**

| # | Penyebab | Perbaikan |
| --- | --- | --- |
| 1 | **Jalur katalog tidak pernah mengganti gambar.** `browse()` (dipakai halaman Jelajah/katalog dan kedua panel Donghua) mengirim URL AnimeXin mentah — 100% di antaranya 403, sehingga **semua** kartu jatuh ke placeholder | `withSafeImages` dipanggil di ketiga jalur `browse()`: biasa, pencarian dalam sumber, dan `browseDonghua` |
| 2 | **AniList hanya di-query dengan judul mentah.** Untuk `"Swallowed Star Season 5"` itu satu kueri, padahal AniList tidak punya entri berjudul persis begitu (entrinya `"Swallowed Star"`). `baseKeys` sudah dipakai untuk *mencocokkan*, tetapi bentuk tanpa penanda season tidak pernah di-*query* | Kueri diurutkan berpasangan: judul lengkap lalu bentuk `stripSeason()`-nya, baru judul berikutnya. Tetap maksimal 2 kueri (rate limit AniList) |

**Hasil terukur.** Cakupan poster pada 5 judul donghua yang sebelumnya kosong: **60% → 80%**
(`/tmp/cov31.mjs`). Bukti DOM dengan data produksi: **0 dari 5** kartu mengirim URL 403
(sebelumnya 5/5); 2 poster asli + 3 placeholder rapi, semua memasang `data-fallback`.

Sisa 20% (`Soul Land 2: The Peerless Tang Sect`) sengaja dibiarkan: bentuk pokoknya mengandung
titik dua sehingga tidak cocok persis. Aturan "judul harus persis sama" tetap dipertahankan —
poster judul lain lebih buruk daripada placeholder.

**Verifikasi.** `npm test` **667 tes lulus** (7 tes baru). Uji mutasi: menghapus `withSafeImages`
dari `browse()` → 1 tes gagal; menghapus kueri tanpa-season → 1 tes gagal; mematikan pemecahan
kurung depan → 1 tes gagal; menghapus pengurutan judul ber-kurung → 1 tes gagal; mengembalikan TTL
6 jam untuk hasil tidak pasti → 1 tes gagal; mengembalikan TTL poster-berhasil → 2 tes gagal;
membekukan semua respons `partial` → 1 tes gagal; pulih → hijau. Audit halaman: 5/5 HTML bersih,
6/6 pemeriksaan render lulus.

**Dua perbaikan lanjutan (putaran 31b).**

| # | Masalah | Perbaikan |
| --- | --- | --- |
| 3 | **Judul ber-kurung di DEPAN tidak pernah dipecah.** `bracketParts()` hanya mengenali kurung di akhir (`"Judul [Alt]"`), jadi `"[Martial Universe] Wu Dong Qian Kun Season 7"` hanya dicari sebagai bentuk ber-kurung — yang tidak ada di katalog mana pun | Isi kurung di depan dibuang agar judul aslinya ikut dicari; isi kurungnya tetap dipakai sebagai kunci pencocokan. Judul ber-kurung juga diurutkan paling akhir agar tidak menghabiskan jatah 2 kueri |
| 4 | **Poster bisa hilang lagi setelah sempat muncul.** Hasil "tidak ada poster" disimpan 6 jam, termasuk ketika AniList gagal karena **rate limit** — padahal posternya ada. Inilah sebabnya `Swallowed Star Season 5` sempat berposter lalu `null` lagi | Kegagalan cadangan terakhir ditandai "belum pasti" dan disimpan dengan TTL pendek (30 menit), lalu dinormalkan menjadi `null` untuk pemanggil |

**Dua bug lanjutan (putaran 31c), ditemukan saat verifikasi produksi.**

| # | Masalah | Perbaikan |
| --- | --- | --- |
| 5 | **Poster yang BERHASIL hanya di-cache 6 jam.** `missTtl(v)` dipanggil dengan objek poster (truthy tetapi bukan penanda "belum pasti"), jadi cabang "poster ditemukan → 24 jam" tidak pernah tercapai | `ttlFor(v)` ditulis ulang: poster → 24 jam, tidak pasti → 30 menit, pasti tidak ada → 6 jam |
| 6 | **CDN membekukan respons katalog yang belum lengkap.** `result.partial` memaksa `s-maxage=60`. Untuk katalog belasan judul, `partial` hampir SELALU true (beberapa judul memang tak punya padanan poster), sehingga CDN menyajikan respons PERTAMA (paling banyak kosong) berulang — jumlah poster yang terlihat berubah-ubah tiap permintaan | Hanya respons yang **belum punya satu pun gambar** yang dipersingkat; begitu ada gambar, cache normal |

**Hasil produksi (terukur pada `browse?source=animexin&filter=donghua`):**

| Ukuran | Sebelum | Sesudah |
| --- | --- | --- |
| Kartu mengirim URL AnimeXin (403) | **11/12** | **0/12** |
| Kartu berposter (cache hangat) | 1/12 | **13/15** |

Poster berasal dari host yang sudah diverifikasi dapat di-hotlink: `lain.bgm.tv` (Bangumi),
`images.mangabaka.dev`, `s4.anilist.co`, dan `media.kitsu.app`.

### Perubahan perilaku (8 Des 2026 — putaran ketiga puluh: thumbnail Donghua hanya sebagian muncul)

Permintaan pengguna: *"perbaiki halaman donghua thumbnail hanya sebagian yang muncul"*.

Diukur pada respons produksi `/api/anime/latest`: `"partial": true`, dan 7 dari 12 kartu baris
**Donghua** mengirim `"image": null` → placeholder. Penyebabnya tiga lapis, bukan satu:

| # | Penyebab | Bukti | Perbaikan |
| --- | --- | --- | --- |
| 1 | **Anggaran enrichment 2500 ms terlalu pendek.** Tiap judul butuh beberapa panggilan berurutan (Kitsu → Bangumi → MangaBaka, kadang + halaman detail untuk judul Mandarin); begitu anggaran habis `withSafeImages` mengirim `image: null` | Simulasi latensi provider realistis: **5/12 poster (42%)** terisi dengan 2500 ms / 4 worker | 4500 ms / 6 worker (masih di bawah anggaran request 10 dtk), dapat diatur lewat `METADATA_ENRICH_BUDGET_MS` / `METADATA_ENRICH_CONCURRENCY` |
| 2 | **Pekerjaan yang belum selesai dibuang.** `Promise.race` mengabaikan promise pencarian; cache terisi di belakang tetapi respons **tidak pernah membaca cache lagi** | Judul yang sama tetap kosong pada permintaan berikutnya | `withSafeImages` kini membaca cache lebih dulu (`metadata.cachedImage()`, sinkron tanpa jaringan) dan membiarkan pekerjaan latar selesai |
| 3 | **Tidak ada cadangan terakhir.** Judul donghua panjang (mis. `Gu An [One Slash to the Heavens]`) tak punya padanan persis di Kitsu/Bangumi/MangaBaka | Ketiga sumber mengembalikan "tidak ada" → `null` | **AniList** ditambahkan sebagai sumber poster **terakhir** (`s4.anilist.co` dipakai lintas situs). Aturan tetap ketat: judul harus **persis sama** |

**⚠️ Koreksi (putaran 31).** Kesimpulan *"URL asli dipertahankan"* di bawah **terbukti salah**
dan sudah dibatalkan — lihat [putaran ketiga puluh satu](#perubahan-perilaku-8-des-2026--putaran-ketiga-puluh-satu-masih-blank-beberapa).
Header asli diperiksa langsung: `animexin.dev/wp-content/...` membalas **HTTP 403** +
`Cross-Origin-Resource-Policy: same-origin` + `Cf-Mitigated: challenge`, jadi browser **pasti**
menolak URL itu. Angka "12/12" di bawah hanya menghitung **ada-tidaknya URL**, bukan
**tampil-tidaknya poster** — itulah sebabnya pengguna masih melihat kartu kosong.

**Hasil simulasi (latensi provider realistis, 12 judul):**

| Skenario | Kartu mengirim URL | Poster pengganti | URL asli (403) |
| --- | --- | --- | --- |
| **Sebelum** (2500 ms, 4 worker, tanpa AniList, gambar asli dibuang) | **5/12 (42%)** | 5 | — |
| Anggaran + cache saja | 12/12 | 5 | 7 |
| Sesudah putaran 30 (diukur ulang) | 12/12 | 12 | 0 |

Respons tetap cepat (2,7 dtk, di bawah anggaran 4,5 dtk). DOM nyata: **semua** `<img>` memasang
`data-fallback` (gambar mati menjadi placeholder, bukan kotak kosong), `aria-busy` selesai,
nol error console.

Proxy dan spoof Referer tetap **tidak** dilakukan.

Kegagalan AniList (rate limit ketat ~30 req/menit) **tidak** membatalkan hasil: kalau dilempar,
cache "tidak ada poster" tak pernah ditulis sehingga setiap request mengulang seluruh rantai.
Kegagalan sumber utama tetap dilempar supaya poster yang menyusul masih bisa ditemukan.

Yang **tidak** diubah: `imagePolicy: 'blocked'` untuk AnimeXin — hotlink tetap dihormati, tanpa
proxy/spoof Referer, dan tanpa gambar asli dari `animexin.dev`.

**Verifikasi.** `npm test` **660 tes lulus** (9 tes baru di
`server/test/round30-donghua-posters.test.js`), dibuktikan dengan **uji mutasi**: keempat perbaikan
dikembalikan satu per satu → tes gagal (9→8, 9→8, 9→8, 9→6), lalu hijau lagi setelah dipulihkan.
Audit halaman tidak berubah: 6/6 mode halaman bersih, 15/15 kasus data rusak aman.

### Perubahan perilaku (7 Des 2026 — putaran kedua puluh sembilan: audit seluruh halaman)

Permintaan pengguna: *"perbaiki semua bug halaman cek seluruhnya"*. Audit dijalankan dengan
memuat **HTML asli + modul asli** setiap halaman di jsdom, lalu mengklik alur utamanya dan
merekam exception; ditambah pencocokan statis selector `#id` ↔ elemen HTML, `var(--token)` ↔
token yang didefinisikan, dan kelas HTML/JS ↔ aturan CSS.

| Halaman | Cacat | Perbaikan |
| --- | --- | --- |
| **Semua halaman** | `var(--text-muted)` dipakai **11×** di 4 file CSS (label filter, placeholder pencarian, catatan katalog, legenda, total bookmark) dan `var(--danger)` 1×, tetapi **tidak pernah didefinisikan**. Properti `color` menjadi tidak sah → warnanya jatuh ke `inherit`, jadi teks yang seharusnya redup tampil seputih judul. | `--text-muted` + `--danger` didefinisikan di `:root` (warna tetap, bukan `color-mix()`) dan diberi tint per tema (6 tema). |
| **Jelajah (katalog)** | Legenda sumber memakai `.src-dot--backend` untuk AnimeKu/Oploverz/Donghua, tetapi kelas itu **tanpa aturan CSS** → titik 7px tanpa latar, alias tidak terlihat. | `.src-dot--backend{background:var(--primary)}` + warna berbeda per tab (`--secondary` untuk Oploverz, `--accent` untuk Donghua). |
| **Pencarian** | `renderSearch()` membaca `state.bySource[s].length` tanpa fallback. Mengklik tab sumber **sebelum** pencarian pertama (belum ada `resetSearch()`) melempar `TypeError: Cannot read properties of undefined (reading 'length')` → fungsi berhenti di tengah, hitungan tab & daftar hasil tidak diperbarui. | Fallback `(state.bySource[s] \|\| [])`; jalur pengisian hasil memakai `??=` untuk `bySource`/`sourceSeen` sehingga satu kunci kosong tidak menjatuhkan seluruh daftar. |
| **Cache** | `css/base.css` & `components.css` dipakai kelima halaman tetapi hanya `watch.html` yang berversi. | Semua tautan CSS kini `?v=20261207b` (naik dari `20261207a`), jadi perbaikan benar-benar sampai ke peramban pengguna. |

**Verifikasi.** `npm test` **651 tes lulus** pada saat putaran 29 (9 tes baru di
`server/test/round29-page-bugs.test.js`). Tes baru dibuktikan dengan **uji mutasi**: setiap bug
dikembalikan satu per satu → tes gagal (9→7, 9→7, 9→8), lalu hijau lagi setelah dipulihkan.
Hasil audit DOM: 5/5 halaman boot tanpa error, 5/5 halaman bebas exception saat alur utamanya
diklik (25 klik), 6/6 mode halaman (`?q=`, `?browse=`, `?genre=`, `?source=`, episode pindah)
merender kartu, dan 15/15 kasus data rusak (localStorage korup + URL aneh) tetap aman.

### Perubahan perilaku (7 Des 2026 — putaran kedua puluh delapan: AnimeKu buffering & tidak bisa diputar)

Permintaan pengguna: *"perbaiki animeku buferring trus gk bisa di play harus fixxxx"*.

Empat penyebab ditemukan dengan menjalankan halaman `watch.html` sungguhan di DOM (jsdom) memakai
respons backend yang meniru AnimeKu/Puterin — bukan dugaan:

| Bukti | Penyebab | Perbaikan |
| --- | --- | --- |
| Iframe AnimeKu dipasang dengan `sandbox="allow-scripts allow-same-origin allow-presentation allow-orientation-lock"` | Iframe ber-sandbox **memblokir autoplay** dan pemutaran bertoken EME. Pemutar Puterin (host AnimeKu) menyiapkan `<video>` lewat `window.__PX` → `/api/pk` → dekripsi AES-256-GCM, lalu `play()` — permintaan yang ditolak sandbox, sehingga layar berhenti di "Menyiapkan pemutar…" / buffering. | `allow-autoplay` + `allow-encrypted-media` ditambahkan ke `frameGuard.policy` **dan** `strictPolicy`. Keduanya hanya izin media: `allow-popups`, `allow-top-navigation*`, `allow-modals` tetap tidak ada, dan AnimeKu tetap tanpa `allow-forms`/`allow-downloads`. |
| `PLAYER.loadTimeout` 15 dtk | Iframe dianggap gagal sebelum Puterin selesai memanggil `/api/pk` & memasang video (jaringan ponsel). Server sehat dilewati → pemutar pindah ke MegaPlay yang menampilkan error 232011. | 25 dtk. Jalur timeout tetap memindahkan server bila embed benar-benar mati. |
| Penanda "iklannya berulang" AnimeKu (6 jam) tidak pernah dijelaskan lagi setelah toast 9 dtk | Pengguna melihat pemutar tanpa Sub Indo, tombol AnimeKu bertanda **iklan**, dan tidak tahu bahwa tombolnya bisa diklik. | (a) `pickAuto` mencoba lagi situs Sub Indo **sekali** pada episode itu bila pilihan otomatis hanya menyisakan server non-Sub Indo (dengan toast penjelasan; penanda tidak dihapus sehingga perlindungan tetap bekerja); (b) bila server itu tetap dilewati, muncul bilah **"Coba server ini"** di bawah pemutar (`scope: 'site'`) yang menetap 20 dtk — tombolnya melepas ingatan situs dan memuat ulang server itu. |
| Server Sub Indo datang **setelah** server cadangan mulai dimuat | `setServers()` membiarkan server cadangan berjalan; AnimeKu akhirnya tidak pernah diputar. | Peralihan ke server Sub Indo hanya selama pemutaran masih `loading` (belum ada video yang berjalan) — tontonan yang sudah `playing` tidak pernah diputus. |

Yang **tidak** berubah: daftar host & pola iklan, `strictMaxTakeovers: 1`, larangan
`allow-popups`/`allow-top-navigation*`, tidak ada pelepas sandbox, dan tidak ada retry/bypass untuk
403/429/challenge.

**Verifikasi.** `npm test` **642 tes lulus** pada saat putaran 28 (8 tes baru di
`server/test/round28-animeku-playable.test.js`, termasuk pemeriksaan bahwa sandbox **tidak**
mendapat token popup). Uji DOM nyata: dengan penanda AnimeKu 6 jam aktif, halaman memutar
`https://puterin.biz/e/…` dengan sandbox baru (satu iframe, satu panggilan episode); video yang
sudah `playing` tetap di server lamanya saat daftar server diperbarui.

### Perubahan perilaku (25 Okt 2026 — putaran kedua puluh lima: opsi server Animeloverz & baris tombol per bahasa)

Permintaan pengguna: *"untuk Oploverz bisa di upayakan agar tidak bertabrakan kasih tombol opsi saja
jadi oploverz punya 2 server sedang kan untuk animewave pisahkan tombol nya agar tidak terlalu banyak
jadi untuk english dipisah baris nya dan dub nya. sesuai kan saja dengan baik dan benar"*.

1. **Animeloverz punya dua server tanpa menambah tombol situs** (`js/services/subindo-slots.js`).
   Oploverz/Animeloverz mengirim `HD-1` **dan** `HD-2` untuk satu episode (dibuktikan lewat API
   produksi 25 Okt 2026 pada `ao-no-hako-season-2` ep 1 & `diamond-no-ace-act-ii-second-season-part-2`
   ep 1). Karena aturan putaran 16 menetapkan **tepat dua tombol Sub Indo**, kedua server digabung
   menjadi satu slot + `options`:
   ```js
   { id: 'backend-oploverz-0', name: 'Animeloverz', url: <HD-1>,
     options: [{label:'HD-1',url:<HD-1>}, {label:'HD-2',url:<HD-2>}],
     mirrors: [<HD-1>, <HD-2>], mirrorLabels: ['HD-1','HD-2'] }
   ```
   `fillSubIndoServers()` mengembalikan objek asli apa adanya bila situs hanya punya satu server,
   jadi perilaku & kontrak lama tidak berubah. Opsi dibatasi 4 per situs, duplikat URL dibuang.
2. **Dropdown "opsi" di panel server** (`js/ui/player.js`): server dengan lebih dari satu opsi
   mendapat `<select data-server-option>` yang dirender **di baris tempat tombol situs itu**.
   Pilihan disimpan per server di `kz:mirror` (`STORAGE_KEYS.mirrorChoice`, batas 40) sehingga
   berpindah episode tidak mengembalikannya ke opsi pertama; API `player.serverOptions()` dan
   `player.setOption()` tersedia. Pemilihan opsi juga dipakai jalur mirror otomatis saat embed gagal,
   dan klik tombol server **tidak** mereset pilihan pengguna.
3. **Tombol server dipisah per baris** (`js/watch.js` + `js/ui/player.js` + `css/watch.css`):
   `LANG_GROUP` memberi `group`/`groupHint` untuk `Sub Indo`, `Multi Sub`, `Subtitle Inggris`, dan
   `Dub`; `renderServers()` merender judul baris + tombolnya sendiri (`serverRows`). Sumber yang
   sudah mengirim `group` sendiri (mis. Aniwaves `SUB`/`S-Sub`/`DUB`) dipakai apa adanya. Bila tidak
   ada satu pun `group`, panel tetap datar seperti sebelumnya (tanpa regresi). Di ponsel, judul baris
   dan dropdown opsi memakai `grid-column:1/-1`, tombolnya tetap grid dua kolom.
4. **Bahasa `dub` didukung** dari backend sampai UI: `LANG_ORDER`/`LANG_RANK` menaruh `dub` setelah
   semua subtitle, `js/api/sources.js` menerima `lang: 'dub'`, dan `js/watch.js` memisahkannya dari
   `en` di urutan pemutaran (`...english, ...dub`) dengan badge **Dub**.
5. **Dedupe di sumber** (`server/sources/oploverz.js`): kunci dedupe tetap per URL (dua URL identik
   memutar berkas yang sama), tetapi nama server (`HD-1`, `HD-2`) kini selalu dibawa supaya bisa
   menjadi label opsi.
6. **Tes.** `server/test/round25-server-options.test.js` (14 tes) mengunci penggabungan slot,
   penyimpanan pilihan, dropdown, pemisahan baris, dukungan `dub`, dan bukti pemeriksaan Aniwaves.
   Tes putaran 6/8/16 diperbarui mengikuti urutan baru (`...english, ...dub`). Total `npm test`
   **592 tes lulus**.

### Aniwaves (aniwaves.ru) — diperiksa, belum bisa dijadikan sumber (25 Okt 2026)

Permintaan pengguna: *"https://aniwaves.ru/home tambahkan sumber baru dari sini jika memungkinkan"*.

**Hasil: katalognya terbaca, daftar server streaming tidak.** Halaman episode
(`/watch/<slug>-<id>/episode/<n>`) memuat `<div id="w-servers"></div>` **kosong**; tombol server
diisi JavaScript dari endpoint `ajax/episode/list/<id>` (butuh parameter `vrf` = tanda tangan
ter-obfuscate dari `main.js`), lalu `ajax/server/list?servers=…`, lalu `ajax/sources?id=…` untuk URL
embed. Ketiga endpoint itu **dilarang `robots.txt`** (`Disallow: /ajax`, `Disallow: /api`) dan
menuntut token anti-bot — melewatinya berarti bypass, yang dilarang aturan proyek. Tidak ada satu pun
`iframe`/`m3u8` di HTML mentah yang diambil dengan UA jujur `KazanimeBot/1.0`.

Yang dikerjakan: `server/scripts/probe-aniwaves.js` (pemeriksa read-only, bisa dijalankan ulang) dan
`docs/ANIWAVES.md` (bukti + langkah membuat adapter bila situs berubah). Pemisahan baris tombol yang
diminta untuk Aniwaves **sudah aktif** dan dipakai untuk semua sumber.

### Perubahan perilaku (25 Okt 2026 — putaran kedua puluh empat: player 16:9 & tombol blokir AnimeKu/Animeloverz)

Permintaan pengguna: *"di animeku kepotong tolong perbaiki dan sediakan tombol blokir di animeku
dan animeloverz juga"*.

1. **Player tidak lagi "kepotong".** Kotak player dulu memakai `padding-top:56.25%`, yang dihitung
   dari lebar **wadah induk**, bukan lebar player itu sendiri. Bila elemen player lebih sempit dari
   wadahnya (mis. wadah flex/grid menyusutkannya, atau CSS lama masih ter-cache), tingginya tetap
   mengikuti lebar induk → player memanjang (di laporan: 306×246, seharusnya 306×172) dan kontrol
   embed terpotong di tepi kanan. Sekarang `css/watch.css` memakai `aspect-ratio:16/9` (memakai
   lebar elemen sendiri), `padding-top:0`, dan `padding-top:56.25%` hanya sebagai cadangan lewat
   `@supports` untuk peramban tua. Ditambah `min-width:100%`, `grid-column:1/-1`, `flex:1 0 auto`
   (player tidak bisa dipersempit wadah), `overflow:hidden` pada wadah & `#playerStage`, serta
   `max-width/max-height:100%` pada iframe — isi pemutar tidak bisa meluber keluar kotak 16:9.
2. **Versi aset di URL** (`?v=20261025a` untuk `base.css`, `components.css`, `watch.css`, dan
   `js/watch.js` di `watch.html`). Tanpa ini peramban bisa terus memakai CSS tata letak lama
   (itulah yang membuat player terlihat 70% lebar halaman); angka versi dinaikkan setiap kali aset
   halaman nonton berubah.
3. **Tombol "Matikan blokir" untuk AnimeKu & Animeloverz.** Aturan putaran 15 ("tombol hanya untuk
   server luar") dibalik atas permintaan pengguna, **tanpa** melepas satu pun pengaman:
   `PLAYER.subIndoGuard.shieldDefault = true` menjadi bawaan baru untuk server Sub Indo, tombol
   tampil untuk semua server iframe (`isFrameServer`: bukan `hls`/`video`), dan pilihan tetap
   diingat per server (`kz:adblock-off`, batas 40). Yang dimatikan **hanya lapisan anti-iklan
   Kazanime** (`player-ad-shield`, penahan klik pertama); sandbox `frameGuard.policy`/`strictPolicy`
   tetap dipasang lewat `isSubIndoServer()` — tidak ada `allow-popups`, `allow-top-navigation`,
   maupun `removeAttribute('sandbox')`. Pesan setelah menekan tombol pun menegaskan hal itu untuk
   server Sub Indo, dan panduan iklan (`js/ui/ad-guide.js`) diperbarui.
4. **Tes & verifikasi.** Tes baru `server/test/round24-player-fit-adblock.test.js` (11 tes) mengunci
   geometri 16:9, pengaman lebar, versi aset, `subIndoGuard`, tampilan tombol untuk AnimeKu &
   Animeloverz, penyimpanan pilihan, dan tidak adanya jalur pelepas sandbox. Tes putaran 15 & 19
   diperbarui mengikuti aturan baru (tetap mengunci sandbox penuh untuk Sub Indo). Total `npm test`
   **578 tes lulus**.

### Sumber anime di APK Miku Moe 3.6 (24 Okt 2026 — lanjutan peta sumber)

Permintaan pengguna: *"saya ingin kamu memeriksa source yg anime dipake oleh aplikasi tersebut dan
jika memungkinkan untuk di terapkan maka terapkan juga"* (lanjutan `docs/OPLOVERZ.md`).

1. **Tiga sumber anime di APK, hanya satu yang mungkin.** `Anime X Nonton`
   (`api.wincamp.web.id/animexnonton`) masih hidup tetapi bertanda tangan; `Animeku` versi APK
   (`apps.animekita.org/api/v1.2.5`) **403** dan domainnya sudah ter-deface; `Pencarinafkah`
   (`pencarinafkah.xyz/vA6//api`) menjawab **200 tapi 0 byte**. `Crotpedia` yang juga disebut di
   string APK adalah situs **18+** dan tidak dipakai. Rincian: `docs/ANIMEXNONTON.md`.
2. **Yang diterapkan: adapter `animexnonton`, default `off`.** `server/sources/animexnonton.js` +
   `server/lib/anx-signer.js` (HKDF `h91b`, AES-256-GCM, cert-lock, render string kanonik). Mode
   `off` mengembalikan `null` sehingga `/api/health`, pencarian, dan `?source=animexnonton` **persis
   seperti sebelum fitur ini ada** — diverifikasi dua kali:
   - **lokal** (`PORT=8097 npm start`): `/api/health` 6 entri
     (`animexin, anoboy, hianime, animeku, oploverz, kusonime-downloads`), dan
     `/api/anime/browse?source=animexnonton` → **404** `"Sumber \"animexnonton\" tidak dikenal
     atau sedang dimatikan."`;
   - **produksi Vercel** setelah PR #43 di-merge (24 Okt 2026): `/api/health` → **200**, `version
     1.6.0`, daftar sumber **sama** (tanpa `animexnonton`); `/api/anime/browse?source=animexnonton`
     → **404** dengan pesan yang sama. Jadi merge tidak mengubah perilaku situs yang sudah jalan.
3. **Tidak ada tebakan yang dikirim ke server orang lain.** Urutan/pemisah string kanonik dan
   konstruksi IV AES-GCM **belum** berhasil direkonstruksi dari `libmikumoe.so`; karena itu mode
   `live` **menolak jalan** (error `config`) sampai `ANX_CANONICAL_TEMPLATE` diisi, dan detail judul
   / daftar episode selalu menuntut snapshot (`ANX_MODE=capture`) alih-alih mengarang data.
4. **Mode `capture` bekerja penuh** — `latest`, `search`, `genres`, detail, dan episode dibaca dari
   satu berkas snapshot JSON (`ANX_CAPTURE_FILE`). Bentuk berkas, cara menangkap dengan mitmproxy
   dari HP sendiri, dan batasannya ada di `docs/ANIMEXNONTON.md` §5. Contoh aman (semua judul
   `CONTOH`) ada di `server/test/fixtures/animexnonton.capture.json`.
5. **Badge kartu** `backend:animexnonton` → "Anime X Nonton" ditambahkan di `js/ui/card.js`; badge
   ini hanya akan tampil bila adaptor dinyalakan.
6. **Tes.** `server/test/animexnonton.test.js` (12 tes) mengunci: mode `off`/tak dikenal, metadata,
   snapshot `latest`/`search`/detail/episode/genre, snapshot rusak, live tanpa template (**0
   request**), live dengan template (lewat `createClient(network, …)` milik repo, header `X-Anx-*`,
   body `anx=`), signer, dan keamanan fixture. Total `npm test` **560 tes lulus**.

### Sengaja dihapus (mati / palsu / duplikat)

- Modal player lama `#playerModal` → digabung ke `watch.html` (satu implementasi)
- "Streaming page" di dalam homepage → menjadi `watch.html` (punya URL, bisa di-share, tombol Back browser bekerja)
- Modal YouTube + peta video ID manual + `confirm()` — tidak pernah terpanggil sejak `openPlayer` di-override
- `handleDownload()` palsu ("Download siap! Cek folder downloads" padahal tidak mengunduh apa pun)
- Kontrol player palsu (progress bar statis, tombol kualitas yang hanya memunculkan toast)
- Fungsi mati: `selectEp`, `selectServer`, `fetchStreamingSources`, `_origOpenPlayer`, `toggleHeroBookmark` versi pertama, `updateHeroBookmarkBtn`
- `API_CONFIG.HIANIME / ANICHIN / MULTIEMBED / ANIWATCH_BASE` (tidak pernah dipakai)
- Request uji terpisah untuk status API (diganti status dari request yang dipakai)
- CSS mati: `.daily-badge`, `.hero-particles`, `.particle` + `@keyframes float`, `.player-placeholder`, `.progress-bar/.progress-fill`, CSS modal player
- Script Cloudflare `/cdn-cgi/challenge-platform/...`

---

## 🔎 Catatan sumber data (dicek 21 Okt 2026)

- **AniList** sejak Sept 2026 membalas `403 "temporarily disabled"` untuk request **tanpa header
  `Referer`**, dan memblokir IP **Cloudflare Workers**. Dari browser (http://localhost / domain Vercel)
  aman karena Referer terkirim otomatis. Batas sementara AniList **30 request/menit** — karena itu
  homepage memakai satu query gabungan. Jika suatu saat AniList menolak query gabungan, frontend
  otomatis pindah ke query per-section dan mengingatnya 24 jam.
- **Jikan**: batas ±3 request/detik & 60/menit → request diberi jeda. Pencarian "relevansi" lama
  memakai `order_by=mal_id` (hasilnya anime ber-ID terbaru, bukan yang cocok) → diperbaiki.
- **Kitsu**: `sort=relevance` → `HTTP 400` (pencarian Kitsu lama selalu gagal) → diperbaiki.
  `kitsu.app` menolak **preflight CORS** (`OPTIONS` → 403) yang dipicu header `Content-Type` di file
  asli → request sekarang "simple GET" tanpa header kustom. `page[offset]` saat ini **diabaikan**
  server (halaman 2 = halaman 1), jadi Kitsu hanya dipakai untuk halaman pertama.
- **animexin.dev**: `robots.txt` → `User-agent: * / Disallow:` (semua path diizinkan), ada halaman DMCA &
  Privacy Policy, tidak ada halaman ToS maupun larangan scraping. HTML biasa (tema WordPress "AnimeStream").
  Server episode tersimpan sebagai iframe base64 di `select.mirror`; gambar `/wp-content/uploads`
  membalas 403 + `Cross-Origin-Resource-Policy: same-origin` (tidak bisa ditampilkan di situs lain →
  diganti poster Kitsu). Beberapa slug situs berbeda dari judulnya (mis. `shrounding-the-heavens`) →
  slug selalu diambil dari URL, bukan ditebak dari judul.
- ~~**v20.kuramanime.ing**~~ (**adapter dihapus 24 Okt 2026, putaran 20**): Baseline lama membalas Cloudflare 403
  ("Sorry, you have been blocked"), bahkan untuk `robots.txt` (blokir IP/WAF). Sesuai aturan proyek, adapter **tidak**
  mem-bypass Cloudflare. Pengguna memberi `https://v9.kuramanime.blog/` dan `https://v9.kuramanime.work/` sebagai
  alternatif; keduanya tetap gagal di beberapa uji, jadi adapter, konfigurasi, fixture, dan test-nya dihapus —
  bukan sekadar dimatikan.
- **v2.samehadaku.how** (22 Okt 2026): robots.txt `Disallow: /wp-admin/` saja, bot tidak diblokir, server video di
  atribut `data-embed` (HTML publik), poster bisa ditampilkan dari situs lain. Jam di `/jadwal-rilis/` = jam rilis
  Sub Indo (WIB). Pencarian WordPress = semua kata wajib ada.
- **otakudesu.blog** → Cloudflare 403 untuk bot. **kuronime.sbs** → terjangkau, tetapi daftar server dimuat lewat
  loader terenkripsi (tidak dipakai). **hianime.ro** → terjangkau (REST `wp-json/v1/otakuthemes`), subtitle Inggris,
  server = MegaPlay + `tryembed.us.cc` + `vidnest.fun` berbasis id AniList/MAL → dipakai langsung sebagai cadangan.
- **Bangumi** `api.bgm.tv/search/subject/<kata>?type=2` — pencarian bahasa Inggris tidak bisa diverifikasi (nama
  Mandarin), jadi hanya judul Mandarin yang cocok persis yang dipakai. **MangaBaka**: `api.mangabaka.dev` sudah
  pensiun → `api.mangabaka.org/v1`; isinya manga/manhua (cover komik).
- **animeplay.cfd** (host embed server 1 & 2 di file asli, mirror MegaPlay): semua URL → 302 ke `/cgi-sys/suspendedpage.cgi` ("Account Suspended") → diganti **megaplay.buzz** (pola path sama; butuh header Referer; subtitle Inggris). Lihat bagian Halaman nonton.
- **AniList (22 Okt 2026)**: dari server ini API membalas `403 "The AniList API has been temporarily disabled due to severe stability issues"` — pesan yang menurut dokumentasi AniList berarti akses API sedang dihentikan sementara. Frontend otomatis memakai Kitsu (Jikan dihapus 22 Okt 2026); untuk anime ongoing dari Kitsu jumlah episode diperkirakan dari tanggal mulai (tayang mingguan).
- **Kitsu** `include=mappings` memberi id MyAnimeList & AniList (dicek langsung, mis. Frieren → MAL 52991, AniList 154587),
  jadi anime dari hasil Kitsu tetap bisa diputar. Jumlah episode Kitsu untuk anime tayang tidak dapat diandalkan → tidak dipakai.
- 34 dari 35 URL gambar statis di file asli **404** (logo, 25 avatar, 9 gambar hero). Logo + 16 avatar +
  10 gambar hero diganti URL Kitsu yang sudah diverifikasi; 9 avatar lain memakai avatar emoji
  (sama seperti tampilan sebelumnya) sampai diisi URL valid di `js/config.js`. Akun lama yang
  menyimpan URL avatar 404 otomatis memakai gambar terbaru dari config.

- **22 Okt 2026 (bagian 3, diukur dari runner GitHub Actions):**
  - **anichin.moe** — robots.txt Cloudflare-managed (`Allow: /`, Content-Signal `ai-train=no`) + `Disallow: /wp-admin/`.
    Tema AnimeStream: kartu `.listupd article.bs`, `.eplister`, `select.mirror` (iframe base64), `.soraddlx`; jadwal
    `.bixbox.schedulepage.sch_<hari>` dengan `data-cndwn` (relatif waktu render; halaman di-cache ±2 jam). Gambar
    `/wp-content/uploads` 200 tanpa Referer & tanpa CORP. Challenge Cloudflare acak.
  - **otakudesu.blog** — domain resmi (otakudesu.cloud: 523). 403 "Attention Required!" untuk robots/beranda/anime/episode
    dari IP pusat data, termasuk dengan UA browser; pencarian lolos.
  - **hianime.ro** — tanpa challenge. REST: `episode/list/<id post anime>`, `episode/servers?episodeId=<id post episode>`,
    `search/suggestions?keyword=`; `data-hash` server = URL base64.
  - **reanime.to** — SvelteKit; `/api/flix/<id AniList>/<ep>` & `/api/v1/search` publik (tanpa CORS → lewat backend);
    embed `flixcloud.cc/e/<id>?v=1|2` tanpa X-Frame-Options/frame-ancestors. Token video flixcloud terikat IP klien →
    yang dipakai embed-nya (diputar di browser pengguna), bukan URL m3u8.
  - **anizone.to** — Laravel + Livewire + Vidstack; font **Figtree** (referensi tipografi). CDN `*.xin-cdn.xyz`:
    playlist/segmen 200/206 dengan Referer apa pun atau tanpa Referer, `Access-Control-Allow-Origin: https://anizone.to`,
    segmen AES-128, audio Jepang+Inggris terpisah, subtitle ASS/SRT 10–17 bahasa.
  - UA browser palsu di-challenge Cloudflare lebih sering daripada UA bot jujur (ReAnime/AniZone/Anichin).

> ⚖️ **Catatan hukum.** Konten di situs sumber scraping umumnya tidak berlisensi. Menampilkan ulang
> embed/link-nya berisiko hak cipta (dan bisa melanggar ketentuan hosting, termasuk Vercel) —
> pertimbangkan sebelum dipublikasikan, tetap tampilkan platform legal, dan tanggapi permintaan
> penghapusan. robots.txt & ketiadaan ToS bukan izin hak cipta; itu hanya soal etika akses.
> **Proxy video AniZone (22 Okt 2026)** membuat server Kazanime ikut meneruskan berkas video — risikonya lebih
> besar daripada embed (hak cipta, ketentuan & kuota bandwidth hosting). Matikan dengan
> `STREAM_PROVIDERS=reanime` bila diperlukan.
