/* Versi beta: penyimpanan sendiri di browser, tidak pernah memakai data Task Hub asli */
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
