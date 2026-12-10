/**
 * Kazanime backend — sources/animeku.js
 * Adapter AnimeKu (https://ww2.animeku.lol) — WordPress dengan tema kustom `aku-*`.
 *
 * Struktur diverifikasi dari HTML asli (23 Okt 2026) yang tersimpan sebagai fixture:
 *   server/test/fixtures/animeku-{home,list,series,episode,baru,selesai,favorit}.html
 *
 *   - Beranda     : article.aku-rel-sel (rilis terbaru) → a[href="/play/<slug>-episode-N-<id>/"],
 *                   b.aku-rel-eps ("EP 6"), span.aku-rel-judul (judul seri);
 *                   article.aku-sel (kartu seri) → a.aku-bing[href="/<slug>-<id>/"], span.aku-eps,
 *                   span.aku-nilai (skor), h3 a (judul).
 *   - Daftar      : halaman nav "Baru/Ongoing/Selesai/Favorit/Movie" memakai artikel yang sama
 *                   (`article.aku-sel`, 30 per halaman) + paginasi `nav.aku-hal a[href*="/page/"]`.
 *                   Path tiap halaman memuat token acak (`/baru-utnwb9y/`) → dideteksi dari menu.
 *   - Halaman seri: h1 ("Nonton … Sub Indo HD"), .aku-cap span (jumlah episode/status/studio/skor),
 *                   .aku-fakta-b (kunci–nilai), .aku-cerita (sinopsis),
 *                   daftar episode .aku-epwrap .aku-eplist a[href].
 *   - Episode     : h1.aku-nama-eps ("Nonton … Episode N Sub Indo HD"),
 *                   player .aku-layar iframe[src], tautan "Semua episode" a.aku-link.
 *                   Tidak ada daftar unduhan → downloads: [].
 *
 * Genre: arsip genre ADA dan bisa dibuka lewat slug saja (`/genre/aksi/` → dialihkan situs
 * ke `/genre/aksi-<token>/`, 30 kartu + paginasi; dicek 24 Okt 2026 lewat sampler Actions).
 * Tidak ada halaman indeks genre (`/genre/` 404), jadi dipakai daftar `GENRE_CATALOG` berisi
 * slug Indonesia yang benar-benar 200 dan berisi kartu. Genre di luar daftar → bad_request.
 *
 * Donghua: situs mengunggah donghua Sub Indo (mis. seri Douluo Dalu), tetapi TIDAK punya
 * kategori donghua (`/genre/donghua/` 404, kata "donghua" 0 kemunculan di HTML — probe
 * 24 Okt 2026, bukti di `docs/DONGHUA.md`). `/negara/china-n5z6n97/` balas 200 dengan 0 kartu, dan halaman seri
 * donghua pun diberi label "Negara: Japan". Karena itu daftar donghua AnimeKu di sini
 * disusun dengan mencari judul donghua yang sedang tayang (metadata AniList, negara CN)
 * di pencarian situs lalu hanya memakai kartu yang judulnya cocok — bukan kategori situs.
 *
 * Situs memblokir User-Agent browser dari IP pusat data, tetapi menerima User-Agent bot
 * jujur (KazanimeBot). Tidak ada penyamaran UA, rotasi proxy, atau solver challenge.
 * Klaim Sub Indo hanya dari halaman episode itu sendiri (lib/subtitle-evidence.js).
 */
import { makeAnime, makeEpisode, makeEpisodeList } from '../lib/anime.js';
import { applySubtitleEvidence } from '../lib/subtitle-evidence.js';
import { SourceError, notFound } from '../lib/errors.js';
import { encodeSlug } from '../lib/slug.js';
import { mapLimit } from '../lib/concurrency.js';
import { posterOrNull } from '../lib/placeholder-image.js';
import {
    absoluteUrl, cleanText, clip, firstInt, parseEpisodeNumber, parseFormat,
    parseScore10, parseStatus, parseYear, stripSeason, titleKey,
} from '../lib/text.js';

export const ID = 'animeku';
export const NAME = 'AnimeKu';

