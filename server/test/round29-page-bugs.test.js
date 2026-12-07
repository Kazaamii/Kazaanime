/**
 * Kazanime — round29-page-bugs.test.js
 * Putaran 29 (7 Des 2026).
 *
 * Permintaan pengguna: *"perbaiki semua bug halaman cek seluruhnya"* — audit seluruh halaman
 * (index, search, katalog, bookmark, watch), bukan hanya pemutar.
 *
 * Audit putaran ini memakai harness jsdom yang memuat HTML asli + modul asli, lalu:
 *  - mengklik alur utama tiap halaman dan merekam exception,
 *  - mencocokkan setiap selector `#id` dengan elemen yang benar-benar ada,
 *  - mencocokkan setiap `var(--token)` dengan token yang benar-benar didefinisikan,
 *  - membandingkan kelas yang ditulis HTML/JS dengan aturan CSS yang tersedia.
 *
 * Empat cacat yang ditemukan dan dikunci di sini:
 *  1. `var(--text-muted)` dipakai 11× di 4 file CSS tetapi tokennya tidak pernah didefinisikan →
 *     properti `color` menjadi tidak sah dan label/placeholder/catatan katalog tampil seputih
 *     teks utama (bukan redup). `var(--danger)` juga tidak terdefinisi.
 *  2. `.src-dot--backend` dipakai legenda katalog untuk AnimeKu/Oploverz/Donghua tetapi tidak
 *     punya aturan CSS → titik 7px tanpa latar, alias tidak terlihat.
 *  3. `renderSearch()` membaca `state.bySource[s].length` tanpa fallback. Klik tab sumber
 *     sebelum pencarian pertama (belum ada `resetSearch()`) melempar TypeError sehingga
 *     hitungan tab dan hasil tidak pernah diperbarui.
 *  4. Jalur pengisian hasil memakai `state.bySource[s].push(...)` / `state.sourceSeen[s].has()`
 *     dengan asumsi yang sama; sekarang diinisialisasi di tempat (`??=`) agar tidak menjatuhkan
 *     seluruh daftar hasil bila kuncinya belum ada.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const cssFiles = fs.readdirSync(path.join(root, 'css')).filter((f) => f.endsWith('.css'));
const css = Object.fromEntries(cssFiles.map((f) => [f, read(`css/${f}`)]));
const allCss = Object.values(css).join('\n');
const baseCss = css['base.css'];
const searchJs = read('js/search.js');

/** Token yang didefinisikan di `:root` maupun blok tema. */
const definedTokens = new Set([...allCss.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
/** Setiap `var(--x)` yang dipakai, beserta fallback bila ada. */
const usedVars = [...allCss.matchAll(/var\((--[a-z0-9-]+)([^)]*)\)/g)].map((m) => ({
    name: m[1],
    fallback: m[2].includes(',') ? m[2].slice(m[2].indexOf(',') + 1).trim() : '',
}));

test('round29: setiap var() di CSS punya token yang terdefinisi (atau fallback sah)', () => {
    assert.ok(definedTokens.size > 20, 'token tema terbaca');
    const unresolved = usedVars.filter((v) => !definedTokens.has(v.name) && !v.fallback);
    assert.deepEqual(
        unresolved.map((v) => v.name),
        [],
        'var() tanpa definisi & tanpa fallback membuat properti tidak sah (warna jatuh ke inherit)',
    );
});

test('round29: token yang dulu hilang kini didefinisikan, termasuk di setiap tema', () => {
    for (const token of ['--text-muted', '--danger']) {
        assert.match(baseCss, new RegExp(`${token}\\s*:\\s*#`), `${token} harus punya nilai warna`);
    }
    // Label redup dipakai di 4 file CSS → nilainya harus ikut berubah per tema.
    const themes = [...baseCss.matchAll(/\[data-theme="([a-z]+)"\]\{([^}]*)\}/g)];
    assert.equal(themes.length, 6, 'enam tema tetap ada');
    const tinted = themes.filter(([, , body]) => /--text-muted\s*:/.test(body)).length;
    assert.ok(tinted >= 6, `setiap tema memberi tint --text-muted sendiri (${tinted}/6)`);
    // Nilai warna sederhana, bukan color-mix() yang tidak sah di peramban lama.
    const muted = /--text-muted\s*:\s*([^;]+)/.exec(baseCss)?.[1]?.trim() || '';
    assert.doesNotMatch(muted, /color-mix|inherit|var\(/i, 'nilai dasar harus warna tetap yang sah di semua peramban');
});

test('round29: legenda sumber katalog punya warna (.src-dot--backend)', () => {
    // Titik legenda dipakai di katalog.html; kelasnya dulu tanpa aturan apa pun.
    const katalogHtml = read('katalog.html');
    assert.match(katalogHtml, /class="src-dot src-dot--backend"/, 'legenda memakai titik backend');
    const rule = /\.src-dot--backend\{([^}]+)\}/.exec(allCss)?.[1] || '';
    assert.match(rule, /background:/, '.src-dot--backend harus punya latar, kalau tidak titiknya tak terlihat');
    // Tiap tab sumber diberi warna berbeda supaya legenda bisa dibedakan.
    for (const [source, token] of [['oploverz', '--secondary'], ['donghua', '--accent']]) {
        const tint = new RegExp(`\\.search-source-tab\\[data-source="${source}"\\]\\s+\\.src-dot--backend\\{([^}]+)\\}`).exec(allCss)?.[1] || '';
        assert.match(tint, new RegExp(`background:\\s*var\\(${token.replace(/[()]/g, '\\$&')}`), `${source}: warna legenda ${token}`);
    }
});

