/**
 * Kazanime — round24-player-fit-adblock.test.js
 * Putaran 24 (25 Okt 2026).
 *
 * Permintaan pengguna: *"di animeku kepotong tolong perbaiki dan sediakan tombol blokir di
 * animeku dan animeloverz juga"*.
 *
 * Dua hal yang dikunci tes ini:
 *
 * A. **Player tidak boleh "kepotong" lagi.**
 *    Laporan bergambar menunjukkan kotak player tidak 16:9 (lebar ± 70% halaman tetapi tinggi
 *    mengikuti lebar halaman). Penyebabnya cara lama: `padding-top:56.25%` dihitung dari lebar
 *    wadah INDUK, bukan lebar elemen player. Sekarang:
 *      - `aspect-ratio:16/9` (memakai lebar elemen sendiri) + `padding-top:0`,
 *      - `padding-top:56.25%` tetap ada sebagai cadangan peramban tua (`@supports not`),
 *      - `min-width:100%` / `grid-column:1/-1` / `flex:1 0 auto` mencegah player dipersempit,
 *      - `overflow:hidden` + `max-width/max-height:100%` pada stage & iframe supaya isi pemutar
 *        tidak meluber keluar kotak.
 *
 * B. **Tombol blokir untuk AnimeKu & Animeloverz** (membalik aturan tampil putaran 15, TANPA
 *    melepas pengaman putaran 13/15/19):
 *      - tombol tampil untuk semua server iframe (`isFrameServer`), termasuk Sub Indo,
 *      - pilihan disimpan per server (`kz:adblock-off`), bawaan menyala,
 *      - sandbox Sub Indo tetap dipasang (`applyFramePolicy`/`applyStrictFramePolicy`),
 *      - tidak ada `allow-popups` / `allow-top-navigation` / `removeAttribute('sandbox')`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const playerJs = read('js/ui/player.js');
const playerCode = stripComments(playerJs);
const configJs = read('js/config.js');
const watchHtml = read('watch.html');
const watchCss = read('css/watch.css');
const adGuideJs = read('js/ui/ad-guide.js');

/* ------------------------------------------------------------------ */
/* A · Tata letak player: selalu 16:9 dan selebar halaman              */
/* ------------------------------------------------------------------ */
test('css: kotak player memakai lebar elemen sendiri (aspect-ratio 16:9)', () => {
    const base = watchCss.match(/\n\.streaming-player-wrapper\{([^}]*)\}/)?.[1] || '';
    assert.ok(base, 'aturan dasar .streaming-player-wrapper ada');
    // Pencegah player dipersempit wadah (dulu tampak 70% lebar halaman).
    assert.match(base, /width:100%/);
    assert.match(base, /min-width:100%/);
    assert.match(base, /grid-column:1\/-1/);
    assert.match(base, /flex:1 0 auto/);
    // Isi player tidak boleh meluber keluar kotak.
    assert.match(base, /overflow:hidden/);
    // Cadangan lama tetap ada untuk peramban tanpa aspect-ratio.
    assert.match(base, /padding-top:56\.25%/);

    // Dengan dukungan aspect-ratio, padding-top dimatikan supaya tinggi = 16:9 lebar sendiri.
    const support = watchCss.match(/@supports \(aspect-ratio:16\/9\)\{([\s\S]*?)\n\}/)?.[1] || '';
    assert.ok(support, 'blok @supports aspect-ratio ada');
    assert.match(support, /\.streaming-player-wrapper\{padding-top:0;aspect-ratio:16\/9;height:auto\}/);
});

test('css: stage & iframe mengisi kotak player tanpa meluber', () => {
    const rule = watchCss.match(/\.streaming-player-wrapper iframe,\.streaming-player-wrapper>div\{([^}]*)\}/)?.[1] || '';
    assert.ok(rule, 'aturan stage/iframe ada');
    assert.match(rule, /position:absolute/);
    assert.match(rule, /width:100%/);
    assert.match(rule, /height:100%/);
    assert.match(rule, /max-width:100%/);
    assert.match(rule, /max-height:100%/);
    assert.match(watchCss, /\.streaming-player-wrapper>#playerStage\{overflow:hidden\}/);
    // Layar penuh tetap mengisi viewport (aspect-ratio tidak boleh mengunci tingginya).
    const fs = watchCss.match(/\.streaming-player-wrapper:fullscreen,\n\.streaming-player-wrapper:-webkit-full-screen\{([^}]*)\}/)?.[1] || '';
    assert.ok(fs, 'aturan layar penuh ada');
    assert.match(fs, /aspect-ratio:auto/);
    assert.match(fs, /height:100vh/);
});

