/**
 * Kazanime — ui/card.js
 * Render kartu anime. Fungsi MURNI: menerima objek Anime (format normalisasi)
 * dan mengembalikan HTML ber-escape. Tidak ada fetch, tidak ada localStorage.
 *
 * Perubahan dari file asli:
 *  - Klik kartu = navigasi ke watch.html?... (link <a> asli: bisa klik-tengah,
 *    buka tab baru, bisa di-share), BUKAN membuka modal player.
 *  - Tidak ada onclick/onerror inline; bookmark ditangani lewat event delegation
 *    oleh pemanggil (lihat bindCardActions).
 *  - Registry key → Anime menggantikan global `animeDataStore` yang dikunci judul.
 */
import { html, raw, delegate, placeholderImage, escapeHtml } from './dom.js';
import { watchUrl } from '../routes.js';
import { episodeLabel, scoreLabel, statusBadge } from '../api/normalize.js';
import { icon, hasIcon } from './icons.js';

const ICON_PLAY = raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>');
const ICON_BOOKMARK = raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>');

/** Badge sumber: titik warna dari CSS (.src-*), tanpa emoji. */
const SOURCE_BADGES = {
    anilist: { cls: 'src-anilist', label: 'AniList' },
    kitsu: { cls: 'src-kitsu', label: 'Kitsu' },
    'backend:animexin': { cls: 'src-backend', label: 'AnimeXin' },
    'backend:animeku': { cls: 'src-backend', label: 'AnimeKu' },
    'backend:oploverz': { cls: 'src-backend', label: 'Oploverz' },
    'backend:animeindo': { cls: 'src-backend', label: 'AnimeIndo' },
    'backend:samehadaku': { cls: 'src-backend', label: 'Samehadaku' },
    'backend:animeonsen': { cls: 'src-backend', label: 'AnimeOnsen' },
    'backend:anoboy': { cls: 'src-backend', label: 'Anoboy' },
    'backend:sakunime': { cls: 'src-backend', label: 'Sakunime' },
    'backend:otakudesu': { cls: 'src-backend', label: 'Otakudesu' },
    'backend:hianime': { cls: 'src-backend', label: 'HiAnime' },
    // Sumber dari APK Miku Moe 3.6; hanya muncul bila ANX_MODE=capture|live (default off).
    'backend:animexnonton': { cls: 'src-backend', label: 'Anime X Nonton' },
};
const ratingHtml = (anime) => html`${icon('star', { cls: 'ic--rating' })}${scoreLabel(anime)}`;

/** key → Anime, supaya handler klik bisa mengambil data lengkap kartu. */
const registry = new Map();

export function getCardAnime(key) {
    return registry.get(key) || null;
}

export function rememberAnime(anime) {
    registry.set(anime.id, anime);
    return anime;
}

/**
 * Label badge kartu untuk data situs, PER SUMBER. Hanya situs yang memang berbahasa
 * Indonesia yang boleh menyebut "Sub Indo".
 *
 * `backend:hianime` sengaja TIDAK berlabel "Sub Indo": katalog HiAnime berbahasa Inggris
 * (lihat hint "Donghua di HiAnime" di js/katalog.js). Sumber yang tidak dikenal juga tidak
 * diberi label — lebih baik tanpa badge daripada klaim bahasa yang salah.
 */
const SOURCE_QUALITY = Object.freeze({
    'backend:animeku': 'Sub Indo',
    'backend:oploverz': 'Sub Indo',
    'backend:animexin': 'Sub Indo',
    'backend:otakudesu': 'Sub Indo',
    'backend:samehadaku': 'Sub Indo',
    'backend:animeindo': 'Sub Indo',
    'backend:sakunime': 'Sub Indo',
});

/**
 * Label bahasa untuk satu sumber. Kosong = jangan menampilkan badge (tidak diklaim).
 * @param {string|undefined} source
 * @returns {string}
 */
export function sourceQualityLabel(source) {
    return SOURCE_QUALITY[String(source || '')] || '';
}

/**
 * @param {import('../api/normalize.js').Anime} anime
 * @param {{variant?: 'default'|'search'|'bookmark'|'source'|'catalog', bookmarked?: boolean, episodeText?: string, episode?: number}} [opts]
 *   episode: episode tujuan link (default 1; "Baru Rilis" memakai episode terbarunya)
 */
