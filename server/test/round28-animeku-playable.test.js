/**
 * Kazanime — round28-animeku-playable.test.js
 * Putaran 28 (7 Des 2026).
 *
 * Permintaan pengguna: *"perbaiki animeku buferring trus gk bisa di play harus fixxxx"*.
 *
 * Yang TIDAK diubah: daftar host/pola iklan, `strictMaxTakeovers: 1`, larangan
 * `allow-popups`/`allow-top-navigation*`, dan tidak ada retry untuk 403/429/challenge.
 *
 * Yang dikunci tes ini (tiga cacat yang bisa membuat AnimeKu "tidak bisa di-play"):
 *  1. **Sandbox tanpa token autoplay** — iframe ber-sandbox memblokir `video.play()` dan
 *     pemutaran bertoken EME kecuali diberi `allow-autoplay`/`allow-encrypted-media`.
 *     Keduanya hanya soal media; jalur popup tetap tertutup.
 *  2. **`loadTimeout` 15 dtk** memindahkan server sebelum pemutar AnimeKu (Puterin:
 *     `/api/pk` + dekripsi AES-GCM) selesai memasang `<video>`, terutama di jaringan ponsel.
 *  3. **Ingatan iklan 6 jam tanpa jalan keluar** — server Sub Indo dilewati otomatis dan
 *     satu-satunya penjelasan adalah toast yang hilang. Sekarang: pemilihan otomatis
 *     mengembalikan situs Sub Indo sekali (dengan pemberitahuan), dan bila tetap dilewati
 *     ada bilah "Coba server ini" yang menetap di bawah pemutar.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

globalThis.window = { addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const configJs = read('js/config.js');
const playerJs = read('js/ui/player.js');

test('config: sandbox pemutar mengizinkan autoplay & EME tanpa membuka jalur popup', () => {
    const frame = configJs.slice(configJs.indexOf('frameGuard: Object.freeze({'), configJs.indexOf('externalGuard'));
    const policy = frame.match(/policy: '([^']+)'/)?.[1] || '';
    const strict = frame.match(/strictPolicy: '([^']+)'/)?.[1] || '';
    for (const [name, value] of [['policy', policy], ['strictPolicy', strict]]) {
        assert.ok(value.includes('allow-scripts'), `${name}: skrip pemutar tetap boleh`);
        assert.ok(value.includes('allow-same-origin'), `${name}: same-origin tetap boleh`);
        assert.ok(value.includes('allow-autoplay'), `${name}: video.play() tidak diblokir sandbox`);
        assert.ok(value.includes('allow-encrypted-media'), `${name}: pemutaran EME/DRM tetap bisa`);
        assert.ok(!value.includes('allow-popups'), `${name}: popup tetap dilarang`);
        assert.ok(!value.includes('allow-top-navigation'), `${name}: tab atas tetap tidak bisa dialihkan`);
        assert.ok(!value.includes('allow-modals'), `${name}: dialog modal tetap dilarang`);
    }
    // AnimeKu (strict) tetap tanpa formulir & unduhan otomatis (perlindungan putaran 19).
    assert.ok(!strict.includes('allow-forms'));
    assert.ok(!strict.includes('allow-downloads'));
});

test('config: batas muat embed cukup untuk pemutar yang menyiapkan video lewat API', () => {
    const value = Number(configJs.match(/loadTimeout: (\d+),/)?.[1]);
    assert.ok(Number.isFinite(value), 'loadTimeout ada');
    assert.ok(value >= 25000, `loadTimeout ${value} ms terlalu pendek untuk Puterin/AnimeKu`);
    assert.ok(value <= 40000, `loadTimeout ${value} ms terlalu lama sebelum pindah server`);
});

test('player: situs Sub Indo yang ditandai tidak hilang tanpa penjelasan (pemilihan otomatis)', () => {
    const pickStart = playerJs.indexOf('function pickAuto(');
    const fn = playerJs.slice(pickStart, pickStart + 2000);
    assert.ok(fn.length > 400, 'pickAuto ditemukan');
    // Bila pilihan otomatis bukan Sub Indo, server Sub Indo yang ditandai diberi kesempatan lagi.
    assert.match(fn, /if \(pick && !isSubIndoServer\(pick\)\) \{/);
    assert.match(fn, /const returned = list\.find\(\(s\) => isSubIndoServer\(s\) && \(!skipFailed \|\| !failed\.has\(s\.id\)\)\);/);
    // Dicari di daftar ASLI (bukan `usable`, yang sudah membuang situs bertanda).
    assert.doesNotMatch(fn, /returned = usable\.find/);
    assert.match(fn, /return returned;/);
    // Pengguna diberi tahu alasan server itu dicoba lagi.
    assert.match(fn, /sebelumnya dilewati otomatis karena iklan berulang/);
    // Penanda TIDAK dihapus di sini: bila iklannya benar-benar berulang, perlindungan tetap jalan.
    assert.doesNotMatch(fn, /adBlockedSites\.delete/);
    assert.doesNotMatch(fn, /forgetAdRepeatSite\(/);
});

test('player: bilah "Coba server ini" saat server Sub Indo tetap dilewati', () => {
    assert.match(playerJs, /function explainSkippedSites\(\) \{/);
    const explain = playerJs.slice(playerJs.indexOf('function explainSkippedSites()'), playerJs.indexOf('function explainSkippedSites()') + 700);
    assert.match(explain, /if \(!adBlocked\.has\(active\.id\) && !adBlockedSites\.has\(site\)\) return;/);
    assert.match(explain, /mountPlaybackHint\(token, active, \{ scope: 'site' \}\);/);

    // Dipanggil setiap kali pemutaran dimulai lewat load(), bukan hanya lewat toast.
    const loadFn = playerJs.slice(playerJs.indexOf('        load(episode, list) {'), playerJs.indexOf('        setServers(list) {'));
    assert.match(loadFn, /explainSkippedSites\(\);/);

    // Bilah dengan cakupan situs memakai teks & tombol yang berbeda, dan tombolnya benar-benar
    // mencoba ulang server itu (melepas ingatan situs adalah tindakan eksplisit pengguna).
    const mount = playerJs.slice(playerJs.indexOf('function mountPlaybackHint('), playerJs.indexOf('function removePlaybackHint() {'));
    assert.match(mount, /const siteScope = opts\.scope === 'site';/);
    assert.match(mount, /const key = siteScope \? `site:\$\{siteOf\(server\)\}` : `\$\{server\.id\}\|\$\{ep\}`;/);
    assert.match(mount, /const reloadLabel = siteScope \? 'Coba server ini' : 'Muat ulang';/);
    assert.match(mount, /Perlindungan iklan melewati \$\{siteName\} otomatis/);
    assert.match(mount, /adBlockedSites\.delete\(site\);/);
    assert.match(mount, /forgetAdRepeatSite\(site\);/);
    assert.match(mount, /adTakeovers\.delete\(server\.id\);/);
    assert.match(mount, /adBlocked\.delete\(server\.id\);/);
    // Setelah mencoba, server benar-benar dimuat ulang.
    assert.match(mount, /play\(byId\(server\.id\) \|\| server\);/);
});

test('player: bilah tetap sekali per kunci & hilang sendiri (tidak mengganggu tontonan)', () => {
    const mount = playerJs.slice(playerJs.indexOf('function mountPlaybackHint('), playerJs.indexOf('function removePlaybackHint() {'));
    assert.match(mount, /if \(playbackHintSeen\.has\(key\)\) return;/);
    assert.match(mount, /playbackHintSeen\.add\(key\);/);
    assert.match(mount, /const autoHideMs = PLAYER\.buffering\?\.hintAutoHideMs \|\| 20000;/);
    const remove = playerJs.slice(playerJs.indexOf('function removePlaybackHint() {'), playerJs.indexOf('function removePlaybackHint() {') + 400);
    assert.match(remove, /clearTimeout\(playbackHintTimer\);/);
    // "Coba lagi" mengosongkan ingatan bilah supaya pemulihan bisa diperiksa lagi.
    const retryFn = playerJs.slice(playerJs.indexOf('    function retry() {'), playerJs.indexOf('    function retry() {') + 900);
    assert.match(retryFn, /playbackHintSeen\.clear\(\);/);
});

test('player: tidak ada jalur pelepas sandbox yang ditambahkan', () => {
    assert.doesNotMatch(playerJs, /removeAttribute\(['"]sandbox['"]\)/);
    assert.doesNotMatch(playerJs, /sandbox\.value = ''/);
    // Pembajakan pertama AnimeKu tetap langsung dilewati (perlindungan putaran 19 utuh).
    assert.match(configJs, /strictMaxTakeovers: 1/);
    assert.match(read('js/ui/player.js'), /const limit = adTakeoverLimit\(active\);/);
});

test('player: server Sub Indo yang datang terlambat tetap diputar (hanya saat masih memuat)', () => {
    const fn = playerJs.slice(playerJs.indexOf('        setServers(list) {'), playerJs.indexOf('        /** Tombol "⟳ Server Lain"'));
    assert.ok(fn.length > 500, 'setServers ditemukan');
    // Peralihan HANYA saat masih 'loading' — pemutaran yang sudah berjalan tidak diputus.
    assert.match(fn, /if \(state === 'loading' && !isSubIndoServer\(cur\)\) \{/);
    assert.match(fn, /const subIndo = pickAuto\(available\(\)\.filter\(\(s\) => isSubIndoServer\(s\)\), \{ skipFailed: true \}\);/);
    assert.match(fn, /if \(subIndo\) \{\s*\n\s*play\(subIndo\);/);
    // Tidak semua server gagal: tombol tetap diperbarui setelah peralihan.
    assert.match(fn, /renderServers\(\);/);
});

test('config: bilah hint punya batas sembunyi yang terdefinisi (bukan hanya fallback)', () => {
    const start = configJs.indexOf('buffering: Object.freeze({');
    const buffering = configJs.slice(start, configJs.indexOf('}),', configJs.indexOf('checkEveryMs', start)) + 3);
    assert.match(buffering, /hintAutoHideMs: 20000/);
    // Bilah tidak menetap: nilai harus masuk akal (5–60 dtk).
    const ms = Number(configJs.match(/hintAutoHideMs: (\d+)/)?.[1]);
    assert.ok(ms >= 5000 && ms <= 60000, `hintAutoHideMs ${ms} harus di rentang 5–60 dtk`);
});
