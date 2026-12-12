/**
 * Kazanime — round30-donghua-posters.test.js
 * Putaran 30 (8 Des 2026).
 *
 * Permintaan pengguna: *"perbaiki halaman donghua thumbnail hanya sebagian yang muncul"*.
 *
 * Baris Donghua di beranda (`#donghuaGrid`) berasal dari AnimeXin, yang gambarnya diblokir
 * hotlink (`imagePolicy: 'blocked'`) sehingga poster HARUS diganti dari API metadata. Keluhan
 * "sebagian" muncul karena tiga hal sekaligus:
 *
 *  1. **Anggaran waktu terlalu pendek (2500 ms).** Setiap judul butuh beberapa panggilan
 *     berurutan (Kitsu → Bangumi → MangaBaka, kadang + halaman detail untuk judul Mandarin).
 *     Begitu anggaran habis, `withSafeImages` mengirim `image: null` untuk judul yang belum
 *     selesai → placeholder. Diukur pada respons produksi: `"partial": true`.
 *  2. **Pekerjaan yang belum selesai dibuang.** `Promise.race` membuat promise pencarian
 *     diabaikan; cache metadata tetap terisi di belakang, tetapi respons TIDAK pernah mencoba
 *     lagi membaca cache, jadi judul yang sama tampil kosong terus.
 *  3. **Tidak ada cadangan terakhir untuk judul donghua panjang** (mis. "Gu An [One Slash to
 *     the Heavens]") yang tidak punya padanan persis di Kitsu/Bangumi/MangaBaka. AniList punya
 *     katalognya dan host gambarnya (s4.anilist.co) dipakai lintas situs.
 *
 *  4. **Katalog satu sumber tidak ikut mengganti gambar.** `browse()` mengirim URL AnimeXin
 *     mentah ke browser. Header aslinya sudah diperiksa: `animexin.dev/wp-content/...` membalas
 *     **HTTP 403** + `Cross-Origin-Resource-Policy: same-origin` (Cf-Mitigated: challenge), jadi
 *     browser menolak SEMUA kartu → placeholder. Putaran 31 menambahkan `withSafeImages` di
 *     jalur `browse()` (biasa, pencarian, dan donghua).
 *
 * Putaran 31 juga mengembalikan pembuangan gambar asli (percobaan putaran 30 mempertahankannya
 * terbukti salah karena 403 di atas) dan menambahkan kueri AniList TANPA penanda season
 * ("Swallowed Star Season 5" → juga cari "Swallowed Star").
 *
 * Yang TIDAK diubah: `imagePolicy: 'blocked'` tetap tercatat untuk AnimeXin, tanpa proxy/spoof
 * Referer, aturan pencocokan poster tetap "judul harus persis sama", dan `out.partial` tetap
 * dilaporkan (route memakai cache CDN pendek).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { cacheHeadersFor } from '../routes/anime.js';
import { summarizePanels } from '../../js/ui/card.js';
import { createRegistry } from '../sources/index.js';
import { createMetadata } from '../sources/metadata.js';
import { TtlCache } from '../lib/cache.js';
import { SourceError } from '../lib/errors.js';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const TTL = { latestTtlMs: 60000, searchTtlMs: 60000, detailTtlMs: 60000, episodeTtlMs: 60000 };

/** Adapter palsu: satu sumber dengan kebijakan gambar tertentu. */
function stubSource(id, items, { imagePolicy = 'blocked' } = {}) {
    return {
        id, name: id, baseUrl: `https://${id}.test`, supportsLatest: true, supportsSearch: true,
        policy: { tos: { verdict: 'allowed' }, imagePolicy },
        parseRef: (p) => ({ slug: p[0] }),
        titleHint: (r) => r.slug,
        supportsBrowse: true,
        latest: async () => items,
        search: async () => items,
        browse: async () => ({ items, page: 1, hasNext: false, filters: [], genres: [], seasons: [], filter: 'all', genre: '', query: '' }),
        getAnime: async () => items[0],
        getEpisode: async () => ({}),
    };
}

const animeItem = (title, slug) => ({ title, slug, image: `https://${'animexin'}.test/raw/${slug}.jpg`, source: 'animexin' });

/* ------------------------------------------------------------------ */
/* 1. Kebijakan hotlink TIDAK dilonggarkan (regresi keselamatan)       */
/* ------------------------------------------------------------------ */

test('round30: AnimeXin tetap memblokir hotlink (tidak ada proxy/spoof Referer)', () => {
    const src = read('server/sources/animexin.js');
    assert.match(src, /imagePolicy: 'blocked'/, 'kebijakan gambar AnimeXin tidak boleh dilonggarkan');
    // Tidak boleh ada jalur proxy gambar yang mengarang Referer host sumber.
    for (const bad of [/proxyImage/i, /Referer:\s*['"]https:\/\/animexin/i]) {
        assert.doesNotMatch(src, bad, `tidak boleh ada bypass hotlink: ${bad}`);
    }
    /*
     * Putaran 31: gambar asli WAJIB dibuang. `animexin.dev/wp-content/...` membalas HTTP 403
     * + `Cross-Origin-Resource-Policy: same-origin` (Cf-Mitigated: challenge) — browser tidak
     * akan pernah menampilkannya, dan mengirimkannya melanggar kebijakan situs sumber.
     */
    const agg = read('server/sources/index.js');
    assert.match(agg, /for \(const it of targets\) it\.image = null;/, 'gambar asli yang diblokir harus dibuang');
    assert.match(agg, /if \(!enrichImages \|\| !metadata\?\.lookupImage\) return out;/, 'tetap tidak ada proxy gambar');
});

/* ------------------------------------------------------------------ */
/* 2. AniList menjadi cadangan terakhir poster                         */
/* ------------------------------------------------------------------ */

test('round32: urutan sumber poster — sumber spesifik dulu, cadangan umum menutup sisanya', () => {
    /*
     * Putaran 32 menambahkan TVmaze sebagai cadangan TERAKHIR (setelah AniList). Alasannya:
     * TVmaze memuat donghua yang tidak ada di katalog lain ("Dao Gui Yi Xian", "Xian Ni",
     * "Wu Dong Qian Kun"), dokumentasinya mengizinkan hotlink ke CDN gambarnya, dan headernya
     * sudah diperiksa (`Access-Control-Allow-Origin: *`, tanpa CORP). Sumber spesifik tetap
     * didahulukan karena posternya lebih tepat (poster seri/situs, bukan poster TV).
     */
    const cfg = read('server/config.js');
    const sources = /posterSources:\s*list\([^)]*\[([^\]]+)\]/.exec(cfg)?.[1] || '';
    const order = sources.split(',').map((s) => s.trim().replace(/['"]/g, '')).filter(Boolean);
    assert.deepEqual(order, ['kitsu', 'bangumi', 'mangabaka', 'anilist', 'tvmaze'],
        'urutan poster: sumber spesifik dulu, lalu AniList, TVmaze menutup sisanya');
    assert.equal(order.at(-1), 'tvmaze', 'TVmaze adalah cadangan terakhir');
});

test('round30: AniList hanya dipakai bila judulnya cocok PERSIS (bukan hasil teratas)', async () => {
    const calls = [];
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            calls.push(opts.source);
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') {
                const q = JSON.parse(o.body).variables.search;
                if (q.startsWith('Gu An')) {
                    return { data: { Page: { media: [
                        // Hasil teratas BUKAN judul yang dicari → tidak boleh dipakai.
                        { id: 1, title: { romaji: 'Some Other Donghua' }, coverImage: { large: 'https://s4.anilist.co/wrong.jpg' } },
                        { id: 2, title: { romaji: 'Gu An [One Slash to the Heavens]' }, coverImage: { extraLarge: 'https://s4.anilist.co/right.jpg' } },
                    ] } } };
                }
                return { data: { Page: { media: [] } } };
            }
            throw new Error(`sumber tak dikenal: ${opts.source}`);
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    const hit = await m.lookupImage('Gu An [One Slash to the Heavens]');
    assert.equal(hit?.provider, 'anilist');
    assert.equal(hit.image, 'https://s4.anilist.co/right.jpg', 'cover AniList yang judulnya persis');
    assert.ok(calls.includes('anilist'));
});

test('round30: AniList yang GAGAL tidak membatalkan cache "tidak ada poster"', async () => {
    // AniList mudah kena rate limit. Kalau kegagalannya dilempar, cache null tak pernah ditulis
    // → SETIAP request mengulang seluruh rantai untuk judul yang sama.
    let anilistCalls = 0;
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') {
                anilistCalls += 1;
                throw new SourceError('rate limit', { kind: 'rate_limited', source: 'anilist' });
            }
            throw new Error('tak dikenal');
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    assert.equal(await m.lookupImage('Judul Tanpa Poster'), null, 'hasil akhir tetap "tidak ada poster"');
    assert.equal(anilistCalls, 1);
    // Permintaan kedua harus dilayani dari cache (AniList yang mati tidak diulang).
    assert.equal(await m.lookupImage('Judul Tanpa Poster'), null);
    assert.equal(anilistCalls, 1, 'kegagalan cadangan terakhir tidak membuat rantai diulang tiap request');
});

/* ------------------------------------------------------------------ */
/* 3. Poster yang sudah di cache dipakai tanpa menunggu jaringan       */
/* ------------------------------------------------------------------ */

test('round30: cachedImage() mengembalikan poster tanpa memanggil jaringan', async () => {
    let networkCalls = 0;
    const createClient = (_net, opts) => ({
        async json() {
            networkCalls += 1;
            if (opts.source === 'kitsu') {
                return { data: [{ id: '1', type: 'anime', attributes: { canonicalTitle: 'Martial Master', titles: { en: 'Martial Master' }, posterImage: { large: 'https://media.kitsu.app/m.jpg' } }, relationships: { mappings: { data: [] } } }] };
            }
            return { list: [], data: [], Page: { media: [] } };
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    assert.equal(m.cachedImage('Martial Master'), null, 'cache kosong di awal');
    await m.lookupImage('Martial Master');
    const before = networkCalls;
    const cached = m.cachedImage('Martial Master');
    assert.equal(cached?.image, 'https://media.kitsu.app/m.jpg', 'poster terbaca dari cache');
    assert.equal(networkCalls, before, 'cachedImage tidak boleh menyentuh jaringan');
});

/* ------------------------------------------------------------------ */
/* 4. withSafeImages: cache dipakai dulu + pekerjaan tidak dibuang     */
/* ------------------------------------------------------------------ */

test('round30: withSafeImages memakai poster dari cache lebih dulu (tidak memakan anggaran)', async () => {
    const items = [animeItem('Sudah Punya Poster', 'a'), animeItem('Belum Punya Poster', 'b')];
    const A = stubSource('animexin', items);
    let lookedUp = [];
    const metadata = {
        // "Sudah Punya Poster" ada di cache → harus langsung terisi tanpa lookup.
        cachedImage: (title) => (title === 'Sudah Punya Poster' ? { image: 'https://s4.anilist.co/cached.jpg' } : null),
        lookupImage: async (title) => { lookedUp.push(title); return title === 'Belum Punya Poster' ? { image: 'https://s4.anilist.co/new.jpg' } : null; },
    };
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 500 });

    const res = await registry.latest();
    const byTitle = new Map(res.data.map((x) => [x.title, x.image]));
    assert.equal(byTitle.get('Sudah Punya Poster'), 'https://s4.anilist.co/cached.jpg', 'cache dipakai tanpa menunggu');
    assert.equal(byTitle.get('Belum Punya Poster'), 'https://s4.anilist.co/new.jpg', 'sisanya dicari seperti biasa');
    assert.deepEqual(lookedUp, ['Belum Punya Poster'], 'judul yang sudah ada di cache tidak di-lookup ulang');
    assert.notEqual(res.partial, true, 'semua selesai → bukan partial');
});

test('round30: pekerjaan yang melewati anggaran tetap berjalan (cache terisi, hasil partial)', async () => {
    // Dulu `Promise.race` membuang promise-nya: cache diisi di belakang tetapi respons tidak
    // pernah memanfaatkannya, dan judul yang sama tetap kosong pada request berikutnya.
    const items = [animeItem('Lambat Sekali', 'slow')];
    const A = stubSource('animexin', items);
    let resolved = 0;
    const metadata = {
        cachedImage: () => null,
        lookupImage: () => new Promise((resolve) => {
            setTimeout(() => { resolved += 1; resolve({ image: 'https://s4.anilist.co/late.jpg' }); }, 120);
        }),
    };
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 20 });

    const res = await registry.latest();
    assert.equal(res.partial, true, 'melewati anggaran → partial (cache CDN pendek)');
    assert.equal(res.data[0].image, null, 'respons pertama tetap cepat: poster belum siap, pencarian lanjut di belakang');

    // Beri waktu pekerjaan latar menyelesaikan cache-nya.
    await new Promise((r) => setTimeout(r, 250));
    /*
     * Yang penting bukan JUMLAH panggilan, melainkan bahwa pekerjaan latar tidak dibuang:
     * poster yang datang setelah anggaran habis tetap ditulis ke cache sehingga permintaan
     * berikutnya langsung memakainya. (Putaran 34 menambah tahap, sehingga judul yang belum
     * selesai bisa dicoba lagi — karena itu hitungan panggilan tidak lagi tepat 1.)
     */
    assert.ok(resolved >= 1, 'pekerjaan latar TIDAK dibuang setelah anggaran habis');
    const cached = await metadata.lookupImage('Lambat Sekali');
    assert.equal(cached?.image, 'https://s4.anilist.co/late.jpg', 'cache terisi untuk permintaan berikutnya');
});

test('round31: judul tanpa poster pengganti → null (placeholder), bukan URL 403 atau gambar acak', async () => {
    /*
     * URL mentah AnimeXin membalas HTTP 403 + CORP same-origin, jadi browser pasti menolaknya.
     * Mengirim URL itu menghasilkan kartu rusak dan melanggar kebijakan sumber; `null` membuat
     * frontend memakai placeholder yang rapi. Yang tidak boleh: memakai gambar judul LAIN.
     */
    const items = [animeItem('Tidak Ada Dimana Pun', 'x')];
    const A = stubSource('animexin', items);
    const metadata = { cachedImage: () => null, lookupImage: async () => null };
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 500 });
    const res = await registry.latest();
    assert.equal(res.data[0].image, null, 'URL asli yang 403 tidak dikirim ke browser');
    assert.notEqual(res.partial, true, 'judul tanpa poster bukan alasan menandai partial');
});