test('round29: renderSearch tahan klik tab sebelum pencarian pertama (bySource kosong)', () => {
    // Bug asli: `state.bySource[s].length` tanpa fallback → TypeError saat tab diklik lebih dulu.
    assert.doesNotMatch(
        searchJs,
        /state\.bySource\[s\]\.length/,
        'jangan akses .length pada bySource tanpa fallback',
    );
    assert.match(
        searchJs,
        /state\.bySource\[s\] \|\| \[\]\)?\.length|\(state\.bySource\[s\] \|\| \[\]\)\.length/,
        'hitungan tab memakai fallback array kosong',
    );
});

test('round29: jalur pengisian hasil menginisialisasi bySource/sourceSeen sebelum dipakai', () => {
    const fill = searchJs.slice(searchJs.indexOf('const fresh = { all: [] };'), searchJs.indexOf('fresh.all = mergeAnimeLists'));
    assert.match(fill, /state\.bySource\[s\] \?\?= \[\]/, 'bySource diinisialisasi di tempat');
    assert.match(fill, /state\.sourceSeen\[s\] \?\?= new Set\(\)/, 'sourceSeen diinisialisasi di tempat');
    // Urutannya harus inisialisasi dulu, baru `.has` / `.push`.
    assert.ok(
        fill.indexOf('??= []') < fill.indexOf('sourceSeen[s].has'),
        'inisialisasi bySource sebelum pemakaian',
    );
});

test('round29: semua halaman tetap memuat kontrol inti (tidak ada regresi markup)', () => {
    const pages = {
        'index.html': ['heroSlider', 'app-navbar', 'popularGrid', 'subindoSources'],
        'search.html': ['searchSourceTabs', 'searchResultsGrid', 'searchSiteGrid'],
        'katalog.html': ['katalogSourceTabs'],
        'bookmark.html': ['main'],
        'watch.html': ['playerStage', 'serverButtons', 'btnNextServer', 'playerStatusText'],
    };
    for (const [page, ids] of Object.entries(pages)) {
        const html = read(page);
        for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), `${page}: #${id} harus ada`);
    }
    // Setiap id hanya sekali per halaman (id ganda membuat $() mengambil elemen yang salah).
    for (const page of Object.keys(pages)) {
        const ids = [...read(page).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
        const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
        assert.deepEqual(dupes, [], `${page}: id ganda`);
    }
});

