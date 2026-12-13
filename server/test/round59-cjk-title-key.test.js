/**
 * Kazanime — round59-cjk-title-key.test.js
 * Putaran 59 (23 Okt 2026).
 *
 * Yang dijaga tes ini — `titleKey()` pernah membuang SEMUA huruf non-Latin, sehingga
 * judul Mandarin/Kanji/Hangul/Kiril/Arab menghasilkan kunci kosong. Pemanggil yang memakai
 * hasilnya sebagai kunci dedupe/pencocokan jadi saling menimpa:
 *
 *   1. `getSchedule()` — empat anime CJK BERBEDA mendapat kunci `''` yang sama; hanya yang
 *      pertama bertahan dan sisanya HILANG dari jadwal rilis mingguan.
 *   2. `animeku.latest()` — `byTitle` menyusut jadi satu kunci `''`, lalu episode dari anime
 *      LAIN dipetakan ke kartu seri pertama: slug, URL, dan judulnya ikut salah sehingga
 *      kartu episode itu membuka anime yang berbeda.
 *
 * Perbaikan ada di `server/lib/text.js` (pertahankan huruf dari aksara apa pun), dan
 * `server/providers/match.js::uniqueTitles` sengaja TETAP hanya mengirim judul Latin sebagai
 * kata kunci pencarian — judul CJK tidak bisa dicari di mesin pencari situs sumber, dan
 * membiarkannya lolos akan memakan slot kueri (n=2) milik judul Latin yang bisa ditemukan.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { titleKey } from '../lib/text.js';
import { createRegistry } from '../sources/index.js';
import { TtlCache } from '../lib/cache.js';
import { uniqueTitles as searchTitles } from '../providers/match.js';

const TTL = {
    latestTtlMs: 600000, searchTtlMs: 900000, detailTtlMs: 900000, episodeTtlMs: 900000, scheduleTtlMs: 3600000,
    notFoundTtlMs: 300000, staleMs: 3600000, cdnMaxAge: 600, cdnStale: 1800,
};

const CJK = ['吞噬星空', '斗罗大陆', '鬼滅の刃', '나 혼자만 레벨업'];

test('round59: titleKey membedakan judul non-Latin, bukan mengosongkannya', () => {
    // Inti bug: dulu keempatnya menghasilkan '' dan saling menimpa.
    for (const judul of CJK) {
        assert.ok(titleKey(judul).length > 0, `judul ${judul} tidak boleh jadi kunci kosong`);
    }
    assert.equal(new Set(CJK.map(titleKey)).size, CJK.length, 'tiap judul CJK harus punya kunci sendiri');

    assert.notEqual(titleKey('Ван Пис'), titleKey('ليث'), 'Kiril vs Arab harus beda kunci');

    // Perilaku Latin lama WAJIB utuh: cache, pencocokan, dan bookmark bergantung padanya.
    assert.equal(titleKey('Pokémon'), 'pokemon', 'diakritik tetap dibuang');
    assert.equal(titleKey('Café'), 'cafe');
    assert.equal(titleKey('ONE PIECE'), 'onepiece', 'spasi & besar-kecil diabaikan');
    assert.equal(titleKey('Shingeki no Kyojin'), titleKey('Shingeki-no-Kyojin'), 'tanda baca bukan pembeda');
    assert.equal(titleKey('ＢＬＥＡＣＨ'), 'bleach', 'huruf fullwidth dinormalkan');
    assert.equal(titleKey(''), '', 'teks kosong tetap kosong (pemanggil memakainya sebagai penanda)');
});

test('round59: jadwal rilis tidak membuang anime berjudul non-Latin', async () => {
    const S = {
        id: 'ujicjk',
        name: 'Uji CJK',
        baseUrl: 'https://ujicjk.test',
        policy: { tos: { verdict: 'allowed' }, imagePolicy: 'ok' },
        parseRef: (parts) => (parts.length === 1 ? { slug: parts[0] } : null),
        titleHint: (ref) => ref.slug,
        latest: async () => [],
        search: async () => [],
        getAnime: async () => { throw new Error('tidak dipakai'); },
        getEpisode: async () => { throw new Error('tidak dipakai'); },
        schedule: async () => ({
            0: [
                { title: CJK[0], time: '19:00', slug: 's1', source: 'ujicjk', country: 'CN' },
                { title: CJK[1], time: '20:00', slug: 's2', source: 'ujicjk', country: 'CN' },
                { title: CJK[2], time: '21:00', slug: 's3', source: 'ujicjk', country: 'JP' },
                { title: CJK[3], time: '22:00', slug: 's4', source: 'ujicjk', country: 'JP' },
            ],
        }),
    };
    const r = createRegistry({ adapters: [S], ttl: TTL, cache: new TtlCache() });
    const hasil = (await r.schedule()).data.days[0];

    assert.equal(hasil.length, 4, 'keempat anime berbeda harus tetap ada di jadwal');
    assert.deepEqual(hasil.map((it) => it.slug).sort(), ['s1', 's2', 's3', 's4'],
        'tidak ada anime yang boleh hilang karena kuncinya bertabrakan');
    assert.deepEqual(hasil.map((it) => it.title).sort(), [...CJK].sort(), 'semua judul asli dipertahankan');
});

test('round59: kueri pencarian tetap hanya memakai judul Latin', () => {
    const titles = [CJK[0], 'Swallowed Star', 'Swallowed Star Season 2', 'Xing Chen Bian'];

    // n=2 dipakai anizone & reanime: slot kueri terbatas, jangan dihabiskan judul CJK.
    assert.deepEqual(searchTitles(titles, 2), ['Swallowed Star', 'Swallowed Star Season 2'],
        'judul CJK tidak boleh memakan slot kueri di n=2');
    assert.deepEqual(searchTitles(titles, 4), ['Swallowed Star', 'Swallowed Star Season 2', 'Xing Chen Bian'],
        'judul CJK tidak boleh muncul sebagai kata kunci');
    assert.deepEqual(searchTitles(CJK, 4), [], 'tanpa judul Latin, tak ada yang bisa dicari');
    assert.deepEqual(searchTitles(['Pokémon', 'Pokemon', 'Café'], 4), ['Pokémon', 'Café'],
        'judul Latin beraksen tetap dipakai dan di-dedupe');
});