export const POLICY = Object.freeze({
    robots: true,
    imagePolicy: 'unknown',
    tos: Object.freeze({
        url: null,
        reviewedAt: '2026-10-23',
        verdict: 'unknown',
        note: 'Belum ada halaman ToS/DMCA yang tertinjau; robots.txt kosong (izinkan semua) saat diperiksa 23 Okt 2026. '
            + 'Situs membalas 403 untuk User-Agent browser dari IP pusat data, tetapi menerima User-Agent bot jujur. '
            + 'Gerbang robots mengikuti SCRAPER_ROBOTS_MODE (default off); 403/429/challenge tidak diulang.',
    }),
});

/** Slug bagian path: huruf kecil, angka, titik, garis. Unicode (mis. "☆") tidak didukung. */
const SLUG_RE = /^[a-z0-9][a-z0-9._-]{0,118}$/;
const EPISODE_SLUG_RE = /-episode-\d+-[a-z0-9]+$/;

/**
 * Halaman daftar (urutan) yang tersedia di menu situs. `path` adalah nilai yang teramati
 * 23 Okt 2026; token acak bisa berubah, jadi adapter lebih dulu membaca menu beranda.
 */
/**
 * Urutan bagian di halaman Jelajah + halaman daftar asalnya.
 * `nav` dipakai untuk membaca menu beranda (token acak bisa berubah); entri turunan
 * (`populer`) memakai halaman daftar lain, jadi `nav` sengaja kosong.
 *
 * Situs tidak punya halaman genre, jadwal, maupun "coming soon" (dicek 23 Okt 2026:
 * /genre/, /genres/, /jadwal/, /upcoming/, /populer/ → 404; sitemap juga tidak ada),
 * jadi ketiganya tidak dibuat di sini — bagian Coming Soon di halaman Jelajah memakai
 * metadata AniList dan diberi label sumbernya.
 */
const FILTERS = Object.freeze([
    { id: 'baru', label: 'Terbaru', nav: /^baru$/i, path: '/baru-utnwb9y/' },
    { id: 'populer', label: 'New Anime Populer', nav: null, base: 'baru', path: '/baru-utnwb9y/', sort: 'rating' },
    { id: 'favorit', label: 'Top Favorit', nav: /^favorit$/i, path: '/favorit-sixkqhv/' },
    { id: 'selesai', label: 'Complete', nav: /^selesai$/i, path: '/selesai-bjyzaqn/' },
    { id: 'ongoing', label: 'Ongoing', nav: /^ongoing$/i, path: '/jalan-uf5ms8g/' },
    { id: 'film', label: 'Movie', nav: /^movie$/i, path: '/film-anime-6d23pb8/' },
]);

const NAV_TTL_MS = 6 * 60 * 60 * 1000;
/**
 * Batas pencarian donghua: tiap kueri = satu request ke situs (jeda ~1 dtk/host).
 * 3 kueri (bukan 5) karena setiap kueri menambah ~1,5 dtk ke respons; tiga seed
 * sudah cukup untuk mengisi panel beranda (24 Okt 2026).
 */
const DONGHUA_QUERIES = 3;
const DONGHUA_CONCURRENCY = 3;
const DONGHUA_LIMIT = 24;

/**
 * Judul donghua populer sebagai jaring pengaman (24 Okt 2026).
 *
 * Kenapa perlu: daftar donghua situs **tidak bisa** diambil dari arsip (tidak ada kategori
 * donghua; `/negara/china-n5z6n97/` kosong) sehingga judul harus dicari satu per satu.
 * Kalau metadata AniList sedang tidak tersedia — atau judul yang sedang tayang belum ada
 * di situs — pencarian hanya berisi judul yang tidak cocok dan bagian Donghua jadi kosong
 * (terbukti di produksi: `filter=donghua` mengembalikan 0 item). Seed ini membuat bagian
 * itu tetap berisi judul nyata yang memang ada di AnimeKu (mis. Douluo Dalu → 7 seri).
 */