test('watch: aset halaman memakai versi di URL supaya CSS lama tidak dipakai peramban', () => {
    // Putaran 25 menaikkan versi ke `b` — yang dijaga hanya polanya (tanggal + huruf urut).
    assert.match(watchHtml, /href="css\/watch\.css\?v=\d{8}[a-z]?"/);
    assert.match(watchHtml, /href="css\/base\.css\?v=\d{8}[a-z]?"/);
    assert.match(watchHtml, /href="css\/components\.css\?v=\d{8}[a-z]?"/);
    assert.match(watchHtml, /src="js\/watch\.js\?v=\d{8}[a-z]?"/);
});

/* ------------------------------------------------------------------ */
/* B · Tombol blokir untuk AnimeKu & Animeloverz                       */
/* ------------------------------------------------------------------ */
test('config: lapisan blokir Sub Indo punya default sendiri (tetap menyala)', () => {
    const block = configJs.match(/subIndoGuard: Object\.freeze\(\{([\s\S]*?)\}\),/)?.[1] || '';
    assert.ok(block, 'blok subIndoGuard ada');
    assert.match(block, /shieldDefault: true/);
    // Sandbox AnimeKu/Oploverz tidak berubah (tanpa allow-popups / allow-top-navigation).
    const frame = configJs.match(/frameGuard: Object\.freeze\(\{([\s\S]*?)\n    \}\),/)?.[1] || '';
    assert.match(frame, /subIndoSources: Object\.freeze\(\['animeku', 'oploverz'\]\)/);
    assert.match(frame, /strictSources: Object\.freeze\(\['animeku'\]\)/);
    // Komentar menyebut allow-popups (dokumentasi), jadi yang diperiksa hanya nilainya.
    const frameCode = stripComments(frame);
    assert.doesNotMatch(frameCode, /allow-popups|allow-top-navigation/);
    const strict = frameCode.match(/strictPolicy: '([^']+)'/)?.[1] || '';
    assert.ok(strict.includes('allow-scripts') && strict.includes('allow-same-origin'));
    assert.ok(!strict.includes('allow-forms') && !strict.includes('allow-downloads'));
});

