/**
 * Kazanime backend — sources/metadata.js
 * Fallback ke API metadata PUBLIK (resmi, memang untuk diakses program) bila scraper gagal:
 *   Kitsu   https://kitsu.app/api/edge   — bisa dijangkau dari server, punya mapping id MAL/AniList
 *   AniList https://graphql.anilist.co   — sejak 2026-09 butuh Referer & sering "temporarily disabled"
 * Jikan (MyAnimeList tidak resmi) DIHAPUS 22 Okt 2026 atas permintaan pemilik proyek; slug lama
 * "mal~<id>" tetap bisa dibuka lewat AniList (idMal).
 * Urutan bisa diatur lewat METADATA_ORDER. API resmi tidak melewati cek robots.txt (robots
 * mengatur crawling halaman web), tapi tetap kena timeout, throttle per host & circuit breaker.
 *
 * Fungsi:
 *   search(q)            → daftar anime (fallback /api/anime/search)
 *   latestDonghua()      → donghua yang sedang tayang (fallback /api/anime/latest)
 *   findByTitle(title)   → satu anime paling cocok (fallback /api/anime/:slug)
 *   getById(kind, id)    → detail by id (slug kitsu~123 / anilist~123; mal~123 via AniList idMal)
 *   lookupImage(title)   → poster pengganti untuk sumber yang gambarnya dilindungi hotlink:
 *                          Kitsu → Bangumi (judul Mandarin persis) → MangaBaka (judul persis, cover manhua)
 *
 * Sumber poster tambahan (dicek 2026-10-22, METADATA_POSTER_SOURCES):
 *   Bangumi   https://api.bgm.tv (robots.txt hanya melarang /pic/ /img/ /js/) — database anime Tiongkok;
 *             dicari dengan judul MANDARIN dari halaman seri situs sumber, dipakai hanya bila nama
 *             cocok persis (judul Inggris tidak bisa diverifikasi → tidak dipakai). Gambar lain.bgm.tv
 *             bisa ditampilkan dari situs lain.
 *   MangaBaka https://api.mangabaka.org/v1 (robots.txt mengizinkan /v1/) — database manga/manhua;
 *             cover KOMIK sumber adaptasi, dipakai paling akhir dan hanya bila judul cocok persis.
 */
import { BOT, CACHE, METADATA } from '../config.js';
import { makeAnime } from '../lib/anime.js';
import { SourceError, combineErrors, isAbort } from '../lib/errors.js';
import { bracketParts, cleanText, parseDurationMinutes, parseFormat, parseYear, stripSeason, titleKey } from '../lib/text.js';

/* ------------------------------------------------------------------ */
/* Normalisasi (murni, diekspor untuk unit test)                       */
/* ------------------------------------------------------------------ */
const KITSU_STATUS = { current: 'ONGOING', finished: 'COMPLETED', upcoming: 'UPCOMING', unreleased: 'UPCOMING', tba: 'UPCOMING' };

/**
 * Negara asal dari kunci judul Kitsu (Kitsu tidak punya field negara).
 * Penanda andal = judul romanisasi: en_cn (pinyin) / en_kr / en_jp (romaji). zh_cn saja TIDAK cukup:
 * anime Jepang pun sering punya terjemahan zh_cn (mis. Sousou no Frieren).
 */
export function kitsuCountry(titles = {}) {
    if (titles.en_cn) return 'CN';
    if (titles.en_kr) return 'KR';
    if (titles.en_jp) return 'JP';
    if (titles.zh_cn && !titles.ja_jp && !titles.ko_kr) return 'CN';
    if (titles.ko_kr && !titles.ja_jp) return 'KR';
    if (titles.ja_jp) return 'JP';
    return null;
}

/**
 * @param {any} item     data[i] dari respons Kitsu
 * @param {Map<string, any>} included  "type:id" → resource (mappings)
 */
export function normalizeKitsu(item, included = new Map()) {
    const at = item?.attributes || {};
    const titles = at.titles || {};
    const mappings = (item?.relationships?.mappings?.data || []).map((r) => included.get(`mappings:${r.id}`)).filter(Boolean);
    const mapId = (site) => {
        const m = mappings.find((x) => x.attributes?.externalSite === site);
        const n = m ? Number.parseInt(m.attributes.externalId, 10) : NaN;
        return Number.isInteger(n) && n > 0 ? n : null;
    };
    const title = titles.en || at.canonicalTitle || titles.en_jp || titles.en_cn || '';
    return makeAnime({
        title,
        titleAlt: at.canonicalTitle && at.canonicalTitle !== title ? at.canonicalTitle : (titles.en_jp || titles.en_cn || ''),
        image: at.posterImage?.large || at.posterImage?.medium || at.posterImage?.original,
        banner: at.coverImage?.large || at.coverImage?.original,
        description: at.synopsis || at.description,
        episodes: at.episodeCount,
        score: at.averageRating ? Number(at.averageRating) / 10 : null,
        status: KITSU_STATUS[at.status] || 'UNKNOWN',
        format: parseFormat(at.subtype || at.showType),
        year: parseYear(at.startDate),
        country: kitsuCountry(titles),
        ids: { kitsu: item?.id, mal: mapId('myanimelist/anime'), anilist: mapId('anilist/anime') },
        source: 'kitsu',
        duration: at.episodeLength,
        nextAiring: at.nextRelease ? { airingAt: Date.parse(at.nextRelease) / 1000 } : null,
        url: `https://kitsu.app/anime/${at.slug || item?.id}`,
    });
}

/** Semua judul sebuah item Kitsu (untuk pencocokan judul persis). */
export function kitsuTitles(item) {
    const at = item?.attributes || {};
    return [at.canonicalTitle, ...Object.values(at.titles || {}), ...(at.abbreviatedTitles || [])].filter(Boolean);
}