export const DONGHUA_SEEDS = Object.freeze([
    // Terverifikasi ada di AnimeKu: pencarian "Douluo Dalu" → 7 seri (24 Okt 2026).
    'Douluo Dalu',
    // Terverifikasi ada di AnimeKu: pencarian "Doupo Cangqiong" (judul asli Battle Through the
    // Heavens) → 5 seri. Judul Inggrisnya **tidak** ditemukan — situs memakai romanisasi China
    // (dicek 24 Okt 2026: "Battle Through the Heavens" → daftar umum, bukan hasil cari).
    'Doupo Cangqiong',
    // Belum ada di situs saat dicek ("Wanmei Shijie"/"Perfect World" → daftar umum). Tetap
    // dipertahankan sebagai kueri murah: kalau situs menambahkannya, kartunya muncul sendiri;
    // kartu yang tidak cocok dibuang oleh aturan `related`.
    'Perfect World',
]);

function siteUrl(value, base) {
    const url = absoluteUrl(value, base);
    if (!url) return null;
    try {
        const parsed = new URL(url);
        if (parsed.origin !== new URL(base).origin) return null;
        parsed.hash = '';
        return parsed.href;
    } catch {
        return null;
    }
}

function imageSrc($img, base) {
    const value = $img.attr('src') || $img.attr('data-src');
    if (!value || value.startsWith('data:')) return null;
    /*
     * AnimeKu memakai `.../themes/animekulol/assets/kosong.png` untuk judul tanpa poster.
     * URL itu truthy, jadi dulu lolos sebagai "punya gambar": kartu tampil sebagai kotak
     * kosong dan pencarian poster pengganti tidak pernah dijalankan. Dikembalikan sebagai
     * null supaya enrichment mencari poster sungguhan.
     */
    return posterOrNull(absoluteUrl(value, base) || null);
}

/** "Nonton <judul> Sub Indo HD" → judul. */
function cleanTitle(value) {
    return cleanText(value)
        .replace(/^nonton\s+/i, '')
        .replace(/\s+(?:sub\s*indo|subtitle\s+indonesia)(?:\s+hd)?\s*$/i, '')
        .trim();
}

/** `/play/<slug>-episode-<n>-<id>/` → slug (host dan prefix harus tepat). */
export function episodeSlugFromUrl(value, base) {
    try {
        const url = new URL(value, base);
        if (url.origin !== new URL(base).origin) return null;
        const parts = url.pathname.split('/').filter(Boolean);
        if (parts.length !== 2 || parts[0] !== 'play') return null;
        const slug = decodeURIComponent(parts[1]).toLowerCase();
        return EPISODE_SLUG_RE.test(slug) && SLUG_RE.test(slug) ? slug : null;
    } catch {
        return null;
    }
}

/** `/<slug>-<id>/` (bukan /play/, /page/, /abjad/) → slug seri. */
export function seriesSlugFromUrl(value, base) {
    try {
        const url = new URL(value, base);
        if (url.origin !== new URL(base).origin) return null;
        const parts = url.pathname.split('/').filter(Boolean);
        if (parts.length !== 1) return null;
        const slug = decodeURIComponent(parts[0]).toLowerCase();
        if (['abjad', 'genre', 'negara', 'page', 'contact', 'disclaimer', 'dmca', 'privacy-policy',
            'terms', 'favorit', 'film-anime', 'jalan', 'selesai', 'baru'].includes(slug)) return null;
        return SLUG_RE.test(slug) ? slug : null;
    } catch {
        return null;
    }
}

/**
 * Kartu beranda & halaman daftar: rilis terbaru (episode) dan kartu seri.
 * @returns {{series: object[], episodes: object[]}}
 */
