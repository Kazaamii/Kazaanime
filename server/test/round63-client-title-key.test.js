/**
 * Kazanime — round63-client-title-key.test.js
 * Putaran 63 (15 Des 2026).
 *
 * Yang dijaga tes ini — salinan klien dari `titleKey()` yang terlewat saat putaran 59.
 *
 * Putaran 59 memperbaiki `titleKey()` di server (`server/lib/text.js`) agar judul
 * non-Latin tidak lagi menghasilkan kunci kosong. Salinan kliennya di
 * `js/api/normalize.js` tidak ikut diubah dan tetap memakai `[^a-z0-9]`, sehingga di
 * frontend judul Mandarin/Kanji/Hangul/Kiril/Arab tetap menghasilkan kunci kosong.
 * Pemanggil klien yang memakai hasilnya sebagai kunci identitas jadi berperilaku salah:
 *
 *   1. `dedupeKeys()` mengembalikan [] untuk anime berjudul CJK tanpa ID →
 *      `mergeAnimeLists()` tidak bisa membuang duplikat lintas sumber (kunci kosong
 *      tidak pernah "sudah terlihat"), `getRecommendations()` tidak bisa mengeluarkan
 *      anime yang sedang dibuka, dan saran pencarian tidak ter-dedupe.
 *   2. `isSameAnime()` — fallback judul untuk data lama / entri tanpa ID yang bisa
 *      dibandingkan selalu `false` untuk judul CJK, jadi bookmark/riwayat yang sama
 *      tidak dikenali sebagai anime yang sama.
 *   3. `titleQueryVariants()` membuang varian judul CJK (`!key` pada kunci kosong).
 *
 * Perbaikannya: `titleKey()` klien meniru rumus server (NFKD + buang diakritik +
 * huruf/angka aksara apa pun). Konsekuensinya, `uniqueTitles()` di `js/api/streams.js`
 * yang selama ini mengandalkan "kunci kosong = buang" untuk menyaring judul CJK dari
 * kata kunci pencarian harus menyaring huruf Latin secara EKSPLISIT — sama seperti
 * `server/providers/match.js` sejak putaran 59 — supaya judul CJK tidak memakan slot
 * kueri (`MAX_SEARCH_TITLES`) milik judul Latin yang bisa ditemukan mesin pencari situs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

// js/api/http.js memasang listener `online` saat modul dimuat → stub minimal.
globalThis.window = {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
};
// Cache http & padanan situs memakai sessionStorage; Map kecil sudah cukup.
const storage = new Map();
globalThis.sessionStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
    get length() { return storage.size; },
    key: (index) => [...storage.keys()][index] ?? null,
};

const { titleKey, isSameAnime, titleQueryVariants } = await import('../../js/api/normalize.js');
const { dedupeKeys, mergeAnimeLists } = await import('../../js/api/index.js');
const { findBackendMatches } = await import('../../js/api/streams.js');

const CJK = ['吞噬星空', '斗罗大陆', '鬼滅の刃', '나 혼자만 레벨업'];

/* ------------------------------------------------------------------ */
/* 1 · titleKey klien: bedakan judul non-Latin, perilaku Latin utuh    */
/* ------------------------------------------------------------------ */
test('round63: titleKey klien membedakan judul non-Latin, bukan mengosongkannya', () => {
    for (const judul of CJK) {
        assert.ok(titleKey(judul).length > 0, `judul ${judul} tidak boleh jadi kunci kosong`);
    }
    assert.equal(new Set(CJK.map(titleKey)).size, CJK.length, 'tiap judul CJK harus punya kunci sendiri');
    assert.notEqual(titleKey('Ван Пис'), titleKey('ليث'), 'Kiril vs Arab harus beda kunci');

    // Perilaku Latin: sama dengan server sejak putaran 59.
    assert.equal(titleKey('Pokémon'), 'pokemon', 'diakritik dibuang (bukan ikut hilang huruf dasarnya)');
    assert.equal(titleKey('ONE PIECE'), 'onepiece', 'spasi & besar-kecil diabaikan');
    assert.equal(titleKey('Shingeki no Kyojin'), titleKey('Shingeki-no-Kyojin'), 'tanda baca bukan pembeda');
    assert.equal(titleKey('ＢＬＥＡＣＨ'), 'bleach', 'huruf fullwidth dinormalkan');
    assert.equal(titleKey(''), '', 'teks kosong tetap kosong (pemanggil memakainya sebagai penanda)');
    assert.equal(titleKey('!!!'), '', 'tanpa huruf/angka tetap kosong');
});

