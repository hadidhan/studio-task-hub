"""Buat versi beta: python3 tools/build_beta.py <folder hasil>
Hasilnya disimpan di folder beta/ pada branch main, sehingga tampil di <alamat aplikasi>/beta/.
Beta dan aplikasi asli satu alamat (origin), jadi localStorage HARUS dipisah: semua pemakaiannya diganti betaStorage."""
import datetime, pathlib, re, shutil, sys

repo, out = pathlib.Path(__file__).resolve().parent.parent, pathlib.Path(sys.argv[1])
shutil.rmtree(out, ignore_errors=True)
out.mkdir(parents=True)
html = (repo / 'index.html').read_text()
ver = re.search(r'app\.js\?v=(\d+)', html)[1]
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d%H%M')  # paksa browser mengambil file baru

def sub1(pattern, repl, text):
    text, n = re.subn(pattern, repl, text, count=1, flags=re.S)
    assert n == 1, f'tidak ketemu: {pattern}'
    return text

html = re.sub(r'\?v=\d+', f'?v={stamp}', html)
html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)  # beta tidak dipasang sebagai aplikasi terpisah
html = html.replace('"icons/', '"../icons/')
html = sub1(r'<title>.*?</title>', '<title>Task Hub Beta</title>\n  <meta name="robots" content="noindex" />', html)
html = sub1(r'(<body[^>]*>)', lambda m: m[1] + f'''
<div data-no-i18n style="position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;justify-content:center;padding:8px 14px;background:#2d274b;color:#fff;font-size:.85rem">
  <span id="beta-info"><b>Beta v{ver}</b>. Terpisah dari Task Hub tim.</span>
  <button type="button" id="beta-reset" style="background:none;border:0;padding:6px;color:#fff;font:inherit;text-decoration:underline;cursor:pointer">Ulang dari awal</button>
</div>''', html)
html = sub1(r'<script src="config\.js', f'<script src="beta.js?v={stamp}"></script>\n  <script src="config.js', html)
(out / 'index.html').write_text(html)
for css in ('styles.css', 'kanvas.css', 'cozy.css'):
    shutil.copy(repo / css, out / css)

for name in re.findall(r'<script src="([\w.-]+)\?', html):
    if name == 'beta.js':
        continue
    js = re.sub(r'(?<![\w.])(window\.)?localStorage\b', 'betaStorage', (repo / name).read_text())
    js = js.replace("'icons/", "'../icons/")
    if name == 'app.js':
        js = sub1(r"navigator\.serviceWorker\.register\('sw\.js'\)", 'Promise.resolve()', js)
    assert 'localStorage' not in js and 'sessionStorage' not in js and 'indexedDB' not in js, name
    (out / name).write_text(js)