export function parseCards($, base) {
    const series = [];
    $('article.aku-sel').each((_, el) => {
        const card = $(el);
        const anchor = card.find('a.aku-bing[href]').first();
        const url = siteUrl(anchor.attr('href'), base);
        const slug = url ? seriesSlugFromUrl(url, base) : null;
        if (!slug) return;
        const title = cleanText(card.find('h3 a').first().text()) || cleanText(anchor.find('img').first().attr('alt'));
        if (!title) return;
        series.push({
            slug,
            kind: 'series',
            url,
            title,
            image: imageSrc(anchor.find('img').first(), base),
            latestEpisode: parseEpisodeNumber(cleanText(card.find('.aku-eps').first().text())),
            score: parseScore10(cleanText(card.find('.aku-nilai').first().text())),
        });
    });

    const episodes = [];
    $('article.aku-rel-sel').each((_, el) => {
        const card = $(el);
        const anchor = card.find('a[href*="/play/"]').first();
        const url = siteUrl(anchor.attr('href'), base);
        const slug = url ? episodeSlugFromUrl(url, base) : null;
        if (!slug) return;
        const title = cleanText(card.find('.aku-rel-judul').first().text()) || cleanText(anchor.find('img').first().attr('alt'));
        if (!title) return;
        episodes.push({
            slug,
            kind: 'episode',
            url,
            title,
            image: imageSrc(card.find('img').first(), base),
            latestEpisode: parseEpisodeNumber(cleanText(card.find('.aku-rel-eps').first().text())),
        });
    });
    return { series, episodes };
}

function parseEpisodeRows($, base) {
    const rows = [];
    $('.aku-epwrap .aku-eplist a[href]').each((_, el) => {
        const anchor = $(el);
        const url = siteUrl(anchor.attr('href'), base);
        if (!url) return;
        const label = cleanText(anchor.text());
        const number = (/^\d{1,4}$/.test(label) ? Number.parseInt(label, 10) : null)
            || parseEpisodeNumber(label) || parseEpisodeNumber(url);
        if (!number) return;
        rows.push({ number, title: label, url });
    });
    return makeEpisodeList(rows);
}

function facts($) {
    const values = {};
    $('.aku-fakta-b').each((_, el) => {
        const box = $(el);
        const key = cleanText(box.find('.aku-fakta-k').first().text()).toLowerCase();
        if (!key || values[key]) return;
        values[key] = cleanText(box.find('.aku-fakta-v').first().text());
    });
    return values;
}

/** Halaman seri → anime + daftar episode. */
export function parseSeriesPage($, base, ref) {
    const rows = parseEpisodeRows($, base);
    const title = cleanTitle($('h1').first().text());
    if (!title || !rows.length) return null;
    const info = facts($);
    const caps = $('.aku-cap span').map((_, el) => cleanText($(el).text())).get();
    const episodesLabel = caps.find((text) => /episode/i.test(text)) || '';
    const statusLabel = caps.find((text) => /airing|selesai|tamat|ongoing/i.test(text)) || info.status || '';
    const studioLabel = caps.find((text) => /studio|production|animation/i.test(text) && text !== statusLabel) || info.studio || '';
    const scoreLabel = caps.find((text) => /★|score/i.test(text)) || '';
    const anime = makeAnime({
        title,
        titleAlt: '',
        image: imageSrc($('.aku-kepala-gbr img').first(), base)
            || absoluteUrl($('meta[property="og:image"]').attr('content'), base),
        description: cleanText($('.aku-cerita').first().text()) || cleanText($('.aku-ringkas').first().text()),
        genres: info.genre ? info.genre.split(',').map((g) => cleanText(g)).filter(Boolean) : [],
        studios: studioLabel ? [studioLabel] : [],
        status: parseStatus(statusLabel),
        format: parseFormat(info.tipe || info.type || ''),
        year: parseYear(info.tahun || info.year || info.rilis || ''),
        score: parseScore10(scoreLabel) || parseScore10(caps.find((text) => /^\d+(?:[.,]\d+)?$/.test(text)) || ''),
        latestEpisode: rows[rows.length - 1].number,
        episodes: firstInt(episodesLabel) || rows.length,
        country: 'JP',
        slug: encodeSlug(ID, ref.slug),
        source: ID,
        url: `${base}/${ref.slug}/`,
    });
    if (!anime.slug) return null;
    return { anime, episodeList: rows };
}

/** Tautan "Semua episode" di halaman episode → URL seri. */
export function seriesUrlFromEpisode($, base) {
    let found = null;
    $('a.aku-link[href]').each((_, el) => {
        const anchor = $(el);
        if (!/semua episode/i.test(cleanText(anchor.text()))) return;
        found = siteUrl(anchor.attr('href'), base);
    });
    return found;
}

