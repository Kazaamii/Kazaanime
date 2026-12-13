/**
 * Kazanime — round60-account-bookmark-key.test.js
 * Putaran 60 (23 Okt 2026).
 *
 * Yang dijaga tes ini — `sync()` di `server/lib/account-store.js` menggabungkan bookmark
 * milik klien ke data server. Kunci identitasnya dulu:
 *
 *     const id = item.ids?.anilist || item.ids?.mal || item.ids?.kitsu || item.id;
 *     if (id) return `id:${id}`;
 *
 * Dua akibat nyata, keduanya merusak data pengguna:
 *
 *  1. BENTURAN antar jenis ID. AniList, MAL, dan Kitsu punya ruang ID yang bertumpang
 *     tindih, jadi `{ids:{anilist:12345}}` dan `{ids:{mal:12345}}` sama-sama jadi
 *     `id:12345`. Dua anime BERBEDA dianggap satu, lalu yang lebih lama DIHAPUS dari
 *     server — pengguna kehilangan bookmark tanpa pesan apa pun.
 *  2. ANIME SAMA, kunci berbeda. `item.id` di klien sudah ber-namespace
 *     (`anilist:130003`), sedangkan `item.ids.anilist` masih mentah (`130003`). Bookmark
 *     lama tanpa `ids` menghasilkan `id:anilist:130003`, bookmark baru `id:130003`,
 *     sehingga anime yang sama tersimpan DUA KALI (judul ganda di halaman Bookmark).
 *
 * Putaran 56 sudah memperbaiki logika yang sama di KLIEN (`js/services/bookmark-merge.js`
 * memakai `isSameAnime`), tetapi salinan di server tertinggal. Sekarang keduanya memakai
 * aturan yang sama: bandingkan per jenis ID, jangan pernah mencampurnya.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createAccountStore } from '../lib/account-store.js';

/** Adapter memori: tidak menyentuh disk, cukup untuk menguji `sync()`. */
function memoryStore() {
    const rows = new Map();
    return createAccountStore({
        adapter: {
            provider: 'mem',
            persistent: false,
            get: async (name) => rows.get(name) || null,
            put: async (record) => { rows.set(record.username, record); },
            count: async () => rows.size,
        },
    });
}

let urut = 0;
/** Daftar akun baru, kembalikan token sesinya. */
async function daftar(store) {
    urut += 1;
    const res = await store.register({ username: `ujicoba${urut}`, password: 'rahasia123' });
    assert.equal(res.ok, true, `registrasi gagal: ${res.error || ''}`);
    return res.token;
}

/** Simpan bookmark lewat `sync()`, kembalikan daftar yang tersimpan di server. */
async function simpan(store, token, bookmarks) {
    const res = await store.sync(token, { bookmarks });
    assert.equal(res.ok, true, `sync gagal: ${res.error || ''}`);
    return res.user.bookmarks;
}

test('round60: sync tidak menggabungkan anime berbeda yang ID mentahnya kebetulan sama', async () => {
    const store = memoryStore();
    const token = await daftar(store);

    // AniList 12345 dan MAL 12345 adalah dua anime BERBEDA. Dulu keduanya jadi `id:12345`.
    const hasil = await simpan(store, token, [
        { id: 'anilist:12345', ids: { anilist: 12345 }, title: 'Naruto', addedAt: 1000 },
        { id: 'mal:12345', ids: { mal: 12345 }, title: 'One Piece', addedAt: 2000 },
    ]);

    assert.equal(hasil.length, 2, 'dua anime berbeda tidak boleh saling menimpa');
    assert.deepEqual(hasil.map((b) => b.title).sort(), ['Naruto', 'One Piece'],
        'bookmark yang lebih lama tidak boleh DIHAPUS dari server');
});

test('round60: anime yang sama tidak tersimpan dua kali (ids vs id ber-namespace)', async () => {
    const store = memoryStore();
    const token = await daftar(store);

    // Entri lama hanya punya `id`; entri baru punya `ids`. Keduanya anime yang SAMA.
    const hasil = await simpan(store, token, [
        { id: 'anilist:130003', ids: { anilist: 130003 }, title: 'Sousou no Frieren', addedAt: 1000 },
        { id: 'anilist:130003', title: 'Sousou no Frieren', addedAt: 2000 },
    ]);

    assert.equal(hasil.length, 1, 'anime yang sama tidak boleh muncul dua kali di Bookmark');
    assert.equal(hasil[0].title, 'Sousou no Frieren');
});

test('round60: anime sama dari AniList & MAL tetap satu entri', async () => {
    const store = memoryStore();
    const token = await daftar(store);

    const hasil = await simpan(store, token, [
        { id: 'anilist:130003', ids: { anilist: 130003, mal: 47917 }, title: 'Sousou no Frieren', addedAt: 1000 },
        { id: 'mal:47917', ids: { anilist: 130003, mal: 47917 }, title: 'Sousou no Frieren', addedAt: 2000 },
    ]);

    assert.equal(hasil.length, 1, 'satu anime dengan dua ID tetap satu entri');
    assert.equal(Number(hasil[0].addedAt), 2000, 'entri terbaru yang menang');
});

test('round60: bookmark tanpa ID metadata tetap dibedakan dan digabung dengan benar', async () => {
    const store = memoryStore();
    const token = await daftar(store);

    // Slug backend berbeda = anime berbeda.
    const beda = await simpan(store, token, [
        { id: 'animeku:naruto', title: 'Naruto', addedAt: 1 },
        { id: 'animeku:one-piece', title: 'One Piece', addedAt: 2 },
    ]);
    assert.equal(beda.length, 2, 'slug backend yang berbeda = dua anime');

    // Tanpa ID sama sekali: judul + episode jadi kunci. Judul sama, episode beda = dua entri.
    const store2 = memoryStore();
    const token2 = await daftar(store2);
    const perEpisode = await simpan(store2, token2, [
        { title: 'Naruto', episode: 1, addedAt: 1 },
        { title: 'Naruto', episode: 2, addedAt: 2 },
        { title: 'Naruto', episode: 1, addedAt: 3 },
    ]);
    assert.equal(perEpisode.length, 2, 'judul sama + episode sama digabung, episode beda dipisah');
    assert.equal(Number(perEpisode.find((b) => Number(b.episode) === 1).addedAt), 3, 'entri terbaru menang');
});
