/**
 * Kazanime — ui/site-panel-state.js (putaran 57)
 * Aturan panel "Langsung dari AnimeKu & Oploverz" di halaman hasil pencarian,
 * **tanpa DOM**, supaya bisa diuji lewat `node --test`.
 *
 * `js/search.js` hanya merender hasilnya; keputusan tampil/sembunyi dan pesannya ada di sini.
 *
 * Bug yang diperbaiki (putaran 57): panel diukur dari `.length` MENTAH, sedangkan grid dirender
 * dengan `variant: 'source'` yang membuang kartu tanpa poster (`visibleCards`, putaran 32).
 * Bila situs mengembalikan judul tetapi semuanya tanpa poster — keadaan yang memang terjadi
 * (`Dbs`, `Gu An`) — panel tetap TAMPIL berisi judul bagian, catatan, dan grid kosong **tanpa
 * satu pun penjelasan**. Pengguna tidak bisa membedakan "pencarian gagal", "sedang berjalan",
 * dan "memang tidak ada hasil".
 *
 * Putaran 44 sudah menambahkan pesan untuk keadaan ini di grid UTAMA, dan putaran 45/48
 * membedakan "situs kosong" dari "judulnya ada tetapi belum ada poster" di beranda. Tempat ini
 * terlewat. Sekarang ukurannya sama dengan yang benar-benar dirender.
 */

/** Pesan saat judul ada di situs tetapi tidak satu pun punya poster. */
export const POSTERLESS_NOTE = 'Judulnya ada di AnimeKu & Oploverz, tetapi belum ada satu pun yang punya poster, jadi tidak ditampilkan. Coba kata kunci lain atau lihat tab AniList/Kitsu.';

/** Pesan saat permintaan ke situs gagal (sebabnya dari `friendlyError`). */
export function siteProblemNote(reason) {
    return `Pencarian langsung di AnimeKu & Oploverz belum bisa dimuat (${reason}).`;
}

/**
 * Keputusan tampilan panel hasil situs.
 *
 * @param {{
 *   items?: any[],                     hasil mentah dari situs
 *   problem?: string|null,             pesan galat (sudah ramah) atau null
 *   show?: (list: any[]) => any[],     penyaring kartu tampil; bawaan: buang yang tanpa poster
 * }} opts
 * @returns {{hidden: boolean, items: any[], note: string, posterless: boolean}}
 *   `items` = kartu yang boleh dirender (sudah disaring), `note` = catatan untuk `<p>`
 */
export function sitePanelState({ items = [], problem = null, show = (list) => list.filter((a) => a && a.image) } = {}) {
    const raw = Array.isArray(items) ? items : [];
    /*
     * `show` menerima daftar mentah dan mengembalikan kartu yang akan dirender. Di produksi
     * pemanggil memberi `(list) => visibleCards(list, 'source')`, sehingga aturan penyaringan
     * tetap SATU tempat dengan yang dipakai `renderCards()`.
     */
    const visible = typeof show === 'function' ? show(raw) : [];
    const aman = Array.isArray(visible) ? visible : [];
    const posterless = raw.length > 0 && aman.length === 0 && !problem;
    const hidden = aman.length === 0 && !problem;
    let note = '';
    if (problem) note = siteProblemNote(problem);
    else if (posterless) note = POSTERLESS_NOTE;
    return { hidden, items: aman, note, posterless };
}
