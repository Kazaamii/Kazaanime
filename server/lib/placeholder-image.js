/**
 * Kazanime — placeholder-image.js
 *
 * Sumber situs kadang tidak punya poster untuk sebuah judul, lalu mengirim URL gambar
 * "kosong" milik tema mereka sendiri. Contoh nyata dari produksi (AnimeKu):
 *
 *   https://ww2.animeku.lol/wp-content/themes/animekulol/assets/kosong.png
 *
 * URL itu TRUTHY, jadi pemeriksaan `a.image` di `visibleCards()` menganggap kartu itu
 * punya poster. Akibatnya kartu tampil sebagai kotak kosong — persis yang ingin dihindari
 * oleh aturan *"jika tidak bisa diperbaiki maka remove saja"*. Lebih buruk lagi, jawaban
 * "ada poster" membuat pencarian poster ke TVmaze/AniList tidak pernah dijalankan, jadi
 * poster yang sebenarnya tersedia tidak pernah dicari.
 *
 * Modul ini menormalkan URL seperti itu menjadi `null` di sisi server, sehingga seluruh
 * jalur hilir (filter kartu, enrichment metadata, hitungan tab) otomatis benar.
 */

/**
 * Pola path/berkas yang menandakan gambar BUKAN poster.
 *
 * Sengaja sempit dan spesifik supaya poster sungguhan tidak ikut terbuang:
 *  - `kosong.png` / `no-image` / `noimage` / `no_image` — nama berkas tema,
 *  - `blank.gif` / `blank.png` — spacer 1×1 yang lazim,
 *  - `placeholder.<ext>` (BUKAN sekadar memuat kata "placeholder": poster asli bisa
 *    bernama `the-placeholder-hero.jpg`, dan pola yang terlalu lebar akan mengosongkan
 *    katalog — lihat tes round38),
 *  - `wp-content/themes/<tema>/assets/...` — gambar aset tema, bukan unggahan poster.
 *
 * Poster asli hampir selalu berada di `/wp-content/uploads/` (atau CDN lain), bukan
 * `/wp-content/themes/`.
 */
const NOT_A_POSTER = [
    /(?:^|[/_-])kosong\.(?:png|jpe?g|gif|webp|svg)$/i,
    /(?:^|[/_-])no[-_]?image(?:[-_.]|$)/i,
    /(?:^|[/_-])blank\.(?:png|gif|jpe?g|svg)$/i,
    /(?:^|[/_-])placeholder\.(?:png|jpe?g|gif|webp|svg)$/i,
    /\/wp-content\/themes\/[^/]+\/assets\//i,
];

/**
 * Apakah URL ini gambar "bukan poster" (placeholder tema)?
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isPlaceholderImage(value) {
    if (typeof value !== 'string' || !value) return false;
    let pathname = value;
    try {
        // Hanya path + query yang diperiksa: nama host tidak boleh menentukan (CDN mana pun
        // bisa menyajikan berkas bernama `kosong.png`, dan itu tetap bukan poster).
        const url = new URL(value);
        pathname = `${url.pathname}${url.search}`;
    } catch {
        // URL relatif/tidak sah: periksa apa adanya.
    }
    return NOT_A_POSTER.some((re) => re.test(pathname));
}

/**
 * URL poster yang layak, atau `null` bila itu placeholder.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
export function posterOrNull(value) {
    if (typeof value !== 'string' || !value) return null;
    return isPlaceholderImage(value) ? null : value;
}
