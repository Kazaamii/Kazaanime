/**
 * Kazanime — round62-reaction-key.test.js
 * Putaran 62 (23 Okt 2026).
 *
 * Yang dijaga tes ini — tombol "Suka" tidak pernah berfungsi untuk sebagian anime.
 *
 * `episodeKey()` (klien, js/services/reactions.js) menyusun key dari slug ATAU judul, dan
 * `normalizeKey()` (server, server/lib/reaction-store.js) memvalidasinya. Keduanya memakai
 * penyaring yang hanya mengenal `[a-z0-9~._:-]`, sehingga:
 *
 *  1. Judul non-Latin (Mandarin/Kanji/Hangul/Kiril) menghasilkan base KOSONG. `refreshLikes()`
 *     di watch.js langsung berhenti pada `if (!key) return` — tombol Like tidak pernah tampil
 *     berfungsi, tanpa pesan apa pun.
 *  2. Klien hanya membuang `-`/`.` di awal, sedangkan server menolak SEMUA awalan selain
 *     `[a-z0-9]`. Judul seperti `_One Piece` atau `~Naruto` menghasilkan key yang ditolak.
 *
 * Selain itu `readKeys()` menolak SELURUH permintaan bila satu key tidak valid — bukan hanya
 * melewati key itu — sehingga satu key buruk mematikan hitungan untuk episode lain juga.
 *
 * Perbaikannya: huruf dari aksara apa pun diterima di KEDUA sisi (pola yang sama dengan
 * `titleKey()` putaran 59), awal/akhir key dipangkas sampai alfanumerik, dan key yang tidak
 * valid kini DILEWATI, bukan menggagalkan seluruh permintaan.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

/* Shim peramban minimal untuk modul klien. */
const store = new Map();
const localStorageShim = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)); },
    removeItem: (key) => { store.delete(key); },
    clear: () => store.clear(),
    get length() { return store.size; },
    key: (index) => [...store.keys()][index] ?? null,
};
globalThis.window = {
    localStorage: localStorageShim,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
};
globalThis.localStorage = localStorageShim;

const { episodeKey } = await import('../../js/services/reactions.js');
const { normalizeKey } = await import('../lib/reaction-store.js');
const { readKeys } = await import('../routes/reactions.js');

test('round62: judul non-Latin menghasilkan key yang bisa dipakai', () => {
    // Dulu keempatnya menghasilkan base kosong -> key '' -> Like tidak pernah jalan.
    for (const judul of ['吞噬星空', '鬼滅の刃', '나 혼자만 레벨업', 'Ван Пис']) {
        const key = episodeKey({ title: judul, ep: 3 });
        assert.notEqual(key, '', `judul ${judul} tidak boleh menghasilkan key kosong`);
        assert.equal(normalizeKey(key), key, `key dari ${judul} harus diterima server`);
        assert.ok(key.endsWith('~ep3'), 'akhiran episode tetap ada');
    }
    // Dua judul CJK berbeda tidak boleh bertabrakan.
    assert.notEqual(episodeKey({ title: '吞噬星空', ep: 1 }), episodeKey({ title: '斗罗大陆', ep: 1 }));
});

test('round62: key tidak pernah diawali karakter yang ditolak server', () => {
    // Dulu `_One Piece` -> `_one-piece~ep1` (ditolak), `~Naruto` -> `~naruto~ep1` (ditolak).
    const judul = ['_One Piece', '~Naruto', ':Kimetsu no Yaiba', '...Haikyuu!!'];
    for (const t of judul) {
        const key = episodeKey({ title: t, ep: 1 });
        assert.equal(normalizeKey(key), key, `key ${JSON.stringify(key)} dari ${JSON.stringify(t)} harus valid`);
    }
    assert.equal(episodeKey({ title: '_One Piece', ep: 1 }), 'one-piece~ep1');
});

test('round62: key lama (slug backend) tidak berubah', () => {
    // Bentuk yang sudah dipakai sejak putaran 14 tetap sama — hitungan lama tidak hilang.
    assert.equal(episodeKey({ slug: 'animeku~naruto', ep: 1 }), 'animeku~naruto~ep1');
    assert.equal(episodeKey({ slug: 'backend:oploverz~one-piece', ep: 12 }), 'oploverz~one-piece~ep12');
    assert.equal(episodeKey({ slug: 'animeku~naruto' }), 'animeku~naruto', 'tanpa episode: tanpa akhiran');
    assert.equal(episodeKey({}), '', 'tanpa slug/judul: tetap kosong');
    // Huruf besar/kecil & spasi berlebih dinormalkan seperti sebelumnya.
    assert.equal(episodeKey({ slug: 'ANIMEKU~Naruto Shippuden', ep: 5 }), 'animeku~naruto-shippuden~ep5');
});

test('round62: satu key buruk tidak menggagalkan seluruh permintaan hitungan', () => {
    // Dulu: readKeys() melempar badRequest untuk key pertama yang tidak valid, sehingga
    // episode lain yang key-nya SAH ikut kehilangan hitungannya.
    const keys = readKeys('naruto~ep1,_jelek,bleach~ep2');
    assert.deepEqual(keys, ['naruto~ep1', 'bleach~ep2'], 'key sah tetap dipakai, yang buruk dilewati');

    // Semua buruk -> permintaan tetap ditolak (tidak ada yang bisa dihitung).
    assert.throws(() => readKeys('_jelek,~nope'), /Tidak ada key yang valid/, 'tanpa key sah, permintaan ditolak');

    // Duplikat setelah normalisasi tetap dibuang.
    assert.deepEqual(readKeys('Naruto~ep1,naruto~ep1'), ['naruto~ep1']);
    // Key non-Latin kini diterima.
    assert.deepEqual(readKeys('吞噬星空~ep3'), ['吞噬星空~ep3']);
});