(out / 'beta.js').write_text(r'''/* Versi beta: penyimpanan sendiri di browser, tidak pernah memakai data Task Hub asli */
(function () {
  const PRE = 'beta:', DB = 'studio_task_hub_sheets_url_v1', LAST = 'studio_task_hub_last_db_v1', SESSION = 'studio_task_hub_session_v1';
  const real = window.localStorage;
  const $ = (id) => document.getElementById(id);
  window.betaStorage = {
    getItem: (k) => real.getItem(PRE + k),
    removeItem: (k) => real.removeItem(PRE + k),
    setItem: (k, v) => {
      // Database Task Hub asli yang dikenal browser ini ditolak
      if ((k === DB || k === LAST) && v && (v === real.getItem(DB) || v === real.getItem(LAST))) {
        $('beta-info').textContent = '⚠ Itu database Task Hub tim, jadi tidak disambungkan. Beta perlu database sendiri.';
        return;
      }
      real.setItem(PRE + k, v);
    },
  };
  if (betaStorage.getItem('studio-ui-lang') === null) betaStorage.setItem('studio-ui-lang', 'id');
  // Spreadsheet salinan masih memuat alamat Drive tim, jadi beta hanya boleh menghubungi database-nya sendiri
  const fetchAsli = window.fetch.bind(window);
  window.fetch = (u, o) => (/^https:\/\/script\.google\.com\//.test(String((u && u.url) || u)) && String((u && u.url) || u).split('?')[0] !== getSheetsUrl()
    ? Promise.reject(new Error('Penyimpanan file dimatikan di versi beta, supaya Drive tim tidak tersentuh.')) : fetchAsli(u, o));
  // Belum ada database beta: isi data contoh sekali, lalu masuk lewat halaman login
  const STORE = 'studio_task_hub_state_v1', CONTOH = 'contoh-cozy-5';
  const hari = (n) => { const d = new Date(Date.now() - 6 * 36e5); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
  const lalu = (n) => Date.now() - n * 864e5;
  // Perjalanan tahap tiap project contoh: [tahap, dimulai berapa hari lalu], lalu hambatannya
  const ALUR = {
    c1: [['queue', 22], ['sketsa', 12], ['lineart', 4]], c2: [['queue', 16], ['sketsa', 7]], c3: [['queue', 20], ['sketsa', 12], ['lineart', 6], ['finishing', 1]], c4: [['queue', 11]],
    c5: [['queue', 14], ['sketsa', 9], ['lineart', 3]], c6: [['queue', 38], ['sketsa', 26], ['lineart', 16], ['finishing', 8], ['done', 4]], c7: [['queue', 9], ['sketsa', 5], ['lineart', 2]],
  };
  const HAMBAT = { c2: ['Banyak revisi', 'Pose diganti dua kali', 'sketsa', 4], c4: ['Menunggu client', 'Referensi pose belum dikirim', 'queue', 6], c5: ['Pengerja penuh', 'Dikerjakan setelah emote Yori', 'sketsa', 8, 4] };
  const jalan = (id) => ({ alur: (ALUR[id] || []).map(([t, n]) => ({ t, at: lalu(n) })), ...(HAMBAT[id] ? { hambatan: [HAMBAT[id]].map(([alasan, catatan, tahap, m, b]) => ({ alasan, catatan, tahap, mulai: lalu(m), ...(b ? { beres: lalu(b) } : {}) })) } : {}) });
  function contoh() {
    const kartu = (id, title, marketId, service, subtype, worker, due, diam, status, stage, progress, text) => ({
      id: 'cth_' + id, title, marketId, service, subtype, scopes: ['Half body'], desc: 'Contoh catatan client.', due: due === null ? '' : hari(due), pic: 'admin', workers: [worker],
      status, stage, progress, createdAt: lalu(diam + 6), lastAct: lalu(diam), lastActBy: worker, log: [{ at: lalu(diam), by: worker, text }], ...jalan(id),
    });
    const task = (id, title, assignee, date, more) => ({ id: 'cth_' + id, title, desc: '', role: assignee, assignee, date, kpiId: '', done: false, isRoutine: false, ...more });
    const langkah = (id, title, assignee, kpiId, done) => ({ id: 'cth_' + id, title, desc: '', role: assignee, assignee, kpiId, scheduledDate: '', done, ...(done ? { doneAt: hari(-1) } : {}) });
    const PASAR = ['A', 'B', 'C', 'D'].map((n) => ({ id: 'cth_ps' + n, name: 'Market ' + n, url: '', color: '#7a55f0', type: 'komisi', icon: '🛒', ownerId: 'admin' }));
    return {
      markets: PASAR,
      targets: [...PASAR.map((m) => ({ id: m.id + 't', title: 'Target ' + m.name, category: 'marketing', marketId: m.id, kind: 'task', amount: 0, month: hari(0).slice(0, 7), desc: '' })),
        { id: 'cth_t1', title: 'Pemasukan Etsy $800', category: 'finansial', marketId: 'etsy', kind: 'income', amount: 800, month: hari(0).slice(0, 7), desc: '' },
        { id: 'cth_t2', title: 'Semua project selesai tepat waktu', category: 'produksi', marketId: '', kind: 'task', amount: 0, month: hari(0).slice(0, 7), desc: '' },
        { id: 'cth_t3', title: '5 order baru di VGen', category: 'marketing', marketId: 'vgen', kind: 'task', amount: 0, month: hari(0).slice(0, 7), desc: 'Selesaikan semua task-nya untuk mencoba perayaan puncak.' }],
      kpis: [
        { v: 2, id: 'cth_k1', title: '8 listing baru di Etsy', desc: '', targetId: 'cth_t1', category: 'finansial', marketId: 'etsy', pic: 'admin', deadline: hari(5) },
        { v: 2, id: 'cth_k2', title: 'Lineart selesai 3 hari sebelum deadline', desc: '', targetId: 'cth_t2', category: 'produksi', marketId: '', pic: 'ilustrator', deadline: hari(8) },
        { v: 2, id: 'cth_k3', title: 'Cek progres tim tiap minggu', desc: '', targetId: 'cth_t2', category: 'produksi', marketId: '', pic: 'koordinator', deadline: hari(10) },
        { v: 2, id: 'cth_k4', title: 'Portfolio VGen diperbarui', desc: '', targetId: 'cth_t3', category: 'marketing', marketId: 'vgen', pic: 'admin', deadline: hari(2) },
        { v: 2, id: 'cth_k5', title: 'Promosi 3 kali di media sosial', desc: '', targetId: 'cth_t3', category: 'marketing', marketId: 'vgen', pic: 'koordinator', deadline: hari(6) },
      ],
      weeklyTasks: [
        langkah('w1', 'Buat 2 listing baru', 'admin', 'cth_k1', false), langkah('w2', 'Riset kata kunci listing', 'admin', 'cth_k1', true),
        langkah('w3', 'Lineart Mika', 'ilustrator', 'cth_k2', false), langkah('w4', 'Rapikan jadwal produksi', 'koordinator', 'cth_k3', false),
        langkah('w5', 'Pilih 10 karya terbaik', 'admin', 'cth_k4', true), langkah('w6', 'Ganti gambar depan halaman VGen', 'admin', 'cth_k4', true),
        langkah('w7', 'Tulis teks promosi', 'koordinator', 'cth_k5', true), langkah('w8', 'Unggah promosi pertama', 'koordinator', 'cth_k5', false),
      ],
      dailyTasks: [
        task('d1', 'Review sketsa emote', 'koordinator', hari(-1), { progress: 50 }), task('d2', 'Update harga paket di Etsy', 'admin', hari(-1)),
        task('d3', 'Revisi rambut Luma', 'ilustrator', hari(-1), { progress: 60, wfCardId: 'cth_c1' }), task('d4', 'Sketsa Kaito', 'ilustrator', hari(0)),
      ],
      wfCards: [
        kartu('c1', 'Luma', 'vgen', 'ilustrasi', '', 'ilustrator', -1, 1, 'wip', 'lineart', 60, 'Lineart selesai'),
        kartu('c2', 'Nara', 'etsy', 'vtuber', 'Art only (no rigging)', 'ilustrator', 3, 1, 'wip', 'sketsa', 35, 'Sketsa disetujui client'),
        kartu('c3', 'Yori', 'etsy', 'emote', '', 'admin', 4, 0, 'wip', 'finishing', 85, '5 dari 6 emote selesai'),
        kartu('c4', 'Kaito', 'vgen', 'vtuber', 'Rigging biasa', 'ilustrator', 20, 5, 'queue', 'sketsa', 0, 'Brief diterima'),
        kartu('c5', 'Mika', 'etsy', 'ilustrasi', '', 'ilustrator', 14, 1, 'wip', 'lineart', 45, 'Lineart berjalan'),
        kartu('c6', 'Sena', 'etsy', 'emote', '', 'admin', -3, 4, 'done', 'finishing', 100, 'File akhir dikirim'),
        { ...kartu('c7', 'Hana', 'vgen', 'ilustrasi', '', 'ilustrator', 2, 0, 'wip', 'lineart', 55, 'Lineart dikirim ke client'), prio: true, contact: 'Discord: hana', workers: ['ilustrator', 'koordinator'],
          revisions: [{ id: 'cth_r1', text: 'Poni sedikit lebih pendek @ilustrator', files: [], at: lalu(0.1), by: 'admin', done: false, mentions: ['ilustrator'] }] },
      ],
      wfComments: [
        { id: 'cth_m1', cardId: 'cth_c7', by: 'ilustrator', at: lalu(1.1), text: 'Sketsa sudah disetujui client @admin', mentions: ['admin'] },
        { id: 'cth_m2', cardId: 'cth_c7', by: 'admin', at: lalu(0.3), text: 'Bagus. Lanjut lineart dulu ya.', mentions: [] },
        { id: 'cth_m3', cardId: 'cth_c7', by: 'ilustrator', at: lalu(0.05), text: 'Minta cek warnanya sebelum finishing @koordinator', mentions: ['koordinator'] },
      ],
      wfFiles: [{ id: 'cth_f1', cardId: 'cth_c7', by: 'ilustrator', at: lalu(0.2), name: 'lineart hana.png', url: '', kind: 'link',
        src: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><path fill="#f3e3d3" d="M0 0h400v300H0z"/><g fill="none" stroke="#3a3350" stroke-width="5" stroke-linecap="round"><path d="M130 150q0-90 70-90t70 90q0 80-70 80t-70-80Z"/><path d="M130 150q50-10 70-60 20 50 70 60M172 165v12M228 165v12M185 200q15 10 30 0"/></g></svg>') }],
    };
  }
  const tambah = (state) => {
    Object.entries(contoh()).forEach(([k, l]) => { const a = (state[k] = state[k] || []); l.forEach((x) => { const y = a.find((y) => y.id === x.id); if (!y) a.push(x); else if (x.alur && !y.alur) Object.assign(y, { alur: x.alur, ...(x.hambatan ? { hambatan: x.hambatan } : {}) }); }); });
    state.kpis.forEach((k) => { if (/^cth_k[23]$/.test(k.id) && !k.targetId) k.targetId = 'cth_t2'; });
    return state;
  };
  if (!betaStorage.getItem(DB) && !/[?&]db=/.test(location.search)) {
    let lama = null;
    try { lama = JSON.parse(betaStorage.getItem(STORE)); } catch (e) {}
    if (!lama) document.addEventListener('DOMContentLoaded', () => { const asli = window.createDefaultState; window.createDefaultState = async () => tambah(await asli()); });
    else if (!betaStorage.getItem(CONTOH)) real.setItem(PRE + STORE, JSON.stringify(tambah(lama)));
    if (!betaStorage.getItem(CONTOH)) {
      if (!betaStorage.getItem('contoh-cozy')) betaStorage.removeItem(SESSION);
      betaStorage.setItem(CONTOH, '1');
      // Tanpa catatan lonceng, sebutan contoh dianggap sudah dibaca
      ['koordinator', 'admin', 'ilustrator'].forEach((i) => { const k = 'studio_task_hub_mentions_v1_' + i; if (!betaStorage.getItem(k)) betaStorage.setItem(k, '{"read":[],"notified":[]}'); });
    }
  }
  // Data contoh tidak punya anggota tim yang asli: nama di script Input Massal dibuatkan anggota contoh sebelum diperiksa
  document.addEventListener('click', (e) => {
    if (e.target.id !== 'bulk-check-btn' || getSheetsUrl()) return;
    let data;
    try { data = bulkInput.parseScript($('bulk-input').value); } catch (err) { return; } // kesalahan JSON ditampilkan oleh Periksa
    const names = ['market', 'kpi', 'rutin', 'task'].flatMap((sec) => (Array.isArray(data[sec]) ? data[sec] : []))
      .flatMap((x) => (x ? [x.pic, x.untuk, x.pj] : [])).filter((n) => typeof n === 'string' && n.trim()).map((n) => n.trim());
    const added = [];
    names.forEach((name) => {
      if (appState.users.some((u) => u.id === name || u.name.toLowerCase() === name.toLowerCase())) return;
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      appState.users.push({ id: appState.users.some((u) => u.id === id) ? uid('usr') : id, name, role: 'admin', passwordHash: '' });
      added.push(name);
    });
    if (!added.length) return;
    syncToCloudIfConfigured();
    renderAll();
    showToast(`Anggota contoh ditambahkan: ${added.join(', ')}`, 5000);
  }, true);
  $('beta-reset').addEventListener('click', (e) => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = '1'; e.target.textContent = 'Yakin? Klik lagi untuk menghapus data beta di browser ini'; return; }
    Object.keys(real).filter((k) => k.startsWith(PRE)).forEach((k) => real.removeItem(k));
    location.reload();
  });
})();
''')
print('Beta v' + ver, 'dibuat di', out)