/** Halaman episode: player publik + bukti bahasa dari judul episode itu sendiri. */
export function parseEpisodePage($, base) {
    const servers = [];
    const seen = new Set();
    $('.aku-layar iframe[src], .aku-layar video source[src]').each((_, el) => {
        const node = $(el);
        const url = absoluteUrl(node.attr('src'), base);
        if (!url || seen.has(url)) return;
        seen.add(url);
        const label = cleanText(node.attr('title')) || `Server ${servers.length + 1}`;
        servers.push({ name: clip(label, 40), url });
    });

    const title = cleanText($('h1.aku-nama-eps').first().text()) || cleanText($('h1').first().text());
    const downloads = [];
    const evidence = applySubtitleEvidence(servers, {
        title,
        pageText: $('.aku-fakta').first().text(),
        labels: servers.map((server) => server.name),
        downloads,
    });
    return {
        title: cleanTitle(title),
        episode: parseEpisodeNumber(title) || parseEpisodeNumber($('link[rel="canonical"]').attr('href')),
        url: siteUrl($('link[rel="canonical"]').attr('href'), base),
        seriesUrl: seriesUrlFromEpisode($, base),
        servers: evidence.servers,
        subtitleEvidence: evidence.evidence,
        subtitleEvidenceDetail: evidence.detail,
        downloads,
        episodeList: parseEpisodeRows($, base),
    };
}

/**
 * Genre AnimeKu (24 Okt 2026) — slug arsip yang diverifikasi: `/genre/<slug>/` membalas 200
 * dan berisi kartu (30/halaman). Slug yang 404 atau arsipnya kosong TIDAK dimasukkan supaya
 * tombol genre tidak pernah menuntun ke halaman kosong:
 *   - 404: sci-fi, mahou-shoujo, kehidupan-sehari-hari, sekolah, laga
 *   - 200 tetapi 0 kartu: josei
 * Menambah genre baru cukup menambah satu baris di sini (label mengikuti situs).
 */
export const GENRE_CATALOG = Object.freeze([
    { id: 'aksi', label: 'Aksi' },
    { id: 'animasi', label: 'Animasi' },
    { id: 'drama', label: 'Drama' },
    { id: 'ecchi', label: 'Ecchi' },
    { id: 'fantasi', label: 'Fantasi' },
    { id: 'horor', label: 'Horor' },
    { id: 'isekai', label: 'Isekai' },
    { id: 'komedi', label: 'Komedi' },
    { id: 'mecha', label: 'Mecha' },
    { id: 'misteri', label: 'Misteri' },
    { id: 'musik', label: 'Musik' },
    { id: 'olahraga', label: 'Olahraga' },
    { id: 'petualangan', label: 'Petualangan' },
    { id: 'psikologis', label: 'Psikologis' },
    { id: 'romantis', label: 'Romantis' },
    { id: 'seinen', label: 'Seinen' },
    { id: 'sejarah', label: 'Sejarah' },
    { id: 'shoujo', label: 'Shoujo' },
    { id: 'shounen', label: 'Shounen' },
    { id: 'slice-of-life', label: 'Slice of Life' },
    { id: 'supernatural', label: 'Supernatural' },
    { id: 'thriller', label: 'Thriller' },
    { id: 'vampir', label: 'Vampir' },
]);

/** Paginasi `nav.aku-hal` → { hasNext, lastPage, nextPath }. */
export function parsePagination($, base, currentPath) {
    const basePath = String(currentPath || '/').replace(/\/(?:page\/\d+\/)?$/, '/');
    const numbers = [];
    let next = null;
    $('nav.aku-hal a[href]').each((_, el) => {
        const href = siteUrl($(el).attr('href'), base);
        if (!href) return;
        const m = /\/page\/(\d+)\/?$/.exec(new URL(href).pathname);
        if (!m) return;
        numbers.push(Number.parseInt(m[1], 10));
        if (!next && $(el).hasClass('next')) next = href;
    });
    const lastPage = numbers.length ? Math.max(...numbers) : 1;
    return { nextPath: next, lastPage, basePath };
}

/** Path halaman ke-N (`/baru-x/page/3/`); halaman 1 memakai path dasar. */
export function pagePath(path, page) {
    const clean = String(path || '/').replace(/\/+$/, '');
    return page > 1 ? `${clean}/page/${page}/` : `${clean}/`;
}