/* ------------------------------------------------------------------ */
/* 2 · dedupeKeys & mergeAnimeLists: duplikat CJK tanpa ID terdeteksi  */
/* ------------------------------------------------------------------ */
test('round63: dedupeKeys memberi kunci judul untuk anime CJK tanpa ID', () => {
    const keys = dedupeKeys({ title: '吞噬星空', titleAlt: 'Swallowed Star', ids: { anilist: 123 } });
    assert.ok(keys.includes('t:吞噬星空'), 'judul CJK harus punya kunci t: sendiri');
    assert.ok(keys.includes('t:swallowedstar'), 'judul Latin tetap punya kunci seperti sebelumnya');
    assert.ok(keys.includes('al:123'), 'kunci ID tidak berubah');

    const tanpaId = dedupeKeys({ title: '鬼滅の刃', titleAlt: '', ids: {} });
    assert.deepEqual(tanpaId, ['t:鬼滅の刃'], 'tanpa ID, kunci judul CJK adalah satu-satunya identitas');
});

test('round63: mergeAnimeLists membuang duplikat CJK lintas sumber dan mempertahankan yang berbeda', () => {
    const a = { title: '吞噬星空', titleAlt: '', ids: {} };
    const b = { title: '斗罗大陆', titleAlt: '', ids: {} };
    const aSalinan = { title: '吞噬星空', titleAlt: '', ids: {} };
    const out = mergeAnimeLists({ anilist: [a, b], kitsu: [aSalinan] });

    assert.equal(out.length, 2, 'salinan anime yang sama dari sumber lain harus dibuang');
    assert.deepEqual(out.map((x) => x.title), ['吞噬星空', '斗罗大陆'],
        'kedua anime CJK yang berbeda harus tetap tampil');
});

/* ------------------------------------------------------------------ */
/* 3 · isSameAnime: fallback judul bekerja untuk judul CJK             */
/* ------------------------------------------------------------------ */
test('round63: isSameAnime mengenali judul CJK yang sama bila tidak ada ID pembanding', () => {
    const stored = { title: '鬼滅の刃', ids: {} };
    assert.equal(isSameAnime(stored, { title: '鬼滅の刃', titleAlt: 'Demon Slayer', ids: {} }), true,
        'judul CJK identik harus dianggap anime yang sama');
    assert.equal(isSameAnime(stored, { title: 'Demon Slayer', titleAlt: '鬼滅の刃', ids: {} }), true,
        'judul CJK di titleAlt juga harus cocok');
    assert.equal(isSameAnime(stored, { title: '斗罗大陆', titleAlt: '', ids: {} }), false,
        'judul CJK berbeda bukan anime yang sama');

    // Regresi: bila ID sejenis sama-sama ada, ID tetap penentunya (judul tidak menimpa).
    assert.equal(isSameAnime(
        { title: '鬼滅の刃', ids: { anilist: 1 } },
        { title: '鬼滅の刃', ids: { anilist: 2 } },
    ), false, 'ID AniList berbeda tetap berarti berbeda walau judul sama');

    // Regresi: perilaku Latin lama tetap jalan.
    assert.equal(isSameAnime({ title: 'One Piece', ids: {} }, { title: 'ONE-PIECE', titleAlt: '', ids: {} }), true);
});

/* ------------------------------------------------------------------ */
/* 4 · titleQueryVariants: varian CJK tidak lagi dibuang                */
/* ------------------------------------------------------------------ */
test('round63: titleQueryVariants mempertahankan varian judul CJK', () => {
    assert.deepEqual(titleQueryVariants('吞噬星空'), ['吞噬星空'],
        'judul CJK harus tetap menjadi kata kunci, bukan hilang karena kuncinya kosong');
});

/* ------------------------------------------------------------------ */
/* 5 · streams: judul CJK tidak memakan slot kueri pencarian situs     */
/* ------------------------------------------------------------------ */
test('round63: pencarian padanan situs tetap memakai judul Latin, bukan judul CJK', async () => {
    const json = (payload) => ({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        text: async () => JSON.stringify(payload),
    });
    const calls = [];
    globalThis.fetch = async (raw) => {
        const url = new URL(String(raw), 'https://kazanime.test');
        calls.push(url);
        const q = url.searchParams.get('q') || '';
        const rows = q === 'Perfect World'
            ? [{ title: 'Perfect World', titleAlt: '', slug: 'animeku~perfect-world', source: 'animeku', country: 'CN' }]
            : [];
        return json({ ok: true, source: 'stub', fallback: false, data: rows });
    };

    // Judul CJK ditaruh PERTAMA: tanpa saringan Latin eksplisit ia akan ikut dalam
    // MAX_SEARCH_TITLES (4) kueri utama dan mendorong 'Perfect World' keluar.
    const matches = await findBackendMatches(
        { title: '吞噬星空', titleAlt: '' },
        { titles: ['吞噬星空', 'Swallowed Star', 'Xing Chen Bian', 'Renegade Immortal', 'Perfect World'] },
    );

    const queries = calls.map((u) => u.searchParams.get('q') || '');
    assert.ok(!queries.includes('吞噬星空'), 'judul CJK tidak boleh dikirim sebagai kata kunci pencarian situs');
    assert.ok(queries.includes('Perfect World'), 'judul Latin terakhir harus tetap ikut dalam kueri utama');
    assert.equal(matches[0]?.slug, 'animeku~perfect-world', 'padanan Perfect World harus ditemukan');
});
