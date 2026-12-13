/**
 * Kazanime — round61-bookmark-limit.test.js
 * Putaran 61 (23 Okt 2026).
 *
 * Yang dijaga tes ini — batas jumlah bookmark tidak konsisten:
 *
 *   `toggleBookmark()` (js/services/bookmark.js) mendorong entri TANPA batas, sementara
 *   `mergeBookmarks()` dan server sama-sama memotong di 300 (`slice(-max)`).
 *
 * Akibatnya pengguna bisa menyimpan 305 bookmark, lalu SINKRONISASI AKUN berikutnya
 * memangkas 5 yang PALING LAMA tanpa pesan apa pun — bookmark tampak "hilang sendiri".
 * Lebih buruk lagi: `mergeBookmarks()` melaporkan `changed: true` padahal tidak ada yang
 * ditambahkan, hanya dipangkas, sehingga pemangkasan itu ikut tersimpan permanen.
 *
 * Sekarang penambahan DITOLAK saat batas tercapai (`reason:'limit'`), sehingga UI bisa
 * memberi tahu pengguna dan tidak ada entri yang dibuang diam-diam.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

/* ------------------------------------------------------------------ */
/* Shim peramban minimal (pola yang sama dengan tes akun putaran 10)   */
/* ------------------------------------------------------------------ */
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

const auth = await import('../../js/services/auth.js');
const bookmarks = await import('../../js/services/bookmark.js');
const { mergeBookmarks, MAX_MERGED_BOOKMARKS } = await import('../../js/services/bookmark-merge.js');

const AVATAR = { id: 3, name: 'Zero Two' };

/** Akun baru + login, penyimpanan bersih. */
async function siapkanAkun(nama) {
    store.clear();
    auth.logout();
    const res = await auth.register({ username: nama, password: 'rahasia123', avatar: AVATAR });
    assert.equal(res?.ok, true, `registrasi gagal: ${res?.error || ''}`);
}

/** Anime tiruan dengan ID unik supaya tidak dianggap sama. */
const animeKe = (n) => ({ title: `Judul ${n}`, id: `title:judul-${n}`, ids: {} });

test('round61: batas bookmark sama dengan batas penggabungan, bukan tak terbatas', async () => {
    await siapkanAkun('ujibatas');
    for (let n = 1; n <= MAX_MERGED_BOOKMARKS; n += 1) {
        const res = bookmarks.toggleBookmark(animeKe(n));
        assert.equal(res.ok, true, `bookmark ke-${n} seharusnya diterima`);
    }
    assert.equal(bookmarks.bookmarkCount(), MAX_MERGED_BOOKMARKS, 'daftar tepat di batas');

    // Kelebihan ditolak dengan alasan yang bisa ditampilkan UI — bukan diterima lalu dipangkas.
    const lebih = bookmarks.toggleBookmark(animeKe(MAX_MERGED_BOOKMARKS + 1));
    assert.equal(lebih.ok, false, 'penambahan melewati batas harus ditolak');
    assert.equal(lebih.reason, 'limit');
    assert.equal(lebih.limit, MAX_MERGED_BOOKMARKS);
    assert.equal(bookmarks.bookmarkCount(), MAX_MERGED_BOOKMARKS, 'daftar tidak bertambah');
});

test('round61: penghapusan tetap bisa saat batas tercapai, lalu penambahan jalan lagi', async () => {
    await siapkanAkun('ujibatas2');
    for (let n = 1; n <= MAX_MERGED_BOOKMARKS; n += 1) bookmarks.toggleBookmark(animeKe(n));

    // Penuh ≠ terkunci: pengguna harus tetap bisa menghapus.
    const hapus = bookmarks.toggleBookmark(animeKe(1));
    assert.equal(hapus.ok, true, 'penghapusan tidak boleh ikut ditolak');
    assert.equal(hapus.bookmarked, false);
    assert.equal(bookmarks.bookmarkCount(), MAX_MERGED_BOOKMARKS - 1);

    // Setelah ada ruang, penambahan diterima kembali.
    const lagi = bookmarks.toggleBookmark(animeKe(MAX_MERGED_BOOKMARKS + 1));
    assert.equal(lagi.ok, true, 'penambahan harus jalan lagi setelah ada ruang');
    assert.equal(lagi.bookmarked, true);
    assert.equal(bookmarks.bookmarkCount(), MAX_MERGED_BOOKMARKS);
});

test('round61: sinkronisasi tidak lagi memangkas bookmark tanpa pesan', async () => {
    await siapkanAkun('ujibatas3');
    for (let n = 1; n <= MAX_MERGED_BOOKMARKS; n += 1) bookmarks.toggleBookmark(animeKe(n));

    // Penambahan ke-301 ditolak, jadi daftar tepat 300 saat digabung dengan server kosong.
    bookmarks.toggleBookmark(animeKe(MAX_MERGED_BOOKMARKS + 1));
    const lokal = bookmarks.getBookmarks().map((a) => ({ title: a.title, addedAt: 1 }));
    assert.equal(lokal.length, MAX_MERGED_BOOKMARKS);

    const hasil = mergeBookmarks(lokal, []);
    assert.equal(hasil.list.length, lokal.length, 'tidak ada entri yang dipangkas');
    assert.equal(hasil.changed, false, 'menggabung dengan daftar kosong bukan perubahan');
    assert.deepEqual(hasil.list.map((b) => b.title), lokal.map((b) => b.title), 'urutan & isi utuh');
});