/* ------------------------------------------------------------------ */
/* 5. Anggaran cukup & tetap di bawah anggaran request                 */
/* ------------------------------------------------------------------ */

test('round30: anggaran enrichment dinaikkan tetapi tetap di bawah anggaran request', () => {
    const cfg = read('server/config.js');
    const enrich = Number(/enrichBudgetMs:\s*int\([^,]+,\s*(\d+)/.exec(cfg)?.[1]);
    const request = Number(/requestBudgetMs:\s*int\([^,]+,\s*(\d+)/.exec(cfg)?.[1]);
    assert.ok(enrich >= 4000, `anggaran enrichment minimal 4000 ms (dapat ${enrich})`);
    assert.ok(enrich < request, `enrichment (${enrich}) harus di bawah anggaran request (${request})`);
    // Konkurensi cukup untuk menyelesaikan belasan judul dalam anggaran tersebut.
    const conc = Number(/enrichConcurrency:\s*int\([^,]+,\s*(\d+)/.exec(cfg)?.[1]);
    assert.ok(conc >= 6, `konkurensi minimal 6 (dapat ${conc})`);
});

/* ------------------------------------------------------------------ */
/* 6. Putaran 31 — cakupan pencarian poster & jalur katalog            */
/* ------------------------------------------------------------------ */

test('round31: AniList JUGA mencari judul tanpa penanda season (bukan hanya judul mentah)', async () => {
    /*
     * Bug nyata: `anilistPoster` hanya meng-query judul yang dikirim. Untuk "Swallowed Star
     * Season 5" itu satu kueri, dan AniList tidak punya entri berjudul persis begitu — entrinya
     * "Swallowed Star". `baseKeys` sudah dipakai untuk mencocokkan, tetapi bentuk tanpa season
     * tak pernah di-QUERY, jadi hasil yang seharusnya cocok pun tak pernah muncul.
     */
    const queries = [];
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') {
                const q = JSON.parse(o.body).variables.search;
                queries.push(q);
                // Hanya judul TANPA penanda season yang ada di katalog AniList.
                if (q === 'Swallowed Star') {
                    return { data: { Page: { media: [
                        { id: 113415, title: { romaji: 'Swallowed Star' }, coverImage: { extraLarge: 'https://s4.anilist.co/swallowed.jpg' } },
                    ] } } };
                }
                return { data: { Page: { media: [] } } };
            }
            throw new Error('tak dikenal');
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    const hit = await m.lookupImage('Swallowed Star Season 5');
    assert.ok(queries.includes('Swallowed Star'), `kueri tanpa season harus dicoba (dapat: ${queries.join(' | ')})`);
    assert.equal(hit?.image, 'https://s4.anilist.co/swallowed.jpg', 'poster ditemukan lewat judul tanpa penanda season');
});

test('round31: katalog satu sumber (browse) TIDAK mengirim gambar sumber yang diblokir', async () => {
    /*
     * Keluhan lanjutan pengguna: *"masih blank beberapa"*. Halaman katalog AnimeXin dulu
     * mengirim URL `animexin.dev/wp-content/...` mentah. Header aslinya sudah diperiksa:
     * HTTP 403 + `Cross-Origin-Resource-Policy: same-origin` (Cf-Mitigated: challenge), jadi
     * browser menolak SEMUA kartu dan semuanya jatuh ke placeholder.
     */
    const items = [
        { title: 'Wan Jie Du Zun [Ten Thousand Worlds]', slug: 'wan-jie', image: 'https://animexin.test/raw/a.jpg', source: 'animexin' },
        { title: 'Martial Master', slug: 'martial-master', image: 'https://animexin.test/raw/b.jpg', source: 'animexin' },
    ];
    const A = {
        id: 'animexin', name: 'AnimeXin', baseUrl: 'https://animexin.test',
        supportsLatest: true, supportsBrowse: true,
        policy: { tos: { verdict: 'allowed' }, imagePolicy: 'blocked' },
        parseRef: (p) => ({ slug: p[0] }),
        titleHint: (r) => r.slug,
        latest: async () => items,
        browse: async () => ({ items, page: 1, hasNext: false }),
        getAnime: async () => items[0],
        getEpisode: async () => ({}),
    };
    const metadata = {
        cachedImage: () => null,
        // Satu judul ketemu poster, satu tidak — dua-duanya TIDAK boleh memakai URL raw.
        lookupImage: async (t) => (t === 'Martial Master' ? { image: 'https://media.kitsu.app/p.jpg', banner: null } : null),
    };
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 500 });
    const res = await registry.browse({ source: 'animexin' });
    const got = res.data.items;
    assert.equal(got.length, 2);
    for (const it of got) {
        assert.doesNotMatch(String(it.image || ''), /animexin\.test\/raw/, 'URL sumber yang 403 tidak boleh sampai ke browser');
    }
    assert.equal(got[1].image, 'https://media.kitsu.app/p.jpg', 'poster pengganti dipakai bila ketemu');
});

test('round31: katalog donghua per sumber juga memakai poster aman', async () => {
    const items = [{ title: 'Spirit Cage: No Regrets', slug: 'spirit-cage', image: 'https://animexin.test/raw/s.jpg', source: 'animexin' }];
    const A = {
        id: 'animexin', name: 'AnimeXin', baseUrl: 'https://animexin.test',
        supportsLatest: true, supportsBrowse: true, supportsSearch: false,
        policy: { tos: { verdict: 'allowed' }, imagePolicy: 'blocked' },
        parseRef: (p) => ({ slug: p[0] }),
        titleHint: (r) => r.slug,
        latest: async () => items,
        browseDonghua: async () => items,
        getAnime: async () => items[0],
        getEpisode: async () => ({}),
    };
    const metadata = {
        latestDonghua: async () => ({ provider: 'anilist', items: [] }),
        cachedImage: () => null,
        lookupImage: async () => ({ image: 'https://lain.bgm.tv/pic/cover/l/x.jpg', banner: null }),
    };
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 500 });
    const res = await registry.browse({ source: 'animexin', filter: 'donghua' });
    assert.doesNotMatch(String(res.data.items[0].image || ''), /animexin\.test\/raw/);
    assert.equal(res.data.items[0].image, 'https://lain.bgm.tv/pic/cover/l/x.jpg');
});

test('round31: judul ber-kurung dicari paling akhir supaya judul aslinya tetap di-query', async () => {
    /*
     * `"[Martial Universe] Wu Dong Qian Kun Season 7"` hampir tidak pernah cocok di katalog;
     * yang cocok adalah `"Wu Dong Qian Kun"`. Karena hanya DUA kueri pertama yang dijalankan,
     * bentuk ber-kurung tidak boleh menghabiskan jatah itu.
     */
    const queries = [];
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') {
                const q = JSON.parse(o.body).variables.search;
                queries.push(q);
                return { data: { Page: { media: [] } } };
            }
            throw new Error('tak dikenal');
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    await m.lookupImage('[Martial Universe] Wu Dong Qian Kun Season 7');
    assert.ok(!queries[0].startsWith('['), `kueri pertama bukan bentuk ber-kurung (dapat: ${queries[0]})`);
    assert.ok(queries.some((q) => q === 'Wu Dong Qian Kun'), `judul asli harus ikut di-query (dapat: ${queries.join(' | ')})`);
    assert.ok(queries.length <= 2, 'tetap maksimal 2 kueri (rate limit AniList)');
});

test('round31: "tidak ada poster" karena AniList gagal TIDAK disimpan 6 jam', async () => {
    /*
     * Gejala yang terlihat di produksi: `Swallowed Star Season 5` sempat punya poster AniList,
     * lalu `null` lagi. Penyebabnya cache "tidak ada poster" ber-TTL 6 jam yang ditulis ketika
     * AniList kena rate limit — padahal posternya ADA. Kegagalan cadangan terakhir sekarang
     * ditandai "belum pasti" dan disimpan dengan TTL pendek (30 menit), sehingga poster bisa
     * muncul lagi tanpa menunggu berjam-jam.
     *
     * Dibuktikan lewat perilaku: setelah AniList pulih, pencarian ulang HARUS menemukan poster.
     */
    let anilistDown = true;
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') {
                if (anilistDown) throw new SourceError('rate limit', { kind: 'rate_limited', source: 'anilist' });
                const q = JSON.parse(o.body).variables.search;
                if (q === 'Swallowed Star') {
                    return { data: { Page: { media: [
                        { id: 113415, title: { romaji: 'Swallowed Star' }, coverImage: { extraLarge: 'https://s4.anilist.co/swallowed.jpg' } },
                    ] } } };
                }
                return { data: { Page: { media: [] } } };
            }
            throw new Error('tak dikenal');
        },
    });
    const cache = new TtlCache();
    const m = createMetadata({ network: {}, createClient, cache });

    // 1) AniList mati → tidak ada poster, dan hasilnya tidak pasti.
    assert.equal(await m.lookupImage('Swallowed Star Season 5'), null);
    const entry = cache.map.get(`meta:img:${'swallowedstarseason5'}`);
    assert.ok(entry, 'hasil "tidak ada" tetap disimpan supaya tidak mengulang rantai tiap request');
    const ttlMs = entry.expires - entry.storedAt;
    assert.ok(ttlMs <= 2 * 3600 * 1000, `TTL tidak pasti harus pendek, bukan 6 jam (dapat ${Math.round(ttlMs / 60000)} menit)`);

    // 2) AniList pulih. Dengan TTL pendek, setelah kedaluwarsa poster ditemukan lagi.
    anilistDown = false;
    entry.expires = Date.now() - 1; // simulasikan 30 menit berlalu
    const hit = await m.lookupImage('Swallowed Star Season 5');
    assert.equal(hit?.image, 'https://s4.anilist.co/swallowed.jpg', 'poster ditemukan lagi setelah TTL pendek habis');
});

test('round31: poster yang DITEMUKAN tetap di-cache 24 jam (bukan TTL miss)', async () => {
    /*
     * Bug nyata: `missTtl(v)` dipanggil dengan objek poster (truthy, tetapi bukan penanda
     * "belum pasti"), sehingga poster yang BERHASIL hanya disimpan 6 jam. Ini memperpendek
     * umur cache yang seharusnya 24 jam dan membuat poster sering dicari ulang (memperbesar
     * risiko kena rate limit AniList).
     */
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') {
                return { data: [{ id: 1, attributes: { canonicalTitle: 'Martial Master', posterImage: { original: 'https://media.kitsu.app/m.jpg' } } }] };
            }
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') return { data: { Page: { media: [] } } };
            throw new Error('tak dikenal');
        },
    });
    const cache = new TtlCache();
    const m = createMetadata({ network: {}, createClient, cache });
    const hit = await m.lookupImage('Martial Master');
    assert.ok(hit?.image, 'poster harus ditemukan');
    const entry = cache.map.get(`meta:img:${'martialmaster'}`);
    const ttlMs = entry.expires - entry.storedAt;
    // metadataTtlMs = 24 jam; miss = 6 jam. Poster yang berhasil harus memakai yang panjang.
    assert.ok(ttlMs >= 12 * 3600 * 1000, `poster berhasil harus di-cache panjang, dapat ${Math.round(ttlMs / 3600000)} jam`);
});

test('round31/37: cache CDN dibedakan menurut seberapa penuh poster sudah terisi', () => {
    /*
     * `s-maxage=60` untuk SEMUA respons `partial` membuat CDN menyajikan respons PERTAMA
     * (paling banyak kosong) berulang-ulang — poster yang terlihat jadi berubah-ubah.
     *
     * Putaran 31 mempersingkat hanya respons tanpa gambar sama sekali. Itu belum cukup:
     * respons dingin di produksi terukur 7–8 dari 16 gambar, jadi sudah punya gambar dan
     * langsung dibekukan `s-maxage=600` — grid bolong separuh disajikan 10 menit.
     *
     * Putaran 37 menambahkan syarat "tipis" (kurang dari separuh terisi). Tes ini mengunci
     * TIGA keadaan, bukan pola kode, supaya perubahan berikutnya tidak lolos diam-diam.
     */
    const src = read('server/routes/anime.js');
    assert.match(src, /noImagesYet/, 'route harus membedakan "belum ada gambar" dari "sebagian kosong"');
    assert.match(src, /thin/, 'route harus mempersingkat respons yang baru terisi kurang dari separuh');
    assert.doesNotMatch(src, /: result\.partial \? Math\.min\(60/, 'tidak boleh mempersingkat SEMUA respons partial');

    // Perilaku sebenarnya, diuji lewat route nyata: 3 judul, 0/1/2 gambar.
    const cases = [
        { images: 0, label: '0/3 gambar (belum ada)' },
        { images: 1, label: '1/3 gambar (tipis)' },
        { images: 2, label: '2/3 gambar (sudah separuh lebih)' },
        { images: 3, label: '3/3 gambar (lengkap)' },
    ];
    for (const { images, label } of cases) {
        const items = Array.from({ length: 3 }, (_, i) => ({
            title: `Judul ${i}`, slug: `s${i}`, source: 'animexin',
            image: i < images ? `https://static.tvmaze.com/${i}.jpg` : null,
        }));
        const headers = cacheHeadersFor({ data: { items }, partial: true }, { cdnMaxAge: 600, cdnStale: 1800 });
        const sMax = Number(/s-maxage=(\d+)/.exec(headers)?.[1]);
        if (images * 2 < 3) {
            assert.ok(sMax <= 60, `${label} harus CDN pendek (dapat s-maxage=${sMax})`);
        } else {
            assert.ok(sMax > 60, `${label} boleh CDN normal (dapat s-maxage=${sMax})`);
        }
    }
});

/* ------------------------------------------------------------------ */
/* 7. Putaran 32 — TVmaze sebagai sumber poster pengganti              */
/* ------------------------------------------------------------------ */

/** Klien palsu dengan katalog TVmaze: nama show + AKA, persis seperti respons aslinya. */
function tvmazeStub(shows) {
    return (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') return { data: { Page: { media: [] } } };
            if (opts.source === 'tvmaze') {
                /*
                 * Regresi nyata: implementasi pertama memakai path relatif (`/search/shows`),
                 * sedangkan klien jaringan butuh URL ABSOLUT — permintaan tidak pernah keluar,
                 * sehingga TVmaze diam-diam tidak pernah dipakai di produksi. Stub ini menolak
                 * URL relatif supaya kesalahan itu tidak lolos lagi.
                 */
                if (!/^https:\/\/api\.tvmaze\.com\//.test(url)) {
                    throw new SourceError(`URL TVmaze harus absolut (dapat: ${url})`, { kind: 'config', source: 'tvmaze' });
                }
                if (/\/akas$/.test(url)) {
                    const id = Number(/\/shows\/(\d+)\/akas/.exec(url)?.[1]);
                    const show = shows.find((x) => x.id === id);
                    return (show?.akas || []).map((name) => ({ name }));
                }
                const q = decodeURIComponent(/[?&]q=([^&]*)/.exec(url)?.[1] || '').toLowerCase();
                /*
                 * TVmaze memakai pencarian fuzzy dan mengembalikan hasil relevan teratas — termasuk
                 * saat kueri berupa judul Inggris yang HANYA ada di AKA ("Renegade Immortal" untuk
                 * show "Xian Ni"). Stub menirukan itu: cocokkan kueri ke nama show ATAU AKA-nya.
                 */
                const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]+/g, '');
                const nq = norm(q);
                return shows
                    .filter((x) => {
                        const k = norm(x.name);
                        return k.includes(nq) || nq.includes(k) || (x.akas || []).some((a) => norm(a).includes(nq) || nq.includes(norm(a)));
                    })
                    .map((x) => ({ show: { id: x.id, name: x.name, image: { medium: x.image, original: x.image } } }));
            }
            throw new Error('tak dikenal');
        },
    });
}

