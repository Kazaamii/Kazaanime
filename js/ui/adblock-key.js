/**
 * Kazanime — ui/adblock-key.js (putaran 55)
 * Kunci penyimpanan pilihan "matikan blokir iklan" per server, **tanpa DOM**, supaya bisa
 * diuji lewat `node --test`.
 *
 * Kenapa modul terpisah: server hasil scraping situs (`backend:animeku`, `backend:oploverz`,
 * …) tidak punya field `id`; hanya server statis dari `config.js` yang punya. Versi lama
 * memakai `server.id` langsung sebagai kunci, sehingga SEMUA server backend memakai kunci
 * yang sama (`undefined`). Akibatnya: pengguna menekan "Matikan blokir" di satu server
 * Oploverz, lalu lapisan anti-iklan mati juga di AnimeKu/AnimeIndo/situs lain — tanpa
 * pernah diminta, dan tanpa cara mengetahuinya dari UI.
 *
 * Kunci baru dibentuk dari identitas yang selalu ada (sumber + URL + nama). URL sudah unik
 * per server karena `js/api/streams.js` menyaring duplikat lewat `seenUrl`, jadi kombinasi
 * ini menunjuk satu server tertentu dan tetap sama antar-halaman.
 */

/**
 * Kunci penyimpanan untuk satu server.
 * @param {{id?: string, source?: string, url?: string, name?: string}|null} server
 * @returns {string} kunci, atau '' bila server tidak bisa dikenali (jangan simpan)
 */
export function adBlockKeyOf(server) {
    if (!server) return '';
    const id = String(server.id || '').trim();
    if (id) return `id:${id}`;
    const parts = [server.source, server.url, server.name]
        .map((value) => String(value || '').trim())
        .filter(Boolean);
    return parts.length ? `srv:${parts.join('|')}` : '';
}

/**
 * Kunci warisan dari versi lama (server backend tanpa `id` menulis ke kunci `undefined`).
 * Entri ini tidak boleh diwarisi siapa pun dan dibuang saat menyimpan.
 * @type {readonly string[]}
 */
export const LEGACY_ADBLOCK_KEYS = Object.freeze(['undefined', '']);

/**
 * Apakah blokir iklan aktif untuk satu server?
 * @param {{id?: string, source?: string, url?: string, name?: string}|null} server
 * @param {Record<string, true>} saved pilihan tersimpan (kunci → true = dimatikan)
 * @param {boolean} defaultOn nilai bawaan saat server belum pernah dipilih
 * @returns {boolean} true = blokir/lapisan anti-iklan aktif
 */
export function isAdBlockEnabled(server, saved, defaultOn) {
    const key = adBlockKeyOf(server);
    if (key && saved && Object.prototype.hasOwnProperty.call(saved, key)) return saved[key] !== true;
    return defaultOn !== false;
}

/**
 * Hitung peta baru setelah satu server dipilih, membuang kunci warisan.
 * @param {Record<string, true>} saved pilihan lama
 * @param {string} key kunci `adBlockKeyOf(server)`
 * @param {boolean} off true = matikan blokir untuk server ini
 * @param {number} limit batas jumlah entri
 * @returns {Record<string, true>} peta baru (tidak memutasi `saved`)
 */
export function withAdBlockChoice(saved, key, off, limit = 40) {
    const all = { ...(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) };
    for (const legacy of LEGACY_ADBLOCK_KEYS) delete all[legacy];
    if (!key) return all;
    if (off) all[key] = true;
    else delete all[key];
    const keys = Object.keys(all);
    const max = Number(limit) > 0 ? Number(limit) : 40;
    if (keys.length > max) {
        for (const stale of keys.slice(0, keys.length - max)) delete all[stale];
    }
    return all;
}