test('player: tombol blokir tampil untuk semua server iframe (termasuk AnimeKu/Animeloverz)', () => {
    assert.match(playerCode, /function isFrameServer\(server\) \{/);
    assert.match(playerCode, /return Boolean\(server\) && server\.kind !== 'hls' && server\.kind !== 'video';/);
    assert.match(playerCode, /function isExternalServer\(server\) \{\n    if \(!isFrameServer\(server\)\) return false;\n    return !isSubIndoServer\(server\);\n\}/);

    const sync = playerCode.slice(playerCode.indexOf('function syncAdBlockToggle'), playerCode.indexOf('function syncAdBlockToggle') + 1400);
    assert.match(sync, /const show = isFrameServer\(server\) && Boolean\(server\.url\)/);
    assert.match(sync, /const subIndo = isSubIndoServer\(server\);/);
    // Petunjuk berbeda: Sub Indo menegaskan sandbox tetap aktif.
    assert.match(sync, /tetap memakai sandbox; tombol ini hanya mematikan lapisan blokir iklan Kazanime/);
});

test('player: pilihan blokir diingat per server, bawaan menyala untuk Sub Indo', () => {
    const fn = playerCode.slice(playerCode.indexOf('function adBlockEnabled'), playerCode.indexOf('function adBlockEnabled') + 900);
    assert.match(fn, /if \(!isFrameServer\(server\)\) return true;/);
    assert.match(fn, /readAdBlockOff\(\)/);
    assert.match(fn, /isSubIndoServer\(server\)/);
    assert.match(fn, /PLAYER\.subIndoGuard\?\.shieldDefault !== false/);
    assert.match(fn, /PLAYER\.externalGuard\?\.shieldDefault !== false/);
    /*
     * Putaran 55: pilihan tetap disimpan per SERVER (bukan per situs) supaya tiap server bisa
     * beda — tetapi kuncinya bukan `server.id` mentah. Server hasil scraping tidak punya `id`,
     * jadi versi lama membuat semua server backend berbagi kunci `undefined`: mematikan blokir
     * di satu server ikut mematikan lapisan itu di semua server lain.
     */
    assert.match(playerCode, /function writeAdBlockOff\(serverId, off\)/);
    assert.match(playerCode, /withAdBlockChoice\(readAdBlockOff\(\), serverId, off, AD_BLOCK_OFF_LIMIT\)/);
    assert.match(playerCode, /storage\.set\(STORAGE_KEYS\.adBlockOff, all\);/);
});

test('player: klik tombol hanya mengubah lapisan anti-iklan, sandbox tetap dipasang', () => {
    const handler = playerCode.slice(playerCode.indexOf("adBlockBtn?.addEventListener"), playerCode.indexOf("adBlockBtn?.addEventListener") + 1200);
    assert.match(handler, /if \(!isFrameServer\(server\)\) return;/);
    assert.match(handler, /writeAdBlockOff\(adBlockKeyOf\(server\), off\)/);
    assert.doesNotMatch(handler, /writeAdBlockOff\(server\.id/, 'kunci mentah `server.id` tidak boleh kembali');
    assert.match(handler, /if \(off\) removeAdShield\(\);/);
    assert.match(handler, /else if \(state === 'playing'\) mountAdShield\(token\);/);
    assert.match(handler, /Sandbox tetap aktif, jadi iklan tetap tidak bisa membuka tab baru/);

    // Pemutus sandbox tetap isSubIndoServer()/externalGuard — bukan tombol blokir.
    assert.match(playerCode, /const guarded = isSubIndoServer\(server\) \|\| PLAYER\.externalGuard\?\.sandbox === true;/);
    assert.match(playerCode, /if \(guarded\) applyFramePolicy\(iframe\);/);
    assert.doesNotMatch(playerCode, /removeAttribute\(['"]sandbox['"]\)/);
    assert.doesNotMatch(playerCode, /allow-popups|allow-top-navigation|allow-modals/);
});

test('player: lapisan anti-iklan hanya dipasang bila blokir untuk server itu menyala', () => {
    const mount = playerCode.slice(playerCode.indexOf('function mountAdShield'), playerCode.indexOf('function mountAdShield') + 900);
    assert.match(mount, /if \(!PLAYER\.adShield \|\| my !== token\) return;/);
    assert.match(mount, /if \(!adBlockEnabled\(current\(\)\)\) return;/);
});

/* ------------------------------------------------------------------ */
/* C · Halaman nonton & panduan                                        */
/* ------------------------------------------------------------------ */
test('watch: tombol blokir menjelaskan cakupannya (AnimeKu, Animeloverz, server luar)', () => {
    const idx = watchHtml.indexOf('id="btnAdBlockToggle"');
    const button = watchHtml.slice(watchHtml.lastIndexOf('<button', idx), watchHtml.indexOf('</button>', idx));
    assert.match(button, /Matikan lapisan blokir iklan Kazanime/);
    assert.match(button, /AnimeKu/);
    assert.match(button, /Animeloverz/);
    assert.ok(/\shidden\b/.test(button), 'tetap disembunyikan sampai ada server aktif');

    const hint = watchHtml.slice(watchHtml.indexOf('class="server-hint"'), watchHtml.indexOf('</p>', watchHtml.indexOf('class="server-hint"')));
    assert.match(hint, /Sub Indo \(AnimeKu &amp; Animeloverz\)/);
    assert.match(hint, /tombol <strong>Matikan blokir<\/strong> di bawah pemutar tersedia untuk mereka juga/);
    assert.match(hint, /sandbox tetap aktif sehingga iklan tetap tidak bisa membuka tab baru/);
});

test('panduan iklan: menyebut tombol blokir untuk AnimeKu & Animeloverz', () => {
    assert.match(adGuideJs, /Tombol “Matikan blokir” untuk AnimeKu, Animeloverz, dan server luar/);
    assert.match(adGuideJs, /sandbox tetap aktif \(tab baru tetap diblokir\)/);
    assert.match(adGuideJs, /Penahan pop-up untuk server Sub Indo/);
    assert.doesNotMatch(adGuideJs, /Mode Aman/);
});

test('tidak ada regresi pengaman iklan putaran 11/19', () => {
    assert.match(configJs, /adShield: true,/);
    assert.match(configJs, /adRepeatBlock: 'kz:adrepeat'/);
    assert.match(playerCode, /const AD_REPEAT_LIMIT = 10;/);
    assert.match(playerCode, /function autoBlocked\(server\)/);
    // Daftar pola iklan tidak ikut berubah.
    assert.match(read('js/services/adblock.js'), /export const AD_HOSTS/);
});

/* ------------------------------------------------------------------ */
/* D · Putaran 55 — pilihan blokir per server backend                  */
/* ------------------------------------------------------------------ */
/*
 * Bug: server hasil scraping situs (`backend:animeku`, `backend:oploverz`, …) TIDAK punya
 * field `id`; hanya server statis dari config yang punya. Tombol "Matikan blokir" dulu
 * menulis `writeAdBlockOff(server.id, off)` → semua server backend memakai kunci yang sama
 * (`undefined`). Pengguna yang mematikan blokir di satu server Oploverz mendapat lapisan
 * anti-iklan mati juga di AnimeKu/AnimeIndo/situs lain, tanpa memintanya dan tanpa tanda di UI.
 *
 * Tes ini menguji modul murni `js/ui/adblock-key.js` dan memastikan player memakainya.
 */
test('putaran 55: server backend tanpa `id` memakai kunci sendiri, bukan kunci bersama', async () => {
    const { adBlockKeyOf, isAdBlockEnabled, withAdBlockChoice } = await import('../../js/ui/adblock-key.js');

    // Bentuk asli server hasil scraping: tanpa `id`, punya source/url/name.
    const oplotA = { name: 'Mirror A', url: 'https://a.example/embed/1', source: 'backend:oploverz' };
    const oplotB = { name: 'Mirror B', url: 'https://b.example/embed/1', source: 'backend:oploverz' };
    const animeku = { name: 'AnimeKu', url: 'https://c.example/embed/1', source: 'backend:animeku' };
    const statis = { id: 'megapay', name: 'MegaPlay', url: 'https://d.example/1', source: 'static' };

    const kunci = [oplotA, oplotB, animeku, statis].map(adBlockKeyOf);
    assert.ok(kunci.every(Boolean), 'setiap server harus punya kunci');
    assert.equal(new Set(kunci).size, 4, 'empat server berbeda harus punya empat kunci berbeda');

    // Pengguna mematikan blokir hanya di Mirror A.
    const saved = withAdBlockChoice({}, adBlockKeyOf(oplotA), true);
    assert.equal(isAdBlockEnabled(oplotA, saved, true), false, 'server yang dimatikan tetap mati');
    assert.equal(isAdBlockEnabled(oplotB, saved, true), true,
        'server lain di situs yang sama tidak boleh ikut mati');
    assert.equal(isAdBlockEnabled(animeku, saved, true), true,
        'situs lain tidak boleh ikut mati');
    assert.equal(isAdBlockEnabled(statis, saved, true), true,
        'server statis tidak boleh ikut mati');

    // Server statis memakai `id` apa adanya (kompatibel dengan pilihan lama).
    assert.equal(adBlockKeyOf(statis), 'id:megapay', 'server ber-id mempertahankan kunci lama');
});

test('putaran 55: pilihan warisan `undefined` dibuang, bukan diwarisi semua server', async () => {
    const { adBlockKeyOf, isAdBlockEnabled, withAdBlockChoice } = await import('../../js/ui/adblock-key.js');

    // Penyimpanan versi lama: kunci `undefined` hasil `writeAdBlockOff(server.id, true)`.
    const warisan = { undefined: true };
    const server = { name: 'AnimeKu', url: 'https://c.example/1', source: 'backend:animeku' };

    // Sebelum diperbaiki, kunci ini membuat setiap server backend "mati" tanpa diminta.
    // Setelah diperbaiki, kunci itu tidak lagi dibaca oleh server mana pun.
    const sesudah = withAdBlockChoice(warisan, adBlockKeyOf(server), true);
    assert.equal('undefined' in sesudah, false, 'kunci warisan harus dibuang saat menyimpan');
    assert.equal(isAdBlockEnabled(server, sesudah, true), false,
        'server yang dipilih tetap mati setelah pembersihan');

    // Server lain tidak mewarisi `undefined` sama sekali.
    const lain = { name: 'Oploverz', url: 'https://b.example/1', source: 'backend:oploverz' };
    assert.equal(isAdBlockEnabled(lain, {}, true), true,
        'tanpa pilihan tersimpan, blokir menyala lagi (bawaan)');
    assert.equal(adBlockKeyOf(null), '', 'server kosong tidak punya kunci');
    assert.equal(adBlockKeyOf({}), '', 'server tanpa identitas tidak menulis apa pun');
});

test('putaran 55: player memakai kunci stabil di kedua sisi (baca & tulis)', () => {
    const kode = playerCode;

    assert.match(kode, /import \{[^}]*adBlockKeyOf[^}]*\} from '.\/adblock-key\.js';/,
        'player mengimpor kunci dari modul murni');
    assert.match(kode, /isAdBlockEnabled\(server, readAdBlockOff\(\), defaultOn\)/,
        'status blokir dibaca lewat kunci per server');
    assert.match(kode, /writeAdBlockOff\(adBlockKeyOf\(server\), off\)/,
        'tombol menulis dengan kunci per server');
    assert.doesNotMatch(kode, /writeAdBlockOff\(server\.id/,
        'kunci mentah `server.id` tidak boleh kembali');
    assert.doesNotMatch(kode, /hasOwnProperty\.call\(saved, server\.id\)/,
        'pembacaan tidak boleh memakai `server.id` mentah');
});