export function cardHTML(anime, { variant = 'default', bookmarked = false, episodeText, episode = 1 } = {}) {
    rememberAnime(anime);
    const href = watchUrl(anime, episode);
    const img = anime.image || placeholderImage(anime.title, anime.color);

    let badge = statusBadge(anime);
    let badgeClass = '';
    /*
     * Putaran 52 — jangan mengarang kualitas.
     *
     * Dulu `anime.quality || '1080p'`, sehingga SETIAP kartu menulis "1080p" walau tidak ada
     * data kualitas untuk judul itu. `quality` hanya diisi oleh data contoh (js/data/fallback.js);
     * AniList & Kitsu tidak pernah mengirimnya (`normalize.js` → `p.quality || null`), jadi
     * badge itu klaim yang tidak pernah diverifikasi — di beranda, pencarian, dan bookmark.
     *
     * Sekarang badge hanya dirender bila ada datanya, atau bila variannya memang punya label
     * sendiri (`source` → "Sub Indo", `catalog` → "Ep N", `search` → format).
     */
    let quality = anime.quality || '';
    let metaLeft = episodeText || episodeLabel(anime);
    let metaRight = ratingHtml(anime);

    if (variant === 'source' || variant === 'search' || variant === 'catalog') {
        const src = SOURCE_BADGES[anime.source];
        badge = src ? src.label : statusBadge(anime);
        badgeClass = src ? src.cls : '';
    }
    /*
     * Putaran 53 — badge kualitas per SUMBER, jangan menyamakan semuanya "Sub Indo".
     *
     * Dulu setiap kartu `variant: 'source'` menulis "Sub Indo", termasuk kartu dari HiAnime —
     * padahal aplikasi ini sendiri menyatakan "Subtitle HiAnime berbahasa Inggris"
     * (`js/katalog.js`, bagian "Donghua di HiAnime"). Klaim bahasa yang salah lebih buruk
     * daripada tidak ada klaim: pengguna memilih judul itu justru karena badge-nya.
     *
     * Aturan bukti per episode (`server/lib/subtitle-evidence.js`) sudah melarang klaim bahasa
     * dari nama situs untuk feed Sub Indo; badge kartu kini mengikuti aturan yang sama.
     */
    if (variant === 'source') quality = sourceQualityLabel(anime.source);
    // Katalog situs bukan bukti Sub Indo per judul: tampilkan nomor episode terakhir
    // (atau label netral) sampai halaman episodenya benar-benar diperiksa.
    if (variant === 'catalog') {
        quality = anime.status === 'UPCOMING' ? 'Segera'
            : anime.latestEpisode != null ? `Ep ${anime.latestEpisode}` : 'Katalog';
    }
    if (variant === 'search') {
        quality = anime.format || 'TV';
        metaLeft = `${anime.year ? `${anime.year} • ` : ''}${episodeLabel(anime)}`;
        metaRight = anime.score != null ? ratingHtml(anime) : 'N/A';
    } else if (variant === 'bookmark') {
        badge = icon('bookmark-check');
        metaRight = html`${icon('bookmark-check')} Saved`;
    }

    const pressed = bookmarked ? 'true' : 'false';
    const label = `${bookmarked ? 'Hapus bookmark' : 'Tambah bookmark'}: ${anime.title}`;

    return html`
    <article class="anime-card" data-key="${anime.id}">
        <div class="anime-card-img">
            <img src="${img}" alt="${anime.title}" loading="lazy" decoding="async" data-fallback data-color="${anime.color || ''}">
            <div class="anime-card-overlay"><div class="play-btn-overlay">${ICON_PLAY}</div></div>
            <span class="anime-card-badge ${badgeClass}">${badge}</span>
            ${quality ? html`<span class="anime-card-quality">${quality}</span>` : ''}
            <button type="button" class="card-bookmark-btn ${bookmarked ? 'is-bookmarked' : ''}" data-action="bookmark" data-key="${anime.id}" aria-pressed="${pressed}" aria-label="${label}" title="${label}">${ICON_BOOKMARK}</button>
        </div>
        <div class="anime-card-info">
            <h3 class="anime-card-title"><a class="anime-card-link" href="${href}" title="${anime.title}">${anime.title}</a></h3>
            <div class="anime-card-meta"><span>${metaLeft}</span><span class="anime-card-rating">${metaRight}</span></div>
        </div>
    </article>`;
}

const cardsHTML = (list, { variant, isBookmarked, episodeOf }) => String(html`${list.map((a) => cardHTML(a, {
    variant,
    bookmarked: isBookmarked(a),
    episode: episodeOf ? episodeOf(a) : 1,
}))}`);

/**
 * Render daftar kartu ke grid.
 * @param {Element} grid
 * @param {import('../api/normalize.js').Anime[]} list
 * @param {{variant?: string, isBookmarked?: (a) => boolean, episodeOf?: (a) => number}} [opts]
 */
/**
 * Putaran 32 — *"jika tidak bisa diperbaiki maka remove saja"*.
 *
 * Kartu tanpa poster membuang ruang dan terlihat seperti halaman rusak (kotak abu-abu
 * berjejer). Untuk daftar yang berasal dari situs sumber, kartu seperti itu kini DILEWATI:
 * lebih baik menampilkan 10 judul yang benar-benar punya poster daripada 15 dengan 5 kotak
 * kosong. Judulnya tetap bisa ditemukan lewat pencarian & katalog situs.
 *
 * Hanya berlaku untuk `variant: 'source'/'catalog'` (data situs, poster berasal dari API
 * metadata). Daftar AniList/Kitsu TIDAK terpengaruh: di sana `image` selalu terisi dan
 * `placeholderImage` tetap dipakai sebagai cadangan bila URL gambar gagal dimuat.
 *
 * @param {import('../api/normalize.js').Anime[]} list
 * @param {string} variant
 * @returns {import('../api/normalize.js').Anime[]}
 */