const TVMAZE_SHOWS = [
    {
        id: 96376,
        name: 'Dao Gui Yi Xian',
        image: 'https://static.tvmaze.com/uploads/images/original_untouched/656/1640094.jpg',
        akas: ['Dao of the Bizarre Immortal', '道诡异仙'],
    },
    {
        id: 71544,
        name: 'Xian Ni',
        image: 'https://static.tvmaze.com/uploads/images/original_untouched/478/1197358.jpg',
        akas: ['Renegade Immortal', 'Immortal Rebellion'],
    },
];

test('round32: TVmaze menemukan poster lewat AKA (judul Inggris beda dari nama show)', async () => {
    /*
     * "Renegade Immortal" TIDAK sama dengan nama show TVmaze-nya ("Xian Ni"). Hanya AKA yang
     * menyelamatkan. Pencocokan tetap "judul harus persis sama" — bukan sekadar hasil teratas.
     */
    const m = createMetadata({ network: {}, createClient: tvmazeStub(TVMAZE_SHOWS), cache: new TtlCache() });
    const hit = await m.lookupImageFast('Renegade Immortal');
    assert.equal(hit?.provider, 'tvmaze');
    assert.equal(hit.image, 'https://static.tvmaze.com/uploads/images/original_untouched/478/1197358.jpg');
});

test('round32: TVmaze mencocokkan judul Mandarin (CJK) juga', async () => {
    const m = createMetadata({ network: {}, createClient: tvmazeStub(TVMAZE_SHOWS), cache: new TtlCache() });
    const hit = await m.lookupImageFast('道诡异仙');
    assert.equal(hit?.provider, 'tvmaze', 'judul Mandarin harus cocok lewat AKA CJK');
});

test('round32: TVmaze TIDAK memakai poster show yang judulnya tidak persis sama', async () => {
    // Ini inti kebijakan: hasil teratas yang mirip tetapi beda judul HARUS ditolak.
    const m = createMetadata({ network: {}, createClient: tvmazeStub(TVMAZE_SHOWS), cache: new TtlCache() });
    const hit = await m.lookupImageFast('Dao of the Bizarre Immortal Season 5');
    // Season 5 tidak ada AKA-nya → bentuk tanpa season dicoba, AKA "Dao of the Bizarre Immortal" cocok.
    assert.equal(hit?.provider, 'tvmaze', 'bentuk tanpa penanda season tetap boleh cocok lewat AKA');
    const miss = await m.lookupImageFast('Some Completely Different Show');
    assert.equal(miss, null, 'judul yang tidak cocok persis → tidak ada poster');
});

test('round32: hanya CDN gambar TVmaze yang diterima (bukan host lain)', () => {
    const src = read('server/sources/metadata.js');
    assert.match(src, /static\\.tvmaze\\.com/, 'URL gambar dibatasi ke CDN TVmaze');
    // Kebijakan hotlink tetap: dokumentasi TVmaze mengizinkan hotlink, jadi tidak ada proxy.
    assert.doesNotMatch(src, /proxyImage/i);
});

test('round32: TVmaze gagal tidak membatalkan hasil "tidak ada poster"', async () => {
    // Sama seperti AniList: kegagalan cadangan terakhir tidak boleh membuat rantai diulang tiap request.
    let calls = 0;
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') return { data: { Page: { media: [] } } };
            if (opts.source === 'tvmaze') {
                calls += 1;
                throw new SourceError('rate limit', { kind: 'rate_limited', source: 'tvmaze' });
            }
            throw new Error('tak dikenal');
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    /*
     * Fase cepat TIDAK meng-cache kegagalan: ia baru mencoba satu sumber, sedangkan fase 2
     * (AniList dll.) masih menyusul. Kalau "tidak ada" disimpan 6 jam di sini, poster yang
     * sebenarnya tersedia di AniList akan hilang berjam-jam.
     */
    assert.equal(await m.lookupImageFast('Judul Tanpa Poster Sama Sekali'), null);
    assert.equal(await m.lookupImageFast('Judul Tanpa Poster Sama Sekali'), null);
    assert.equal(calls, 2, 'kegagalan fase cepat tidak mengunci cache (fase 2 masih perlu kesempatan)');
    // Rantai penuh tetap menyimpulkan "tidak ada" dan meng-cache-nya, jadi tidak diulang terus.
    assert.equal(await m.lookupImage('Judul Tanpa Poster Sama Sekali'), null);
    assert.equal(await m.lookupImage('Judul Tanpa Poster Sama Sekali'), null);
    assert.ok(calls >= 2, 'rantai penuh tetap dijalankan sekali');
});

/* ------------------------------------------------------------------ */
/* 8. Putaran 32 — "remove saja": kartu tanpa poster tidak ditampilkan */
/* ------------------------------------------------------------------ */

