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
 *  4. **Gambar asli dibuang lebih dulu.** `withSafeImages` men-null-kan SEMUA gambar AnimeXin
 *     sebelum mencari pengganti, padahal `browse()`/`search()` selalu memakai gambar asli —
 *     kebijakan `blocked` tidak pernah konsisten. `null` selalu lebih buruk: kalau host menolak
 *     hotlink, `data-fallback` menampilkan placeholder; kalau mengizinkan, posternya tampil.
 *     Sekarang gambar asli dipertahankan dan hanya DITIMPA bila poster pengganti ditemukan.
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
    // Putaran 30: URL asli TIDAK dikosongkan lagi (null = kartu kosong). Bila host menolak
    // hotlink, frontend menampilkan placeholder lewat data-fallback.
    const agg = read('server/sources/index.js');
    assert.doesNotMatch(agg, /for \(const it of targets\) it\.image = null;/, 'gambar asli tidak boleh dibuang');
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
    // Putaran 30: gambar yang belum siap = URL ASLI (bukan null), jadi kartu tidak kosong.
    assert.match(res.data[0].image, /^https:\/\/animexin\.test\//, 'respons pertama tetap cepat: poster belum siap → URL asli');

    // Beri waktu pekerjaan latar menyelesaikan cache-nya.
    await new Promise((r) => setTimeout(r, 250));
    assert.equal(resolved, 1, 'pekerjaan latar TIDAK dibuang setelah anggaran habis');
});

test('round30: judul tanpa poster pengganti memakai URL asli, bukan gambar acak', async () => {
    /*
     * Inti keluhan "hanya sebagian yang muncul" adalah kartu yang BENAR-BENAR kosong. `null`
     * selalu lebih buruk daripada URL asli: bila host menolak hotlink, frontend menampilkan
     * placeholder lewat data-fallback; bila host mengizinkan, poster tampil. Yang tidak boleh
     * adalah memakai gambar judul LAIN.
     */
    const items = [animeItem('Tidak Ada Dimana Pun', 'x')];
    const A = stubSource('animexin', items);
    const metadata = { cachedImage: () => null, lookupImage: async () => null };
    const registry = createRegistry({ adapters: [A], metadata, cache: new TtlCache(), ttl: TTL, enrichImages: true, enrichBudgetMs: 500 });
    const res = await registry.latest();
    assert.equal(res.data[0].image, 'https://animexin.test/raw/x.jpg', 'URL asli dipertahankan');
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