const AL_STATUS = { RELEASING: 'ONGOING', FINISHED: 'COMPLETED', NOT_YET_RELEASED: 'UPCOMING', HIATUS: 'ONGOING', CANCELLED: 'COMPLETED' };
const AL_FORMAT = { TV: 'TV', TV_SHORT: 'TV', MOVIE: 'MOVIE', SPECIAL: 'SPECIAL', OVA: 'OVA', ONA: 'ONA', MUSIC: 'MUSIC' };

export function normalizeAniList(m) {
    const next = m?.nextAiringEpisode;
    return makeAnime({
        title: m?.title?.english || m?.title?.romaji,
        titleAlt: m?.title?.english ? m?.title?.romaji : (m?.title?.native || ''),
        image: m?.coverImage?.extraLarge || m?.coverImage?.large,
        banner: m?.bannerImage,
        description: cleanText(String(m?.description || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')),
        episodes: m?.episodes,
        latestEpisode: next?.episode > 1 ? next.episode - 1 : null,
        genres: m?.genres,
        score: m?.averageScore ? m.averageScore / 10 : null,
        status: AL_STATUS[m?.status] || 'UNKNOWN',
        format: AL_FORMAT[m?.format] || '',
        year: m?.seasonYear || m?.startDate?.year,
        country: m?.countryOfOrigin,
        ids: { anilist: m?.id, mal: m?.idMal },
        source: 'anilist',
        studios: (m?.studios?.nodes || []).map((n) => n?.name),
        duration: m?.duration,
        season: m?.season,
        popularity: m?.popularity,
        nextAiring: next ? { episode: next.episode, airingAt: next.airingAt } : null,
        url: m?.siteUrl,
    });
}

const AL_FIELDS = `id idMal siteUrl title { romaji english native } coverImage { extraLarge large } bannerImage
  description(asHtml: false) episodes genres averageScore popularity status format season seasonYear
  startDate { year } countryOfOrigin duration nextAiringEpisode { episode airingAt } studios(isMain: true) { nodes { name } }`;

export const ANILIST_PAGE_QUERY = `query ($search: String, $page: Int, $perPage: Int, $country: CountryCode, $status: MediaStatus, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, isAdult: false, search: $search, countryOfOrigin: $country, status: $status, sort: $sort) { ${AL_FIELDS} }
  }
}`;

export const ANILIST_MEDIA_QUERY = `query ($id: Int, $idMal: Int) {
  Media(id: $id, idMal: $idMal, type: ANIME) { ${AL_FIELDS} }
}`;

/* ------------------------------------------------------------------ */
/* Adapter                                                             */
/* ------------------------------------------------------------------ */
/**
 * @param {{network: any, createClient: Function, cache: import('../lib/cache.js').TtlCache, config?: typeof METADATA}} deps
 */
/** Ada huruf Han/Kana/Hangul? */
/**
 * Penanda hasil "tidak ada poster, TAPI pencarian terakhir gagal" (putaran 31).
 * Disimpan di cache dengan TTL pendek, lalu dinormalkan menjadi `null` untuk pemanggil.
 */
const UNCERTAIN_MISS = Object.freeze({ uncertain: true });

export const hasCjk = (s) => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(String(s || ''));

/** Kunci pembanding judul yang aman untuk huruf Mandarin: tanpa spasi/tanda baca, huruf kecil, NFKC. */
export function cjkKey(s) {
    return String(s || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
}

/**
 * TTL per nilai cache poster (putaran 31, dipakai juga oleh `lookupImageFast`):
 *   poster ditemukan  → `metadataTtlMs` (24 jam)
 *   tidak pasti       → `metadataMissTtlMs / 12` (30 menit), supaya poster yang tertahan
 *                       rate limit tidak hilang berjam-jam
 *   tidak ada, pasti  → `metadataMissTtlMs` (6 jam)
 */
function ttlForImage(v) {
    if (v && v !== UNCERTAIN_MISS) return CACHE.metadataTtlMs;
    if (v === UNCERTAIN_MISS) return Math.max(60000, Math.round(CACHE.metadataMissTtlMs / 12));
    return CACHE.metadataMissTtlMs;
}

export function createMetadata({ network, createClient, cache, config = METADATA }) {
    const common = { robots: false, timeoutMs: config.timeoutMs, retries: 1 };
    const kitsu = createClient(network, { ...common, source: 'kitsu', allowedHosts: ['kitsu.app', 'kitsu.io'], intervalMs: config.kitsu.minIntervalMs });
    const anilist = createClient(network, {
        ...common,
        source: 'anilist',
        allowedHosts: ['graphql.anilist.co'],
        intervalMs: config.anilist.minIntervalMs,
        // AniList menolak request tanpa Referer sejak 2026-09; kirim URL situs kita sendiri (jujur) bila diketahui.
        headers: { 'Content-Type': 'application/json', ...(BOT.siteUrl ? { Referer: `${BOT.siteUrl}/` } : {}) },
    });

    /* ---------------- Kitsu ---------------- */
    async function kitsuGet(path, params, ctx) {
        const url = new URL(`${config.kitsu.baseUrl}${path}`);
        for (const [k, v] of Object.entries(params || {})) if (v != null) url.searchParams.set(k, String(v));
        const json = await kitsu.json(url.href, { ...ctx, accept: 'application/vnd.api+json' });
        const included = new Map((json.included || []).map((r) => [`${r.type}:${r.id}`, r]));
        const data = Array.isArray(json.data) ? json.data : json.data ? [json.data] : [];
        return { data, included };
    }

    /**
     * Pencarian Kitsu. light = hanya field judul & gambar (untuk lookupImage, respons jauh lebih kecil).
     * @returns {Promise<{anime: ReturnType<typeof normalizeKitsu>, titles: string[]}[]>}
     */
    async function kitsuFind(q, ctx, limit = 10, { light = false } = {}) {
        const params = { 'filter[text]': q, 'page[limit]': Math.min(20, limit) };
        if (light) params['fields[anime]'] = 'canonicalTitle,titles,abbreviatedTitles,posterImage,coverImage,slug';
        else params.include = 'mappings';
        const { data, included } = await kitsuGet('/anime', params, ctx);
        return data.map((d) => ({ anime: normalizeKitsu(d, included), titles: kitsuTitles(d) }));
    }

    async function kitsuSearch(q, ctx, limit = 10) {
        return (await kitsuFind(q, ctx, limit)).map((x) => x.anime);
    }

    /** Entri Kitsu yang SALAH SATU judulnya (en / romaji / pinyin / singkatan) persis sama dengan kandidat. */
    function pickExactKitsu(entries, keys) {
        return entries.find((e) => e.titles.some((t) => keys.has(titleKey(t))))?.anime || null;
    }

    /* ---------------- Poster tambahan: Bangumi & MangaBaka ---------------- */
    const posterSources = new Set(config.posterSources || ['kitsu', 'bangumi', 'mangabaka']);
    const bangumi = createClient(network, {
        source: 'bangumi', allowedHosts: ['api.bgm.tv'], robots: true, timeoutMs: config.timeoutMs, retries: 0, intervalMs: config.bangumi.minIntervalMs,
    });
    const mangabaka = createClient(network, {
        source: 'mangabaka', allowedHosts: ['api.mangabaka.org'], robots: true, timeoutMs: config.timeoutMs, retries: 0, intervalMs: config.mangabaka.minIntervalMs,
    });
    /*
     * TVmaze — cadangan poster untuk donghua yang tidak ada di katalog lain (putaran 32).
     * Dokumentasi resminya mengizinkan hotlink langsung ke CDN gambar mereka; header yang
     * dikirim sudah diperiksa (`Access-Control-Allow-Origin: *`, tanpa CORP).
     */
    const tvmaze = createClient(network, {
        source: 'tvmaze', allowedHosts: ['api.tvmaze.com'], robots: true, timeoutMs: config.timeoutMs, retries: 0, intervalMs: config.tvmaze.minIntervalMs,
    });

    /** Poster Bangumi untuk judul Mandarin — hanya bila nama (asli / zh) cocok persis. */
    async function bangumiPoster(native, ctx) {
        const q = cleanText(native).slice(0, 60);
        if (!q || !hasCjk(q)) return null;
        const json = await bangumi.json(`${config.bangumi.baseUrl}/search/subject/${encodeURIComponent(q)}?type=2&responseGroup=small&max_results=10`, ctx);
        const want = cjkKey(q);
        const hit = (Array.isArray(json?.list) ? json.list : []).find((x) => [x?.name, x?.name_cn].some((n) => n && cjkKey(n) === want));
        const img = hit?.images?.large || hit?.images?.common || '';
        return /^https?:\/\/lain\.bgm\.tv\//.test(img) ? img.replace(/^http:\/\//, 'https://') : null;
    }

    /**
     * Poster AniList — sumber CADANGAN TERAKHIR untuk donghua (putaran 30, 8 Des 2026).
     *
     * Keluhan pengguna: *"perbaiki halaman donghua thumbnail hanya sebagian yang muncul"*. Baris
     * Donghua di beranda berasal dari AnimeXin, yang gambarnya diblokir hotlink
     * (`imagePolicy: 'blocked'`) sehingga poster harus diganti dari Kitsu → Bangumi → MangaBaka.
     * Judul donghua panjang (mis. "Gu An [One Slash to the Heavens]", "Dao of the Bizarre
     * Immortal") sering tidak punya padanan PERSIS di ketiganya, jadi hasilnya `null` dan kartu
     * memakai placeholder. AniList punya katalog donghua yang jauh lebih lengkap dan host
     * gambarnya (`s4.anilist.co`) memang dipakai lintas situs (tidak seperti upload AnimeXin),
     * jadi aman dipakai sebagai gambar kartu.
     *
     * Aturan pencocokan tetap KETAT seperti sumber poster lain: judul harus sama persis setelah
     * dinormalkan (termasuk bentuk tanpa penanda season, dan judul alternatif dalam tanda
     * kurung). Tidak ada tebakan "hasil teratas" — poster salah judul lebih buruk daripada
     * placeholder.
     */
    async function anilistPoster(titles, keys, baseKeys, ctx) {
        /*
         * Putaran 31 — *"masih blank beberapa"*.
         *
         * Dulu hanya judul yang dikirim yang di-query. Untuk "Swallowed Star Season 5" itu
         * berarti SATU kueri, dan AniList tidak punya entri berjudul persis begitu; entri yang
         * ada bernama "Swallowed Star". `baseKeys` sudah dipakai untuk MENCOCOKKAN hasil, tetapi
         * bentuk tanpa penanda season tidak pernah ikut di-QUERY — jadi hasil yang seharusnya
         * cocok pun tak pernah muncul. Sekarang bentuk lengkap dicoba lebih dulu (paling tepat),
         * lalu bentuk tanpa season sebagai kueri kedua.
         */
        const queries = [];
        const addQuery = (value) => {
            const q = cleanText(value).slice(0, 80);
            if (q && !queries.includes(q)) queries.push(q);
        };
        /*
         * Urutan kueri: judul lengkap, lalu bentuk tanpa penanda season dari judul yang SAMA,
         * baru judul berikutnya (alternatif / native). Pasangan ini penting: hanya dua kueri
         * pertama yang dijalankan, jadi menaruh semua judul lengkap di depan akan membuat
         * "Swallowed Star" (tanpa "Season 5") tidak pernah dicari saat ada judul alternatif.
         */
        /*
         * Judul ber-kurung (`"[Martial Universe] Wu Dong Qian Kun Season 7"`) dicari PALING AKHIR.
         * Bentuk itu hampir tidak pernah cocok di katalog mana pun; yang berguna adalah isi
         * utamanya (`"Wu Dong Qian Kun"`). Karena hanya dua kueri pertama yang dijalankan,
         * menaruh bentuk ber-kurung di depan membuat judul aslinya tidak pernah dicari.
         */
        const hasBracket = (t) => /[[(]/.test(String(t || ''));
        const ordered = [...titles].sort((a, b) => Number(hasBracket(a)) - Number(hasBracket(b)));
        for (const t of ordered) {
            addQuery(t);
            addQuery(stripSeason(t));
        }
        for (const q of queries.slice(0, 2)) {
            const data = await anilistQuery(ANILIST_PAGE_QUERY, { search: q, page: 1, perPage: 10, sort: ['SEARCH_MATCH'] }, ctx);
            const media = (data?.Page?.media || []);
            const exact = media.find((m) => {
                const names = [m?.title?.english, m?.title?.romaji, m?.title?.native].filter(Boolean);
                return names.some((n) => keys.has(titleKey(n)) || baseKeys.has(titleKey(n)));
            });
            const img = exact?.coverImage?.extraLarge || exact?.coverImage?.large || '';
            if (/^https:\/\/s4\.anilist\.co\//.test(img)) return img;
        }
        return null;
    }

    /**
     * Poster TVmaze — cadangan terakhir untuk donghua (putaran 32, 9 Des 2026).
     *
     * Pengguna: *"harus ganti dengan yang lain dan jika tidak bisa diperbaiki maka remove saja"*.
     * TVmaze dipilih karena dokumentasinya MENYATAKAN boleh hotlink ke CDN gambar, dan headernya
     * sudah diperiksa: `Access-Control-Allow-Origin: *`, tanpa `Cross-Origin-Resource-Policy`.
     * Katalognya juga kuat di donghua: "Dao Gui Yi Xian" (Dao of the Bizarre Immortal),
     * "Xian Ni" (Renegade Immortal), "Wu Dong Qian Kun".
     *
     * Pencocokan tetap KETAT: nama TVmaze, AKA, atau judul Mandarin harus sama persis dengan
     * salah satu kunci kandidat. Untuk judul yang namanya berbeda jauh (mis. "Renegade Immortal"
     * vs show "Xian Ni"), AKA yang menyelamatkan — bukan tebakan "hasil teratas".
     */
    async function tvmazePoster(titles, keys, baseKeys, ctx) {
        const seen = new Set();
        const queries = [];
        const add = (value) => {
            const q = cleanText(value).slice(0, 60);
            if (q && !seen.has(q)) {
                seen.add(q);
                queries.push(q);
            }
        };
        /*
         * Putaran 36 — bentuk TANPA penanda season/angka di belakang dicari LEBIH DULU.
         *
         * Katalog TVmaze tidak menamai seri per season: "Wu Dong Qian Kun Season 7" tidak ada,
         * yang ada "Wu Dong Qian Kun" (id 48793). Kueri berbentuk mentah dikirim balik kosong,
         * dan karena dulu hanya DUA kueri pertama yang dicoba, bentuk yang sebenarnya cocok
         * tidak pernah terkirim. Untuk judul ber-kurung seperti
         * "[Martial Universe] Wu Dong Qian Kun Season 7", kueri pertama adalah bentuk ber-kurung
         * (tidak ada di TVmaze) dan kueri kedua "Martial Universe" (judul lain, live-action) —
         * poster tidak pernah ditemukan meski datanya tersedia.
         *
         * Sekarang: bentuk utama & alternatif tanpa penanda season dicoba dulu, baru bentuk
         * panjang. Pencocokan tetap KETAT (nama/AKA/CJK harus sama persis), jadi mencari dengan
         * judul pendek tidak membuat poster judul lain ikut terpakai.
         */
        const cleaned = titles.map((t) => cleanText(t)).filter(Boolean);
        for (const t of cleaned) add(stripSeason(t));
        for (const t of cleaned) add(t);
        for (const q of queries.slice(0, 3)) {
            let list;
            try {
                list = await tvmaze.json(`${config.tvmaze.baseUrl}/search/shows?q=${encodeURIComponent(q)}`, ctx);
            } catch (err) {
                if (isAbort(err)) throw err;
                continue; // satu kueri gagal ≠ poster tidak ada
            }
            const shows = (Array.isArray(list) ? list : []).map((x) => x?.show).filter((x) => x && x.image);
            for (const show of shows.slice(0, 5)) {
                const names = [show.name].filter(Boolean);
                // AKA memuat judul Inggris/Mandarin resmi; hanya diambil bila nama belum cocok.
                if (!names.some((n) => keys.has(titleKey(n)))) {
                    try {
                        const akas = await tvmaze.json(`${config.tvmaze.baseUrl}/shows/${encodeURIComponent(show.id)}/akas`, ctx);
                        for (const aka of Array.isArray(akas) ? akas : []) if (aka?.name) names.push(aka.name);
                    } catch (err) {
                        if (isAbort(err)) throw err;
                    }
                }
                // `baseKeys` menangani "Judul Season N" → "Judul" (sama seperti sumber poster lain).
                const hit = names.some((n) => keys.has(titleKey(n)) || baseKeys.has(titleKey(n)) || keys.has(cjkKey(n)));
                if (!hit) continue;
                const img = show.image?.original || show.image?.medium || '';
                // Hanya CDN gambar TVmaze; jangan meneruskan URL host lain.
                if (/^https:\/\/static\.tvmaze\.com\//.test(img)) return img;
            }
        }
        return null;
    }

    /** Cover MangaBaka (manhua/novel sumber adaptasi) — hanya bila salah satu judul cocok persis. */
    async function mangabakaPoster(titles, ctx) {
        const keys = new Set(titles.map((t) => cjkKey(t)).filter((k) => k.length >= 2));
        for (const q of titles.slice(0, 2)) {
            const json = await mangabaka.json(`${config.mangabaka.baseUrl}/series/search?q=${encodeURIComponent(q)}&limit=5`, ctx);
            const hit = (Array.isArray(json?.data) ? json.data : []).find((x) => ['safe', 'suggestive'].includes(x?.content_rating)
                && [x.title, x.native_title, x.romanized_title].some((t) => t && keys.has(cjkKey(t))));
            const raw = hit?.cover?.raw?.url;
            const img = /^https:\/\//.test(raw || '') ? raw : hit?.cover?.x350?.x1 || hit?.cover?.x250?.x1 || null;
            if (img && /^https:\/\//.test(img)) return img;
        }
        return null;
    }

    /* ---------------- AniList ---------------- */
    async function anilistQuery(query, variables, ctx) {
        const json = await anilist.json(config.anilist.baseUrl, { ...ctx, method: 'POST', body: JSON.stringify({ query, variables }) });
        if (json.errors?.length) throw new SourceError(`AniList: ${String(json.errors[0].message || 'error').slice(0, 120)}`, { kind: 'http', source: 'anilist' });
        return json.data;
    }

    async function anilistSearch(q, ctx, limit = 10) {
        const data = await anilistQuery(ANILIST_PAGE_QUERY, { search: q, page: 1, perPage: Math.min(25, limit), sort: ['SEARCH_MATCH'] }, ctx);
        return (data?.Page?.media || []).map(normalizeAniList);
    }

    const SEARCHERS = { kitsu: kitsuSearch, anilist: anilistSearch };
    const order = config.order.filter((p) => SEARCHERS[p]);

    /** Coba penyedia sesuai urutan; yang pertama berhasil dipakai. */
    async function firstProvider(run, providers = order) {
        const errors = [];
        for (const p of providers) {
            try {
                return { provider: p, value: await run(p) };
            } catch (err) {
                if (isAbort(err)) throw err;
                errors.push(err);
            }
        }
        throw combineErrors(errors, 'Semua API metadata sedang tidak bisa dihubungi.');
    }

    /** Hasil yang judulnya persis sama (kunci alfanumerik) dengan salah satu kandidat. */
    function pickExact(items, keys) {
        return items.find((a) => [a.title, a.titleAlt].some((t) => t && keys.has(titleKey(t)))) || null;
    }

    return {
        order,

        async search(q, ctx = {}) {
            const r = await firstProvider((p) => SEARCHERS[p](q, ctx, 12));
            return { provider: r.provider, items: r.value };
        },

        /** Donghua yang sedang tayang: AniList (filter negara CN) atau Kitsu (ONA/TV tayang, judul zh_cn). */
        async latestDonghua(ctx = {}) {
            const providers = order;
            const r = await firstProvider(async (p) => {
                if (p === 'anilist') {
                    const data = await anilistQuery(ANILIST_PAGE_QUERY, { page: 1, perPage: 20, country: 'CN', status: 'RELEASING', sort: ['TRENDING_DESC'] }, ctx);
                    return (data?.Page?.media || []).map(normalizeAniList);
                }
                const lists = await Promise.allSettled(['ONA', 'TV'].map((subtype) => kitsuGet('/anime', {
                    'filter[status]': 'current', 'filter[subtype]': subtype, sort: '-userCount', 'page[limit]': 20, include: 'mappings',
                }, ctx)));
                const ok = lists.filter((x) => x.status === 'fulfilled').map((x) => x.value);
                if (!ok.length) throw lists[0].reason;
                const items = ok.flatMap(({ data, included }) => data.map((d) => normalizeKitsu(d, included)));
                const seen = new Set();
                return items.filter((a) => a.country === 'CN' && !seen.has(a.ids.kitsu) && seen.add(a.ids.kitsu));
            }, providers);
            if (!r.value.length) throw new SourceError('API metadata tidak mengembalikan donghua yang sedang tayang.', { kind: 'not_found', source: r.provider });
            return { provider: r.provider, items: r.value };
        },

        /**
         * Satu anime yang judulnya PERSIS cocok (bukan sekadar hasil teratas — salah season lebih buruk
         * daripada tidak ada). Cocok di judul tanpa penanda season → dikembalikan TANPA id supaya
         * tidak "membajak" identitas anime (frontend akan mencari id-nya sendiri).
         */
        async findByTitle(title, ctx = {}) {
            const q = cleanText(title);
            if (!q) return null;
            const { main, alt } = bracketParts(q);
            const keys = new Set([q, main, alt].filter(Boolean).map(titleKey));
            const baseKeys = new Set([stripSeason(main), stripSeason(alt)].filter(Boolean).map(titleKey));
            const r = await firstProvider(async (p) => {
                if (p === 'kitsu') {
                    const entries = await kitsuFind(q, ctx, 5);
                    const exact = pickExactKitsu(entries, keys);
                    if (exact) return exact;
                    const loose = pickExactKitsu(entries, baseKeys);
                    return loose ? { ...loose, ids: { anilist: null, mal: null, kitsu: null } } : null;
                }
                const items = await SEARCHERS[p](q, ctx, 5);
                const exact = pickExact(items, keys);
                if (exact) return exact;
                const loose = pickExact(items, baseKeys);
                return loose ? { ...loose, ids: { anilist: null, mal: null, kitsu: null } } : null;
            });
            return r.value;
        },

        /** Detail by id: kind = kitsu | mal | anilist. */
        async getById(kind, id, ctx = {}) {
            if (kind === 'kitsu') {
                const { data, included } = await kitsuGet(`/anime/${id}`, { include: 'mappings' }, ctx);
                return data[0] ? normalizeKitsu(data[0], included) : null;
            }
            if (kind === 'mal') {
                // Jikan dihapus → id MAL dicari lewat AniList (field idMal).
                const data = await anilistQuery(ANILIST_MEDIA_QUERY, { idMal: id }, ctx);
                return data?.Media ? normalizeAniList(data.Media) : null;
            }
            if (kind === 'anilist') {
                const data = await anilistQuery(ANILIST_MEDIA_QUERY, { id }, ctx);
                return data?.Media ? normalizeAniList(data.Media) : null;
            }
            return null;
        },

        /**
         * Poster pengganti (di-cache 24 jam; "tidak ketemu" 6 jam). Hanya GAMBAR yang dipakai — id
         * tidak ditempel karena judul bisa cocok ke season lain. Urutan:
         *   1. Kitsu      — judul (+ bagian dalam kurung, + tanpa penanda season) cocok persis (maks 2 request)
         *   2. Bangumi    — judul Mandarin (dari resolveNative(): halaman seri situs sumber) cocok persis
         *   3. MangaBaka  — cover manhua/novel sumber, judul cocok persis (pilihan terakhir)
         * @param {string} title
         * @param {{resolveNative?: () => Promise<string|null>}} [opts]  dipanggil hanya bila Kitsu tidak menemukan
         * @returns {Promise<{image: string|null, banner: string|null, provider?: string}|null>}
         */
        /**
         * Poster yang SUDAH ada di cache — pembacaan sinkron, tanpa jaringan (putaran 30).
         *
         * `withSafeImages` memakai ini lebih dulu supaya judul yang posternya pernah ditemukan
         * langsung tampil, tanpa ikut memakan anggaran waktu enrichment. Nilai `null` (sudah
         * dicari & memang tidak ada) sengaja TIDAK dibedakan di sini: pemanggil tetap boleh
         * mencoba lagi lewat lookupImage yang menghormati TTL "tidak ketemu".
         * @param {string} title
         * @returns {{image: string, banner: string|null}|null}
         */
        cachedImage(title) {
            const t = cleanText(title);
            if (!t) return null;
            try {
                const hit = cache.get(`meta:img:${titleKey(t)}`);
                return hit?.image ? hit : null;
            } catch {
                return null;
            }
        },

        /**
         * Putaran 34 — pencarian poster TAHAP CEPAT (TVmaze saja), untuk SEMUA judul lebih dulu.
         *
         * Kenapa dipisah dari `lookupImage`:
         *
         * AniList dijeda 2,1 dtk per request (~30 req/menit) dan bisa memakai 3 query. Dengan
         * `enrichConcurrency` worker, beberapa judul pertama langsung menyandera SEMUA worker
         * selama ±25 dtk; judul di antrean belakang tidak pernah mulai, sehingga posternya tetap
         * kosong meski datanya ADA di TVmaze (mis. "Dao of the Bizarre Immortal" → show 96376
         * dengan AKA persis). Memindahkan TVmaze ke ujung/depan rantai TIDAK cukup, karena
         * rantai tetap berjalan per judul.
         *
         * Karena itu `withSafeImages` memakai dua fase:
         *   fase 1 (ini): TVmaze untuk SEMUA judul — cepat (500 ms/request), tanpa batas ketat;
         *   fase 2       : `lookupImage` (Kitsu→Bangumi→MangaBaka→AniList) hanya untuk sisanya.
         * Hasil fase 1 ditulis ke cache yang sama, jadi tidak ada pekerjaan ganda.
         *
         * @param {string} title
         * @param {object} [ctx]
         * @returns {Promise<{image: string, provider: string}|null>}
         */
        async lookupImageFast(title, ctx = {}) {
            if (!posterSources.has('tvmaze')) return null;
            const t = cleanText(title);
            if (!t) return null;
            const key = `meta:img:${titleKey(t)}`;
            /*
             * `peek` mengembalikan ENTRI cache apa adanya (`{value, expires, ...}`), bukan nilainya.
             * Jangan pakai `.image` di sini — nilai sebenarnya ada di `.value`.
             */
            const entry = cache.peek?.(key);
            const cached = entry?.value;
            if (cached && cached !== UNCERTAIN_MISS) return cached.image ? cached : null;
            if (cached === UNCERTAIN_MISS) return null;
            /*
             * HANYA HIT YANG DISIMPAN.
             *
             * Fase cepat ini baru mencoba SATU sumber (TVmaze). Kalau kegagalannya ikut ditulis
             * sebagai "tidak ada poster" dengan TTL 6 jam, fase 2 (Kitsu→Bangumi→MangaBaka→
             * AniList) dan permintaan berikutnya akan membaca entri itu dan TIDAK PERNAH mencoba
             * rantai lengkap — poster yang sebenarnya ada di AniList jadi hilang berjam-jam.
             * Itu persis kelas bug "sebagian muncul, kadang hilang lagi" yang sedang diperbaiki.
             */
            const { main, alt } = bracketParts(t);
            const leadBracket = /^\s*[[(]([^\])]+)[\])]\s*(.+)$/.exec(t);
            const core = leadBracket ? cleanText(leadBracket[2]) : '';
            const coreAlt = leadBracket ? cleanText(leadBracket[1]) : '';
            const fullKeys = new Set([t, main, alt, core, coreAlt].filter(Boolean).map(titleKey));
            const baseKeys = new Set([stripSeason(main), stripSeason(alt), stripSeason(core)].filter(Boolean).map(titleKey));
            let img = null;
            try {
                img = await tvmazePoster([t, main, alt, core].filter(Boolean), fullKeys, baseKeys, ctx);
            } catch (err) {
                if (isAbort(err)) throw err;
                return null; // gagal jaringan ≠ poster tidak ada; fase 2 masih menyusul
            }
            if (!img) return null;
            const hit = { image: img, banner: null, provider: 'tvmaze' };
            cache.set(key, hit, CACHE.metadataTtlMs);
            return hit;
        },

        async lookupImage(title, ctx = {}, { resolveNative, skipAnilist = false } = {}) {
            const t = cleanText(title);
            if (!t) return null;
            const key = `meta:img:${titleKey(t)}`;
            /*
             * Putaran 31 — TTL per nilai:
             *   poster ditemukan  → metadataTtlMs (24 jam)
             *   tidak ada, pasti  → metadataMissTtlMs (6 jam)
             *   tidak pasti       → metadataMissTtlMs / 12 (30 menit), supaya poster yang tertahan
             *                       rate limit AniList tidak hilang berjam-jam
             */
            const ttlFor = ttlForImage;
            const produce = async () => {
                const { main, alt } = bracketParts(t);
                const base = stripSeason(main);
                /*
                 * Putaran 31 — kurung di DEPAN judul.
                 *
                 * `bracketParts` hanya mengenali kurung di akhir (`"Judul [Alt]"`), sehingga
                 * `"[Martial Universe] Wu Dong Qian Kun Season 7"` tidak pernah dipecah: yang
                 * dicari hanya bentuk ber-kurung itu (yang tidak ada di katalog mana pun).
                 * Isi kurung di depan dibuang agar judul aslinya ikut dicari; judul alternatif
                 * di dalamnya tetap dipakai sebagai kunci pencocokan.
                 */
                const leadBracket = /^\s*[[(]([^\])]+)[\])]\s*(.+)$/.exec(t);
                const core = leadBracket ? cleanText(leadBracket[2]) : '';
                const coreAlt = leadBracket ? cleanText(leadBracket[1]) : '';
                const coreBase = stripSeason(core);
                const fullKeys = new Set([t, main, alt, core, coreAlt].filter(Boolean).map(titleKey));
                const baseKeys = new Set([base, stripSeason(alt), coreBase].filter(Boolean).map(titleKey));
                const toHit = (a) => (a?.image ? { image: a.image, banner: a.banner, provider: 'kitsu' } : null);
                let failure = null;
                /**
                 * Putaran 31 — AniList gagal (biasanya rate limit) berarti kita TIDAK TAHU apakah
                 * posternya ada. Kalau hasil "tidak ada" disimpan dengan TTL 6 jam, poster yang
                 * sebenarnya tersedia akan hilang berjam-jam: persis gejala "sebagian muncul,
                 * kadang hilang lagi". Ditandai di sini supaya pemanggil bisa memakai TTL pendek.
                 */
                let lastResortFailed = false;
                /**
                 * `quiet` menelan kegagalan satu sumber lalu lanjut ke sumber berikutnya.
                 * Putaran 30: penampung kegagalannya bisa dipisah (`sink`). Kegagalan sumber
                 * UTAMA berarti "poster mungkin ada, kita cuma gagal mencarinya" → jangan cache
                 * `null`. Kegagalan CADANGAN TERAKHIR (AniList) tidak boleh membatalkan hasil,
                 * karena AniList memang ketat rate limit; kalau dilempar, cache `null` tak pernah
                 * ditulis dan setiap request mengulang seluruh rantai.
                 */
                const quiet = async (fn, sink = { get: () => failure, set: (err) => { failure ||= err; } }) => {
                    try {
                        return await fn();
                    } catch (err) {
                        if (isAbort(err)) throw err;
                        sink.set(err); // satu sumber poster gagal → coba sumber berikutnya
                        return null;
                    }
                };

                if (posterSources.has('kitsu')) {
                    const first = await quiet(() => kitsuFind(t, ctx, 5, { light: true }));
                    const exact = pickExactKitsu(first || [], fullKeys) || pickExactKitsu(first || [], baseKeys);
                    if (exact) return toHit(exact);
                    const second = alt || (titleKey(base) !== titleKey(main) ? base : '');
                    if (second) {
                        const more = await quiet(() => kitsuFind(second, ctx, 5, { light: true }));
                        const hit = toHit(pickExactKitsu(more || [], fullKeys) || pickExactKitsu(more || [], baseKeys));
                        if (hit) return hit;
                    }
                }
                const native = resolveNative ? await quiet(resolveNative) : null;
                if (native && posterSources.has('bangumi')) {
                    const img = await quiet(() => bangumiPoster(native, ctx));
                    if (img) return { image: img, banner: null, provider: 'bangumi' };
                }
                if (posterSources.has('mangabaka')) {
                    const img = await quiet(() => mangabakaPoster([native, main, alt].filter(Boolean), ctx));
                    if (img) return { image: img, banner: null, provider: 'mangabaka' };
                }
                /*
                 * Putaran 30: AniList sebagai cadangan TERAKHIR. Tanpa ini judul donghua yang
                 * tidak punya padanan persis di Kitsu/Bangumi/MangaBaka berakhir `null`
                 * (placeholder) — persis keluhan "thumbnail hanya sebagian yang muncul".
                 * Ditaruh paling akhir karena Kitsu/Bangumi memberi gambar yang lebih spesifik
                 * (poster seri/situs) dan lebih murah; AniList hanya menutup sisa yang kosong.
                 */
                /*
                 * Putaran 33 — AniList dan TVmaze dijalankan PARALEL.
                 *
                 * Sebelumnya keduanya berurutan (AniList dulu, TVmaze sesudahnya). Itu tidak
                 * pernah berhasil di produksi: AniList wajib dijeda 2,1 dtk per request
                 * (~30 req/menit) dan bisa memakai 3 query, sehingga satu judul saja butuh
                 * >6 dtk. `enrichBudgetMs` hanya 4,5 dtk, jadi TVmaze di ujung rantai TIDAK
                 * PERNAH sempat dipanggil — persis gejala "poster tetap kosong padahal TVmaze
                 * punya datanya". Keduanya sama-sama cadangan, jadi tidak ada alasan AniList
                 * harus selesai dulu; menunggu bersamaan membuat TVmaze terjangkau anggaran.
                 *
                 * AniList tetap menang bila keduanya menemukan poster (poster seri lebih
                 * spesifik daripada TVmaze).
                 */
                /*
                 * Putaran 34 — TVmaze DULU, AniList sesudahnya.
                 *
                 * Riwayat bug ini (supaya tidak diulang):
                 *   1. Berurutan AniList → TVmaze: TVmaze tak pernah tercapai.
                 *   2. `Promise.all`: tetap gagal — menunggu yang paling lambat (AniList).
                 *   3. "Yang cepat menang" (`firstImage`): TVmaze memang menang bila ia
                 *      MENEMUKAN poster, tetapi bila TVmaze nihil, worker tetap tertahan
                 *      menunggu AniList ±25 dtk. Dengan 6 worker dan belasan judul, judul
                 *      di antrean belakang tidak pernah mulai sama sekali → tetap kosong.
                 *
                 * TVmaze murah dan cepat (dijeda 300 ms, tanpa batas ketat) sedangkan AniList
                 * dijeda 2,1 dtk/request. Jadi TVmaze dicoba LEBIH DULU untuk semua judul:
                 * setiap judul mendapat kesempatan TVmaze di dalam anggaran, dan AniList baru
                 * dipakai untuk yang masih kosong. AniList tetap berjalan (di latar) sehingga
                 * cache-nya terisi untuk permintaan berikutnya.
                 */
                const hasAniList = posterSources.has('anilist');
                if (hasAniList && !skipAnilist) {
                    /*
                     * Putaran 30: kegagalan di sini TIDAK boleh membatalkan hasil "tidak ada
                     * poster". AniList membatasi ketat (~30 req/menit); kalau kegagalannya
                     * dilempar, cache `null` tidak pernah ditulis, sehingga SETIAP permintaan
                     * berikutnya mengulang seluruh rantai untuk judul yang sama — memperparah
                     * rate limit dan memperlambat beranda.
                     */
                    const img = await quiet(
                        () => anilistPoster([t, main, alt, native, core].filter(Boolean), fullKeys, baseKeys, ctx),
                        { get: () => null, set: () => { lastResortFailed = true; } },
                    );
                    if (img) return { image: img, banner: null, provider: 'anilist' };
                }
                /*
                 * Ada sumber UTAMA yang gagal (bukan sekadar tidak ketemu) → jangan cache
                 * "tidak ada poster" 6 jam, supaya percobaan berikutnya masih bisa menemukannya.
                 */
                if (failure) throw failure;
                /*
                 * Tidak ada poster ditemukan. Kalau cadangan TERAKHIR gagal (bukan sekadar tidak
                 * cocok), anggap belum pasti: pemanggil memberi TTL pendek lewat penanda ini.
                 */
                if (lastResortFailed) return UNCERTAIN_MISS;
                return null;
            };
            /*
             * Putaran 34 — `skipAnilist` dipakai `withSafeImages` untuk tahap cepat.
             *
             * Tahap cepat hanya memakai sumber yang murah (Kitsu/Bangumi/MangaBaka). Hasil
             * "tidak ada" TIDAK boleh ditulis ke cache di sini: AniList belum dicoba, dan TTL
             * miss 6 jam akan memblokir tahap berikutnya — poster yang sebenarnya tersedia
             * hilang berjam-jam.
             */
            if (skipAnilist) {
                /*
                 * Tahap murah: HANYA HIT yang disimpan (TTL 24 jam). Miss → TTL 0 → tidak
                 * ditulis, karena AniList belum dicoba dan TTL miss 6 jam akan memblokir tahap
                 * berikutnya (poster yang sebenarnya ada hilang berjam-jam).
                 *
                 * Tetap lewat `cache.wrap` (bukan panggilan langsung) supaya dedup in-flight
                 * bawaan tetap berlaku: kalau beberapa tahap meminta judul yang sama, hanya
                 * SATU permintaan jaringan yang dijalankan.
                 */
                const w = await cache.wrap(key, { ttl: (v) => (v?.image ? CACHE.metadataTtlMs : 0) }, produce);
                const v = w?.value;
                return v && v !== UNCERTAIN_MISS && v.image ? v : null;
            }
            const r = await cache.wrap(key, { ttl: ttlFor }, produce);
            // Penanda "belum pasti" tidak boleh bocor ke pemanggil: tetap `null` (placeholder).
            return r.value === UNCERTAIN_MISS ? null : r.value;
        },
    };
}