test('round32: kartu sumber tanpa poster DILEWATI, bukan ditampilkan sebagai kotak kosong', async () => {
    /*
     * Instruksi pengguna: *"jika tidak bisa diperbaiki maka remove saja"*. Sumber statis
     * (string) diperiksa karena `js/ui/card.js` adalah modul browser; perilakunya diuji
     * langsung di DOM nyata lewat harness terpisah.
     */
    const src = read('js/ui/card.js');
    assert.match(src, /export function visibleCards/, 'harus ada penyaring kartu yang tampil');
    assert.match(src, /a && a\.image/, 'kartu tanpa gambar disaring');
    // Daftar AniList/Kitsu tidak boleh ikut disaring (image selalu ada, tapi jangan bergantung).
    assert.match(src, /variant !== 'source' && variant !== 'catalog'/, 'hanya varian data situs yang disaring');
    // renderCards & appendCards sama-sama memakai penyaring.
    const uses = (src.match(/cardsHTML\(visibleCards\(/g) || []).length;
    assert.equal(uses, 2, 'renderCards dan appendCards sama-sama menyaring');
    // Placeholder tetap ada sebagai cadangan untuk URL gambar yang gagal dimuat.
    assert.match(src, /placeholderImage/, 'placeholder tetap dipakai bila URL gambar gagal');
});

test('round32: hitungan judul di panel memakai jumlah kartu yang tampil', () => {
    const src = read('js/home.js');
    // Putaran 45: signature eksplisit + `shown` dihitung sekali per panel.
    assert.match(src, /visibleCount\(source\.items, 'source'\)/, 'hitungan panel harus jumlah yang tampil');
    // Putaran 37: aturan "panel kosong" pindah ke `summarizePanels` di js/ui/card.js agar bisa
    // diuji dengan ANGKA (lihat tes round37). home.js kini memanggilnya, bukan menghitung lokal.
    assert.match(src, /summarizePanels\(panels, 'source'\)/, 'panel kosong ditentukan summarizePanels');
    const card = read('js/ui/card.js');
    assert.match(card, /visibleCards\(panel\?\.items, variant\)\.length/,
        'panel yang semua kartunya tersaring dianggap kosong');
});

test('round32: permintaan TVmaze memakai URL ABSOLUT (regresi path relatif)', async () => {
    /*
     * Bug nyata yang sempat lolos ke produksi: `tvmaze.json('/search/shows?...')` memakai path
     * relatif, sedangkan klien jaringan memerlukan URL absolut. Akibatnya TVmaze tidak pernah
     * benar-benar dipanggil dan poster tetap kosong. Dibuktikan dengan merekam URL yang dipakai.
     */
    const urls = [];
    const createClient = (_net, opts) => ({
        async json(url, o = {}) {
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') return { data: { Page: { media: [] } } };
            if (opts.source === 'tvmaze') {
                urls.push(url);
                if (/\/akas$/.test(url)) return [{ name: 'Dao of the Bizarre Immortal' }];
                return [{ show: { id: 96376, name: 'Dao Gui Yi Xian', image: { original: 'https://static.tvmaze.com/x.jpg' } } }];
            }
            throw new Error('tak dikenal');
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    const hit = await m.lookupImageFast('Dao of the Bizarre Immortal');
    assert.ok(urls.length > 0, 'TVmaze harus benar-benar dipanggil');
    for (const u of urls) {
        assert.match(u, /^https:\/\/api\.tvmaze\.com\//, `URL TVmaze harus absolut (dapat: ${u})`);
    }
    assert.equal(hit?.image, 'https://static.tvmaze.com/x.jpg');
});

test('round34: TVmaze dicoba SEBELUM AniList — semua judul kebagian kesempatan', async () => {
    /*
     * Bug produksi yang bertahan setelah tiga percobaan perbaikan.
     *
     * Urutan lama: ... → AniList (2,1 dtk/request, bisa 3 query) → TVmaze. Dengan 6 worker
     * dan belasan judul, setiap worker bisa tertahan ±25 dtk di AniList, sehingga judul di
     * antrean belakang TIDAK PERNAH MULAI sama sekali — termasuk judul yang datanya ADA di
     * TVmaze ("Dao of the Bizarre Immortal" → show 96376 + AKA). Menjalankan keduanya
     * bersamaan pun tidak menolong: worker tetap menunggu AniList yang lambat.
     *
     * Karena itu TVmaze (500 ms/request) dicoba LEBIH DULU untuk setiap judul, dan AniList
     * hanya untuk judul yang masih kosong.
     */
    const calls = [];
    const createClient = (_net, opts) => ({
        async json(url) {
            calls.push(`${opts.source}|${decodeURIComponent(url)}`);
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'anilist') {
                await new Promise((r) => setTimeout(r, 3000)); // meniru jeda rate limit
                return { data: { Page: { media: [] } } };
            }
            if (opts.source === 'tvmaze') {
                if (/\/akas$/.test(url)) return [{ name: 'Dao of the Bizarre Immortal' }];
                return [{ show: { id: 96376, name: 'Dao Gui Yi Xian', image: { original: 'https://static.tvmaze.com/q.jpg' } } }];
            }
            throw new Error('tak dikenal');
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    const started = Date.now();
    const hit = await m.lookupImageFast('Dao of the Bizarre Immortal');
    const elapsed = Date.now() - started;
    assert.equal(hit?.provider, 'tvmaze');
    assert.ok(elapsed < 1500, `TVmaze harus menang cepat, bukan menunggu AniList (butuh ${elapsed} ms)`);
    // AniList tidak perlu dipanggil sama sekali bila TVmaze sudah menemukan poster.
    assert.equal(calls.filter((c) => c.startsWith('anilist')).length, 0, 'AniList tidak perlu dipanggil');
});

test('round34: AniList tetap dipakai untuk judul yang tidak ada di TVmaze', async () => {
    /*
     * Memastikan fase cepat TIDAK membuang AniList. TVmaze hanya pencarian cepat untuk semua
     * judul; judul yang tidak ada di katalognya tetap harus mendapat poster dari AniList.
     */
    const calls = [];
    const createClient = (_net, opts) => ({
        async json(url) {
            calls.push(opts.source);
            if (opts.source === 'kitsu') return { data: [] };
            if (opts.source === 'bangumi') return { list: [] };
            if (opts.source === 'mangabaka') return { data: [] };
            if (opts.source === 'tvmaze') return []; // tidak ada di katalog TVmaze
            if (opts.source === 'anilist') {
                return {
                    data: {
                        Page: {
                            media: [{
                                id: 1, title: { romaji: 'Swallowed Star', english: 'Swallowed Star', native: '吞噬星空' },
                                coverImage: { extraLarge: 'https://s4.anilist.co/x.jpg' },
                                bannerImage: null, format: 'TV', status: 'RELEASING', episodes: null,
                                startDate: { year: 2020 }, countryOfOrigin: 'CN', averageScore: null, popularity: null,
                            }],
                        },
                    },
                };
            }
            throw new Error('tak dikenal');
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    assert.equal(await m.lookupImageFast('Swallowed Star'), null, 'fase cepat tidak menemukan apa pun');
    const hit = await m.lookupImage('Swallowed Star');
    assert.equal(hit?.provider, 'anilist', 'AniList tetap jadi sumber untuk judul di luar TVmaze');
    assert.equal(hit?.image, 'https://s4.anilist.co/x.jpg');
    assert.ok(calls.includes('anilist'));
});

test('round34: judul yang hanya ada di AniList tetap dapat poster (TVmaze & AniList bersamaan)', async () => {
    /*
     * Regresi nyata di produksi: setelah TVmaze dijalankan SESUDAH rantai murah, AniList hanya
     * kebagian sisa anggaran (~0,7 dtk) padahal ia dijeda 2,1 dtk/request. Judul yang tadinya
     * terisi lewat AniList (Swallowed Star, Gu An) justru jadi KOSONG.
     *
     * Karena itu tahap 2 menjalankan TVmaze dan rantai penuh BERSAMAAN: jeda AniList berjalan
     * selama TVmaze bekerja. Judul yang tidak ada di TVmaze tetap ditutup AniList.
     */
    const items = [animeItem('Swallowed Star Season 5', 'swallowed-star-season-5')];
    const A = stubSource('animexin', items);
    const metadata = {
        cachedImage: () => null,
        /*
         * TVmaze tidak mengenal judul ini DAN memakai 700 ms (jeda 500 ms/request + timeout).
         * Inilah kondisi produksi: kalau AniList baru dijalankan SESUDAH TVmaze, sisa anggaran
         * tidak cukup untuk jeda 2,1 dtk-nya dan judul ini berakhir kosong.
         */
        lookupImageFast: () => new Promise((resolve) => setTimeout(() => resolve(null), 900)),
        // Rantai penuh memakai 900 ms (meniru jeda AniList) lalu menemukan poster.
        lookupImage: () => new Promise((resolve) => {
            setTimeout(() => resolve({ image: 'https://s4.anilist.co/swallowed.jpg', banner: null, provider: 'anilist' }), 900);
        }),
    };
    /*
     * Anggaran dibuat ketat seperti produksi (4500 ms): TVmaze memakai 700 ms + AniList 900 ms.
     * Kalau keduanya BERURUTAN, sisa anggaran untuk AniList tidak cukup dan judul jadi kosong.
     */
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 1800 });
    const res = await registry.browse({ source: 'animexin', filter: 'donghua' });
    const out = res.data.items[0];
    assert.equal(out.image, 'https://s4.anilist.co/swallowed.jpg', 'AniList harus tetap menutup judul di luar TVmaze');
});

test('round35: TVmaze & AniList di tahap 2 BERSAMAAN (diukur dari waktu, bukan hasil)', async () => {
    /*
     * Regresi yang LOLOS ke produksi dan baru ketahuan dari verifikasi manual: setelah TVmaze
     * dijalankan lebih dulu, AniList baru dijalankan SESUDAHNYA. Judul yang sebelumnya terisi
     * lewat AniList (Swallowed Star S5, Gu An) jadi kosong, dan halaman jadi ~2x lebih lambat.
     *
     * Kenapa tes sebelumnya (round34 & percobaan pertama round35) tidak menangkap ini:
     * tahap 3 (`stillMissing`) selalu mencoba ULANG dengan sisa anggaran, jadi hasil akhirnya
     * tetap terisi baik berurutan maupun bersamaan. Yang membedakan hanyalah WAKTU:
     *
     *   bersamaan : AniList berjalan selama TVmaze bekerja   → ~810 ms
     *   berurutan : TVmaze (400 ms) SELESAI DULU, baru AniList → ~1615 ms
     *
     * Karena itu tes ini mengukur waktu, bukan sekadar "ada poster atau tidak". Ambang 1100 ms
     * berada di antara kedua nilai tersebut. Stub dibuat deterministik (tanpa jaringan) supaya
     * ambangnya tidak rapuh.
     */
    const items = [animeItem('Swallowed Star Season 5', 'swallowed-star-season-5')];
    const A = stubSource('animexin', items);
    const metadata = {
        cachedImage: () => null,
        lookupImageFast: () => new Promise((resolve) => setTimeout(() => resolve(null), 400)),
        lookupImage: (_title, _ctx, opts = {}) => {
            // Tahap 1 = rantai murah (Kitsu/Bangumi/MangaBaka): cepat, tidak menemukan apa pun.
            if (opts.skipAnilist) return new Promise((resolve) => setTimeout(() => resolve(null), 10));
            // Rantai penuh menyertakan AniList: lambat karena jeda rate limit, tetapi berhasil.
            return new Promise((resolve) => {
                setTimeout(() => resolve({ image: 'https://s4.anilist.co/swallowed.jpg', banner: null, provider: 'anilist' }), 800);
            });
        },
    };
    const registry = createRegistry({
        adapters: [A], metadata, cache: new TtlCache(), ttl: TTL,
        enrichImages: true, enrichBudgetMs: 2000, enrichConcurrency: 4,
    });
    const started = Date.now();
    const res = await registry.browse({ source: 'animexin', filter: 'donghua' });
    const elapsed = Date.now() - started;
    const out = res.data.items[0];
    assert.equal(out.image, 'https://s4.anilist.co/swallowed.jpg', 'AniList harus menutup judul di luar TVmaze');
    assert.ok(
        elapsed < 1100,
        `TVmaze dan AniList harus BERSAMAAN, bukan berurutan (butuh ${elapsed} ms; berurutan ~1615 ms)`,
    );
});

test('round36: kueri TVmaze memakai bentuk TANPA penanda season (WDQK Season 7)', async () => {
    /*
     * Kasus nyata yang bertahan lama: `[Martial Universe] Wu Dong Qian Kun Season 7` tetap
     * kosong padahal TVmaze punya show-nya (id 48793).
     *
     * Penyebabnya bukan pencocokan (baseKeys sudah memuat "wudongqiankun"), melainkan KUERI
     * yang dikirim: katalog TVmaze tidak menamai seri per season.
     *   "Wu Dong Qian Kun Season 7" -> []           (diverifikasi ke api.tvmaze.com)
     *   "Wu Dong Qian Kun"          -> show 48793   (poster 488/1222032.jpg)
     * Dulu hanya 2 kueri pertama yang dicoba dan keduanya bentuk PANJANG:
     *   "[Martial Universe] Wu Dong Qian Kun Season 7"  (tidak ada di TVmaze)
     *   "Martial Universe"                              (judul LAIN, live-action)
     * sehingga bentuk yang cocok tidak pernah terkirim.
     *
     * Stub ini meniru TVmaze apa adanya: nama show harus MEMUAT kueri (bukan sebaliknya),
     * jadi kueri ber-"Season 7" tidak cocok — sama seperti API sungguhan.
     */
    const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
    const SHOWS = [
        { id: 48793, name: 'Wu Dong Qian Kun', img: 'https://static.tvmaze.com/uploads/images/original_untouched/488/1222032.jpg', akas: [] },
        { id: 38184, name: 'Martial Universe', img: 'https://static.tvmaze.com/uploads/images/original_untouched/281/704412.jpg', akas: [] },
    ];
    const queried = [];
    const createClient = (_net, opts) => ({
        async json(url) {
            if (opts.source !== 'tvmaze') throw new Error('tak dikenal');
            if (/\/akas$/.test(url)) {
                const id = Number(String(url).split('/shows/')[1].split('/')[0]);
                return (SHOWS.find((v) => v.id === id)?.akas || []).map((name) => ({ name }));
            }
            const q = decodeURIComponent(String(url).split('q=')[1] || '');
            queried.push(q);
            return SHOWS
                .filter((v) => [norm(v.name), ...v.akas.map(norm)].some((c) => c.includes(norm(q))))
                .map((v) => ({ show: { id: v.id, name: v.name, image: { original: v.img } } }));
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    const hit = await m.lookupImageFast('[Martial Universe] Wu Dong Qian Kun Season 7');
    assert.ok(hit?.image, `poster WDQK harus ditemukan (kueri yang dicoba: ${queried.join(' | ')})`);
    assert.match(hit.image, /488\/1222032\.jpg$/);
    // Bentuk tanpa penanda season HARUS pernah dikirim.
    assert.ok(
        queried.some((q) => norm(q) === 'wudongqiankun'),
        `kueri "Wu Dong Qian Kun" harus dikirim (dapat: ${queried.join(' | ')})`,
    );
});

test('round36: kueri tanpa-penanda-season TIDAK membuat poster judul lain terpakai', async () => {
    /*
     * Mencari dengan judul pendek ("Martial Universe") bisa memunculkan SHOW LAIN dengan nama
     * mirip. Pencocokan tetap ketat: nama/AKA/CJK harus sama persis dengan salah satu kunci.
     * Di sini "Wu Dong Qian Kun" tidak boleh memakai poster "Martial Universe" (live-action).
     */
    const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
    const createClient = (_net, opts) => ({
        async json(url) {
            if (opts.source !== 'tvmaze') throw new Error('tak dikenal');
            if (/\/akas$/.test(url)) return [];
            const q = decodeURIComponent(String(url).split('q=')[1] || '');
            // Hanya show yang TIDAK cocok judulnya.
            if (norm(q).includes('wudongqiankun')) {
                return [{ show: { id: 38184, name: 'Martial Universe', image: { original: 'https://static.tvmaze.com/wrong.jpg' } } }];
            }
            return [];
        },
    });
    const m = createMetadata({ network: {}, createClient, cache: new TtlCache() });
    assert.equal(await m.lookupImageFast('Wu Dong Qian Kun Season 7'), null, 'judul beda → tidak ada poster');
});

/* ------------------------------------------------------------------ */
/* 9. Putaran 37 — panel yang seluruhnya tanpa poster tidak boleh     */
/*    hilang diam-diam (tidak dirender DAN tidak disebut)             */
/* ------------------------------------------------------------------ */

test('round37: panel tanpa satu pun poster disebut, bukan hilang diam-diam', async () => {
    /*
     * Bug nyata: daftar "terisi" memakai jumlah kartu TAMPIL, sedangkan daftar "hilang"
     * memakai `panel.items.length` mentah. Sumber yang semua judulnya tanpa poster karena
     * itu tidak dirender — tetapi juga TIDAK muncul di catatan, karena `items.length` = 3
     * dianggap "ada". Pengguna tidak pernah tahu sumber itu disembunyikan.
     *
     * Diuji dengan ANGKA lewat `summarizePanels` (dipindah ke `js/ui/card.js` supaya bisa
     * diimpor tanpa DOM), bukan dengan mencocokkan pola kode seperti tes sebelumnya.
     */
    const withPoster = (n, name, extra = {}) => ({
        name,
        items: Array.from({ length: n }, (_, i) => ({ title: `${name} ${i}`, image: `https://x/${i}.jpg` })),
        ...extra,
    });
    const noPoster = (n, name, extra = {}) => ({
        name,
        items: Array.from({ length: n }, (_, i) => ({ title: `${name} ${i}`, image: null })),
        ...extra,
    });

    // (1) Satu panel terisi, satu panel seluruhnya tanpa poster.
    {
        const r = summarizePanels([withPoster(3, 'AnimeKu'), noPoster(2, 'Oploverz')], 'source');
        assert.equal(r.filled.length, 1, 'hanya panel yang punya kartu tampil yang dirender');
        assert.equal(r.onlyFiltered, 1, 'panel yang seluruhnya tersaring harus terhitung');
        assert.deepEqual(r.missing, ['Donghua Oploverz belum ada di katalognya'],
            'panel yang seluruhnya tanpa poster WAJIB disebut di catatan');
    }

    // (2) Panel tanpa poster karena GAGAL dimuat — pesannya beda, tetap harus disebut.
    {
        const r = summarizePanels([withPoster(2, 'AnimeKu'), noPoster(0, 'Oploverz', { error: { kind: 'timeout' } })], 'source');
        assert.deepEqual(r.missing, ['Oploverz gagal dimuat']);
        assert.equal(r.onlyFiltered, 0, 'panel yang benar-benar kosong bukan "tersaring"');
    }

    // (3) Sebagian judul tanpa poster: panel tetap tampil, dan jumlahnya yang tampil.
    {
        const mixed = { name: 'AnimeKu', items: [{ title: 'a', image: 'https://x/a.jpg' }, { title: 'b', image: null }] };
        const r = summarizePanels([mixed], 'source');
        assert.equal(r.filled.length, 1, 'panel dengan 1 dari 2 kartu berposter tetap tampil');
        assert.deepEqual(r.missing, [], 'tidak ada panel yang hilang');
        assert.equal(r.onlyFiltered, 0);
    }

    // (4) Semua panel terisi: tidak ada catatan "hilang" sama sekali.
    {
        const r = summarizePanels([withPoster(2, 'AnimeKu'), withPoster(1, 'Oploverz')], 'source');
        assert.equal(r.filled.length, 2);
        assert.deepEqual(r.missing, []);
        assert.equal(r.onlyFiltered, 0);
    }
});

test('round37: aturan "panel kosong" memakai ukuran kartu TAMPIL, bukan panjang data mentah', () => {
    const src = read('js/ui/card.js');
    // Fungsi harus memakai visibleCards untuk KEDUA daftar — bukan `items.length` mentah.
    assert.match(src, /export function summarizePanels/);
    assert.match(src, /const count = \(panel\) => visibleCards\(panel\?\.items, variant\)\.length/,
        'kedua daftar harus memakai ukuran yang sama');
    // home.js tidak boleh lagi menghitung `missing` dari panjang mentah.
    const home = read('js/home.js');
    assert.doesNotMatch(home, /\.filter\(\(panel\) => !panel\.items\.length\)/,
        'daftar "hilang" tidak boleh dihitung dari items.length mentah');
    assert.match(home, /summarizePanels\(panels, 'source'\)/);
});

/* ------------------------------------------------------------------ */
/* 10. Putaran 38 — URL placeholder tema bukan poster                 */
/* ------------------------------------------------------------------ */

test('round38: placeholder tema tidak dianggap poster, poster asli tetap lolos', async () => {
    /*
     * Bukti dari produksi (2026-12-10, /api/anime/search?q=swallowed&sources=animeku):
     * judul "Dbs" dikirim dengan
     *   https://ww2.animeku.lol/wp-content/themes/animekulol/assets/kosong.png
     *
     * URL itu TRUTHY sehingga `visibleCards()` menganggap kartunya berposter: kartu tampil
     * sebagai kotak kosong (melanggar aturan "remove saja"), DAN enrichment tidak pernah
     * mencari poster pengganti karena dianggap sudah ada gambar.
     */
    const { isPlaceholderImage, posterOrNull } = await import('../lib/placeholder-image.js');

    // Nyata, dari respons produksi.
    assert.equal(posterOrNull('https://ww2.animeku.lol/wp-content/themes/animekulol/assets/kosong.png'), null,
        'kosong.png dari folder tema AnimeKu bukan poster');
    assert.equal(isPlaceholderImage('https://ww2.animeku.lol/wp-content/themes/animekulol/assets/kosong.png'), true);

    // Pola lain yang setara.
    for (const url of [
        'https://contoh.test/assets/no-image.png',
        'https://contoh.test/img/noimage.jpg',
        'https://contoh.test/img/blank.gif',
        'https://contoh.test/theme/placeholder.png',
        'https://cdn.test/wp-content/themes/tema/assets/hero.jpg',
    ]) {
        assert.equal(posterOrNull(url), null, `harus dibuang: ${url}`);
    }

    /*
     * Poster ASLI tidak boleh ikut terbuang. Ini bagian yang paling mudah salah: pola yang
     * terlalu lebar akan menghapus poster sah dan mengosongkan katalog.
     */
    for (const url of [
        'https://static.anipop.xyz/poster/anime/bCrxriCxA.jpg',
        'https://oploverz.ch/wp-content/uploads/2024/07/1749-143408-212x300.jpg',
        'https://static.tvmaze.com/uploads/images/original_untouched/488/1222032.jpg',
        'https://images.mangabaka.dev/3/d/c/4/4/f/4/1/01ab/41d9/9ac8/5b749ff11433',
        // Nama judul yang memuat kata "placeholder" bukan alasan membuang posternya.
        'https://cdn.test/uploads/2024/01/the-placeholder-hero.jpg',
    ]) {
        assert.equal(posterOrNull(url), url, `poster asli tidak boleh dibuang: ${url}`);
    }

    // Nilai kosong tetap null, tanpa melempar.
    for (const v of [null, undefined, '', 0, {}, []]) assert.equal(posterOrNull(v), null);
});

test('round38: sumber situs mengembalikan null untuk placeholder (bukan URL kosong.png)', () => {
    /*
     * Uji di tingkat sumber: halaman AnimeKu sungguhan memakai `assets/kosong.png` untuk
     * judul tanpa poster. Parser harus mengembalikan null supaya enrichment berjalan.
     */
    const animeku = read('server/sources/animeku.js');
    const oploverz = read('server/sources/oploverz.js');
    for (const [name, src] of [['animeku', animeku], ['oploverz', oploverz]]) {
        assert.match(src, /posterOrNull\(absoluteUrl\(value, base\) \|\| null\)/,
            `${name}: imageSrc harus membuang placeholder`);
        assert.match(src, /import \{ posterOrNull \} from '\.\.\/lib\/placeholder-image\.js'/,
            `${name}: helper bersama harus diimpor`);
    }
});

/* ------------------------------------------------------------------ */
/* 11. Putaran 39 — angka di halaman pencarian = kartu yang tampil    */
/* ------------------------------------------------------------------ */

test('round39: hitungan tab & ringkasan memakai jumlah kartu yang tampil', async () => {
    /*
     * Bug nyata: tab situs merender lewat `variant: 'source'` sehingga `visibleCards()`
     * membuang kartu tanpa poster (aturan "remove saja"), tetapi hitungan tab memakai
     * `.length` mentah. Hasilnya tab menulis "AnimeKu (3)" padahal hanya 2 kartu tampil.
     *
     * Data nyata pendukung: `/api/anime/browse?source=animeku` mengirim judul "Dbs" dengan
     * `image: null` (sebelumnya placeholder `kosong.png`). Jadi selisih ini bukan teori.
     */
    const { visibleCount } = await import('../../js/ui/card.js');

    const items = [
        { title: 'Sora Wa Akai Kawa', image: 'https://static.anipop.xyz/a.jpg' },
        { title: 'Dbs', image: null },                       // nyata: tanpa poster
        { title: 'One Piece', image: 'https://static.anipop.xyz/b.jpg' },
    ];

    assert.equal(items.length, 3, 'data mentah berisi 3 judul');
    assert.equal(visibleCount(items, 'source'), 2, 'tab situs harus menulis 2, bukan 3');
    assert.equal(visibleCount([], 'source'), 0);
    assert.equal(visibleCount(null, 'source'), 0, 'data belum ada tidak boleh melempar');

    // Varian katalog juga menyaring; varian lain (search/default) tidak — perilaku lama tetap.
    assert.equal(visibleCount(items, 'catalog'), 2);
    assert.equal(visibleCount(items, 'search'), 3, 'varian search tidak pernah menyaring');
});

test('round39: halaman pencarian tidak lagi memakai panjang mentah untuk angka', () => {
    const src = read('js/search.js');
    // Hitungan tab, ringkasan per situs, dan subtitle wajib lewat visibleCount.
    assert.match(src, /visibleCount\(state\.siteItems, 'source'\)/,
        'hitungan "semua" & ringkasan harus jumlah tampil');
    assert.match(src, /visibleCount\(state\.siteItems\.filter\(\(anime\) => siteOfSuggestion\(anime\) === siteOfTab\(key\)\), 'source'\)/,
        'hitungan tab situs harus jumlah tampil');
    assert.match(src, /visibleCount\(visibleSearchList\(\), 'source'\)/,
        'subtitle tab situs harus jumlah tampil');
    // Pola lama yang salah tidak boleh kembali.
    assert.doesNotMatch(src, /state\.siteItems\.filter\(\(anime\) => siteOfSuggestion\(anime\) === siteOfTab\(key\)\)\.length/,
        'panjang mentah untuk tab situs sudah tidak boleh dipakai');
});

/* ------------------------------------------------------------------ */
/* 12. Putaran 42 — README tidak boleh memuat angka tes yang usang     */
/* ------------------------------------------------------------------ */

test('round42: README tidak mengklaim angka tes "terkini" yang pasti basi', () => {
    /*
     * README sempat menyebut "681 tes lulus" seolah keadaan terkini padahal suite sudah 687.
     * Dokumen yang salah lebih berbahaya daripada tidak ada dokumen: pembaca mengira sudah
     * diverifikasi.
     *
     * Percobaan pertama saya membandingkan angka README dengan jumlah `test(` di suite. Itu
     * gagal karena tes itu SENDIRI menambah jumlahnya — angka berubah setiap kali tes ditambah,
     * jadi klaim "terkini" memang tidak bisa dipertahankan di dokumen statis.
     *
     * Aturannya sekarang: setiap angka tes harus terikat ke putarannya ("saat putaran N") atau
     * menyuruh pembaca menjalankan `npm test`. Tidak boleh ada klaim "pada main saat ini".
     */
    const readme = read('README.md');
    const stale = [...readme.matchAll(/\*\*(\d+) tes lulus\*\* pada `main` saat ini/g)];
    assert.deepEqual(stale.map((m) => m[1]), [],
        'angka tes tidak boleh diklaim sebagai keadaan terkini — ikat ke putaran atau suruh jalankan npm test');

    // Angka yang sah: terikat putaran, atau eksplisit menyuruh pembaca mengukur sendiri.
    const figures = [...readme.matchAll(/\*\*(\d+) tes (?:baru )?lulus\*\*/g)].map((m) => Number(m[1]));
    assert.ok(figures.length > 5, 'README masih mencatat angka tes per putaran');
    for (const n of figures) {
        assert.ok(Number.isInteger(n) && n > 100 && n < 5000, `angka tes masuk akal: ${n}`);
    }
    assert.match(readme, /jalankan `npm test` untuk angka terkini/,
        'pembaca harus diarahkan mengukur sendiri, bukan menebak dari dokumen');
});

test('round42: nomor putaran di README tidak bertabrakan & peta putaran ada', () => {
    const readme = read('README.md');
    // Judul bagian saja (bukan tautan): "### Perubahan perilaku (… putaran keempat puluh satu: …)"
    const titles = [...readme.matchAll(/^### Perubahan perilaku \([^)]*?putaran ([a-z ]+?):/gm)]
        .map((m) => m[1].trim());
    assert.ok(titles.length > 10, 'judul putaran terbaca');
    const dupes = titles.filter((t, i) => titles.indexOf(t) !== i);
    assert.deepEqual(dupes, [], `nomor putaran bertabrakan: ${[...new Set(dupes)].join(', ')}`);

    // Peta putaran membantu pembaca melihat urutan sebenarnya. Rentangnya boleh tumbuh
    // (32-43 dst.), jadi yang dikunci hanya keberadaan peta + rentang numerik yang sah.
    assert.match(readme, /### Peta putaran 32[–-]\d\d/,
        'peta putaran harus ada dan mencakup putaran 32 ke atas');
    // Kebijakan AnimeXin tidak boleh dilonggarkan tanpa jejak.
    assert.match(readme, /imagePolicy: 'blocked'/);
});

/* ------------------------------------------------------------------ */
/* 13. Putaran 43 — tab "Semua" = isi grid tab "Semua"                */
/* ------------------------------------------------------------------ */

test('round43: tab "Semua" hanya menghitung yang benar-benar dirender di tab itu', async () => {
    /*
     * Regresi dari perbaikan putaran 39 (milik saya sendiri). Saat menyeragamkan hitungan tab
     * ke `visibleCount`, tab "Semua" ikut ditambahi `visibleCount(siteItems)`:
     *
     *     if (key === 'all') value = state.merged.length + visibleCount(state.siteItems, 'source');
     *
     * Padahal `visibleSearchList()` untuk tab "all" hanya mengembalikan `state.merged` —
     * hasil situs punya tab sendiri dan TIDAK pernah dirender di grid "Semua". Hasilnya tab
     * menjanjikan 5 judul sementara grid berisi 3.
     *
     * Tes ini membaca logika yang dipakai route sungguhan: `value` untuk tiap tab harus sama
     * dengan panjang daftar yang dirender untuk tab itu.
     */
    const src = read('js/search.js');

    // Tab "all" tidak boleh menambahkan siteItems — itu bukan bagian dari gridnya.
    assert.doesNotMatch(src, /key === 'all'\)\s*value = state\.merged\.length \+ visibleCount\(state\.siteItems/,
        'tab "Semua" tidak boleh menjumlahkan siteItems yang tidak dirender di sana');
    assert.match(src, /if \(key === 'all'\) value = state\.merged\.length;/,
        'tab "Semua" = panjang daftar yang dirender tab itu');

    // Dan `visibleSearchList` untuk 'all' memang hanya state.merged (sumber kebenaran).
    assert.match(src, /return state\.source === 'all' \? state\.merged :/,
        'grid tab "all" hanya berisi state.merged');
    // Hasil situs tetap punya tab sendiri dan tetap disaring posternya.
    assert.match(src, /isSiteTab\(key\)\) value = visibleCount\(state\.siteItems\.filter/,
        'tab situs tetap memakai jumlah kartu tampil');
});

test('round43: angka "Semua" = panjang state.merged, bukan gabungan', () => {
    /*
     * Diuji dengan angka memakai bentuk data nyata: 3 hasil katalog + 3 hasil situs
     * (satu di antaranya tanpa poster, seperti "Dbs" di AnimeKu).
     */
    const merged = ['A', 'B', 'C'];
    const siteItems = [
        { title: 'S1', image: 'https://x/1.jpg' },
        { title: 'Dbs', image: null },
        { title: 'S3', image: 'https://x/3.jpg' },
    ];

    // Rumus BENAR untuk tab "Semua": hanya yang dirender di gridnya.
    const tabAll = merged.length;
    // Rumus LAMA (salah): menambahkan hasil situs yang tidak dirender di tab itu.
    const tabAllLama = merged.length + siteItems.filter((x) => x.image).length;

    assert.equal(tabAll, 3);
    assert.equal(tabAllLama, 5, 'rumus lama menjanjikan 5 judul');
    assert.notEqual(tabAll, tabAllLama, 'selisih inilah yang dulu dilihat pengguna');

    // Hasil situs tetap dihitung di tab situsnya sendiri (2 dari 3 berposter).
    assert.equal(siteItems.filter((x) => x.image).length, 2);
});

/* ------------------------------------------------------------------ */
/* 14. Putaran 44 — tab situs yang semua hasilnya tanpa poster         */
/* ------------------------------------------------------------------ */

test('round44: tab situs tanpa satu pun poster menampilkan pesan, bukan grid kosong', async () => {
    /*
     * Bug nyata: pemicu empty-state di tab situs hanya `!list.length`. `list` berisi judul
     * mentah, sedangkan `renderCards(..., variant: 'source')` membuang semua kartu tanpa
     * poster. Jadi bila SETIAP hasil situs tanpa poster, grid berakhir kosong TANPA pesan —
     * pengguna tidak tahu apakah pencarian berjalan, gagal, atau memang tidak ada hasil.
     *
     * Bentuk data ini nyata: AnimeKu mengirim "Dbs" dengan `image: null`.
     */
    const { visibleCards } = await import('../../js/ui/card.js');

    const semuaTanpaPoster = [
        { title: 'Dbs', image: null },
        { title: 'Judul Lain', image: null },
    ];
    const sebagian = [{ title: 'Ada', image: 'https://x/a.jpg' }, { title: 'Dbs', image: null }];
    const kosong = [];

    // Aturan yang dipakai renderSearch: tampilkan pesan bila TIDAK ADA kartu yang akan tampil.
    const harusPesan = (list) => !list.length || !visibleCards(list, 'source').length;

    assert.equal(harusPesan(semuaTanpaPoster), true,
        'semua tanpa poster -> harus ada pesan, bukan grid kosong');
    assert.equal(harusPesan(kosong), true, 'benar-benar kosong -> tetap ada pesan');
    assert.equal(harusPesan(sebagian), false, 'satu kartu berposter -> grid dirender normal');

    // Dan pesannya harus membedakan dua sebab yang berbeda.
    const src = read('js/search.js');
    assert.match(src, /allPosterless/,
        'pesan harus membedakan "tidak ada judul" dari "ada judul tetapi tanpa poster"');
    assert.match(src, /belum berposter/,
        'teks untuk kasus tanpa poster harus menjelaskan sebabnya');
});

test('round44: pemicu empty-state memakai kartu yang benar-benar tampil', () => {
    const src = read('js/search.js');
    // Harus ada pemeriksaan terhadap daftar yang sudah disaring.
    assert.match(src, /const shownList = isSiteTab\(state\.source\) \? visibleCards\(list, 'source'\) : list;/,
        'tab situs harus dihitung dari kartu tampil');
    assert.match(src, /if \(!list\.length \|\| !shownList\.length\)/,
        'empty-state dipicu juga saat semua kartu tersaring');
    // Pola lama (hanya panjang mentah) tidak boleh jadi satu-satunya pemicu.
    assert.doesNotMatch(src, /const list = visibleSearchList\(\);\s*\n\s*if \(!list\.length\) \{\s*\n\s*renderSearchEmpty\(\);/,
        'pemicu lama tidak boleh kembali');
});

test('round44: katalog memakai jumlah kartu tampil untuk hitungan & empty-state', async () => {
    /*
     * Pola yang sama tiga kali di halaman katalog: kepala bagian menulis "N judul", tombol
     * menulis "Tampilkan lebih banyak (N)", dan pemicu empty-state memakai `runtime.items.length`
     * mentah — padahal render memakai `variant: 'catalog'` yang membuang kartu tanpa poster.
     *
     * 3 judul dengan 1 tanpa poster: UI menulis 3, grid berisi 2.
     */
    const { visibleCount } = await import('../../js/ui/card.js');
    const items = [
        { title: 'A', image: 'https://x/a.jpg' },
        { title: 'Dbs', image: null },
        { title: 'B', image: 'https://x/b.jpg' },
    ];
    assert.equal(items.length, 3, 'data mentah 3 judul');
    assert.equal(visibleCount(items, 'catalog'), 2, 'yang tampil hanya 2');

    const src = read('js/katalog.js');
    /*
     * Hitungan kepala bagian. Pola harus tahan terhadap pemecahan baris — versi pertama saya
     * menulis satu regex panjang yang hanya cocok bila ekspresinya berada dalam SATU baris,
     * sehingga mutasi (mengembalikan `runtime.items.length`) LOLOS. Yang diuji sekarang:
     * berapa kali `visibleCount(runtime.items...)` muncul, dan bahwa panjang mentah tidak
     * dipakai lagi untuk angka yang ditampilkan.
     */
    assert.match(src, /visibleCount\(runtime\.items, 'catalog'\)/,
        'hitungan "N judul" harus jumlah kartu tampil');
    assert.doesNotMatch(src, /\$\{runtime\.items\.length\}\$\{runtime\.hasNext/,
        'panjang mentah tidak boleh dipakai untuk angka "N judul"');
    assert.doesNotMatch(src, /Tampilkan lebih banyak \(\$\{runtime\.items\.length\}/,
        'panjang mentah tidak boleh dipakai untuk angka di tombol');
    // Tombol "Tampilkan lebih banyak".
    assert.match(src, /Tampilkan lebih banyak \(\$\{visibleCount\(runtime\.items, 'catalog'\)\}/,
        'angka di tombol harus jumlah kartu tampil');
    // Empty-state.
    assert.match(src, /!runtime\.items\.length \|\| !visibleCount\(runtime\.items, 'catalog'\)/,
        'bagian yang semua kartunya tersaring harus menampilkan pesan');
});

/* ------------------------------------------------------------------ */
/* 15. Putaran 45 — panel Sub Indo: angka & diagnosis = kartu tampil   */
/* ------------------------------------------------------------------ */

test('round45: angka panel Sub Indo memakai kartu yang tampil, bukan panjang mentah', async () => {
    /*
     * Pola yang sama seperti putaran 41/43/44, kali ini di beranda. Panel Sub Indo dirender
     * dengan `variant: 'source'`, tetapi LIMA angka/percabangan memakai `all.length` mentah:
     * ringkasan "N judul", label panel, syarat tombol "Tampilkan lebih banyak", angka di
     * tombol itu, dan penanda `is-empty`.
     *
     * Data nyata: AnimeKu mengirim "Dbs" dengan `image: null`.
     */
    const { visibleCount } = await import('../../js/ui/card.js');
    const items = [
        { title: 'Sora Wa Akai Kawa', image: 'https://static.anipop.xyz/a.jpg' },
        { title: 'Dbs', image: null },
        { title: 'One Piece', image: 'https://static.anipop.xyz/b.jpg' },
    ];
    assert.equal(items.length, 3, 'data mentah 3 judul');
    assert.equal(visibleCount(items, 'source'), 2, 'yang tampil hanya 2');

    const home = read('js/home.js');
    // Ringkasan "N situs · N judul".
    assert.match(home, /sum \+ visibleCount\(source\.items, 'source'\)/,
        'ringkasan total harus jumlah kartu tampil');
    // Label panel + tombol.
    assert.match(home, /const shown = visibleCount\(all, 'source'\);/,
        'panel harus menghitung kartu tampil sekali di awal');
    assert.match(home, /sourceStatusLabel\(source, shown\)/, 'label panel memakai jumlah tampil');
    assert.match(home, /Tampilkan lebih banyak \(\$\{shown\}\)/, 'angka di tombol memakai jumlah tampil');
    assert.match(home, /subindo-source\$\{shown \? '' : ' is-empty'\}/, 'penanda kosong memakai jumlah tampil');
    // Panjang mentah tidak boleh kembali untuk angka-angka itu.
    assert.doesNotMatch(home, /sourceStatusLabel\(source, all\.length\)/,
        'label panel tidak boleh memakai panjang mentah');
    assert.doesNotMatch(home, /Tampilkan lebih banyak \(\$\{all\.length\}\)/,
        'tombol tidak boleh memakai panjang mentah');
});

test('round45: panel yang semua judulnya tanpa poster tidak dibilang "situs kosong"', async () => {
    /*
     * "Situs tidak mengirim judul" dan "judulnya ada tetapi tanpa poster" adalah dua keadaan
     * berbeda. Dulu keduanya memakai kalimat yang sama, jadi pengguna mengira situsnya kosong
     * padahal datanya ada.
     */
    /*
     * `subindo-state.js` mengimpor `friendlyError` dari `api/http.js`, yang memakai `window`
     * di level modul. Stub minimal ini meniru yang dibutuhkan (dispatchEvent/addEventListener)
     * supaya fungsi murni di dalamnya bisa diuji tanpa DOM sungguhan.
     */
    globalThis.window ??= {
        dispatchEvent: () => true,
        addEventListener: () => {},
        sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    };
    const { sourceDiagnosis } = await import('../../js/ui/subindo-state.js');

    const posterless = sourceDiagnosis({ items: [{ image: null }] }, { posterless: true });
    const benarKosong = sourceDiagnosis({ items: [] }, { posterless: false });

    assert.match(posterless, /belum ada yang punya poster/,
        'kasus tanpa poster harus menjelaskan sebabnya');
    assert.match(benarKosong, /tidak mengirim judul/,
        'situs yang benar-benar kosong tetap memakai kalimat lama');
    assert.notEqual(posterless, benarKosong, 'dua keadaan berbeda tidak boleh memakai pesan yang sama');

    /*
     * Galat & stale tetap MENANG atas penjelasan poster — pesan galatnya tidak boleh tertimpa
     * kalimat "belum ada yang punya poster". (Pesan `friendlyError` untuk tiap `kind` generik,
     * jadi yang diuji adalah "bukan pesan poster", bukan kata tertentu.)
     */
    const denganGalat = sourceDiagnosis({ error: { kind: 'timeout' } }, { posterless: true });
    assert.doesNotMatch(denganGalat, /belum ada yang punya poster/,
        'galat jaringan tidak boleh dilaporkan sebagai masalah poster');
    assert.equal(denganGalat, sourceDiagnosis({ error: { kind: 'timeout' } }), 
        'pesan galat harus sama seperti tanpa flag posterless');
    assert.match(sourceDiagnosis({ stale: true }, { posterless: true }), /cache/);

    // home.js harus benar-benar meneruskan flag itu.
    assert.match(read('js/home.js'), /sourceDiagnosis\(source, \{ posterless \}\)/);
    assert.match(read('js/home.js'), /const posterless = Array\.isArray\(source\.items\)/);
});

/* ------------------------------------------------------------------ */
/* 16. Putaran 46 — flag `partial` tidak menyala palsu                 */
/* ------------------------------------------------------------------ */

test('round46: `partial` hanya menyala bila ada pekerjaan yang benar-benar tertinggal', () => {
    /*
     * Bug nyata di `withSafeImages` (server/sources/index.js):
     *
     *     if (results.size < pending.length) partial = true;
     *
     * `pending` = judul yang belum ada di cache (bisa 16), sedangkan `results` hanya diisi
     * oleh `stillMissing` (judul yang MASIH kosong setelah tahap 1 & cache — sering 0).
     * Jadi saat semua poster justru sudah lengkap: 0 < 16 → `partial` MENYALA PALSU.
     *
     * Dampaknya bukan kosmetik: route memakai `result.partial` untuk mempersingkat cache CDN
     * menjadi 60 detik. Flag palsu membuat halaman yang isinya sudah lengkap terus di-cache
     * pendek, sehingga CDN tidak pernah tenang dan setiap kunjungan memicu kerja ulang.
     */
    // Bentuk angka persis seperti kejadian nyata.
    const kasus = [
        // { pending, terjadwal, selesai, partialHarus, keterangan }
        { pending: 16, terjadwal: 0, selesai: 0, harus: false, ket: 'semua sudah lengkap (kasus bug)' },
        { pending: 16, terjadwal: 16, selesai: 16, harus: false, ket: 'semua pekerjaan selesai' },
        { pending: 16, terjadwal: 16, selesai: 9, harus: true, ket: 'anggaran habis, 7 tertinggal' },
        { pending: 16, terjadwal: 3, selesai: 2, harus: true, ket: 'satu tidak selesai' },
        { pending: 5, terjadwal: 5, selesai: 5, harus: false, ket: 'semua selesai' },
    ];
    for (const c of kasus) {
        // Rumus sekarang: bandingkan dengan yang benar-benar dijadwalkan.
        const sekarang = c.selesai < c.terjadwal;
        // Rumus lama (bug): bandingkan dengan seluruh `pending`.
        const lama = c.selesai < c.pending;
        assert.equal(sekarang, c.harus, `rumus sekarang salah untuk: ${c.ket}`);
        if (c.harus !== lama) {
            assert.notEqual(lama, c.harus, `rumus lama memang salah untuk: ${c.ket}`);
        }
    }

    // Kode sumber memakai pembanding yang benar.
    const src = read('server/sources/index.js');
    assert.match(src, /if \(results\.size < stillMissing\.length\) Object\.defineProperty\(out, 'partial'/,
        'partial harus dibandingkan dengan pekerjaan yang dijadwalkan');
    assert.doesNotMatch(src, /results\.size < pending\.length\) Object\.defineProperty/,
        'pembanding lama (seluruh pending) tidak boleh kembali');
});

/* ------------------------------------------------------------------ */
/* 17. Putaran 47 — angka & pratinjau katalog memakai kartu yang tampil */
/* ------------------------------------------------------------------ */

test('round47: catatan halaman katalog menjumlah kartu yang tampil, bukan panjang mentah', async () => {
    /*
     * Bug nyata di `js/katalog.js` `updateNote()`:
     *
     *     const total = state.sections.reduce((sum, item) => sum + item.items.length, 0);
     *
     * Di HALAMAN YANG SAMA tiap bagian sudah menulis `visibleCount(runtime.items, 'catalog')`
     * (putaran 44), sehingga catatan bisa mengklaim jumlah yang berbeda dari isi grid.
     * Contoh terukur: bagian 4 item (2 berposter) + 2 item (1 berposter) + 0 item
     *   catatan lama : "3/3 bagian · 6 judul dimuat"
     *   angka bagian : "2 judul" + "1 judul" + "0 judul" = 3
     * Tiga judul yang tidak pernah dirender ikut dihitung.
     */
    const { visibleCount } = await import('../../js/ui/card.js');
    const sections = [
        { loaded: true, items: [{ image: 'a' }, { image: 'b' }, { image: null }, { image: null }], error: '' },
        { loaded: true, items: [{ image: 'c' }, { image: null }], error: '' },
        { loaded: true, items: [], error: '' },
    ];
    const mentah = sections.reduce((sum, item) => sum + item.items.length, 0);
    const tampil = sections.reduce((sum, item) => sum + visibleCount(item.items, 'catalog'), 0);
    assert.equal(mentah, 6, 'prasyarat: data mentah 6 judul');
    assert.equal(tampil, 3, 'hanya 3 kartu yang benar-benar dirender');
    assert.notEqual(mentah, tampil, 'angka mentah memang berbeda dari kartu tampil — inilah bugnya');

    // Jumlah angka bagian = jumlah yang ditulis catatan (satu sumber kebenaran).
    const perBagian = sections.reduce((sum, item) => sum + visibleCount(item.items, 'catalog'), 0);
    assert.equal(perBagian, tampil, 'catatan harus sama dengan jumlah angka tiap bagian');

    const src = read('js/katalog.js');
    assert.match(src, /sum \+ visibleCount\(item\.items, 'catalog'\)/,
        'catatan halaman harus memakai visibleCount(varian catalog)');
    assert.doesNotMatch(src, /sum \+ item\.items\.length/, 'panjang mentah tidak boleh dipakai lagi');
});

test('round47: pratinjau katalog diambil setelah kartu tanpa poster dibuang', async () => {
    /*
     * Bug nyata di `js/katalog.js` `paintSection()`:
     *
     *     const visible = expanded ? runtime.items : runtime.items.slice(0, PREVIEW);
     *
     * `renderCards(..., variant 'catalog')` membuang kartu tanpa poster. Kalau pemotongan
     * dilakukan LEBIH DULU, judul tanpa poster memakan jatah pratinjau: dari 10 judul
     * dengan 3 tanpa poster di urutan awal, hanya 3 kartu dirender padahal PREVIEW = 6.
     */
    const { visibleCards } = await import('../../js/ui/card.js');
    const PREVIEW = 6;
    const items = [
        { title: 'a', image: 'i' }, { title: 'b', image: 'i' }, { title: 'c', image: 'i' },
        { title: 'd', image: null }, { title: 'e', image: null }, { title: 'f', image: null },
        { title: 'g', image: 'i' }, { title: 'h', image: 'i' }, { title: 'i', image: 'i' },
        { title: 'j', image: 'i' },
    ];
    const lama = visibleCards(items.slice(0, PREVIEW), 'catalog').length;
    const sekarang = visibleCards(items, 'catalog').slice(0, PREVIEW).length;
    assert.equal(lama, 3, 'perilaku lama: hanya 3 kartu, 3 slot pratinjau terbuang');
    assert.equal(sekarang, PREVIEW, 'sekarang pratinjau terisi penuh');
    assert.ok(sekarang > lama, 'perbaikan harus menambah kartu yang tampil');

    const src = read('js/katalog.js');
    assert.match(src, /const ready = visibleCards\(runtime\.items, 'catalog'\);/, 'saring dulu');
    assert.match(src, /const visible = expanded \? ready : ready\.slice\(0, PREVIEW\);/, 'baru potong');
    assert.doesNotMatch(src, /runtime\.items\.slice\(0, PREVIEW\)/, 'potong daftar mentah = bug lama');
});

/* ------------------------------------------------------------------ */
/* 18. Putaran 48 — panel Sub Indo memotong dari kartu yang tampil     */
/* ------------------------------------------------------------------ */

test('round48: panel Sub Indo tidak boleh kosong saat judul tanpa poster memakan pratinjau', async () => {
    /*
     * Bug nyata di `js/home.js` `renderSubIndoSources()`:
     *
     *     const items = expanded ? all : all.slice(0, SUB_INDO_HOME_LIMIT);
     *
     * `renderCards(..., 'source')` membuang kartu tanpa poster, tetapi `slice()` memotong
     * daftar MENTAH lebih dulu (putaran 45 bahkan menuliskan itu sebagai perilaku sengaja).
     *
     * Kasus terburuk — previewLimit = 6, 12 judul, 6 PERTAMA tanpa poster:
     *   shown (header + ringkasan) = 6 judul
     *   all.slice(0, 6).length     = 6  → masuk cabang renderCards, bukan pesan kosong
     *   kartu dirender             = 0  → grid kosong TANPA penjelasan
     *   canExpand = 6 > 6          = false → tidak ada tombol membuka sisa
     * Enam judul berposter ada di data tetapi tidak bisa dijangkau sama sekali.
     */
    const { visibleCards } = await import('../../js/ui/card.js');
    const LIMIT = 6;
    const items = Array.from({ length: 12 }, (_, i) => ({ title: `t${i}`, image: i < 6 ? null : 'poster.jpg' }));

    const shown = visibleCards(items, 'source').length;
    const lama = visibleCards(items.slice(0, LIMIT), 'source').length;
    const sekarang = visibleCards(items, 'source').slice(0, LIMIT).length;

    assert.equal(shown, 6, 'prasyarat: ada 6 kartu yang layak tampil');
    assert.equal(lama, 0, 'perilaku lama: potong mentah dulu → NOL kartu dirender');
    assert.equal(sekarang, LIMIT, 'sekarang pratinjau terisi penuh');
    // Angka header tidak boleh menjanjikan judul yang tidak bisa dijangkau grid.
    assert.equal(sekarang, shown, 'grid memuat semua judul yang dijanjikan angka panel');

    const home = read('js/home.js');
    assert.match(home, /const ready = visibleCards\(all, 'source'\);/, 'saring dulu');
    assert.match(home, /const items = subIndoExpanded\.has\(source\.id\) \? ready : ready\.slice\(0, SUB_INDO_HOME_LIMIT\);/,
        'baru potong dari daftar yang sudah disaring');
    assert.doesNotMatch(home, /all\.slice\(0, SUB_INDO_HOME_LIMIT\)/, 'potong daftar mentah = bug lama');
});

test('round48: panel yang sebagian judulnya tanpa poster tetap mengisi jatah pratinjau', async () => {
    /*
     * Varian lebih ringan dari akar yang sama: 14 judul, 5 tanpa poster di urutan awal.
     * `previewLimit` = 6, jadi dulu hanya 1 kartu yang dirender (5 slot terbuang judul
     * tanpa poster) padahal `shown` = 9.
     */
    const { visibleCards } = await import('../../js/ui/card.js');
    const LIMIT = 6;
    const items = Array.from({ length: 14 }, (_, i) => ({ title: `t${i}`, image: i < 5 ? null : 'poster.jpg' }));

    const lama = visibleCards(items.slice(0, LIMIT), 'source').length;
    const sekarang = visibleCards(items, 'source').slice(0, LIMIT).length;
    assert.equal(lama, 1, 'perilaku lama: 5 dari 6 slot pratinjau terbuang');
    assert.equal(sekarang, LIMIT, 'sekarang pratinjau terisi penuh');
});

/* ------------------------------------------------------------------ */
/* 19. Putaran 49 — cache & pratinjau Donghua menyimpan kartu tampil   */
/* ------------------------------------------------------------------ */

test('round49: cache Donghua menyimpan kartu yang tampil, bukan 12 judul mentah', async () => {
    /*
     * Bug nyata di `js/home.js`: cache localStorage memotong daftar MENTAH.
     *
     *     items: panel.items.slice(0, DONGHUA_SITE_LIMIT)   // 12
     *
     * Panel dirender lewat `visibleCards(..., 'source')` yang membuang kartu tanpa poster.
     * 20 judul dengan 10 tanpa poster di urutan awal:
     *   render langsung        → 10 kartu
     *   cache 12 item mentah   → hanya 2 berposter
     *   setelah reload         → 2 kartu (8 hilang tanpa penjelasan)
     * Judul tanpa poster menempati jatah 12 slot, dan yang tersimpan hanya sisa yang berposter.
     */
    const { visibleCards } = await import('../../js/ui/card.js');
    const LIMIT = 12;
    const items = Array.from({ length: 20 }, (_, i) => ({ title: `t${i}`, image: i < 10 ? null : 'poster.jpg' }));

    const tampil = visibleCards(items, 'source').length;
    const cacheLama = visibleCards(items.slice(0, LIMIT), 'source').length;      // potong mentah dulu
    const cacheBaru = visibleCards(items, 'source').slice(0, LIMIT).length;      // saring dulu

    assert.equal(tampil, 10, 'prasyarat: 10 kartu layak tampil');
    assert.equal(cacheLama, 2, 'cache lama hanya menyimpan 2 kartu berposter');
    assert.equal(cacheBaru, tampil, 'cache baru menyimpan semua kartu yang tadinya tampil');
    assert.ok(cacheBaru > cacheLama, 'perbaikan harus mengurangi kartu yang hilang setelah reload');

    const home = read('js/home.js');
    // Ketiga jalur (tulis cache, baca cache, fetch panel) memakai saringan yang sama.
    const pola = home.match(/items: visibleCards\((?:panel|res)\.items, 'source'\)\.slice\(0, DONGHUA_SITE_LIMIT\)/g) || [];
    assert.equal(pola.length, 3, 'tulis cache, baca cache, dan fetch panel harus menyaring dulu');
    assert.doesNotMatch(home, /items: (?:panel|res)\.items\.slice\(0, DONGHUA_SITE_LIMIT\)/,
        'potong daftar mentah ke cache = bug lama');
});

test('round49: panel Donghua terisi penuh walau sebagian judulnya tanpa poster', async () => {
    /*
     * Varian jalur live (`fetchDonghuaPanel`): 16 judul, 7 tanpa poster di urutan awal.
     * Dulu hanya 5 kartu dirender dari 12 slot; sekarang 9 kartu (semua yang berposter).
     */
    const { visibleCards } = await import('../../js/ui/card.js');
    const LIMIT = 12;
    const items = Array.from({ length: 16 }, (_, i) => ({ title: `t${i}`, image: i < 7 ? null : 'poster.jpg' }));

    const lama = visibleCards(items.slice(0, LIMIT), 'source').length;
    const baru = visibleCards(items, 'source').slice(0, LIMIT).length;
    assert.equal(lama, 5, 'perilaku lama: 7 slot panel terbuang');
    assert.equal(baru, 9, 'sekarang semua judul berposter masuk panel');
});

/* ------------------------------------------------------------------ */
/* 20. Putaran 50 — `partial` dari withSafeImages sampai ke route      */
/* ------------------------------------------------------------------ */

test('round50: `partial` dari withSafeImages tidak hilang saat array disalin', async () => {
    /*
     * Bug nyata di `server/sources/index.js` — TIGA jalur browse:
     *
     *     const safe = await withSafeImages(raw);
     *     const items = [...safe];           // partial tidak ikut tersalin
     *     return { data: { items }, ... };   // tanpa `partial`
     *
     * `withSafeImages` memasang flag lewat `Object.defineProperty` (non-enumerable), dan
     * array spread menyalin lewat ITERATOR — hanya indeks. Flag-nya hilang, sehingga route
     * membaca `Boolean(undefined) = false` dan memakai `s-maxage=600` untuk respons yang
     * posternya baru terisi sebagian. Itu persis regresi putaran 37.
     *
     * Jalur yang terkena: browse?q=, browse?filter=donghua, dan browse halaman berpaginasi
     * (bagian "Donghua di AnimeXin" di tab Donghua — animexin satu-satunya sumber blocked).
     */
    // 1) Bukti mekanisme: spread membuang properti non-enumerable.
    const asli = [{ title: 'a' }];
    Object.defineProperty(asli, 'partial', { value: true });
    assert.equal(asli.partial, true, 'array asli membawa flag');
    assert.equal([...asli].partial, undefined, 'spread membuang flag — inilah sumber bug');
    assert.equal(Boolean([...asli].partial), false, 'route akan membaca false');

    // 2) Bukti bahwa flag itu BERPENGARUH pada cache CDN.
    const items = [{ image: null }, { image: null }, { image: 'x' }];
    const cdn = { cdnMaxAge: 600, cdnStale: 1800 };
    assert.equal(cacheHeadersFor({ data: { items }, partial: false }, cdn), 'public, max-age=60, s-maxage=600, stale-while-revalidate=1800',
        'tanpa partial: respons tipis dibekukan 10 menit');
    assert.equal(cacheHeadersFor({ data: { items }, partial: true }, cdn), 'public, max-age=60, s-maxage=60, stale-while-revalidate=1800',
        'dengan partial: hanya 60 detik');

    // 3) Perilaku ujung-ke-ujung: adapter blocked + anggaran habis → registry.browse melaporkan partial.
    const slowItems = [
        { title: 'Satu', slug: 's1', image: 'https://animexin.test/raw/1.jpg', source: 'animexin' },
        { title: 'Dua', slug: 's2', image: 'https://animexin.test/raw/2.jpg', source: 'animexin' },
    ];
    const A = stubSource('animexin', slowItems);
    const metadata = {
        cachedImage: () => null,
        lookupImage: () => new Promise((r) => setTimeout(() => r({ image: 'https://s4.anilist.co/late.jpg' }), 150)),
    };
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 20 });

    const donghua = await registry.browse({ source: 'animexin', filter: 'donghua' });
    assert.equal(donghua.partial, true, 'browse donghua: poster belum selesai → partial harus sampai');
    assert.equal(donghua.data.items.length, 2, 'judulnya tetap dikirim');

    const search = await registry.browse({ source: 'animexin', q: 'satu' });
    assert.equal(search.partial, true, 'browse?q=: partial juga harus sampai');

    const halaman = await registry.browse({ source: 'animexin', filter: 'all' });
    assert.equal(halaman.partial, true, 'browse halaman: partial juga harus sampai');

    // 4) Kode sumber: ketiga jalur membaca flag dari array ASLI, bukan dari salinannya.
    const src = read('server/sources/index.js');
    const pola = src.match(/partial: Boolean\((?:safe|safeItems)\.partial\)/g) || [];
    assert.equal(pola.length, 3, 'tiga jalur browse harus meneruskan partial dari array asli');
});

/* ------------------------------------------------------------------ */
/* 21. Putaran 51 — sisa angka mentah di catatan katalog & panel situs */
/* ------------------------------------------------------------------ */

test('round51: catatan katalog mode cari memakai kartu yang tampil (celah putaran 47)', async () => {
    /*
     * Bug nyata di `js/katalog.js` `updateNote()`, cabang `state.query`:
     *
     *     setNote(`${runtime.items.length} hasil untuk "..."`)
     *
     * Grid mode cari dirender dengan `variant: 'catalog'` yang membuang kartu tanpa poster.
     * Putaran 47 memperbaiki cabang browse (`total`), tetapi cabang pencarian terlewat.
     * 5 hasil dengan 1 berposter → catatan menulis "5 hasil", grid menampilkan 1 kartu.
     */
    const { visibleCount } = await import('../../js/ui/card.js');
    const items = [
        { title: 'a', image: 'p.jpg' },
        { title: 'b', image: null }, { title: 'c', image: null },
        { title: 'd', image: null }, { title: 'e', image: null },
    ];
    assert.equal(items.length, 5, 'prasyarat: 5 hasil mentah');
    assert.equal(visibleCount(items, 'catalog'), 1, 'hanya 1 kartu dirender');
    assert.notEqual(items.length, visibleCount(items, 'catalog'), 'angka mentah memang berbeda — inilah bugnya');

    const src = read('js/katalog.js');
    assert.match(src, /setNote\(`\$\{visibleCount\(runtime\.items, 'catalog'\)\} hasil untuk/,
        'catatan mode cari harus memakai visibleCount');
    assert.doesNotMatch(src, /setNote\(`\$\{runtime\.items\.length\} hasil untuk/,
        'panjang mentah di catatan mode cari = bug lama');
});

test('round51: catatan panel "Langsung dari situs" memakai kartu yang tampil', async () => {
    /*
     * Bug nyata di `js/search.js` `renderSiteResults()`:
     *
     *     `${SITE_LABELS[site]} (${items.filter(...).length})`
     *
     * Grid panel itu dirender `variant: 'source'` (membuang kartu tanpa poster), sedangkan
     * hitungannya memakai `.length` mentah. Hitungan tab (putaran 39/41/43) dan ringkasan tab
     * situs (putaran 45) sudah benar; hanya panel "Langsung dari AnimeKu & Oploverz" terlewat.
     *
     * 4 hasil: AnimeKu 3 judul (1 berposter), Oploverz 1 (berposter)
     *   catatan lama  : "AnimeKu (3) + Oploverz (1)"  → total 4
     *   kartu dirender: 2
     *   catatan benar : "AnimeKu (1) + Oploverz (1)"  → total 2
     */
    const { visibleCount } = await import('../../js/ui/card.js');
    const siteOf = (anime) => String(anime.source).split('~')[0];
    const items = [
        { source: 'animeku~a', image: 'p1' },
        { source: 'animeku~b', image: null },
        { source: 'animeku~c', image: null },
        { source: 'oploverz~d', image: 'p2' },
    ];
    const SITES = ['animeku', 'oploverz'];

    const mentah = SITES.reduce((n, s) => n + items.filter((a) => siteOf(a) === s).length, 0);
    const tampil = SITES.reduce((n, s) => n + visibleCount(items.filter((a) => siteOf(a) === s), 'source'), 0);
    const dirender = visibleCount(items, 'source');

    assert.equal(mentah, 4, 'prasyarat: catatan lama menjumlah 4 judul');
    assert.equal(dirender, 2, 'grid hanya menampilkan 2 kartu');
    assert.equal(tampil, dirender, 'jumlah catatan harus sama dengan kartu yang dirender');
    assert.ok(tampil < mentah, 'perbaikan harus menurunkan angka catatan');

    const src = read('js/search.js');
    /*
     * Putaran 57: panel sekarang mengukur dari `panel.items` — daftar yang SUDAH disaring
     * `visibleCards(list, 'source')` beberapa baris di atas. Variannya tetap 'source', jadi
     * angkanya tetap sama dengan kartu yang dirender; hanya nama variabelnya yang berubah.
     */
    assert.match(src, /`\$\{SITE_LABELS\[site\]\} \(\$\{visibleCount\(panel\.items\.filter\(\(anime\) => siteOfSuggestion\(anime\) === site\), 'source'\)\}\)`/,
        'angka per situs di panel harus memakai visibleCount(varian source)');
    assert.doesNotMatch(src, /SITE_LABELS\[site\]\} \(\$\{items\.filter\(\(anime\) => siteOfSuggestion\(anime\) === site\)\.length\}\)/,
        'panjang mentah di panel situs = bug lama');
    // Angka itu harus bersumber dari daftar yang benar-benar dirender, bukan `items` mentah.
    assert.doesNotMatch(src, /SITE_LABELS\[site\]\} \(\$\{visibleCount\(items\.filter\(/,
        'visibleCount(items…) menghitung ulang dari daftar mentah — pakai daftar yang dirender');
});

/* ------------------------------------------------------------------ */
/* 22. Putaran 52 — kartu tidak mengarang kualitas "1080p"             */
/* ------------------------------------------------------------------ */

test('round52: kartu tanpa data kualitas tidak menulis "1080p"', () => {
    /*
     * Bug nyata di `js/ui/card.js` `cardHTML()`:
     *
     *     let quality = anime.quality || '1080p';
     *
     * `quality` hanya diisi oleh data contoh (`js/data/fallback.js`). AniList & Kitsu tidak
     * pernah mengirimnya — `normalize.js` menulis `quality: p.quality || null` — sehingga
     * SETIAP kartu beranda, pencarian, dan bookmark menampilkan "1080p" tanpa bukti apa pun.
     *
     * Varian yang memang punya label sendiri tidak terpengaruh:
     *   source  → "Sub Indo"   (klaim Sub Indo, sudah punya bukti per situs)
     *   catalog → "Ep N" / "Katalog" / "Segera"
     *   search  → format ("TV", "Movie", …)
     */
    const src = read('js/ui/card.js');
    /*
     * Periksa KODE, bukan komentar: penjelasan bug di atas memang menyebut pola lamanya
     * (`anime.quality || '1080p'`), jadi `doesNotMatch` pada seluruh berkas akan menangkap
     * komentar itu sendiri. Baris komentar (`*` / `//`) dibuang lebih dulu.
     */
    const code = src.split('\n').filter((line) => !/^\s*(?:\*|\/\/)/.test(line)).join('\n');
    assert.match(code, /let quality = anime\.quality \|\| '';/, 'jangan jatuh ke "1080p"');
    assert.doesNotMatch(code, /anime\.quality \|\| '1080p'/, 'default "1080p" = klaim palsu');
    assert.match(src, /\$\{quality \? html`<span class="anime-card-quality">\$\{quality\}<\/span>` : ''\}/,
        'badge kualitas hanya dirender bila ada isinya');

    // Label per varian tetap ada (perilaku lama yang memang benar).
    for (const [variant, expected] of [
        // Putaran 53: label `source` kini per SUMBER (HiAnime berbahasa Inggris → tanpa label).
        ['source', /quality = sourceQualityLabel\(anime\.source\);/],
        ['catalog', /quality = anime\.status === 'UPCOMING' \? 'Segera'/],
        ['search', /quality = anime\.format \|\| 'TV';/],
    ]) {
        assert.match(src, expected, `varian ${variant} harus tetap punya label sendiri`);
    }
});

test('round52: anime tanpa quality menghasilkan badge kosong, bukan "1080p"', async () => {
    /*
     * Perilaku nyata: anime hasil AniList/Kitsu (`quality: null`) pada varian default/bookmark.
     * Dulu badge selalu "1080p"; sekarang tidak ada badge sama sekali.
     */
    const { cardHTML } = await import('../../js/ui/card.js');
    const anime = {
        id: 'anilist:1', title: 'Contoh', titleAlt: '', image: 'p.jpg',
        quality: null, status: 'COMPLETED', format: 'TV', score: 8.1,
        ids: { anilist: 1 }, source: 'anilist', episodes: 12, latestEpisode: null,
    };
    /*
     * `cardHTML` mengembalikan hasil template (bukan string mentah) — ubah dulu, sama seperti
     * `frontend-media.test.js` yang memakai `String(...)` sebelum mencocokkan markup.
     */
    const def = String(cardHTML(anime, { variant: 'default' }));
    assert.doesNotMatch(def, /anime-card-quality/, 'tanpa data kualitas → tidak ada badge');
    assert.doesNotMatch(def, /1080p/, 'tidak boleh mengarang 1080p');

    const bookmarked = String(cardHTML(anime, { variant: 'bookmark' }));
    assert.doesNotMatch(bookmarked, /1080p/, 'kartu bookmark juga tidak mengarang kualitas');

    // Varian yang punya label sendiri tetap menampilkan badge.
    const asSource = String(cardHTML({ ...anime, source: 'backend:animeku', image: 'p.jpg' }, { variant: 'source' }));
    assert.match(asSource, /anime-card-quality">Sub Indo</, 'varian source tetap "Sub Indo"');

    // Anime yang MEMANG punya data kualitas tetap menampilkannya.
    const withQuality = String(cardHTML({ ...anime, quality: '720p' }, { variant: 'default' }));
    assert.match(withQuality, /anime-card-quality">720p</, 'data kualitas asli dihormati');
});

/* ------------------------------------------------------------------ */
/* 23. Putaran 53 — badge "Sub Indo" hanya untuk sumber berbahasa ID   */
/* ------------------------------------------------------------------ */

test('round53: kartu HiAnime tidak mengklaim "Sub Indo" (subtitlenya bahasa Inggris)', async () => {
    /*
     * Bug nyata di `js/ui/card.js` `cardHTML()`:
     *
     *     if (variant === 'source') quality = 'Sub Indo';
     *
     * Badge bahasa yang SAMA diberikan ke semua kartu data situs. Panel "Donghua di HiAnime"
     * (`js/katalog.js`) juga memakai varian itu, padahal hint bagian tersebut menyatakan
     * *"Subtitle HiAnime berbahasa Inggris"* — aplikasi mengklaim dua hal yang bertentangan
     * di satu layar.
     *
     * Klaim bahasa yang salah lebih buruk daripada tanpa klaim: pengguna memilih judul itu
     * justru karena badge-nya. Aturan bukti per episode (`server/lib/subtitle-evidence.js`)
     * sudah melarang menyimpulkan bahasa dari nama situs; badge kartu kini mengikuti aturan itu.
     */
    const { cardHTML, sourceQualityLabel } = await import('../../js/ui/card.js');
    const anime = (source) => ({
        id: `${source}:1`, title: 'Soul Land', titleAlt: '', image: 'p.jpg', quality: null,
        status: 'ONGOING', format: 'ONA', score: null, episodes: null, latestEpisode: 200,
        ids: {}, source, slug: `${source}~soul-land`,
    });
    const badgeOf = (source) => {
        const out = String(cardHTML(anime(source), { variant: 'source' }));
        const m = out.match(/anime-card-quality">([^<]*)</);
        return m ? m[1] : '';
    };

    // Situs berbahasa Indonesia → tetap "Sub Indo".
    for (const source of ['backend:animeku', 'backend:oploverz', 'backend:animexin', 'backend:otakudesu']) {
        assert.equal(badgeOf(source), 'Sub Indo', `${source} memang situs Sub Indo`);
    }
    // HiAnime berbahasa Inggris → TIDAK boleh mengklaim Sub Indo.
    assert.equal(sourceQualityLabel('backend:hianime'), '', 'HiAnime tidak boleh berlabel Sub Indo');
    assert.notEqual(badgeOf('backend:hianime'), 'Sub Indo', 'kartu HiAnime tidak mengklaim Sub Indo');
    // Sumber tanpa bukti bahasa → jangan mengarang label.
    assert.equal(sourceQualityLabel('backend:animeonsen'), '', 'sumber tanpa label eksplisit tidak diklaim');
    assert.equal(sourceQualityLabel(undefined), '');

    // Kode sumber: peta per-sumber dipakai, bukan label seragam.
    const src = read('js/ui/card.js');
    assert.match(src, /if \(variant === 'source'\) quality = sourceQualityLabel\(anime\.source\);/,
        'label source harus bergantung pada sumbernya');
    assert.doesNotMatch(src, /if \(variant === 'source'\) quality = 'Sub Indo';/,
        'label seragam "Sub Indo" untuk semua sumber = bug lama');
    assert.match(src, /'backend:animeku': 'Sub Indo'/);
});

test('round53: hint katalog & badge kartu tidak lagi bertentangan soal bahasa HiAnime', () => {
    /*
     * Regresi silang: hint "Donghua di HiAnime" di js/katalog.js menyatakan subtitle HiAnime
     * berbahasa Inggris. Badge kartu tidak boleh menyatakan sebaliknya — keduanya harus rujuk
     * sumber yang sama (`sourceQualityLabel`).
     */
    const katalog = read('js/katalog.js');
    assert.match(katalog, /Subtitle HiAnime berbahasa Inggris/,
        'hint katalog tetap menyatakan HiAnime berbahasa Inggris');
    const card = read('js/ui/card.js');
    assert.doesNotMatch(card, /'backend:hianime':\s*'Sub Indo'/,
        'badge HiAnime tidak boleh "Sub Indo" selama hint menyatakan bahasa Inggris');
});

/* ------------------------------------------------------------------ */
/* 24. Putaran 54 — retry otomatis: `every` vs `some` & batas streak    */
/* ------------------------------------------------------------------ */

test('round54: percobaan ulang otomatis dijadwalkan saat SEBAGIAN panel gagal', () => {
    /*
     * Bug nyata di `js/home.js` (`loadSubIndoSection`):
     *
     *     // Sebagian situs gagal (bukan gagal total): beri kesempatan muat ulang otomatis.
     *     if (sections.every((source) => source.error || source.stale)) scheduleAutoRefresh();
     *
     * Komentarnya menyatakan "sebagian", kodenya `every()` — kebalikannya. Akibatnya satu
     * panel yang gagal (mis. Oploverz timeout sementara AnimeKu sukses) tidak pernah dijadwalkan
     * ulang, dan karena `subIndoLastOkAt` sudah diperbarui, `sectionNeedsRefresh()` juga diam
     * sampai 15 menit. Panelnya tertinggal kosong.
     *
     * Simulasi memakai logika yang sama persis dengan kode.
     */
    const PLAN = [15000, 45000, 120000];
    const buatSimulator = () => {
        let streak = 0;
        const scheduled = [];
        const schedule = () => {
            if (streak >= PLAN.length) return;
            scheduled.push(PLAN[streak]);
            streak += 1;
        };
        const selesai = (panels) => {
            const healthy = panels.every((p) => !p.error && !p.stale);
            if (healthy) streak = 0;
            else schedule();
            return { healthy, streak };
        };
        return { selesai, scheduled, streakOf: () => streak };
    };

    // A) Satu dari dua panel gagal → HARUS dijadwalkan ulang.
    const a = buatSimulator();
    const hasilA = a.selesai([{ error: null }, { error: { message: 'timeout' } }]);
    assert.equal(hasilA.healthy, false, 'sebagian gagal bukan sehat');
    assert.deepEqual(a.scheduled, [15000], 'percobaan ulang harus dijadwalkan 15 dtk');

    // B) Semua sehat → tidak ada jadwal, streak pulih.
    const b = buatSimulator();
    b.selesai([{ error: { message: 'x' } }, { error: null }]);
    b.selesai([{ error: null }, { error: null }]);
    assert.equal(b.streakOf(), 0, 'streak direset saat semua panel sehat');

    // C) Gagal terus → berhenti setelah tiga percobaan (tick 5 menit tetap jalan).
    const c = buatSimulator();
    for (let i = 0; i < 6; i++) c.selesai([{ error: { message: 'x' } }, { error: { message: 'y' } }]);
    assert.deepEqual(c.scheduled, PLAN, 'hanya tiga percobaan bertahap, lalu berhenti');
    assert.equal(c.streakOf(), 3, 'streak berhenti di batas rencana');

    // Kode sumber: pakai `some`-style (healthy === every(!error)), bukan `every(error)`.
    const home = read('js/home.js');
    assert.doesNotMatch(home, /if \(sections\.every\(\(source\) => source\.error \|\| source\.stale\)\) scheduleAutoRefresh\(\);/,
        'kondisi "sebagian gagal" tidak boleh memakai every(error)');
    assert.match(home, /const healthy = sections\.every\(\(source\) => !source\.error && !source\.stale\);/,
        'sehat = semua panel tanpa error/stale');
    assert.match(home, /if \(healthy\) autoRetryStreak = 0;\s*\n\s*else scheduleAutoRefresh\(\);/,
        'streak hanya direset saat sehat; selain itu dijadwalkan ulang');
});

test('round54: kegagalan total tidak lagi memicu percobaan ulang tanpa batas', () => {
    /*
     * Bug kedua dari akar yang sama: `autoRetryStreak = 0` dijalankan tak bersyarat tepat
     * sebelum `scheduleAutoRefresh()`, sehingga hitungan tiga percobaan (`AUTO_RETRY_PLAN_MS`)
     * tidak pernah bertambah. Kegagalan total (semua panel gagal) justru mengulang tiap 15 detik
     * selamanya — beban ke situs sumber, dan bertentangan dengan komentar rencananya sendiri.
     */
    const home = read('js/home.js');
    /*
     * Pola berbahaya: reset streak tepat sebelum penjadwalan tanpa syarat sehat.
     * Cari blok loadSubIndoSection: `autoRetryStreak = 0;` tidak boleh mendahului
     * `scheduleAutoRefresh()` pada jalur sukses.
     */
    const blok = home.slice(home.indexOf('async function loadSubIndoSection'), home.indexOf('async function loadSubIndoSection') + 3000);
    assert.doesNotMatch(blok, /subIndoLastOkAt = Date\.now\(\);\s*\n\s*autoRetryStreak = 0;/,
        'streak tidak boleh direset tanpa memeriksa kesehatan panel');
    assert.match(blok, /const healthy = sections\.every/, 'kesehatan panel diperiksa dulu');

    // Jalur Donghua memakai aturan yang sama.
    const donghua = home.slice(home.indexOf('async function loadDonghuaSites'), home.indexOf('async function loadDonghuaSites') + 4000);
    assert.doesNotMatch(donghua, /donghuaLastOkAt = Date\.now\(\);\s*\n\s*autoRetryStreak = 0;/,
        'jalur Donghua juga tidak boleh mereset streak tanpa syarat');
    assert.match(donghua, /const healthy = panels\.every/, 'jalur Donghua memakai syarat yang sama');
});