test('round29: setiap selector $(\'#id\') di modul halaman cocok dengan elemen HTML', () => {
    const entries = {
        'index.html': 'js/home.js',
        'search.html': 'js/search.js',
        'katalog.html': 'js/katalog.js',
        'bookmark.html': 'js/bookmark.js',
        'watch.html': 'js/watch.js',
    };
    for (const [page, entry] of Object.entries(entries)) {
        const html = read(page);
        const seen = new Set();
        const modules = [];
        const walk = (rel) => {
            if (seen.has(rel)) return;
            seen.add(rel);
            let src;
            try { src = read(rel); } catch { return; }
            modules.push(src);
            for (const m of src.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
                walk(new URL(m[1], `https://x.test/${rel}`).pathname.slice(1));
            }
        };
        walk(entry);
        const missing = new Set();
        for (const src of modules) {
            for (const m of src.matchAll(/\$\(\s*['"]#([A-Za-z0-9_-]+)['"]\s*\)/g)) {
                if (!new RegExp(`id="${m[1]}"`).test(html)) missing.add(m[1]);
            }
        }
        assert.deepEqual([...missing], [], `${page}: selector id tanpa elemen`);
    }
});

test('round29: perbaikan tidak menyentuh kebijakan sandbox/pemutar (regresi putaran 28)', () => {
    const playerJs = read('js/ui/player.js');
    const configJs = read('js/config.js');
    // Kebijakan frame guard tetap: tanpa allow-popups / allow-top-navigation.
    const frame = configJs.slice(configJs.indexOf('frameGuard: Object.freeze({'), configJs.indexOf('externalGuard'));
    const policies = [...frame.matchAll(/(?:strictPolicy|policy):\s*'([^']+)'/g)].map((m) => m[1]);
    assert.equal(policies.length, 2, 'policy & strictPolicy tetap ada');
    for (const policy of policies) {
        assert.doesNotMatch(policy, /allow-popups|allow-top-navigation/, 'sandbox tetap ketat');
        assert.match(policy, /allow-autoplay/, 'autoplay tetap diizinkan (putaran 28)');
    }
    // Hint embed lintas-domain: tanpa reload/pindah server otomatis.
    assert.match(playerJs, /failBeforeProgress: false/);
    assert.match(playerJs, /autoRecover: false/);
    assert.match(playerJs, /watch\?\.suspend\(\)/, 'pause tetap suspend()');
    // Urutan loaded() dikunci tes #227 — jangan diubah di putaran ini.
    const loadedBody = playerJs.slice(playerJs.indexOf('const loaded = () => {'), playerJs.indexOf('markLoaded = loaded;'));
    const order = ['renderServers()', "watch?.start('iframe-loaded')", 'mountAdShield(my)', "emit('loaded'"];
    let cursor = -1;
    for (const token of order) {
        const at = loadedBody.indexOf(token);
        assert.ok(at > cursor, `urutan loaded(): ${token} setelah langkah sebelumnya`);
        cursor = at;
    }
});

test('round29: setiap stylesheet di semua halaman memakai cache-busting yang sama', () => {
    /*
     * base.css & components.css dipakai kelima halaman. Sebelum putaran 29 hanya watch.html yang
     * memakai ?v=, sehingga perbaikan warna/legenda bisa tertinggal di cache peramban pengguna.
     * Semua tautan now wajib berversi, dan versinya harus seragam agar mudah dinaikkan sekaligus.
     */
    for (const page of ['index.html', 'search.html', 'katalog.html', 'bookmark.html', 'watch.html']) {
        const html = read(page);
        const links = [...html.matchAll(/<link rel="stylesheet" href="(css\/[a-z]+\.css)(\?v=([0-9a-z]+))?">/g)];
        assert.ok(links.length > 0, `${page}: punya stylesheet`);
        for (const [, file, query, version] of links) {
            assert.ok(query, `${page}: ${file} harus memakai ?v= (cache-busting)`);
            assert.ok(
                version >= '20261207b',
                `${page}: versi ${file} tidak boleh lebih lama dari 20261207b (dapat ${version})`,
            );
        }
    }
});
