/**
 * Kazanime — services/bookmark-merge.js (putaran 56)
 * Penggabungan bookmark lokal + server pada sinkronisasi akun, **tanpa DOM**, supaya bisa
 * diuji lewat `node --test`.
 *
 * Aturan pencocokan WAJIB sama dengan sisa aplikasi: `isSameAnime()` di
 * `js/api/normalize.js` (ID sejenis — AniList/MAL/Kitsu — yang sama-sama ada adalah penentu;
 * judul hanya cadangan). Sebelum putaran 56, `account-sync.js` punya aturan sendiri (`keyOf`)
 * yang mengambil SATU id saja (`anilist || mal || kitsu`). Dua akibatnya:
 *
 *  1. Satu anime bisa tersimpan DUA KALI. Contoh nyata: `Bocchi the Rock!` dari AniList
 *     (`anilist:130003`) dan dari MAL (`mal:47917`) menghasilkan kunci `id:130003` vs
 *     `id:47917` — berbeda, jadi keduanya masuk daftar. Halaman Bookmark lalu menampilkan
 *     judul yang sama dua kali, dan menghapus satu tidak menghapus yang lain (tombol hapus
 *     memakai `isSameAnime`, yang menganggap keduanya satu anime).
 *
 *  2. Perubahan jarang sampai ke perangkat. `pull()` hanya menulis `record.bookmarks` bila
 *     JUMLAH entri berubah (`next.length !== record.bookmarks.length`). Bookmark yang sama
 *     tetapi lebih baru dari server (judul/poster diperbaiki, `addedAt` baru) dianggap
 *     "tidak ada perubahan", sementara `push()` sesudahnya mengirim data lokal yang lama.
 *
 * Modul ini mengembalikan daftar gabungan + `changed` yang dihitung dari ISI, bukan panjang.
 */
import { isSameAnime } from '../api/normalize.js';

/** Batas jumlah bookmark yang disimpan (sama seperti perilaku lama di account-sync). */
export const MAX_MERGED_BOOKMARKS = 300;

/**
 * Apakah dua item bookmark benar-benar berbeda isinya?
 *
 * Penting untuk `changed`: menggabungkan daftar dengan dirinya sendiri (atau salinan yang
 * isinya sama) TIDAK boleh dianggap perubahan — kalau tidak, `pull()` menulis ulang record
 * yang sama setiap halaman dibuka dan `updated` selalu bertambah.
 *
 * Perbandingan memakai kunci yang diurutkan supaya urutan field tidak memengaruhi hasil.
 * Nilai di dalamnya kecil (string/angka/null/objek `ids`), jadi serialisasi sudah memadai.
 */
function differentContent(a, b) {
    if (a === b) return false;
    const sorted = (value) => {
        if (value === null || typeof value !== 'object') return value;
        if (Array.isArray(value)) return value.map(sorted);
        return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])]));
    };
    try {
        return JSON.stringify(sorted(a)) !== JSON.stringify(sorted(b));
    } catch {
        // objek dengan referensi melingkar / nilai aneh: anggap berbeda (aman, hanya menulis ekstra).
        return true;
    }
}

/**
 * Gabungkan dua daftar bookmark: lokal dulu (urutan dipertahankan), lalu yang belum ada.
 * Bila dua entri adalah anime yang sama, yang `addedAt`-nya lebih baru menang.
 *
 * @param {any[]} local bookmark lokal (sudah tersimpan)
 * @param {any[]} remote bookmark dari server
 * @param {{max?: number, same?: (a: any, b: any) => boolean}} [opts]
 *   `same` dapat diganti untuk pengujian; bawaannya `isSameAnime`.
 * @returns {{list: any[], changed: boolean, added: number, replaced: number}}
 */
export function mergeBookmarks(local, remote, { max = MAX_MERGED_BOOKMARKS, same = isSameAnime } = {}) {
    const before = Array.isArray(local) ? local.filter((item) => item && typeof item === 'object') : [];
    const incoming = Array.isArray(remote) ? remote.filter((item) => item && typeof item === 'object') : [];

    /** @type {any[]} */
    const list = [];
    let replaced = 0;
    let added = 0;

    for (const item of [...before, ...incoming]) {
        const index = list.findIndex((existing) => same(existing, item));
        if (index === -1) {
            list.push(item);
            added += 1;
            continue;
        }
        const prev = list[index];
        // Yang lebih baru menang; kalau sama-sama tanpa stempel, entri server (datang belakangan) dipakai.
        if (Number(item.addedAt || 0) >= Number(prev.addedAt || 0)) {
            const berubah = differentContent(prev, item);
            list[index] = item;
            if (berubah) replaced += 1;
        }
    }

    // `added` menghitung entri pertama juga; yang benar-benar BARU adalah selisihnya.
    const fresh = Math.max(0, added - before.length);
    const next = list.slice(-max);
    const changed = next.length !== before.length || replaced > 0 || fresh > 0;
    return { list: next, changed, added: fresh, replaced };
}
