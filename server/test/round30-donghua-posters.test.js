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
        latest: async () => items,
        search: async () => items,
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

test('round30: AniList dipakai paling akhir sebagai sumber poster', () => {
    const cfg = read('server/config.js');
    const sources = /posterSources:\s*list\([^)]*\[([^\]]+)\]/.exec(cfg)?.[1] || '';
    const order = sources.split(',').map((s) => s.trim().replace(/['"]/g, '')).filter(Boolean);
    assert.deepEqual(order, ['kitsu', 'bangumi', 'mangabaka', 'anilist'],
        'urutan poster: sumber spesifik dulu, AniList menutup sisanya');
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
    assert.equal(resolved, 1, 'pekerjaan latar TIDAK dibuang setelah anggaran habis');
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

test('round31: katalog yang sebagian posternya kosong TIDAK dibekukan CDN 60 detik', () => {
    /*
     * `s-maxage=60` untuk semua respons `partial` membuat CDN menyajikan respons PERTAMA
     * (paling banyak kosong) berulang-ulang — poster yang terlihat jadi berubah-ubah.
     * Yang boleh dipersingkat hanya respons yang belum punya gambar sama sekali.
     */
    const src = read('server/routes/anime.js');
    assert.match(src, /noImagesYet/, 'route harus membedakan "belum ada gambar" dari "sebagian kosong"');
    assert.match(src, /result\.partial && noImagesYet/, 'hanya respons tanpa gambar yang dipersingkat');
    assert.doesNotMatch(src, /: result\.partial \? Math\.min\(60/, 'tidak boleh mempersingkat SEMUA respons partial');
});
