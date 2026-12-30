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
shutil.copy(repo / 'styles.css', out / 'styles.css')

for name in re.findall(r'<script src="([\w.]+)\?', html):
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
  // Belum ada database beta: langsung masuk sebagai Koordinator dengan data contoh
  if (!betaStorage.getItem(DB) && !/[?&]db=/.test(location.search) && betaStorage.getItem(SESSION) === null) {
    betaStorage.setItem(SESSION, JSON.stringify({ id: 'koordinator', name: 'Koordinator', role: 'koordinator', hash: 'beta' }));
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