export function createAnimeku({ network, createClient, baseUrl }) {
    const base = String(baseUrl || 'https://ww2.animeku.lol').replace(/\/+$/, '');
    const host = new URL(base).hostname;
    const client = createClient(network, {
        source: ID,
        allowedHosts: [host],
        requireExplicitRobots: false,
        cookies: false,
    });

    let navCache = null;

    /** Path halaman daftar dari menu beranda (token acak bisa berubah). */
    async function navPaths(ctx = {}) {
        if (navCache && Date.now() - navCache.at < NAV_TTL_MS) return navCache.paths;
        const paths = Object.fromEntries(FILTERS.map((filter) => [filter.id, filter.path]));
        try {
            const page = await client.html(`${base}/`, ctx);
            page.$('nav.aku-menu a[href]').each((_, el) => {
                const anchor = page.$(el);
                const label = cleanText(anchor.text());
                const url = siteUrl(anchor.attr('href'), base);
                if (!url) return;
                const filter = FILTERS.find((item) => item.nav && item.nav.test(label));
                if (!filter) return;
                const path = new URL(url).pathname;
                if (path && path !== '/') paths[filter.id] = path.endsWith('/') ? path : `${path}/`;
            });
            navCache = { at: Date.now(), paths };
        } catch {
            // Menu gagal dibaca (mis. 403 sesaat) → pakai path yang teramati.
            navCache = { at: Date.now() - NAV_TTL_MS / 2, paths };
        }
        return paths;
    }

    /** Kartu → Anime; slug Unicode (mis. "☆") dilewati karena tidak bisa dipakai di URL. */
    const toAnime = (card) => makeAnime({
        title: card.title,
        image: card.image,
        latestEpisode: card.latestEpisode,
        score: card.score,
        status: card.status || 'ONGOING',
        country: card.country || 'JP',
        slug: encodeSlug(ID, card.slug),
        source: ID,
        url: card.url,
    });

    /** Rilis terbaru: utamakan kartu episode, dipetakan ke slug seri bila judulnya cocok. */
    async function latest(ctx = {}) {
        const page = await client.html(`${base}/`, ctx);
        const { series, episodes } = parseCards(page.$, base);
        const byTitle = new Map(series.map((card) => [titleKey(card.title), card]));
        const seen = new Set();
        const out = [];
        for (const episode of episodes) {
            const match = byTitle.get(titleKey(episode.title));
            const card = match
                ? { ...episode, slug: match.slug, url: match.url, image: episode.image || match.image, title: match.title }
                : episode;
            if (seen.has(card.slug)) continue;
            seen.add(card.slug);
            const anime = toAnime(card);
            if (anime.slug && anime.latestEpisode) out.push(anime);
        }
        return out;
    }

    /**
     * Daftar genre untuk panel Jelajah (permintaan 24 Okt 2026).
     * AnimeKu tidak punya musim, jadi `seasons` selalu kosong.
     */
    async function genres() {
        return { genres: GENRE_CATALOG.map(({ id, label }) => ({ id, label })), seasons: [] };
    }

    return {
        id: ID,
        name: NAME,
        baseUrl: base,
        country: 'JP',
        policy: POLICY,
        supportsBrowse: true,
        /** Dipakai registry saat metadata donghua kosong/gagal (lihat browseDonghua). */
        donghuaSeeds: DONGHUA_SEEDS,

        parseRef(parts) {
            const slug = String(parts[0] || '').toLowerCase();
            return parts.length === 1 && SLUG_RE.test(slug) ? { slug } : null;
        },

        titleHint(ref) {
            return ref.slug.replace(/-[a-z0-9]{5,12}$/, '').replace(/-episode-\d+.*$/, '').replace(/-/g, ' ');
        },

        latest,

        /**
         * Urutan + genre yang tersedia. Genre berasal dari cache panen (atau benih sebelum
         * panen pertama). Panggil `genres()` untuk daftar yang sudah dipanen penuh.
         */
        browseOptions() {
            return {
                filters: [
                    ...FILTERS.map(({ id, label }) => ({ id, label })),
                    { id: 'donghua', label: 'Donghua' },
                ],
                genres: GENRE_CATALOG.map(({ id, label }) => ({ id, label })),
                seasons: [],
            };
        },

        genres,

        /**
         * Halaman daftar: filter = id urutan (baru/ongoing/selesai/favorit/film), halaman 1..N.
         * `genre` = slug dari `GENRE_CATALOG` (aksi, fantasi, …) → arsip `/genre/<slug>/`.
         * @param {{filter?: string, genre?: string, page?: number}} opts
         */
        async browse({ filter = '', genre = '', page = 1 } = {}, ctx = {}) {
            const options = this.browseOptions();
            if (genre) {
                const chosenGenre = GENRE_CATALOG.find((item) => item.id === genre);
                if (!chosenGenre) {
                    throw new SourceError(`Genre "${genre}" tidak tersedia di AnimeKu.`, { kind: 'bad_request', source: ID });
                }
                const path = `genre/${chosenGenre.id}`;
                const target = `${base}/${path}/${page > 1 ? `page/${page}/` : ''}`;
                const res = await client.html(target, ctx);
                const seen = new Set();
                const items = parseCards(res.$, base).series
                    .filter((card) => (seen.has(card.slug) ? false : seen.add(card.slug)))
                    .map((card) => toAnime(card))
                    .filter((anime) => anime.slug && anime.title);
                const pagination = parsePagination(res.$, base, path);
                return {
                    items,
                    page,
                    hasNext: Boolean(pagination.nextPath),
                    filters: options.filters,
                    genres: GENRE_CATALOG.map(({ id, label }) => ({ id, label })),
                    seasons: [],
                    filter: '',
                    genre: chosenGenre.id,
                };
            }
            const chosen = FILTERS.find((item) => item.id === filter) || FILTERS[0];
            const paths = await navPaths(ctx);
            const path = paths[chosen.base || chosen.id] || chosen.path;
            const target = `${base}${pagePath(path, page)}`;
            const res = await client.html(target, ctx);
            // Bagian turunan "New Anime Populer" memakai halaman Baru (rilis terbaru),
            // lalu diurutkan skor tertinggi pada halaman itu — berbeda dari Top Favorit
            // yang memang sudah urut skor untuk seluruh katalog.
            const status = chosen.id === 'selesai' ? 'COMPLETED' : 'ONGOING';
            let cards = parseCards(res.$, base).series;
            if (chosen.sort === 'rating') cards = [...cards].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
            const items = cards
                .map((card) => toAnime({ ...card, status }))
                .filter((anime) => anime.slug && anime.title);
            const pagination = parsePagination(res.$, base, path);
            return {
                items,
                page,
                hasNext: Boolean(pagination.nextPath),
                filters: options.filters,
                genres: options.genres,
                seasons: [],
                filter: chosen.id,
                genre: '',
            };
        },

        /**
         * Donghua yang ada di AnimeKu (24 Okt 2026, permintaan pengguna).
         *
         * Situs tidak punya kategori donghua — `/negara/china-n5z6n97/` dibalas 200 tetapi
         * kosong, dan seri donghua pun dilabeli "Negara: Japan". Jadi daftar ini disusun
         * dari judul donghua yang SEDANG TAYANG (metadata AniList, negara CN) yang dicari
         * di pencarian situs; hanya kartu yang judulnya cocok yang dipakai. Hasilnya bisa
         * kurang lengkap untuk donghua lama — itu batas sumbernya, bukan klaim kami.
         *
         * @param {string[]} titles judul donghua dari metadata
         * @param {object} ctx
         */
        async browseDonghua(titles = [], ctx = {}) {
            const queries = [...new Set((Array.isArray(titles) ? titles : [])
                .map((title) => cleanText(title))
                .filter((title) => title.length >= 4))]
                .slice(0, DONGHUA_QUERIES);
            // Kueri paralel berbatas (24 Okt 2026): urutan hasil tetap seperti urutan kueri,
            // tetapi waktu respons tiap kueri tidak lagi dijumlahkan.
            const fetched = await mapLimit(queries, DONGHUA_CONCURRENCY, async (query) => {
                const url = new URL(`${base}/`);
                url.searchParams.set('s', query);
                try {
                    const page = await client.html(url.href, ctx);
                    return { query, cards: parseCards(page.$, base).series, error: null };
                } catch (error) {
                    return { query, cards: [], error };
                }
            });
            const items = [];
            const seen = new Set();
            let firstError = null;
            for (const { query, cards, error } of fetched) {
                // Satu kueri gagal: pakai hasil kueri lain; error hanya dilempar bila kosong total.
                if (error) {
                    firstError = firstError || error;
                    continue;
                }
                const key = titleKey(stripSeason(query));
                if (!key) continue;
                for (const card of cards) {
                    const cardKey = titleKey(stripSeason(card.title));
                    const related = cardKey === key
                        || (key.length >= 5 && cardKey.includes(key))
                        || (cardKey.length >= 5 && key.includes(cardKey));
                    if (!related) continue;
                    const slug = encodeSlug(ID, card.slug);
                    if (!slug || seen.has(slug)) continue;
                    seen.add(slug);
                    items.push(toAnime({ ...card, country: 'CN' }));
                }
            }
            if (!items.length && firstError) throw firstError;
            return items.slice(0, DONGHUA_LIMIT);
        },

        async search(query, ctx = {}) {
            const url = new URL(`${base}/`);
            url.searchParams.set('s', query);
            const page = await client.html(url.href, ctx);
            const seen = new Set();
            return parseCards(page.$, base).series
                .filter((card) => (seen.has(card.slug) ? false : seen.add(card.slug)))
                .map(toAnime)
                .filter((anime) => anime.slug);
        },

        async getAnime(ref, ctx = {}) {
            if (EPISODE_SLUG_RE.test(ref.slug)) {
                const page = await client.html(`${base}/play/${ref.slug}/`, ctx);
                const parsedEpisode = parseEpisodePage(page.$, base);
                if (parsedEpisode.seriesUrl) {
                    const seriesPage = await client.html(parsedEpisode.seriesUrl, ctx);
                    const seriesRef = { slug: seriesSlugFromUrl(parsedEpisode.seriesUrl, base) || ref.slug };
                    const parsed = parseSeriesPage(seriesPage.$, base, seriesRef);
                    if (parsed) return { ...parsed.anime, episodeList: parsed.episodeList };
                }
                // Fallback: halaman episode memuat tautan seri, tetapi halaman seri gagal diurai.
                const anime = makeAnime({
                    title: parsedEpisode.title || ref.slug.replace(/-/g, ' '),
                    image: null,
                    latestEpisode: parsedEpisode.episode,
                    country: 'JP',
                    slug: encodeSlug(ID, ref.slug),
                    source: ID,
                    url: page.url,
                });
                const list = parsedEpisode.episode ? makeEpisodeList([{
                    number: parsedEpisode.episode,
                    title: parsedEpisode.title,
                    url: page.url,
                }]) : [];
                return { ...anime, episodeList: list };
            }

            const page = await client.html(`${base}/${ref.slug}/`, ctx);
            const parsed = parseSeriesPage(page.$, base, ref);
            if (!parsed) throw new SourceError('Struktur halaman seri AnimeKu tidak dikenali.', { kind: 'parse', source: ID });
            return { ...parsed.anime, episodeList: parsed.episodeList };
        },

        async getEpisode(ref, episode, ctx = {}) {
            const entry = (ctx.anime?.episodeList || []).find((item) => item.number === episode);
            if (!entry?.url) throw notFound(`Episode ${episode} belum tersedia di ${NAME}.`, ID);
            const page = await client.html(entry.url, ctx);
            const parsed = parseEpisodePage(page.$, base);
            if (!parsed.servers.length) {
                throw new SourceError('Halaman episode AnimeKu tidak berisi iframe pemutar publik.', { kind: 'parse', source: ID });
            }
            return makeEpisode({
                episode,
                title: parsed.title || entry.title || '',
                released: entry.released || '',
                url: parsed.url || page.url,
                servers: parsed.servers,
                downloads: parsed.downloads,
            });
        },
    };
}