export function visibleCards(list, variant) {
    const items = Array.isArray(list) ? list : [];
    if (variant !== 'source' && variant !== 'catalog') return items;
    return items.filter((a) => a && a.image);
}

/**
 * Ringkas panel sumber menjadi dua daftar: yang PUNYA kartu tampil, dan yang perlu disebut
 * di catatan. Keduanya memakai ukuran yang SAMA (`visibleCards`), yaitu jumlah kartu yang
 * benar-benar tampil setelah kartu tanpa poster dibuang.
 *
 * Bug yang diperbaiki (putaran 37): daftar "terisi" memakai `visibleCards().length` sedangkan
 * daftar "hilang" memakai `panel.items.length` mentah. Sumber yang SEMUA judulnya tanpa poster
 * jadi tidak dirender DAN tidak disebut di catatan — panelnya lenyap tanpa penjelasan, padahal
 * pengguna melihat daftar sumber itu di tempat lain.
 *
 * @param {Array<{name: string, items?: any[], error?: any}>} panels
 * @param {string} variant
 */
export function summarizePanels(panels, variant) {
    const list = Array.isArray(panels) ? panels : [];
    const count = (panel) => visibleCards(panel?.items, variant).length;
    const filled = list.filter((panel) => count(panel) > 0);
    const missing = list
        .filter((panel) => count(panel) === 0)
        .map((panel) => (panel?.error
            ? `${panel.name} gagal dimuat`
            : `Donghua ${panel.name} belum ada di katalognya`));
    // Panel yang datanya ADA tetapi seluruhnya tersaring (tanpa poster).
    const onlyFiltered = list.filter((panel) => Array.isArray(panel?.items)
        && panel.items.length > 0 && count(panel) === 0).length;
    return { filled, missing, onlyFiltered };
}

/**
 * Jumlah kartu yang akan benar-benar tampil untuk sekumpulan judul.
 *
 * Dipakai untuk hitungan tab & ringkasan di halaman pencarian. Dulu angka-angka itu memakai
 * `.length` mentah sementara grid merender lewat `visibleCards()`, sehingga tab menulis
 * "AnimeKu (5)" padahal hanya 4 kartu yang tampil — kartu tanpa poster dibuang, hitungannya
 * tidak. Satu sumber kebenaran supaya angka dan isi grid tidak pernah berbeda.
 *
 * @param {any[]} list
 * @param {string} variant
 * @returns {number}
 */
export function visibleCount(list, variant) {
    return visibleCards(list, variant).length;
}

export function renderCards(grid, list, { variant = 'default', isBookmarked = () => false, episodeOf } = {}) {
    if (!grid) return;
    grid.innerHTML = cardsHTML(visibleCards(list, variant), { variant, isBookmarked, episodeOf });
    grid.setAttribute('aria-busy', 'false');
}

/** Tambahkan kartu di akhir grid (untuk "Muat Lebih Banyak"). */
export function appendCards(grid, list, { variant = 'default', isBookmarked = () => false, episodeOf } = {}) {
    if (!grid) return;
    grid.insertAdjacentHTML('beforeend', cardsHTML(visibleCards(list, variant), { variant, isBookmarked, episodeOf }));
}

/** Perbarui status tombol bookmark semua kartu yang tampil (tanpa render ulang). */
export function syncBookmarkButtons(isBookmarked, root = document) {
    root.querySelectorAll('.card-bookmark-btn[data-key]').forEach((btn) => {
        const anime = registry.get(btn.dataset.key);
        if (!anime) return;
        const on = Boolean(isBookmarked(anime));
        btn.classList.toggle('is-bookmarked', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        const label = `${on ? 'Hapus bookmark' : 'Tambah bookmark'}: ${anime.title}`;
        btn.setAttribute('aria-label', label);
        btn.title = label;
    });
}

/**
 * Pasang SATU listener delegasi untuk tombol bookmark di dalam root.
 * @param {Element|Document} root
 * @param {(anime: import('../api/normalize.js').Anime, button: Element) => void} onBookmark
 */
export function bindCardActions(root, onBookmark) {
    return delegate(root, 'click', '.card-bookmark-btn[data-action="bookmark"]', (event, btn) => {
        event.preventDefault();
        event.stopPropagation();
        const anime = registry.get(btn.dataset.key);
        if (anime) onBookmark(anime, btn);
    });
}

/** Pesan kosong/error di dalam grid. */
export function gridMessage(grid, { icon: iconName = 'inbox', title = '', text = '', actions = '' } = {}) {
    if (!grid) return;
    grid.innerHTML = String(html`
        <div class="empty-state">
            <p class="empty-state-icon" aria-hidden="true">${hasIcon(iconName) ? icon(iconName) : iconName}</p>
            ${title ? html`<h3>${title}</h3>` : ''}
            ${text ? html`<p>${text}</p>` : ''}
            ${actions ? html`<div class="empty-actions">${actions}</div>` : ''}
        </div>`);
    grid.setAttribute('aria-busy', 'false');
}

// Re-export agar pemanggil tidak perlu import dom.js hanya untuk ini
export { escapeHtml };
