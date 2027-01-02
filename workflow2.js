/* ==========================================================================
   v52 — Workflow baru (daftar per market, bukan papan Trello)
   New → antrian per market → Completed. Kode papan lama tetap ada di app.js;
   buka lagi dengan menambah ?wf=lama di alamat aplikasi (kembali: ?wf=baru).
   ========================================================================== */
(function () {
  if (/[?&]wf=lama\b/.test(location.search)) { try { localStorage.setItem('wf_legacy', '1'); } catch (e) { /* abaikan */ } }
  if (/[?&]wf=baru\b/.test(location.search)) { try { localStorage.removeItem('wf_legacy'); } catch (e) { /* abaikan */ } }
  let legacy = false;
  try { legacy = localStorage.getItem('wf_legacy') === '1'; } catch (e) { /* abaikan */ }
  if (legacy) return;

  const DAY = 86400000;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHTML(String(s == null ? '' : s));
  const ui = { market: 'all', q: '', mine: false, doneAll: false };

  /* ---------- pengaturan (disimpan di wfBriefItems, id 'wfcfg') ---------- */
  const DEF = {
    services: [
      { id: 'vtuber', label: 'VTuber', icon: '🎭', subs: ['Art only (no rigging)', 'Rigging biasa', 'Advance rigging'] },
      { id: 'pngtuber', label: 'PNGTuber', icon: '🐸', subs: ['Plus', 'Remix', 'Rigging biasa', 'Advance rigging'] },
      { id: 'emote', label: 'Emote', icon: '😀', subs: [] },
      { id: 'ilustrasi', label: 'Ilustrasi', icon: '🎨', subs: [] },
      { id: 'lainnya', label: 'Lainnya', icon: '✨', subs: [] },
    ],
    scopes: ['Headshot', 'Bust up', 'Half body', 'Knee up', 'Full body', '+ Background'],
    toggles: ['Butuh 2 outfit', 'Ekspresi tambahan', 'Komersial', 'File PSD'],
    stages: [{ id: 'sketsa', title: 'Sketsa' }, { id: 'lineart', title: 'Lineart & Warna' }, { id: 'finishing', title: 'Finishing' }],
    rules: '• Kirim update progres tiap 2–3 hari.\n• Format akhir: PSD per layer + preview PNG.\n• Hubungi koordinator bila ada kendala deadline.',
  };
  function cfgItem() { return (appState.wfBriefItems || []).find((i) => i.id === 'wfcfg'); }
  function cfg() {
    const c = cfgItem() || {};
    return {
      services: c.services && c.services.length ? c.services : DEF.services,
      scopes: c.scopes && c.scopes.length ? c.scopes : DEF.scopes,
      toggles: c.toggles || DEF.toggles,
      stages: c.stages && c.stages.length ? c.stages : DEF.stages,
      rules: c.rules != null ? c.rules : DEF.rules,
    };
  }
  /* Batas hari: urgent (due, diam) dan macet. Disimpan bersama pengaturan workflow, jadi berlaku untuk semua anggota */
  const batas = () => ({ due: 4, diam: 3, macet: 5, ...((cfgItem() || {}).batas || {}) });
  function setBatas(k, v) { const i = ensureCfgItem(); i.batas = { ...batas(), [k]: v }; save(); }
  const svcOf = (id) => cfg().services.find((s) => s.id === id);

  /* ---------- status kartu ---------- */
  function stat(c) {
    if (c.status) return c.status;
    const st = wfStagesSorted();
    const i = st.findIndex((s) => s.id === c.stageId);
    if (st.length > 1 && i === st.length - 1) return 'done';
    if (i <= 0) return 'new';
    return 'wip';
  }
  function stageOf(c) {
    const stages = cfg().stages;
    if (c.stage && stages.some((s) => s.id === c.stage)) return c.stage;
    const legacy = (appState.wfStages || []).find((s) => s.id === c.stageId);
    const m = legacy && stages.find((s) => s.title.toLowerCase() === String(legacy.title).toLowerCase());
    return (m || stages[0] || {}).id || '';
  }
  function stageTitle(c) {
    const s = stat(c);
    if (s === 'queue') return 'Antrian';
    if (s === 'done') return 'Selesai';
    const t = cfg().stages.find((x) => x.id === stageOf(c));
    return t ? t.title : 'Dikerjakan';
  }
  const REQ = [['title', 'Nama client'], ['marketId', 'Market'], ['service', 'Service'], ['scopes', 'Cakupan gambar'], ['due', 'Deadline'], ['desc', 'Catatan']];
  function missing(c) {
    return REQ.filter(([k]) => { const v = c[k]; return Array.isArray(v) ? !v.length : !String(v || '').trim(); }).map((x) => x[1]);
  }
  function lastAct(c) {
    let t = Math.max(c.lastAct || 0, c.createdAt || 0);
    wfCommentsOf(c.id).forEach((m) => { t = Math.max(t, m.at || 0); });
    (appState.wfFiles || []).forEach((f) => { if (f.cardId === c.id) t = Math.max(t, f.at || 0); });
    return t;
  }
  function stale(c) {
    const s = stat(c);
    return (s === 'queue' || s === 'wip') && !c.paused && Date.now() - lastAct(c) >= batas().diam * DAY;
  }
  const subsOf = (c) => String(c.subtype || '').split(' + ').filter(Boolean);
  function detailsOf(c) {
    if (!c.details) c.details = (c.opts || []).map((o) => ({ label: o, value: '' }));
    return c.details;
  }
  function ensureCfgItem() {
    let item = cfgItem();
    if (!item) { item = { id: 'wfcfg', cardId: '__cfg', type: 'config' }; appState.wfBriefItems.push(item); }
    return item;
  }
  const activeRevs = (c) => (c.revisions || []).filter((r) => !r.done);
  const fmtDate = (iso) => { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }); };
  const fmtTime = (t) => new Date(t).toLocaleString(uiLocale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const progColor = (p) => (p <= 0 ? '' : p <= 30 ? '#ffb84d' : p <= 55 ? '#ffd24d' : p <= 85 ? '#8fd16b' : '#3fbf7f');
  const marketOf = (c) => getMarkets().find((m) => m.id === c.marketId);
  /* ---------- client & repeat order ---------- */
  const clientKey = (c) => String((c && c.title) || '').trim().toLowerCase();
  /** semua order dari client yang sama (urut tanggal dibuat) */
  function ordersOf(c) {
    const k = clientKey(c); if (!k) return [c];
    const list = appState.wfCards.filter((x) => clientKey(x) === k);
    if (!list.includes(c)) list.push(c);
    return list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }
  const orderRank = (c) => ordersOf(c).indexOf(c) + 1;
  function clientNames() {
    const seen = new Map();
    appState.wfCards.forEach((c) => { const t = String(c.title || '').trim(); if (t && !seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t); });
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }
  /** pasang file dari kartu lain sebagai tautan (file Drive yang sama, tanpa unggah ulang) */
  function linkFilesTo(card, files) {
    const have = new Set(wfFilesOf(card).map((f) => driveIdOf(f.url) || f.url || f.src));
    const map = {};
    files.forEach((f) => {
      const key = driveIdOf(f.url) || f.url || f.src;
      if (!key || have.has(key)) return;
      const id = uid('wfl');
      appState.wfFiles.push({ id, cardId: card.id, by: currentUser.id, at: Date.now(), name: f.name, url: f.url, src: f.src, size: f.size || 0, kind: 'link', linkedFrom: f.cardId });
      have.add(key); map[f.id] = id;
    });
    return map;
  }
  /** salin isi kanvas Milanote ke kartu lain (id baru, gambar tetap memakai link yang sama) */
  function copyCanvas(from, to) {
    const items = (appState.wfBriefItems || []).filter((i) => i.cardId === from.id && i.type !== 'config');
    const ids = {};
    items.forEach((i) => { ids[i.id] = uid('cv'); });
    items.forEach((i) => {
      const n = JSON.parse(JSON.stringify(i));
      n.id = ids[i.id]; n.cardId = to.id;
      ['col', 'board', 'from', 'to'].forEach((k) => { if (n[k]) n[k] = ids[n[k]] || ''; if (n[k] === '') delete n[k]; });
      if (n.type === 'arrow' && ((i.from && !n.from) || (i.to && !n.to))) return;
      appState.wfBriefItems.push(n);
    });
    return items.length;
  }

  /** buat order baru dari order lama; opt: spec, notes, team, canvas, files */
  function createRepeat(src, opt) {
    const n = {
      id: uid('wf'), title: src.title, marketId: src.marketId, service: '', subtype: '', scopes: [], opts: [], desc: '', due: '', contact: '',
      pic: currentUser.id, workers: [], status: 'new', progress: 0, revisions: [], createdAt: Date.now(), createdBy: currentUser.id, order: 1, stageId: '',
      repeatOf: src.id, orderNo: ordersOf(src).length + 1,
    };
    if (opt.spec) { n.service = src.service || ''; n.subtype = src.subtype || ''; n.scopes = (src.scopes || []).slice(); n.opts = (src.opts || []).slice(); n.details = JSON.parse(JSON.stringify(detailsOf(src))); }
    if (opt.notes) { n.desc = src.desc || ''; n.contact = src.contact || ''; }
    if (opt.team) { n.pic = src.pic || currentUser.id; n.workers = (src.workers || []).slice(); }
    n.lastAct = Date.now(); n.lastActBy = currentUser.id;
    n.log = [{ at: Date.now(), by: currentUser.id, text: `Repeat order dari order ke-${orderRank(src)}` }];
    appState.wfCards.push(n);
    const map = linkFilesTo(n, opt.files);
    if (src.refNotes) { n.refNotes = {}; Object.keys(map).forEach((k) => { if (src.refNotes[k]) n.refNotes[map[k]] = src.refNotes[k]; }); }
    if (src.briefRefs) n.briefRefs = src.briefRefs.map((k) => map[k]).filter(Boolean);
    if (src.thumb && map[src.thumb]) n.thumb = map[src.thumb];
    if (opt.canvas) copyCanvas(src, n);
    return n;
  }

  function openRepeat(src) {
    const imgs = imgFiles(src), others = wfFilesOf(src).filter((f) => !isImg(f));
    const cvN = (appState.wfBriefItems || []).filter((i) => i.cardId === src.id && i.type !== 'config').length;
    const pick = new Set(imgs.map((f) => f.id));
    const o = document.createElement('div');
    o.className = 'w2-ov w2-ov2';
    o.innerHTML = `<div class="w2-modal w2-rp"><div class="w2-top"><button type="button" class="w2-x" data-r="x">✕</button><b class="w2-rp-t">🔁 Repeat order — ${esc(src.title)}</b><span class="w2-sp"></span><button type="button" class="w2-btn go" data-r="ok">Buat order baru</button></div>
      <div class="w2-rp-b">
        <p class="w2-muted">Order baru dibuat di <b>New</b> dengan client & market yang sama. Deadline, progres, dan revisi mulai dari awal. File yang dibawa hanya ditautkan (tidak diunggah ulang); file asli tetap di order lama.</p>
        <h4>Gambar referensi ${imgs.length ? `<button type="button" class="w2-btn sm" data-r="all">Pilih semua / kosongkan</button>` : ''}</h4>
        <div class="w2-thgrid">${imgs.map((f) => `<button type="button" class="w2-thopt on" data-pf="${esc(f.id)}" title="${esc(f.name)}"><img src="${esc(imgSrc(f, 160))}" alt="" referrerpolicy="no-referrer" /></button>`).join('') || '<span class="w2-muted" style="grid-column:1/-1">Order ini belum punya gambar.</span>'}</div>
        <label class="w2-ck"><input type="checkbox" id="rp-files" ${others.length ? 'checked' : 'disabled'} /> File lain (${others.length})</label>
        <label class="w2-ck"><input type="checkbox" id="rp-cv" ${cvN ? 'checked' : 'disabled'} /> Kanvas Milanote (${cvN} elemen) — disalin, bisa diedit tanpa mengubah kanvas lama</label>
        <label class="w2-ck"><input type="checkbox" id="rp-spec" checked /> Service, tipe, cakupan gambar & detail tambahan</label>
        <label class="w2-ck"><input type="checkbox" id="rp-notes" checked /> Catatan client & kontak</label>
        <label class="w2-ck"><input type="checkbox" id="rp-team" checked /> PIC & pengerja</label>
      </div></div>`;
    document.body.appendChild(o);
    const esc1 = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', esc1, true);
    const close = () => { document.removeEventListener('keydown', esc1, true); o.remove(); };
    o.addEventListener('pointerdown', (e) => { if (e.target === o) close(); });
    o.querySelector('[data-r=x]').addEventListener('click', close);
    o.querySelectorAll('[data-pf]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.pf; if (pick.has(id)) pick.delete(id); else pick.add(id); b.classList.toggle('on', pick.has(id)); }));
    o.querySelector('[data-r=all]')?.addEventListener('click', () => {
      const on = pick.size < imgs.length; pick.clear(); if (on) imgs.forEach((f) => pick.add(f.id));
      o.querySelectorAll('[data-pf]').forEach((b) => b.classList.toggle('on', pick.has(b.dataset.pf)));
    });
    o.querySelector('[data-r=ok]').addEventListener('click', () => {
      const ck = (id) => o.querySelector('#' + id).checked;
      const n = createRepeat(src, { spec: ck('rp-spec'), notes: ck('rp-notes'), team: ck('rp-team'), canvas: ck('rp-cv'), files: imgs.filter((f) => pick.has(f.id)).concat(ck('rp-files') ? others : []) });
      save(); close(); renderWf2(); openCard(n);
      showToast(`Order ke-${n.orderNo} untuk ${n.title} dibuat ✅`);
    });
  }

  /** ambil file dari order lain client yang sama */
  function openPickPrev(card, onDone) {
    const prev = ordersOf(card).filter((c) => c !== card);
    const have = new Set(wfFilesOf(card).map((f) => driveIdOf(f.url) || f.url || f.src));
    const groups = prev.map((c) => ({ c, files: wfFilesOf(c).filter((f) => !f.legacy && !have.has(driveIdOf(f.url) || f.url || f.src)) })).filter((g) => g.files.length);
    const pick = new Set();
    const o = document.createElement('div');
    o.className = 'w2-ov w2-ov2';
    o.innerHTML = `<div class="w2-modal w2-rp"><div class="w2-top"><button type="button" class="w2-x" data-r="x">✕</button><b class="w2-rp-t">♻ Ambil dari order sebelumnya</b><span class="w2-sp"></span><button type="button" class="w2-btn go" data-r="ok" disabled>Tambahkan</button></div>
      <div class="w2-rp-b">${groups.map((g) => `<h4>Order ke-${orderRank(g.c)} · ${esc(g.c.createdAt ? fmtTime(g.c.createdAt) : '')}${g.c.subtype ? ' · ' + esc(g.c.subtype) : ''}</h4>
        <div class="w2-thgrid">${g.files.map((f) => `<button type="button" class="w2-thopt" data-pf="${esc(f.id)}" title="${esc(f.name)}">${isImg(f) ? `<img src="${esc(imgSrc(f, 160))}" alt="" referrerpolicy="no-referrer" />` : `<span class="w2-fi">${wfFileIcon(f.name)}<small>${esc(f.name)}</small></span>`}</button>`).join('')}</div>`).join('') || '<p class="w2-muted">Tidak ada file lain dari order sebelumnya (atau semua sudah ditautkan).</p>'}
      <p class="w2-muted">File hanya ditautkan, tidak diunggah ulang. Menghapusnya dari kartu ini tidak menghapus file asli.</p></div></div>`;
    document.body.appendChild(o);
    const esc1 = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', esc1, true);
    const close = () => { document.removeEventListener('keydown', esc1, true); o.remove(); };
    const okb = o.querySelector('[data-r=ok]');
    o.addEventListener('pointerdown', (e) => { if (e.target === o) close(); });
    o.querySelector('[data-r=x]').addEventListener('click', close);
    o.querySelectorAll('[data-pf]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.pf; if (pick.has(id)) pick.delete(id); else pick.add(id); b.classList.toggle('on', pick.has(id)); okb.disabled = !pick.size; okb.textContent = pick.size ? `Tambahkan (${pick.size})` : 'Tambahkan'; }));
    okb.addEventListener('click', () => {
      const all = groups.flatMap((g) => g.files).filter((f) => pick.has(f.id));
      const n = Object.keys(linkFilesTo(card, all)).length;
      touch(card, `${n} file diambil dari order sebelumnya`);
      close(); onDone && onDone(); showToast(`${n} file ditautkan ♻`);
    });
  }

  function save() { syncToCloudIfConfigured(); }
  function touch(c, text) {
    c.lastAct = Date.now();
    c.lastActBy = currentUser.id;
    if (text) { c.log = c.log || []; c.log.push({ at: Date.now(), by: currentUser.id, text }); if (c.log.length > 80) c.log.shift(); }
    catatAlur(c);
    save();
  }

  /* ---------- perjalanan tahap dan hambatan ----------
     alur: [{ t: tahap, at }] tahap yang pernah dilewati. t = 'queue', id tahap, atau 'done'
     hambatan: [{ alasan, catatan, tahap, mulai, beres }]
     Keduanya selalu diganti dengan daftar baru, supaya urungkan cukup menyimpan yang lama */
  const hariSama = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const tahapKini = (c) => { const s = stat(c); return s === 'wip' ? stageOf(c) : s; };
  /** Kartu lama dan perubahan dari versi lama dibaca dari catatan aktivitasnya */
  function alurOf(c) {
    const a = (c.alur || []).slice(), T = cfg().stages, mulai = (T[0] || {}).id || '', sejak = a.length ? a[a.length - 1].at : 0;
    const add = (t, at) => {
      const l = a[a.length - 1];
      if (!t || t === 'new' || (l && l.t === t)) return;
      if (l && hariSama(l.at, at)) { a.pop(); const p = a[a.length - 1]; if (p && p.t === t) return; at = l.at; } // pindah lagi di hari yang sama: menggantikan
      a.push({ t, at });
    };
    (c.log || []).forEach((l) => {
      const x = String(l.text || ''), m = /^Tahap → (.+)$/.exec(x), akhir = (a[a.length - 1] || {}).t;
      if (!(l.at > sejak)) return;
      if (/^(Dipindah ke antrian|Brief lengkap|Kartu dibuat.*antrian)/.test(x)) add('queue', l.at);
      else if (x === 'Mark as Completed') add('done', l.at);
      else if (x === 'Mark as On Progress' || (/^Progres digeser/.test(x) && (!akhir || akhir === 'queue'))) add(mulai, l.at);
      else if (m) add((T.find((s) => s.title === m[1]) || {}).id, l.at);
    });
    const kini = tahapKini(c);
    add(kini, (kini === 'done' && c.doneAt) || (a.length ? c.lastAct : c.createdAt) || Date.now());
    return a;
  }
  const hambatOf = (c) => (c.hambatan || []).find((h) => !h.beres);
  /** Hambatan yang baru dicatat hari ini dianggap salah pencet, jadi tidak masuk riwayat */
  function bereskan(c) { const now = Date.now(); if (hambatOf(c)) c.hambatan = c.hambatan.filter((h) => h.beres || !hariSama(h.mulai, now)).map((h) => (h.beres ? h : { ...h, beres: now })); }
  function catatAlur(c) {
    if (stat(c) === 'new') return;
    const dulu = (c.alur || []).slice(-1)[0], a = alurOf(c), kini = a[a.length - 1];
    c.alur = a;
    if (dulu && kini && dulu.t !== kini.t) bereskan(c);
  }
  /** Hari kalender sejak waktu itu */
  const umur = (at, sampai) => Math.max(0, Math.round((new Date(sampai || Date.now()).setHours(12, 0, 0, 0) - new Date(at).setHours(12, 0, 0, 0)) / DAY));
  /** Terakhir bergerak: saat tahapnya dimulai, atau saat hambatan terakhirnya beres */
  const gerak = (c) => Math.max((alurOf(c).slice(-1)[0] || {}).at || c.createdAt || Date.now(), ...(c.hambatan || []).map((h) => h.beres || 0));
  const macet = (c) => !c.paused && ((stat(c) === 'wip' && (!!hambatOf(c) || umur(gerak(c)) >= batas().macet)) || (stat(c) === 'queue' && !!hambatOf(c)));
  function setHambatan(c, alasan, catatan) {
    const h = hambatOf(c);
    if (!alasan) { if (!h) return; bereskan(c); touch(c, 'Hambatan sudah beres'); return; }
    const teks = String(catatan == null ? (h ? h.catatan : '') : catatan).trim();
    if (h) c.hambatan = c.hambatan.map((x) => (x === h ? { ...h, alasan, catatan: teks } : x));
    else c.hambatan = (c.hambatan || []).concat({ alasan, catatan: teks, tahap: tahapKini(c), mulai: macet(c) ? gerak(c) : Date.now() });
    touch(c, `Terhambat: ${alasan}${teks ? '. ' + teks : ''}`);
  }

  /* ---------- gambar / thumbnail ---------- */
  const isImg = (f) => /\.(png|jpe?g|gif|webp|bmp)$/i.test(f.name || '') && (f.url || f.src);
  function imgSrc(f, sz) {
    if (!f) return '';
    if (f.src) return f.src;
    const m = /\/d\/([\w-]+)|[?&]id=([\w-]+)/.exec(f.url || '');
    return m ? `https://drive.google.com/thumbnail?id=${m[1] || m[2]}&sz=w${sz || 400}` : '';
  }
  const imgFiles = (c) => wfFilesOf(c).filter(isImg);

  /* ---------- pratinjau & unduh file langsung di aplikasi ---------- */
  const driveId = (f) => { const m = /\/d\/([\w-]+)|[?&]id=([\w-]+)/.exec((f && f.url) || ''); return m ? m[1] || m[2] : ''; };
  const dlUrl = (f) => { const id = driveId(f); return id ? `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t` : f.url || f.src || '#'; };
  const isVid = (f) => /\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name || '');
  function previewFile(list, idx) {
    let i = Math.max(0, idx);
    const o = document.createElement('div');
    o.className = 'fv-ov';
    document.body.appendChild(o);
    const close = () => { window.removeEventListener('keydown', key, true); o.remove(); };
    const go = (d) => { i = (i + d + list.length) % list.length; draw(); };
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'ArrowRight' && list.length > 1) { e.preventDefault(); e.stopPropagation(); go(1); }
      else if (e.key === 'ArrowLeft' && list.length > 1) { e.preventDefault(); e.stopPropagation(); go(-1); }
    };
    window.addEventListener('keydown', key, true); // window: berjalan sebelum penutup popup kartu
    function draw() {
      const f = list[i], id = driveId(f);
      let body;
      if (isImg(f)) body = `<img class="fv-img" src="${esc(f.src || (id ? `https://drive.google.com/thumbnail?id=${id}&sz=w2400` : f.url))}" alt="" referrerpolicy="no-referrer" />`;
      else if (id) body = `<iframe class="fv-frame" src="https://drive.google.com/file/d/${id}/preview" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
      else body = `<div class="fv-none"><span>${wfFileIcon(f.name)}</span><p>Pratinjau tidak tersedia untuk link ini.</p><a class="w2-btn" href="${esc(f.url)}" target="_blank" rel="noopener">↗ Buka link</a></div>`;
      o.innerHTML = `<div class="fv-top"><div class="fv-name"><b>${esc(f.name || 'File')}</b><small>${esc([fmtFileSize(f.size), list.length > 1 ? `${i + 1} / ${list.length}` : ''].filter(Boolean).join(' · '))}</small></div>
        <a class="w2-btn go sm" href="${esc(dlUrl(f))}" target="_blank" rel="noopener" title="Unduh file asli">⬇ Unduh</a>${id ? `<a class="w2-btn sm" href="${esc(f.url)}" target="_blank" rel="noopener" title="Buka di Google Drive">↗ Drive</a>` : ''}<button type="button" class="fv-x" title="Tutup (Esc)">✕</button></div>
        <div class="fv-body">${list.length > 1 ? '<button type="button" class="fv-nav prev" title="Sebelumnya (←)">‹</button>' : ''}<div class="fv-stage">${body}</div>${list.length > 1 ? '<button type="button" class="fv-nav next" title="Berikutnya (→)">›</button>' : ''}</div>`;
      o.querySelector('.fv-x').addEventListener('click', close);
      o.querySelector('.fv-nav.prev')?.addEventListener('click', () => go(-1));
      o.querySelector('.fv-nav.next')?.addEventListener('click', () => go(1));
      const im = o.querySelector('.fv-img');
      if (im && id) im.onerror = () => { if (!im.dataset.f) { im.dataset.f = 1; im.src = `https://lh3.googleusercontent.com/d/${id}=w2400`; } };
      if (im) im.addEventListener('click', () => im.classList.toggle('zoom'));
    }
    o.addEventListener('pointerdown', (e) => { if (e.target === o || e.target.classList.contains('fv-body') || e.target.classList.contains('fv-stage')) close(); });
    draw();
  }
  window.wfPreviewFile = previewFile;
  function thumbFile(c) { const all = imgFiles(c); return all.find((f) => f.id === c.thumb) || all[all.length - 1] || null; }
  function thumbHTML(c) {
    const f = thumbFile(c);
    const sv = svcOf(c.service);
    const src = imgSrc(f, 160);
    return `<div class="w2-th">${src ? `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />` : ''}<span>${esc(sv ? sv.icon : '🍋')}</span></div>`;
  }

  /* ---------- tampilan utama ---------- */
  function prepareShell() {
    if (document.body.dataset.w2) return;
    document.body.dataset.w2 = '1';
    document.querySelectorAll('#tab-workflow .wf-filters, #wf-service-filters').forEach((n) => { const r = n.closest('.filter-row') || n; r.classList.add('hidden'); });
    $('wf-add-stage-btn')?.classList.add('hidden');
    const sub = document.querySelector('#tab-workflow .section-subtitle');
    if (sub) sub.textContent = 'New → antrian per market → Completed. Urut deadline terdekat. Klik kartu untuk detail & brief.';
    const bar = document.createElement('div');
    bar.id = 'w2-bar'; bar.className = 'w2-bar';
    $('wf-board').parentNode.insertBefore(bar, $('wf-board'));
    $('wf-board').classList.remove('wf-board');
    $('wf-board').classList.add('w2-grid');
    const actions = document.querySelector('#tab-workflow .wf-actions');
    if (actions && !$('w2-cfg-btn')) {
      const b = document.createElement('button');
      b.id = 'w2-cfg-btn'; b.type = 'button'; b.className = 'btn btn-ghost btn-sm manage-only'; b.textContent = '⚙ Pengaturan';
      b.addEventListener('click', openCfg);
      actions.appendChild(b);
    }
    $('wf-add-card-btn').textContent = '+ Order baru';
  }

  function renderBar() {
    const bar = $('w2-bar');
    const ms = getMarkets();
    const chip = (key, label, dot) => `<button type="button" class="w2-chip ${ui.market === key ? 'on' : ''}" data-mk="${esc(key)}">${dot ? `<i style="background:${esc(dot)}"></i>` : ''}${label}</button>`;
    const cnt = (m) => appState.wfCards.filter((c) => c.marketId === m.id && ['queue', 'wip'].includes(stat(c))).length;
    bar.innerHTML = `<div class="w2-chips">${chip('all', 'Semua market')}${ms.map((m) => chip(m.id, `${esc(m.name)} · ${cnt(m)}`, m.color || '#999')).join('')}${isKoordinator() ? '<button type="button" class="w2-chip add" id="w2-addmk">+ Tambah market</button>' : ''}</div>
      <div class="w2-tools"><input id="w2-q" class="input w2-q" placeholder="🔍 Cari nama client…" value="${esc(ui.q)}" autocomplete="off" />
      <label class="w2-mine"><input type="checkbox" id="w2-mine" ${ui.mine ? 'checked' : ''} /> Melibatkan saya</label></div>
      <div class="w2-legend"><span><b class="w2-dot"></b>Tidak ada aktivitas ≥3 hari</span><span>🔁 Ada revisi aktif</span><span>🚩 Prioritas</span><span>▬ Garis bawah = progres</span></div>`;
    bar.querySelectorAll('[data-mk]').forEach((b) => b.addEventListener('click', () => { ui.market = b.dataset.mk; renderWf2(); }));
    $('w2-addmk')?.addEventListener('click', () => { switchTab('market'); setTimeout(() => $('market-config-list')?.scrollIntoView({ behavior: 'smooth' }), 150); });
    $('w2-mine').addEventListener('change', (e) => { ui.mine = e.target.checked; renderWf2(); });
    const q = $('w2-q');
    q.addEventListener('input', () => { ui.q = q.value.trim().toLowerCase(); renderLanes(); });
  }

  const passes = (c) => (!ui.q || String(c.title || '').toLowerCase().includes(ui.q)) && (!ui.mine || wfInvolves(c, currentUser.id)) && (ui.market === 'all' || c.marketId === ui.market);
  const dueKey = (c) => (c.due ? c.due : '9999-99-99');
  function queueSort(a, b) {
    return (b.prio ? 1 : 0) - (a.prio ? 1 : 0) || dueKey(a).localeCompare(dueKey(b)) || (a.createdAt || 0) - (b.createdAt || 0);
  }

  function cardHTML(c, mode) {
    const mk = marketOf(c);
    const sv = svcOf(c.service);
    const sub = [sv ? sv.label : '', c.subtype || ''].filter(Boolean).join(' · ');
    const s = stat(c);
    const late = c.due && c.due < getTodayISO() && s !== 'done';
    const prog = s === 'wip' || s === 'done' ? (s === 'done' ? 100 : c.progress || 0) : 0;
    let meta = '';
    if (mode === 'new') {
      const m = missing(c);
      meta = `<span class="w2-mk" style="--mk:${esc(mk ? mk.color : '#999')}">${esc(mk ? mk.name : 'Tanpa market')}</span><span class="w2-brief ${m.length ? '' : 'ok'}">Brief ${REQ.length - m.length}/${REQ.length}</span>`;
    } else if (mode === 'done') {
      meta = `<span class="w2-mk" style="--mk:${esc(mk ? mk.color : '#999')}">${esc(mk ? mk.name : 'Tanpa market')}</span><span class="w2-brief ok">${c.doneAt ? new Date(c.doneAt).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }) : 'Selesai'}</span>`;
    } else {
      meta = `<span class="w2-st w2-st-${s}">${esc(stageTitle(c))}</span>${c.due ? `<span class="w2-due ${late ? 'late' : ''}">⏰ ${esc(fmtDate(c.due))}</span>` : ''}${c.paused ? '<span class="w2-due">⏸ Jeda</span>' : ''}`;
    }
    const revs = activeRevs(c);
    const dot = stale(c) ? `<span class="w2-red" data-tip="Tidak ada aktivitas selama ${Math.floor((Date.now() - lastAct(c)) / DAY)} hari"></span>` : '';
    const rev = revs.length ? `<span class="w2-rev" data-tip="Revisi: ${esc((revs[0].text || '').slice(0, 60))}">🔁</span>` : '';
    return `<div class="w2-card ${c.prio ? 'prio' : ''} ${mk ? 'has-mk' : ''}" style="--mk:${esc(mk ? mk.color || '#999' : '#999')}" data-id="${esc(c.id)}">${thumbHTML(c)}<div class="w2-mid"><div class="w2-nm">${esc(c.title)}${ordersOf(c).length > 1 ? ` <span class="w2-ord" data-tip="Order ke-${orderRank(c)} dari client ini">#${orderRank(c)}</span>` : ''}${c.prio ? ' <span class="w2-flag">🚩</span>' : ''}</div><div class="w2-sv">${esc(sub || (c.desc || '').slice(0, 40))}</div><div class="w2-meta">${meta}</div></div>${rev}${dot}${prog ? `<div class="w2-prog" style="width:calc(${prog}% - 24px);background:${progColor(prog)}"></div>` : ''}</div>`;
  }

  function laneHTML(title, color, count, hint, cards, cls) {
    return `<div class="w2-lane ${cls || ''} ${color ? 'has-color' : ''}" ${color ? `style="--lane:${esc(color)}"` : ''}><div class="w2-lh">${color ? `<i style="background:${esc(color)}"></i>` : ''}<b>${title}</b><span class="w2-n">${count}</span></div>${hint ? `<div class="w2-hint">${hint}</div>` : ''}<div class="w2-cards">${cards || '<div class="w2-empty">Kosong</div>'}</div></div>`;
  }

  function renderLanes() {
    const board = $('wf-board');
    const all = appState.wfCards.filter(passes);
    const news = all.filter((c) => stat(c) === 'new').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const work = all.filter((c) => ['queue', 'wip'].includes(stat(c))).sort(queueSort);
    const done = all.filter((c) => stat(c) === 'done').sort((a, b) => (b.doneAt || b.createdAt || 0) - (a.doneAt || a.createdAt || 0));
    let html = laneHTML('✨ New', '', news.length, 'Butuh brief. Semua kolom wajib terisi → otomatis ke antrian market.', news.map((c) => cardHTML(c, 'new')).join('') + '<button type="button" class="w2-add" id="w2-add">＋ Order baru</button>', 'w2-sh');
    const marketsShown = getMarkets().filter((m) => ui.market === 'all' || ui.market === m.id);
    marketsShown.forEach((m) => {
      const cs = work.filter((c) => c.marketId === m.id);
      const q = cs.filter((c) => stat(c) === 'queue').length;
      html += laneHTML(esc(m.name), m.color || '#999', `${cs.length} antrian`, `Antrian ${q} · Dikerjakan ${cs.length - q}`, cs.map((c) => cardHTML(c, 'work')).join(''));
    });
    const loose = work.filter((c) => !getMarkets().some((m) => m.id === c.marketId));
    if (loose.length && ui.market === 'all') html += laneHTML('Tanpa market', '#999', `${loose.length} antrian`, 'Pilih market di detail kartu.', loose.map((c) => cardHTML(c, 'work')).join(''));
    const shown = ui.doneAll || ui.q ? done : done.slice(0, 20);
    html += laneHTML('✅ Completed', '', done.length, 'Semua market, terbaru di atas.', shown.map((c) => cardHTML(c, 'done')).join('') + (done.length > shown.length ? `<button type="button" class="w2-add" id="w2-more">Tampilkan semua (${done.length})</button>` : ''), 'w2-sh');
    board.innerHTML = html;
    board.querySelectorAll('.w2-card').forEach((el) => el.addEventListener('click', () => { const c = appState.wfCards.find((x) => x.id === el.dataset.id); if (c) openCard(c); }));
    $('w2-add')?.addEventListener('click', () => openCard(null));
    $('w2-more')?.addEventListener('click', () => { ui.doneAll = true; renderLanes(); });
  }

  function renderWf2() {
    if (!$('wf-board') || !currentUser) return;
    if (dragActive) { dragPendingRender = renderWf2; return; }
    prepareShell();
    { const l = $('wf-cmt-list'); if (l && l._redraw) l._redraw(); }
    document.querySelectorAll('.manage-only').forEach((b) => b.classList.toggle('hidden', !canManageBoard() || b.id === 'wf-add-stage-btn'));
    // pindahkan kartu lama yang belum dimigrasi tidak diperlukan: status diturunkan saat dibaca
    if (document.activeElement && document.activeElement.id === 'w2-q') { renderLanes(); return; }
    renderBar();
    renderLanes();
  }

  /* ---------- popup kartu ---------- */
  let ov = null;
  function closeCard() { if (ov) { ov.remove(); ov = null; document.removeEventListener('keydown', onEsc, true); } renderWf2(); }
  function onEsc(e) { if (e.key === 'Escape' && ov && !document.querySelector('.up-overlay, .w2-ov2') && $('entity-modal').classList.contains('hidden')) { e.stopPropagation(); closeCard(); } }

  function defaultMarketFor(user) {
    const m = getMarkets().find((x) => x.ownerId === user.id);
    return m ? m.id : '';
  }

  /* ---------- perubahan kartu: satu aturan untuk tampilan lama dan cozy ---------- */
  function cardAct(card, a) {
    if (a === 'prio') { card.prio = !card.prio; touch(card, card.prio ? 'Ditandai prioritas' : 'Prioritas dicabut'); }
    else if (a === 'pause') { card.paused = !card.paused; touch(card, card.paused ? 'Dijeda' : 'Dilanjutkan'); }
    else if (a === 'toqueue') { card.status = 'queue'; touch(card, 'Dipindah ke antrian' + (missing(card).length ? ' (brief belum lengkap)' : '')); }
    else if (a === 'toprog') { card.status = 'wip'; card.stage = card.stage || (cfg().stages[0] || {}).id || ''; touch(card, 'Mark as On Progress'); }
    else if (a === 'tocomplete') { card.status = 'done'; card.doneAt = Date.now(); card.progress = 100; touch(card, 'Mark as Completed'); }
    else if (a === 'reopen') { card.status = 'wip'; card.progress = Math.min(card.progress || 90, 95); delete card.doneAt; touch(card, 'Dibuka kembali'); }
  }
  /** brief lengkap → otomatis masuk antrian market; true bila kartu pindah */
  function briefChanged(card, text) {
    if (stat(card) !== 'new' || missing(card).length) { touch(card, text); return false; }
    card.status = 'queue'; card.stage = '';
    touch(card, 'Brief lengkap → masuk antrian market');
    return true;
  }
  function newCard() {
    return {
      id: uid('wf'), title: '', marketId: defaultMarketFor(currentUser), service: '', subtype: '', scopes: [], opts: [], desc: '', due: '', contact: '',
      pic: currentUser.id, workers: [], status: 'new', progress: 0, revisions: [], createdAt: Date.now(), createdBy: currentUser.id, order: 1, stageId: '',
    };
  }
  /** simpan kartu baru; true bila briefnya lengkap dan langsung masuk antrian */
  function addCard(card) {
    const done = !missing(card).length;
    card.status = done ? 'queue' : 'new';
    card.lastAct = Date.now(); card.lastActBy = currentUser.id;
    card.log = [{ at: Date.now(), by: currentUser.id, text: 'Kartu dibuat' + (done ? ' · brief lengkap → antrian' : '') }];
    { const n = ordersOf(card).length; if (n > 1) card.orderNo = n; }
    appState.wfCards.push(card); save();
    return done;
  }
  function removeCard(card) {
    appState.wfCards = appState.wfCards.filter((c) => c.id !== card.id);
    appState.wfComments = (appState.wfComments || []).filter((m) => m.cardId !== card.id);
    appState.wfBriefItems = (appState.wfBriefItems || []).filter((m) => m.cardId !== card.id);
    appState.wfFiles = (appState.wfFiles || []).filter((m) => m.cardId !== card.id);
    save();
  }

  function openCard(existing, initialTab) {
    const isNew = !existing;
    const card = existing || newCard();
    if (ov) closeCard();
    const ed = isNew || wfCanEdit(card);
    let tab = initialTab && initialTab !== 'act' ? initialTab : 'brief';
    let sideTab = 'cmt';
    let lastPane = null, firstDraw = true;
    let fileView = localStorage.getItem('w2_file_view') || 'list';
    let showTh = false;
    ov = document.createElement('div');
    ov.className = 'w2-ov';
    document.body.appendChild(ov);
    document.addEventListener('keydown', onEsc, true);
    ov.addEventListener('pointerdown', (e) => { if (e.target === ov) closeCard(); });

    const persisted = () => appState.wfCards.includes(card);
    /** konfirmasi revisi selesai: pengedit kartu, PIC/pengerja, atau pembuat revisi */
    const canDone = (r) => ed || wfInvolves(card, currentUser.id) || r.by === currentUser.id;
    function changed(text) {
      if (!persisted()) return;
      if (briefChanged(card, text)) showToast('Brief lengkap ✅ — kartu pindah ke antrian ' + ((marketOf(card) || {}).name || ''));
      renderWf2();
    }
    let saveT = null;
    const softSave = () => { try { setSyncStatus('✏️ Menyimpan…', 'saving'); } catch (e) {} clearTimeout(saveT); saveT = setTimeout(() => { if (persisted()) { card.lastAct = Date.now(); save(); } }, 600); };

    const hasStore = () => hasSharedStorage() || !!(card.marketId && (getMarkets().find((m) => m.id === card.marketId) || {}).storageUrl);
    let upMsg = '';
    const say = (t) => { upMsg = t; ov.querySelectorAll('.w2-upmsg').forEach((n) => { n.textContent = t; }); };
    /** unggah ke folder Drive kartu (dipakai tab File, slot di Brief, dan tempel Ctrl+V) */
    async function uploadFiles(files) {
      files = [...(files || [])];
      if (!files.length || !persisted()) return;
      if (!hasStore()) { say('Kartu ini belum punya Market dengan penyimpanan Drive. Pilih Market di Brief, atau tempel link di tab File.'); return; }
      say(`Mengunggah 0/${files.length}…`);
      const r = await wfUploadMany(card, files, (d, n, nm) => say(`Mengunggah ${d}/${n}… ${nm}`));
      if (r.ok) { card.lastAct = Date.now(); card.lastActBy = currentUser.id; }
      upMsg = r.failed.length ? `✅ ${r.ok} terunggah · ❌ ${r.failed.join(' | ')}` : `✅ ${r.ok} file terunggah`;
      if (ov && ov.isConnected) { draw(); renderWf2(); say(upMsg); }
    }
    // tempel (Ctrl+V) gambar/file di mana saja di kartu → langsung diunggah
    ov.addEventListener('paste', (e) => {
      if (isNew || !persisted()) return;
      const files = [...((e.clipboardData && e.clipboardData.files) || [])];
      if (!files.length) return;
      e.preventDefault();
      const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
      uploadFiles(files.map((f, i) => (f.name && f.name !== 'image.png' ? f : new File([f], `tempel-${stamp}${i ? '-' + i : ''}.${(f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`, { type: f.type }))));
      showToast('📋 File ditempel — mengunggah ke kartu…');
    });

    function draw() {
      if (!ov || !ov.isConnected) return;
      const body = ov.querySelector('.w2-body');
      const sc = body ? body.scrollTop : 0;
      const scR = ov.querySelector('.w2-right') ? ov.querySelector('.w2-right').scrollTop : 0;
      const ci = $('wf-cmt-input'); const draft = ci ? ci.value : ''; const draftFocus = ci && document.activeElement === ci;
      const s = stat(card);
      const mk = marketOf(card);
      const sv = svcOf(card.service);
      const mis = missing(card);
      const la = lastAct(card);
      const staleN = Math.floor((Date.now() - la) / DAY);
      const revN = activeRevs(card).length;
      const dis = ed ? '' : 'disabled';
      const actBtn = isNew ? '' : s === 'new' ? `<button type="button" class="w2-btn go" data-a="toprog">Mark as On Progress</button> <button type="button" class="w2-btn" data-a="toqueue">Ke antrian</button>`
        : s === 'queue' ? '<button type="button" class="w2-btn go" data-a="toprog">Mark as On Progress</button>'
        : s === 'wip' ? '<button type="button" class="w2-btn go" data-a="tocomplete">Mark as Completed</button>'
        : '<button type="button" class="w2-btn" data-a="reopen">Buka kembali</button>';
      const left = `
        <div class="w2-chiprow">${isNew ? '<span class="w2-st w2-st-new">Baru</span>' : `<span class="w2-st w2-st-${s}">${s === 'new' ? 'New' : s === 'queue' ? 'Antrian' : s === 'wip' ? 'Sedang dikerjakan' : 'Selesai'}</span>`}
          ${s === 'wip' ? `<select class="w2-sel" data-f="stage" ${dis}>${cfg().stages.map((t) => `<option value="${esc(t.id)}" ${stageOf(card) === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}${canManageBoard() ? '<option value="__add">＋ Tambah tahap…</option>' : ''}</select>` : ''}
          ${mk ? `<span class="w2-mk" style="--mk:${esc(mk.color || '#999')}">${esc(mk.name)}</span>` : ''}${card.paused ? '<span class="w2-st">⏸ Jeda</span>' : ''}</div>
        <h2 class="w2-title">${esc(card.title || 'Order baru')}</h2>
        <div class="w2-id">${isNew ? 'Belum disimpan' : `dibuat ${fmtTime(card.createdAt)}${card.createdBy ? ' oleh ' + esc(wfPersonName(card.createdBy) || '') : ''}`}</div>
        ${!isNew && ordersOf(card).length > 1 ? `<div class="w2-box"><h4>🔁 Order ke-${orderRank(card)} dari client ini</h4>${ordersOf(card).map((c) => `<button type="button" class="w2-hist ${c === card ? 'cur' : ''}" data-go="${esc(c.id)}" ${c === card ? 'disabled' : ''}><b>#${orderRank(c)}</b><span>${esc([(svcOf(c.service) || {}).label, c.subtype].filter(Boolean).join(' · ') || '—')}</span><small>${esc(stat(c) === 'done' ? '✅ ' + (c.doneAt ? fmtDate(new Date(c.doneAt).toISOString().slice(0, 10)) : 'Selesai') : stageTitle(c))}</small></button>`).join('')}</div>` : ''}
        ${s === 'wip' || s === 'done' ? `<div class="w2-box"><h4>Progres (geser manual)</h4><div class="w2-prow"><b id="w2-pv">${s === 'done' ? 100 : card.progress || 0}%</b></div><input type="range" id="w2-prog" min="0" max="100" step="5" value="${s === 'done' ? 100 : card.progress || 0}" ${s === 'done' ? 'disabled' : dis} /></div>` : ''}
        <div class="w2-box"><h4>Ringkasan</h4>
          <div class="w2-row"><span>Deadline</span><b class="${card.due && card.due < getTodayISO() && s !== 'done' ? 'late' : ''}">${card.due ? esc(fmtDate(card.due)) : '—'}</b></div>
          <div class="w2-row"><span>PIC</span><b>${esc(wfPersonName(card.pic) || '—')}</b></div>
          <div class="w2-row"><span>Pengerja</span><b>${esc((card.workers || []).map(wfPersonName).filter(Boolean).join(', ') || '—')}</b></div>
          ${isNew ? '' : `<div class="w2-row"><span>Aktivitas terakhir</span><b class="${stale(card) ? 'late' : ''}">${stale(card) ? `<i class="w2-dot"></i>${staleN} hari lalu` : staleN < 1 ? 'hari ini' : staleN + ' hari lalu'}</b></div>`}
          <div class="w2-row"><span>Brief</span><b class="${mis.length ? 'warn' : 'okc'}">${REQ.length - mis.length}/${REQ.length}${mis.length ? ' · kurang: ' + esc(mis.join(', ')) : ' ✓'}</b></div></div>
        ${isNew ? '' : (() => {
          const tl = [...(appState.dailyTasks || []), ...(appState.weeklyTasks || [])].filter((t) => !t.removed && t.wfCardId === card.id);
          if (!tl.length) return '';
          return `<div class="w2-box"><h4>📌 Task terkait (${tl.length})</h4>${tl.slice(0, 12).map((t) => `<div class="w2-row"><span>${t.done ? '✅' : '▫️'} ${esc(t.title)}</span><b>${esc(wfPersonName(t.assignee) || '—')}${t.date || t.scheduledDate ? ' · ' + esc(fmtDate(t.date || t.scheduledDate)) : ''}</b></div>`).join('')}</div>`;
        })()}
        ${isNew ? '' : `<div class="w2-box"><h4>Thumbnail</h4><div class="w2-thcur">${thumbFile(card) ? `<img src="${esc(imgSrc(thumbFile(card), 300))}" alt="" referrerpolicy="no-referrer" />` : '<span class="w2-muted">Belum ada gambar. Unggah di tab File.</span>'}${imgFiles(card).length > 1 ? `<button type="button" class="w2-btn sm" data-a="thall">${showTh ? 'Tutup' : 'Ganti thumbnail'}</button>` : ''}</div>${showTh ? `<div class="w2-thgrid" style="margin-top:8px">${imgFiles(card).map((f) => `<button type="button" class="w2-thopt ${thumbFile(card) && thumbFile(card).id === f.id ? 'on' : ''}" data-th="${esc(f.id)}" title="${esc(f.name)}"><img src="${esc(imgSrc(f, 160))}" alt="" referrerpolicy="no-referrer" /></button>`).join('')}</div>` : ''}</div>`}`;

      const toggleChip = (arr, v, attr) => `<button type="button" class="w2-chp ${arr.includes(v) ? 'on' : ''}" ${attr}="${esc(v)}" ${dis}>${esc(v)}</button>`;
      const brief = `
        <div class="w2-f"><label>Nama client *</label><input class="input" data-f="title" list="w2-clients" value="${esc(card.title)}" ${dis} placeholder="Contoh: Vutha" /><datalist id="w2-clients">${clientNames().map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>${isNew && card.title && ordersOf(card).length > 1 ? `<small class="w2-muted">Client lama — ini akan jadi order ke-${ordersOf(card).length}. Untuk membawa referensi lama, buka order sebelumnya → 🔁 Repeat order.</small>` : ''}</div>
        <div class="w2-two"><div class="w2-f"><label>Market *</label><select class="select" data-f="marketId" ${dis}><option value="">— pilih —</option>${getMarkets().map((m) => `<option value="${esc(m.id)}" ${card.marketId === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div>
          <div class="w2-f"><label>Deadline *</label><input type="date" class="input" data-f="due" value="${esc(card.due || '')}" ${dis} /></div></div>
        <div class="w2-f"><label>Service *</label><div class="w2-chps">${cfg().services.map((x) => `<button type="button" class="w2-chp ${card.service === x.id ? 'on' : ''}" data-svc="${esc(x.id)}" ${dis}>${esc(x.icon)} ${esc(x.label)}</button>`).join('')}</div></div>
        ${sv && sv.subs && sv.subs.length ? `<div class="w2-f"><label>Tipe <span class="w2-muted">(opsional, bisa pilih beberapa)</span></label><div class="w2-chps">${sv.subs.map((x) => `<button type="button" class="w2-chp ${subsOf(card).includes(x) ? 'on' : ''}" data-sub="${esc(x)}" ${dis}>${esc(x)}</button>`).join('')}</div></div>` : ''}
        <div class="w2-f"><label>Cakupan gambar *</label><div class="w2-chps">${cfg().scopes.map((x) => toggleChip(card.scopes || [], x, 'data-scope')).join('')}</div></div>
        <div class="w2-f"><label>Detail tambahan <span class="w2-muted">(bebas — mis. Outfit: 3, Ekspresi: 6)</span></label>
          <div class="w2-dets">${detailsOf(card).map((d, i) => `<div class="w2-det"><input class="input" data-dl="${i}" list="w2-dlist" value="${esc(d.label)}" placeholder="Nama detail" ${dis} /><input class="input" data-dv="${i}" value="${esc(d.value)}" placeholder="Jumlah / keterangan" ${dis} />${ed ? `<button type="button" class="w2-dx" data-dx="${i}" title="Hapus">✕</button>` : ''}</div>`).join('') || '<p class="w2-muted">Belum ada detail.</p>'}</div>
          <datalist id="w2-dlist">${cfg().toggles.map((x) => `<option value="${esc(x)}"></option>`).join('')}</datalist>
          ${ed ? '<button type="button" class="w2-btn sm" data-a="adddet">＋ Tambah detail</button>' : ''}</div>
        <div class="w2-f"><label>Catatan & referensi *</label><textarea class="textarea" data-f="desc" rows="3" ${dis} placeholder="Deskripsi karakter, warna, referensi, permintaan khusus…">${esc(card.desc || '')}</textarea></div>
        ${isNew ? '' : `<div class="w2-f"><label>Referensi & file <span class="w2-muted">— seret, klik ＋, atau tempel (Ctrl+V) di mana saja di kartu</span></label>
          <div class="w2-slot" id="w2-slot">${wfFilesOf(card).slice(0, 11).map((f) => `<a class="w2-slot-it" href="${esc(f.url || f.src || '#')}" data-fprev="${esc(f.id)}" title="${esc(f.name)}">${isImg(f) ? `<img src="${esc(imgSrc(f, 200))}" alt="" loading="lazy" referrerpolicy="no-referrer" />` : `<span>${wfFileIcon(f.name)}<small>${esc(f.name)}</small></span>`}</a>`).join('')}<button type="button" class="w2-slot-add" title="Unggah file">＋<small>Unggah</small></button><input type="file" id="w2-slotin" multiple hidden /></div>
          <div class="w2-muted w2-upmsg">${esc(upMsg)}</div>${wfFilesOf(card).length > 11 ? `<button type="button" class="w2-btn sm" data-tab="file">Lihat semua ${wfFilesOf(card).length} file →</button>` : ''}</div>`}
        <div class="w2-two"><div class="w2-f"><label>Kontak client</label><input class="input" data-f="contact" value="${esc(card.contact || '')}" ${dis} placeholder="Discord / email" /></div>
          <div class="w2-f"><label>PIC</label><select class="select" data-f="pic" ${dis}>${(appState.users || []).map((u) => `<option value="${esc(u.id)}" ${card.pic === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div></div>
        <div class="w2-f"><label>Pengerja</label><div class="wf-checks">${wfWorkerChoices(card.workers || []).replace(/<input /g, `<input data-w ${dis} `)}</div></div>
        ${isNew ? '' : `<div class="w2-actions"><button type="button" class="w2-btn" data-a="export">⬇ Ekspor Brief PDF</button><button type="button" class="w2-btn" data-a="canvas">🎨 Buka Brief Milanote</button></div>`}`;

      const revs = card.revisions || [];
      const revTab = `
        ${revs.slice().reverse().map((r) => `<div class="w2-rev-item ${r.done ? 'done' : ''}"><div class="w2-rev-h"><b>${r.done ? '✔ Revisi selesai' : '🔁 Revisi aktif'}</b><span>${fmtTime(r.at)} · ${esc(wfPersonName(r.by) || '')}</span></div><div class="w2-rev-txt">${mentionHTML(r.text)}</div>
          ${r.done && r.doneBy ? `<div class="w2-muted">✔ dikonfirmasi ${esc(wfPersonName(r.doneBy) || '')}${r.doneAt ? ' · ' + fmtTime(r.doneAt) : ''}</div>` : ''}
          ${(r.files || []).length ? `<div class="w2-rfiles">${r.files.map((id) => { const f = wfFilesOf(card).find((x) => x.id === id); return f ? `<a href="${esc(f.url)}" target="_blank" rel="noopener"><img src="${esc(imgSrc(f, 200))}" alt="" referrerpolicy="no-referrer" /></a>` : ''; }).join('')}</div>` : ''}
          ${canDone(r) && !r.done ? `<button type="button" class="w2-btn go sm" data-rdone="${esc(r.id)}">✔ Konfirmasi revisi selesai</button>` : ''}</div>`).join('') || '<p class="w2-muted">Belum ada revisi.</p>'}
        ${ed ? `<div class="w2-rev-new"><h4>＋ Tambah revisi</h4>
          <div class="w2-f w2-rtw"><label>Detail revisi (wajib diisi) — Enter = baris baru, <b>@nama</b> = kirim notifikasi</label><textarea class="textarea" id="w2-rtext" rows="4" placeholder="Apa yang perlu direvisi? Sebut @ilustrator atau @admin yang bertanggung jawab."></textarea>
            <div class="w2-chps w2-rtag">${[...new Set([card.pic, ...(card.workers || [])].filter(Boolean))].map((id) => `<button type="button" class="w2-chp" data-rtag="${esc(id)}">@${esc(wfPersonName(id) || id)}</button>`).join('')}</div></div>
          <div class="w2-f"><label>Gambar pendukung (opsional)</label><div class="w2-thgrid">${imgFiles(card).map((f) => `<button type="button" class="w2-thopt" data-rf="${esc(f.id)}" title="${esc(f.name)}"><img src="${esc(imgSrc(f, 160))}" alt="" referrerpolicy="no-referrer" /></button>`).join('')}<button type="button" class="w2-thopt up" id="w2-rup">＋ Unggah</button></div></div>
          <button type="button" class="w2-btn pink" id="w2-radd" disabled>Tandai revisi 🔁</button> <span class="w2-muted">Aktif setelah detail terisi</span></div>` : ''}`;

      const logs = [];
      (card.log || []).forEach((l) => logs.push({ at: l.at, by: l.by, text: l.text, ic: '•' }));
      (appState.wfFiles || []).filter((f) => f.cardId === card.id).forEach((f) => logs.push({ at: f.at, by: f.by, text: `Mengunggah <b>${esc(f.name)}</b>`, html: 1, ic: '📎' }));
      logs.sort((a, b) => b.at - a.at);
      const actTab = `
        ${stale(card) ? `<div class="w2-warn"><i class="w2-dot"></i>Tidak ada aktivitas ${staleN} hari — minta update ke freelance atau follow up client.</div>` : ''}
        <div class="w2-form-cmt"><label class="form-label">💬 Komentar</label><div id="wf-cmt-list" class="wf-cmt-list"></div><div class="wf-cmt-new"><textarea id="wf-cmt-input" class="input wf-cmt-ta" rows="1" placeholder="Tulis komentar…  (@ sebut orang · # tag file)" autocomplete="off"></textarea><button type="button" id="wf-cmt-send" class="btn btn-primary btn-sm">Kirim</button></div></div>
        <h4 class="w2-h4">Riwayat</h4>${logs.map((l) => `<div class="w2-ev"><div>${l.html ? l.text : esc(l.text)}<small>${esc(wfPersonName(l.by) || '')} · ${fmtTime(l.at)}</small></div></div>`).join('') || '<p class="w2-muted">Belum ada riwayat.</p>'}
        <p class="w2-muted">Aktivitas = komentar, unggah file, ganti tahap, geser progres, tandai revisi. Semuanya mengulang hitungan 3 hari.</p>`;
      const fileRow = (f) => {
        const who = f.by ? wfPersonName(f.by) || '' : '';
        const meta = [who, f.at ? fmtTime(f.at) : '', fmtFileSize(f.size)].filter(Boolean).join(' · ');
        const canDel = f.legacy ? ed : f.by === currentUser.id || isKoordinator();
        return `<div class="w2-file"><button type="button" class="w2-fth" data-fprev="${esc(f.id)}" title="Lihat">${isImg(f) ? `<img src="${esc(imgSrc(f, fileView === 'grid' ? 400 : 160))}" alt="" loading="lazy" referrerpolicy="no-referrer" />` : `<span>${wfFileIcon(f.name)}</span>`}${isVid(f) ? '<i class="w2-play">▶</i>' : ''}</button><div class="w2-fm"><button type="button" class="w2-fname" data-fprev="${esc(f.id)}"><b>${esc(f.name)}</b></button><small>${f.linkedFrom ? '♻ dari order sebelumnya · ' : ''}${esc(meta)}</small></div><span class="w2-fact"><button type="button" class="w2-fa" data-fprev="${esc(f.id)}" title="Lihat">👁</button><a class="w2-fa" href="${esc(dlUrl(f))}" target="_blank" rel="noopener" title="Unduh">⬇</a></span>${canDel ? `<button type="button" class="w2-dx" data-fdel="${esc(f.id)}" data-legacy="${f.legacy ? 1 : 0}" title="Hapus dari kartu">✕</button>` : ''}</div>`;
      };
      const fileTab = `<div class="w2-fdrop" id="w2-fdrop" tabindex="0" role="button"><b>⬆ Seret banyak file ke sini</b><span>atau klik untuk memilih (bisa banyak sekaligus)</span><input type="file" id="w2-fin" multiple hidden /></div><div class="w2-actions" style="margin:8px 0 6px"><button type="button" class="w2-btn" id="w2-ffold">📁 Folder Drive</button><button type="button" class="w2-btn" id="w2-fsync">🔄 Cek isi Drive</button><button type="button" class="w2-btn" id="w2-flink">🔗 Tempel link</button><span class="w2-sp"></span><span class="w2-seg"><button type="button" class="${fileView === 'list' ? 'on' : ''}" data-fview="list" title="Daftar">☰</button><button type="button" class="${fileView === 'grid' ? 'on' : ''}" data-fview="grid" title="Grid thumbnail besar">▦</button></span>${ordersOf(card).length > 1 ? '<button type="button" class="w2-btn" id="w2-fprev">♻ Ambil dari order sebelumnya</button>' : ''}</div><div id="w2-fmsg" class="w2-muted w2-upmsg">${esc(upMsg)}</div><div class="w2-files ${fileView === 'grid' ? 'grid' : ''}">${wfFilesOf(card).map(fileRow).join('') || '<p class="w2-muted">Belum ada file. Seret ke kotak di atas atau tempel (Ctrl+V).</p>'}</div>`;

      const tabs = [['brief', 'Brief'], ['rev', `Revisi${revN ? ' 🔁 ' + revN : ''}`], ['file', `File${wfFilesOf(card).length ? ' · ' + wfFilesOf(card).length : ''}`]];
      const cmtN = wfCommentsOf(card.id).length;
      const side = isNew ? '' : `<aside class="w2-side"><div class="w2-stabs"><button type="button" class="${sideTab === 'cmt' ? 'on' : ''}" data-stab="cmt">💬 Diskusi${cmtN ? ' · ' + cmtN : ''}</button><button type="button" class="${sideTab === 'log' ? 'on' : ''}" data-stab="log">🕑 Riwayat</button></div>
        ${stale(card) ? `<div class="w2-warn"><i class="w2-dot"></i>Tidak ada aktivitas ${staleN} hari — minta update ke freelance atau follow up client.</div>` : ''}
        ${sideTab === 'cmt' ? `<div class="w2-form-cmt"><div id="wf-cmt-list" class="wf-cmt-list"></div><div class="wf-cmt-new"><textarea id="wf-cmt-input" class="input wf-cmt-ta" rows="1" placeholder="Tulis komentar… (@ sebut · # file)" autocomplete="off"></textarea><button type="button" id="wf-cmt-send" class="btn btn-primary btn-sm">Kirim</button></div></div>`
          : `<div class="w2-loglist">${logs.map((l) => `<div class="w2-ev"><div>${l.html ? l.text : esc(l.text)}<small>${esc(wfPersonName(l.by) || '')} · ${fmtTime(l.at)}</small></div></div>`).join('') || '<p class="w2-muted">Belum ada riwayat.</p>'}<p class="w2-muted">Aktivitas = komentar, unggah file, ganti tahap, geser progres, tandai revisi. Semuanya mengulang hitungan 3 hari.</p></div>`}</aside>`;
      ov.innerHTML = `<div class="w2-modal ${firstDraw ? 'w2-in' : ''}"><div class="w2-top"><button type="button" class="w2-x" data-a="close">✕</button><span class="w2-sp"></span>
        ${isNew ? '' : `<button type="button" class="w2-btn ${card.prio ? 'on' : ''}" data-a="prio" ${dis}>🚩 ${card.prio ? 'Prioritas' : 'Prioritaskan'}</button><button type="button" class="w2-btn ${card.paused ? 'on' : ''}" data-a="pause" ${dis}>⏸ ${card.paused ? 'Lanjutkan' : 'Jeda'}</button>`}
        ${!isNew && ed && persisted() && stat(card) !== 'new' ? '<button type="button" class="w2-btn" data-a="repeat" title="Buat order baru untuk client ini, referensi lama bisa dibawa">🔁 Repeat order</button>' : ''}${ed ? actBtn : ''}${isNew ? '<button type="button" class="w2-btn go" data-a="create">Simpan order</button>' : ''}</div>
        <div class="w2-body ${isNew ? '' : 'has-side'}"><div class="w2-left">${left}</div><div class="w2-right">${isNew ? '' : `<div class="w2-tabs">${tabs.map(([k, l]) => `<button type="button" class="${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>`}
          <div class="w2-pane ${lastPane !== (isNew ? 'brief' : tab) ? 'w2-anim' : ''}" data-pane="${isNew ? 'brief' : tab}">${tab === 'brief' || isNew ? brief : tab === 'rev' ? revTab : fileTab}</div>
          ${ed && !isNew && persisted() && (tab === 'brief') ? `<div class="w2-danger"><button type="button" class="w2-btn danger sm" data-a="del">🗑 Hapus kartu</button></div>` : ''}</div>${side}</div></div>`;
      const nb = ov.querySelector('.w2-body'); if (nb) nb.scrollTop = sc;
      const nr = ov.querySelector('.w2-right'); if (nr) nr.scrollTop = scR;
      lastPane = isNew ? 'brief' : tab; firstDraw = false;
      wire();
      if (!isNew && sideTab === 'cmt') {
        wfWireComments(card);
        const ci2 = $('wf-cmt-input'); if (ci2 && draft) { ci2.value = draft; ci2.dispatchEvent(new Event('input')); } if (ci2 && draftFocus) ci2.focus();
      }
      if (!isNew && tab === 'brief') {
        const sd = $('w2-slot'), sin = $('w2-slotin');
        if (sd) {
          sd.querySelector('.w2-slot-add').addEventListener('click', () => sin.click());
          sin.addEventListener('change', () => { uploadFiles(sin.files); sin.value = ''; });
          ['dragenter', 'dragover'].forEach((ev) => sd.addEventListener(ev, (e) => { e.preventDefault(); sd.classList.add('over'); }));
          ['dragleave', 'drop'].forEach((ev) => sd.addEventListener(ev, (e) => { e.preventDefault(); sd.classList.remove('over'); }));
          sd.addEventListener('drop', (e) => uploadFiles(e.dataTransfer ? e.dataTransfer.files : []));
        }
      }
      if (!isNew && tab === 'file') {
        const msg = $('w2-fmsg');
        const store = hasStore();
        const upload = uploadFiles;
        ov.querySelectorAll('[data-fview]').forEach((b) => b.addEventListener('click', () => { fileView = b.dataset.fview; localStorage.setItem('w2_file_view', fileView); draw(); }));
        const drop = $('w2-fdrop'), fin = $('w2-fin');
        drop.addEventListener('click', () => fin.click());
        drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fin.click(); } });
        fin.addEventListener('change', () => { upload(fin.files); fin.value = ''; });
        ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
        ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
        drop.addEventListener('drop', (e) => upload(e.dataTransfer ? e.dataTransfer.files : []));
        $('w2-flink').addEventListener('click', () => openUploadForm(card, () => { renderWf2(); draw(); }));
        $('w2-ffold').addEventListener('click', () => wfOpenCardFolder(card, msg));
        $('w2-fprev')?.addEventListener('click', () => openPickPrev(card, () => { renderWf2(); draw(); }));
        const syncDrive = async (force) => {
          if (!store) return;
          if (force) msg.textContent = 'Membaca folder Drive…';
          const r = await wfSyncDriveFolder(card, { force });
          if (tab !== 'file' || !ov || !ov.isConnected) return;
          if (r.added) { draw(); renderWf2(); const m2 = $('w2-fmsg'); if (m2) m2.textContent = `🔄 ${r.added} file dari Drive ditambahkan`; }
          else if (r.error) msg.textContent = r.outdated ? '⚠ Storage.gs di market ini belum versi terbaru (tanpa aksi "list"). Tempel Storage.gs baru lalu Deploy → versi baru.' : '⚠ ' + r.error;
          else if (force) msg.textContent = 'Sudah sama dengan isi folder Drive ✅';
        };
        $('w2-fsync').addEventListener('click', () => syncDrive(true));
        syncDrive(false);
        ov.querySelectorAll('[data-fdel]').forEach((b) => b.addEventListener('click', () => {
          if (b.dataset.legacy === '1') card.links = (card.links || []).filter((_, i) => i !== Number(b.dataset.fdel.slice(2)));
          else wfRemoveFile(b.dataset.fdel);
          save(); renderWf2(); draw();
        }));
      }
    }

    function wire() {
      const q = (sel) => ov.querySelectorAll(sel);
      q('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; draw(); }));
      q('[data-stab]').forEach((b) => b.addEventListener('click', () => { sideTab = b.dataset.stab; draw(); }));
      q('[data-fprev]').forEach((b) => b.addEventListener('click', (e) => {
        e.preventDefault();
        const all = wfFilesOf(card); previewFile(all, all.findIndex((f) => f.id === b.dataset.fprev));
      }));
      // field teks: simpan saat selesai (change), tanpa redraw saat mengetik
      q('input[data-f], textarea[data-f]').forEach((el) => {
        el.addEventListener('input', () => { card[el.dataset.f] = el.value; if (el.dataset.f === 'title') ov.querySelector('.w2-title').textContent = el.value || 'Order baru'; softSave(); });
        el.addEventListener('change', () => { card[el.dataset.f] = el.value; if (persisted()) { changed(); setTimeout(draw, 0); } });
      });
      q('select[data-f]').forEach((el) => el.addEventListener('change', () => {
        const f = el.dataset.f; card[f] = el.value;
        if (f === 'marketId' && persisted()) touch(card, 'Market diubah');
        if (f === 'stage' && el.value === '__add') {
          const name = (prompt('Nama tahap baru (mis. Rigging, Animasi):') || '').trim();
          if (name) {
            const item = ensureCfgItem(); const cur = cfg();
            const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).slice(2, 5);
            item.services = cur.services; item.scopes = cur.scopes; item.toggles = cur.toggles; item.rules = cur.rules;
            item.stages = cur.stages.concat([{ id, title: name }]);
            card.stage = id; touch(card, 'Tahap baru: ' + name); showToast('Tahap “' + name + '” ditambahkan');
          }
          renderWf2(); setTimeout(draw, 0); return;
        }
        if (f === 'stage') { card.stage = el.value; touch(card, 'Tahap → ' + stageTitle(card)); renderWf2(); setTimeout(draw, 0); return; }
        if (persisted()) changed(); setTimeout(draw, 0);
      }));
      q('[data-svc]').forEach((b) => b.addEventListener('click', () => { card.service = card.service === b.dataset.svc ? '' : b.dataset.svc; card.subtype = ''; changed('Service diubah'); draw(); }));
      q('[data-sub]').forEach((b) => b.addEventListener('click', () => { { const s = subsOf(card), x = b.dataset.sub; card.subtype = (s.includes(x) ? s.filter((y) => y !== x) : s.concat([x])).join(' + '); } changed(); draw(); }));
      q('[data-scope]').forEach((b) => b.addEventListener('click', () => { const v = b.dataset.scope; const a = card.scopes || (card.scopes = []); const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); changed(); draw(); }));
      q('[data-dl]').forEach((el) => { const d = () => detailsOf(card)[+el.dataset.dl]; el.addEventListener('input', () => { d().label = el.value; softSave(); }); el.addEventListener('change', () => changed()); });
      q('[data-dv]').forEach((el) => { const d = () => detailsOf(card)[+el.dataset.dv]; el.addEventListener('input', () => { d().value = el.value; softSave(); }); el.addEventListener('change', () => changed()); });
      q('[data-dx]').forEach((el) => el.addEventListener('click', () => { detailsOf(card).splice(+el.dataset.dx, 1); changed('Detail dihapus'); draw(); }));
      q('[data-opt]').forEach((b) => b.addEventListener('change', () => { const v = b.dataset.opt; const a = card.opts || (card.opts = []); const i = a.indexOf(v); if (b.checked && i < 0) a.push(v); if (!b.checked && i >= 0) a.splice(i, 1); changed(); }));
      q('input[data-w]').forEach((b) => b.addEventListener('change', () => { card.workers = [...ov.querySelectorAll('input[data-w]:checked')].map((x) => x.value); changed(); }));
      const pr = $('w2-prog');
      if (pr) {
        pr.style.setProperty('--p', pr.value + '%');
        pr.addEventListener('input', () => { $('w2-pv').textContent = pr.value + '%'; pr.style.setProperty('--p', pr.value + '%'); });
        pr.addEventListener('change', () => { card.progress = Number(pr.value); touch(card, `Progres digeser → ${pr.value}%`); renderWf2(); });
      }
      q('[data-th]').forEach((b) => b.addEventListener('click', () => { card.thumb = b.dataset.th; showTh = false; touch(card, 'Thumbnail diganti'); renderWf2(); draw(); }));
      // revisi
      const rt = $('w2-rtext'), ra = $('w2-radd');
      const rfiles = new Set();
      if (rt) {
        cmtFileCard = card;
        rt.addEventListener('input', () => { ra.disabled = !rt.value.trim(); mentionPopUpdate(rt); });
        rt.addEventListener('keydown', (e) => { mentionPopKey(e, rt); });
        rt.addEventListener('blur', () => setTimeout(mentionPopClose, 150));
        q('[data-rtag]').forEach((b) => b.addEventListener('click', () => {
          const u = (appState.users || []).find((x) => x.id === b.dataset.rtag);
          const tok = '@' + (u ? mentionTokenFor(u) : b.dataset.rtag) + ' ';
          if (!rt.value.includes(tok.trim())) rt.value = (rt.value && !/\s$/.test(rt.value) ? rt.value + ' ' : rt.value) + tok;
          rt.focus(); ra.disabled = !rt.value.trim();
        }));
      }
      q('[data-rf]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.rf; if (rfiles.has(id)) rfiles.delete(id); else rfiles.add(id); b.classList.toggle('on', rfiles.has(id)); }));
      $('w2-rup')?.addEventListener('click', () => openUploadForm(card, () => draw()));
      if (ra) ra.addEventListener('click', () => {
        const text = rt.value.trim();
        if (!text) return;
        const mentions = parseMentions(text);
        (card.revisions = card.revisions || []).push({ id: uid('rv'), text, files: [...rfiles], at: Date.now(), by: currentUser.id, done: false, ...(mentions.length ? { mentions } : {}) });
        touch(card, 'Revisi ditandai: ' + text.slice(0, 60));
        renderWf2(); draw(); showToast('Revisi ditandai 🔁');
      });
      q('[data-rdone]').forEach((b) => b.addEventListener('click', () => {
        const r = (card.revisions || []).find((x) => x.id === b.dataset.rdone);
        if (r) { r.done = true; r.doneAt = Date.now(); r.doneBy = currentUser.id; touch(card, 'Revisi dikonfirmasi selesai'); renderWf2(); draw(); }
      }));
      q('[data-a]').forEach((b) => b.addEventListener('click', () => action(b.dataset.a)));
      q('[data-go]').forEach((b) => b.addEventListener('click', () => { const c = appState.wfCards.find((x) => x.id === b.dataset.go); if (c) openCard(c); }));
    }

    function action(a) {
      if (a === 'close') return closeCard();
      if (a === 'create') {
        const mis = missing(card);
        if (!String(card.title || '').trim()) { showToast('Isi nama client dulu'); return; }
        const done = addCard(card);
        showToast(done ? 'Order tersimpan → antrian ' + ((marketOf(card) || {}).name || '') : 'Order tersimpan di New (brief ' + (REQ.length - mis.length) + '/' + REQ.length + ')');
        const saved = card; renderWf2(); closeCard(); openCard(saved); return;
      }
      if (['prio', 'pause', 'toqueue', 'toprog', 'tocomplete', 'reopen'].includes(a)) cardAct(card, a);
      else if (a === 'thall') { showTh = !showTh; draw(); return; }
      else if (a === 'adddet') { detailsOf(card).push({ label: '', value: '' }); draw(); const l = ov.querySelectorAll('[data-dl]'); if (l.length) l[l.length - 1].focus(); return; }
      else if (a === 'export') return openExport(card);
      else if (a === 'repeat') return openRepeat(card);
      else if (a === 'canvas') { closeCard(); return openBrief(card); }
      else if (a === 'del') {
        const b = ov.querySelector('[data-a=del]');
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Yakin hapus? Klik lagi'; return; }
        removeCard(card);
        showToast('Kartu dihapus'); return closeCard();
      }
      renderWf2(); draw();
    }
    draw();
  }

  /* ---------- ekspor PDF brief ---------- */
  const SECS = [
    ['summary', 'Deadline'], ['spec', 'Spesifikasi'], ['opts', 'Detail tambahan'], ['notes', 'Catatan client'],
    ['refs', 'Gambar referensi'], ['revs', 'Revisi'], ['canvas', 'Kanvas Milanote (halaman terpisah)'], ['rules', 'Aturan pengerjaan'],
  ];

  let canvasMissing = null;
  const STYLUS = '<svg class="x-ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4.5 19.5l2-5.6L15.8 4.6a2.1 2.1 0 013 0l.6.6a2.1 2.1 0 010 3l-9.3 9.3z" fill="#6c63d6"/><path d="M6.5 13.9l3.6 3.6" stroke="#fff" stroke-width="1.4"/><path d="M4.5 19.5l2.6-1 -1.6-1.6z" fill="#2f2a3d"/><path d="M14.2 6.2l3.6 3.6" stroke="#ffd24d" stroke-width="1.6"/></svg>';

  /** host: panel cozy. Tanpa host, tampil sebagai popup */
  function openExport(card, host) {
    const o = host || document.createElement('div');
    if (!host) { o.className = 'w2-ov w2-ov2'; document.body.appendChild(o); }
    card.briefSel = card.briefSel || {};
    card.refNotes = card.refNotes || {};
    const sel = (k) => card.briefSel[k] !== false;
    const refsAll = imgFiles(card);
    let refSel = card.briefRefs || refsAll.map((f) => f.id);
    const hasCanvas = appState.wfBriefItems.some((i) => i.cardId === card.id && i.type !== 'arrow' && i.type !== 'presence');
    const sv = svcOf(card.service);
    const stages = cfg().stages;
    const stageNow = stat(card) === 'wip' ? stageOf(card) : (stages[0] || {}).id;

    o.innerHTML = `<div class="w2-modal w2-exp"><div class="w2-top"><button type="button" class="w2-x" id="x-close">✕</button><b class="w2-xt">Ekspor Brief PDF</b><span class="w2-sp"></span><span class="w2-muted" id="x-msg"></span><button type="button" class="w2-btn go" id="x-go">⬇ Unduh PDF</button></div>
      <div class="w2-xbody"><div class="w2-xside">
        <h4>Brief untuk tahap</h4><select class="select" id="x-stage">${stages.map((s) => `<option value="${esc(s.id)}" ${s.id === stageNow ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</select>
        <h4>Masukkan ke brief</h4>
        ${SECS.map(([k, l]) => `<label class="w2-xck"><input type="checkbox" data-sec="${k}" ${sel(k) ? 'checked' : ''} ${k === 'canvas' && !hasCanvas ? 'disabled' : ''} /> ${l}</label>`).join('')}
        <h4>Gambar referensi</h4><div class="w2-thgrid">${refsAll.length ? refsAll.map((f) => `<button type="button" class="w2-thopt ${refSel.includes(f.id) ? 'on' : ''}" data-ref="${esc(f.id)}" title="${esc(f.name)}"><img src="${esc(imgSrc(f, 160))}" alt="" referrerpolicy="no-referrer" /></button>`).join('') : '<span class="w2-muted" style="grid-column:1/-1">Belum ada gambar di kartu.</span>'}</div>
        <div id="x-notes"></div>
        <p class="w2-muted">Teks di pratinjau bisa langsung diedit. Perubahan hanya untuk PDF ini.</p></div>
        <div class="w2-xprev"><div class="w2-page" id="x-page" contenteditable="true" spellcheck="false"></div></div></div></div>`;

    const page = o.querySelector('#x-page');
    const li = (t) => esc(t).replace(/\n/g, '<br>');
    const stageName = () => { const s = stages.find((x) => x.id === o.querySelector('#x-stage').value); return s ? s.title : ''; };
    refSel = refSel.filter((id) => refsAll.some((f) => f.id === id));
    const curRefs = () => refSel.map((id) => refsAll.find((f) => f.id === id)).filter(Boolean);
    let canvasBlob = null, canvasUrlLocal = '';
    const canvasHTML = () => `<h3>Kanvas referensi lengkap</h3>${canvasUrlLocal ? `<a class="x-cvlink" href="${esc(card.canvasUrl || '#')}"><img class="x-cvimg" src="${esc(canvasUrlLocal)}" alt="" /></a>` : '<div class="w2-muted x-cvwait">Menyiapkan pratinjau kanvas…</div>'}<div class="x-cvcap">Klik gambar atau buka versi ukuran penuh: <a class="x-canvas" href="${esc(card.canvasUrl || '#')}">${card.canvasUrl ? esc(card.canvasUrl) : '(link dibuat otomatis saat PDF diunduh)'}</a></div>`;
    async function prepCanvas() {
      if (!hasCanvas || canvasBlob) return;
      try {
        canvasMissing = null;
        canvasBlob = await renderCanvasPng(card);
        if (canvasMissing) { const m = o.querySelector('#x-msg'); if (m) m.textContent = `⚠ ${canvasMissing.n} gambar belum bisa tergambar di kanvas — perbarui Storage.gs ke v4 (lihat README).`; }
        if (canvasBlob) { canvasUrlLocal = URL.createObjectURL(canvasBlob); const sec = page.querySelector('[data-sec=canvas]'); if (sec) sec.innerHTML = canvasHTML(); }
      } catch (e) { const w = page.querySelector('.x-cvwait'); if (w) w.textContent = 'Pratinjau kanvas gagal dibuat.'; }
    }

    function renderNotes() {
      const box = o.querySelector('#x-notes');
      const rs = curRefs();
      box.innerHTML = rs.length ? '<h4>Petunjuk tiap gambar <span class="w2-muted">(seret ⋮⋮ untuk mengurutkan)</span></h4>' + rs.map((f) => `<div class="w2-xn" data-row="${esc(f.id)}"><span class="w2-xn-grip" title="Seret untuk mengubah urutan">⋮⋮</span><img src="${esc(imgSrc(f, 100))}" alt="" referrerpolicy="no-referrer" /><input class="input" data-note="${esc(f.id)}" value="${esc(card.refNotes[f.id] || '')}" placeholder="Petunjuk untuk freelance…" /></div>`).join('') : '';
      box.querySelectorAll('[data-note]').forEach((inp) => inp.addEventListener('input', () => {
        card.refNotes[inp.dataset.note] = inp.value;
        const cap = page.querySelector(`[data-fid="${inp.dataset.note}"] .x-note`);
        if (cap) cap.textContent = inp.value;
        const fc = page.querySelector(`[data-fid="${inp.dataset.note}"] figcaption`); if (fc) fc.style.display = inp.value.trim() ? '' : 'none';
      }));
      box.querySelectorAll('.w2-xn-grip').forEach((g) => g.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const row = g.closest('.w2-xn'); row.classList.add('drag');
        const move = (ev) => {
          ev.preventDefault();
          const rows = [...box.querySelectorAll('.w2-xn')].filter((r) => r !== row);
          const after = rows.find((r) => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
          if (after) after.before(row); else rows[rows.length - 1].after(row);
        };
        const up = () => {
          document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
          row.classList.remove('drag');
          refSel = [...box.querySelectorAll('.w2-xn')].map((r) => r.dataset.row);
          card.briefRefs = refSel; save();
          page.querySelector('[data-sec=refs]').innerHTML = '<h3>Gambar referensi</h3>' + refsHTML();
        };
        document.addEventListener('pointermove', move, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
      }));
    }
    const refsHTML = () => {
      const rs = curRefs();
      return rs.length ? `<div class="x-imgs">${rs.map((f) => `<figure data-fid="${esc(f.id)}"><img src="${esc(imgSrc(f, 800))}" alt="" referrerpolicy="no-referrer" /><figcaption${String(card.refNotes[f.id] || '').trim() ? '' : ' style="display:none"'}><div class="x-note">${esc(card.refNotes[f.id] || '')}</div></figcaption></figure>`).join('')}</div>` : '<div>—</div>';
    };
    function build() {
      const scopes = (card.scopes || []).join(' + ') || '—';
      const dets = detailsOf(card).filter((d) => String(d.label || '').trim());
      const revs = card.revisions || [];
      page.innerHTML = `
        <div class="x-hd"><span class="x-lg">${STYLUS}<span>Brief <span class="x-stg">${esc(stageName())}</span></span></span><b>${new Date().toLocaleDateString(uiLocale(), { day: 'numeric', month: 'long', year: 'numeric' })}</b></div>
        <h1 class="x-h1">${esc(card.title)}</h1>
        <div class="x-tags">${[sv ? sv.label : '', card.subtype, scopes !== '—' ? scopes : ''].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="x-sec" data-sec="summary"><table class="x-tb"><tr><td>Deadline</td><td><b>${card.due ? esc(new Date(card.due + 'T00:00:00').toLocaleDateString(uiLocale(), { day: 'numeric', month: 'long', year: 'numeric' })) : '—'}</b></td></tr></table></div>
        <div class="x-sec" data-sec="spec"><h3>Spesifikasi</h3><table class="x-tb"><tr><td>Service</td><td>${esc(sv ? sv.label : '—')}</td></tr><tr><td>Tipe</td><td>${esc(card.subtype || '—')}</td></tr><tr><td>Cakupan gambar</td><td>${esc(scopes)}</td></tr></table></div>
        <div class="x-sec" data-sec="opts"><h3>Detail tambahan</h3>${dets.length ? `<table class="x-tb">${dets.map((d) => `<tr><td>${esc(d.label)}</td><td>${esc(d.value || '✓')}</td></tr>`).join('')}</table>` : '<div>—</div>'}</div>
        <div class="x-sec" data-sec="notes"><h3>Catatan</h3><div>${li(card.desc || '—')}</div></div>
        <div class="x-sec" data-sec="refs"><h3>Gambar referensi</h3>${refsHTML()}</div>
        <div class="x-sec" data-sec="revs"><h3>Revisi</h3>${revs.length ? revs.map((r) => `<div class="x-rev ${r.done ? 'd' : ''}"><b>${r.done ? 'Selesai' : 'Aktif'}</b> · ${esc(new Date(r.at).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }))}<br>${li(r.text)}${(r.files || []).length ? `<div class="x-imgs s">${r.files.map((id) => { const f = wfFilesOf(card).find((x) => x.id === id); return f ? `<figure><img src="${esc(imgSrc(f, 500))}" alt="" referrerpolicy="no-referrer" /></figure>` : ''; }).join('')}</div>` : ''}</div>`).join('') : '<div>Tidak ada revisi.</div>'}</div>
        <div class="x-sec" data-sec="rules"><h3>Aturan pengerjaan</h3><div>${li(cfg().rules)}</div></div>
        <div class="x-sec x-newpage" data-sec="canvas" contenteditable="false">${canvasHTML()}</div>`;
      apply();
    }
    function apply() {
      page.querySelectorAll('[data-sec]').forEach((n) => {
        const cb = o.querySelector(`input[data-sec="${n.dataset.sec}"]`);
        n.style.display = cb && !cb.checked ? 'none' : '';
      });
    }
    build(); renderNotes();
    if (sel('canvas')) prepCanvas();
    o.querySelector('#x-stage').addEventListener('change', () => { const h = page.querySelector('.x-stg'); if (h) h.textContent = stageName(); });
    o.querySelectorAll('input[data-sec]').forEach((cb) => cb.addEventListener('change', () => { card.briefSel[cb.dataset.sec] = cb.checked; apply(); save(); if (cb.dataset.sec === 'canvas' && cb.checked) prepCanvas(); }));
    o.querySelectorAll('[data-ref]').forEach((b) => b.addEventListener('click', () => {
      b.classList.toggle('on');
      const id = b.dataset.ref;
      refSel = b.classList.contains('on') ? refSel.filter((x) => x !== id).concat(id) : refSel.filter((x) => x !== id);
      card.briefRefs = refSel; save();
      page.querySelector('[data-sec=refs]').innerHTML = '<h3>Gambar referensi</h3>' + refsHTML();
      renderNotes();
    }));
    const close = () => { if (canvasUrlLocal) URL.revokeObjectURL(canvasUrlLocal); if (host) return; o.remove(); renderWf2(); };
    o.querySelector('#x-close').addEventListener('click', close);
    if (!host) o.addEventListener('pointerdown', (e) => { if (e.target === o) close(); });

    o.querySelector('#x-go').addEventListener('click', async () => {
      const msg = o.querySelector('#x-msg'), btn = o.querySelector('#x-go');
      btn.disabled = true; msg.textContent = '';
      const useCanvas = o.querySelector('input[data-sec=canvas]').checked && hasCanvas;
      if (useCanvas) {
        msg.textContent = 'Membuat kanvas…';
        try {
          await prepCanvas();
          const blob = canvasBlob;
          if (blob) {
            const safe = String(card.title || 'brief').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'brief';
            const up = await uploadToMarket(card.marketId, new File([blob], `Kanvas ${safe}.png`, { type: 'image/png' }), wfFolderOf(card), null, wfStoragePath(card));
            card.canvasUrl = up.url; save();
            const a = page.querySelector('.x-canvas'); if (a) { a.href = up.url; a.textContent = up.url; }
            const ai = page.querySelector('.x-cvlink'); if (ai) ai.href = up.url;
          }
        } catch (err) {
          msg.textContent = '⚠ Kanvas tidak terunggah: ' + err.message;
          const a = page.querySelector('.x-canvas'); if (a && !card.canvasUrl) a.closest('[data-sec]').style.display = 'none';
        }
      }
      printPage(page, card);
      btn.disabled = false;
      if (!msg.textContent.startsWith('⚠')) msg.textContent = 'Pilih “Simpan sebagai PDF” di jendela cetak.';
    });
  }

  function printPage(page, card) {
    const clone = page.cloneNode(true);
    clone.removeAttribute('contenteditable');
    clone.querySelectorAll('[data-sec]').forEach((n) => { if (n.style.display === 'none') n.remove(); });
    // halaman kanvas dipisah (page break di dalam sel tabel tidak selalu jalan)
    const cvSec = clone.querySelector('.x-newpage'); if (cvSec) cvSec.remove();
    // tabel dengan thead/tfoot kosong = margin atas/bawah tiap halaman, tanpa header/footer browser (@page margin 0)
    const pg = (h) => `<table class="x-pg"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td>${h}</td></tr></tbody></table>`;
    
    const css = `@page{size:A4;margin:0}*{box-sizing:border-box}body{font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;color:#2f2a3d;font-size:12.5px;margin:0;padding:0 14mm}
      .x-pg{width:100%;border-collapse:collapse}.x-pg>thead td,.x-pg>tfoot td{height:14mm;padding:0}.x-pg>tbody>tr>td{padding:0}
      .x-brk{break-before:page;page-break-before:always;height:0}.x-newpage{margin-top:0}.x-newpage .x-cvimg{max-height:245mm}
      .x-hd{display:flex;justify-content:space-between;border-bottom:3px solid #ffd24d;padding-bottom:8px}.x-lg{font-weight:700;font-size:15px}.x-hd b{color:#8a829c;font-size:12px}
      .x-h1{font-size:26px;margin:16px 0 4px}.x-tags span{display:inline-block;background:#f3eefa;border-radius:8px;padding:3px 10px;font-size:11px;font-weight:700;margin-right:6px}
      .x-sec{margin-top:16px;break-inside:avoid}.x-sec h3{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#6c63d6;border-bottom:1px solid #eee;padding-bottom:3px;margin:0 0 7px}
      .x-tb{width:100%;border-collapse:collapse}.x-tb td{padding:4px 0;vertical-align:top}.x-tb td:first-child{width:150px;color:#8a829c}
      .x-ck{display:inline-block;margin-right:14px}.x-imgs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.x-imgs figure{margin:0}.x-imgs img{width:100%;max-height:200px;object-fit:contain;border-radius:6px;background:#faf6fd}
      .x-imgs.s{grid-template-columns:repeat(4,1fr)}.x-imgs figcaption{font-size:10px;color:#8a829c;margin-top:3px}.x-note{color:#2f2a3d;font-size:11.5px;margin-top:2px}
      .x-rev{border:1px solid #ffd0da;background:#fff6f8;border-radius:8px;padding:8px 10px;margin-bottom:6px}.x-rev.d{border-color:#e6e3ee;background:#f7f7f9}
      .x-canvas{color:#2457d6;word-break:break-all}.x-lg{display:inline-flex;align-items:center;gap:6px}
      .x-cvlink{display:block}.x-cvimg{display:block;width:100%;max-height:235mm;object-fit:contain;border:1px solid #e6e3ee;border-radius:8px;background:#f7f3ff}.x-cvcap{margin-top:8px;font-size:11px;color:#8a829c}.w2-muted{color:#8a829c}.x-ft{margin-top:24px;border-top:1px solid #eee;padding-top:6px;font-size:10px;color:#a89fb8}`;
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    const d = f.contentDocument;
    d.open();
    d.write(`<!doctype html><html><head><meta charset="utf-8"><title>Brief ${esc(card.title)}</title><style>${css}</style></head><body>${pg(clone.innerHTML)}${cvSec ? `<div class="x-brk"></div>${pg(cvSec.outerHTML)}` : ''}</body></html>`);
    d.close();
    const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { showToast('Gagal membuka jendela cetak'); } setTimeout(() => f.remove(), 60000); };
    const imgs = [...d.images];
    Promise.all(imgs.map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; })))).then(() => setTimeout(go, 200));
  }

  /* ---------- gambar kanvas brief (PNG ukuran penuh) ---------- */
  async function renderCanvasPng(card) {
    const all = (appState.wfBriefItems || []).filter((i) => i.cardId === card.id && !i.board && i.type !== 'presence');
    const free = all.filter((i) => i.type !== 'arrow' && !i.col);
    if (!free.length) return null;
    const kids = (id) => all.filter((i) => i.col === id && i.type !== 'arrow').sort((a, b) => (a.ord || 0) - (b.ord || 0));
    const measure = document.createElement('canvas').getContext('2d');
    measure.font = '13px sans-serif';
    const wrap = (ctx, text, w) => {
      const out = [];
      String(text || '').split('\n').forEach((para) => {
        let line = '';
        para.split(/\s+/).forEach((word) => { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; });
        out.push(line);
      });
      return out;
    };
    const hOf = (it, w) => {
      if (it.type === 'column') { let h = 44; kids(it.id).forEach((k) => { h += hOf(k, w - 20) + 8; }); return Math.max(h + 8, 80); }
      if (it.type === 'todo') return 40 + (it.items || []).length * 24;
      if (it.type === 'image') { const c = it.crop || { w: 1, h: 1 }; return it.ar ? Math.round(w / ((it.ar * c.w) / c.h)) : it.h || 150; }
      if (it.type === 'note' || it.type === 'text') return Math.max(it.h || 0, 24 + wrap(measure, it.text, w - 20).length * 18);
      if (it.type === 'link') return 64;
      if (it.type === 'color') return 90;
      if (it.type === 'board') return 70;
      return 60;
    };
    const rect = new Map();
    free.forEach((i) => rect.set(i.id, { x: i.x, y: i.y, w: i.w || 220, h: hOf(i, i.w || 220) }));
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    rect.forEach((r) => { minX = Math.min(minX, r.x); minY = Math.min(minY, r.y); maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h); });
    let thumbErr = '', missing = 0;
    const pad = 40;
    const W = maxX - minX + pad * 2, H = maxY - minY + pad * 2 + 30;
    const k = Math.min(2, 7000 / Math.max(W, H));
    const cv2 = document.createElement('canvas');
    cv2.width = Math.round(W * k); cv2.height = Math.round(H * k);
    const g = cv2.getContext('2d');
    g.scale(k, k);
    g.fillStyle = '#f7f3ff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8a829c'; g.font = 'bold 14px sans-serif'; g.fillText(`${card.title || 'Brief'} — kanvas referensi · ${new Date().toLocaleDateString(uiLocale())}`, pad, 26);
    g.translate(pad - minX, pad + 30 - minY);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const text = (t, x, y, w, color, font) => { g.fillStyle = color || '#2d274b'; g.font = font || '13px sans-serif'; wrap(g, t, w).forEach((l, n) => g.fillText(l, x, y + n * 18)); };
    const loadImg0 = (src, cors) => new Promise((res) => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    const mk = getMarkets().find((m) => m.id === card.marketId);
    const cache = new Map();
    /** gambar Drive tidak boleh digambar langsung ke canvas (CORS) → coba lh3 (CORS), lalu lewat skrip penyimpanan market */
    const loadImg = (src) => {
      if (!cache.has(src)) cache.set(src, (async () => {
        if (/^(data|blob):/.test(src)) return loadImg0(src);
        const m = /[?&]id=([\w-]+)|\/d\/([\w-]+)/.exec(src || '');
        const id = m ? m[1] || m[2] : '';
        if (!id) return loadImg0(src, true);
        let im = await loadImg0(`https://lh3.googleusercontent.com/d/${id}=w1200`, true);
        if (im) return im;
        for (const ep of [...getStorages(), ...(mk && mk.storageUrl ? [mk] : [])]) {
          try { const j = await storageCall(ep, { action: 'thumb', id, w: 1200 }); im = await loadImg0(`data:${j.mime || 'image/png'};base64,${j.data}`); if (im) return im; } catch (e) { thumbErr = e.message; }
        }
        return null;
      })());
      return cache.get(src);
    };
    async function draw(it, x, y, w) {
      const h = hOf(it, w);
      if (it.type === 'column') {
        g.fillStyle = it.color || '#ece8ff'; rr(x, y, w, h, 12); g.fill();
        text(it.title || 'Kolom', x + 12, y + 24, w - 24, '#2d274b', 'bold 14px sans-serif');
        let cy = y + 40;
        for (const kid of kids(it.id)) { const kh = hOf(kid, w - 20); await draw(kid, x + 10, cy, w - 20); cy += kh + 8; }
        return h;
      }
      if (it.type === 'image') {
        const im = await loadImg(it.src);
        if (im) {
          g.save();
          if (it.rot && !it.col) { g.translate(x + w / 2, y + h / 2); g.rotate((it.rot * Math.PI) / 180); g.translate(-x - w / 2, -y - h / 2); }
          rr(x, y, w, h, 8); g.clip();
          const c = it.crop || { x: 0, y: 0, w: 1, h: 1 }, iw = im.naturalWidth, ih = im.naturalHeight;
          g.translate(x + (it.flipH ? w : 0), y + (it.flipV ? h : 0)); g.scale(it.flipH ? -1 : 1, it.flipV ? -1 : 1);
          g.drawImage(im, c.x * iw, c.y * ih, c.w * iw, c.h * ih, 0, 0, w, h);
          g.restore();
        }
        else { missing++; g.fillStyle = '#e9e1f4'; rr(x, y, w, h, 8); g.fill(); text('🖼 gambar (lihat di aplikasi)', x + 10, y + h / 2, w - 20, '#8a829c'); }
        return h;
      }
      if (it.type === 'color') { g.fillStyle = it.color || '#ccc'; rr(x, y, w, h, 10); g.fill(); text(it.color || '', x + 10, y + h - 12, w, '#fff', 'bold 12px sans-serif'); return h; }
      if (it.type === 'todo') {
        g.fillStyle = '#fff'; rr(x, y, w, h, 10); g.fill(); g.strokeStyle = '#e3dcee'; g.stroke();
        text(it.title || 'To-do', x + 12, y + 22, w - 24, '#2d274b', 'bold 13px sans-serif');
        (it.items || []).forEach((r, n) => text(`${r.d ? '☑' : '☐'} ${r.t || ''}`, x + 12, y + 46 + n * 24, w - 24, r.d ? '#8a829c' : '#2d274b'));
        return h;
      }
      if (it.type === 'link') { g.fillStyle = '#fff'; rr(x, y, w, h, 10); g.fill(); g.strokeStyle = '#e3dcee'; g.stroke(); text('🔗 ' + (it.title || it.url || ''), x + 12, y + 24, w - 24, '#2457d6', 'bold 13px sans-serif'); text(it.url || '', x + 12, y + 44, w - 24, '#8a829c', '11px sans-serif'); return h; }
      if (it.type === 'board') { g.fillStyle = '#d9ecff'; rr(x, y, w, h, 12); g.fill(); text('▦ ' + (it.title || 'Board'), x + 12, y + 30, w - 24, '#2d274b', 'bold 14px sans-serif'); return h; }
      g.fillStyle = it.type === 'note' ? it.color || '#fff3a8' : 'rgba(0,0,0,0)'; if (it.type === 'note') { rr(x, y, w, h, 8); g.fill(); }
      text(it.text || '', x + 10, y + 22, w - 20, '#2d274b', it.type === 'text' ? '15px sans-serif' : '13px sans-serif');
      return h;
    }
    for (const it of free) { const r = rect.get(it.id); await draw(it, r.x, r.y, r.w); }
    g.strokeStyle = '#6c63d6'; g.fillStyle = '#6c63d6'; g.lineWidth = 2;
    all.filter((i) => i.type === 'arrow').forEach((a) => {
      const end = (id, anc, x, y) => { if (id) { const r = rect.get(id); return r ? { rect: r, anc } : null; } return x === undefined ? null : { pt: { x, y } }; };
      const A = end(a.from, a.fa, a.x1, a.y1), B = end(a.to, a.ta, a.x2, a.y2);
      if (!A || !B) return;
      const geo = cvArrowGeom(A, B, a.bend, a.bendU, a.cc), p1 = geo.p1, p2 = geo.p2;
      g.setLineDash(a.dash ? [9, 7] : []);
      g.beginPath(); g.moveTo(p1.x, p1.y); if (geo.cubic) g.bezierCurveTo(geo.c1.x, geo.c1.y, geo.c2.x, geo.c2.y, p2.x, p2.y); else if (a.bend) g.quadraticCurveTo(geo.c.x, geo.c.y, p2.x, p2.y); else g.lineTo(p2.x, p2.y); g.stroke();
      g.setLineDash([]);
      const from = geo.cubic || a.bend ? geo.c : p1, an = Math.atan2(p2.y - from.y, p2.x - from.x);
      g.beginPath(); g.moveTo(p2.x, p2.y); g.lineTo(p2.x - 12 * Math.cos(an - 0.4), p2.y - 12 * Math.sin(an - 0.4)); g.lineTo(p2.x - 12 * Math.cos(an + 0.4), p2.y - 12 * Math.sin(an + 0.4)); g.closePath(); g.fill();
    });
    if (missing) canvasMissing = { n: missing, err: thumbErr };
    return new Promise((res) => cv2.toBlob((b) => res(b), 'image/png'));
  }

  /* ---------- pengaturan workflow ---------- */
  function openCfg() {
    const c = cfg();
    const html = `<p class="section-subtitle">Satu baris = satu pilihan. Pisahkan sub-pilihan dengan koma.</p>
      <div class="form-group"><label class="form-label">Service &amp; tipe <span class="section-subtitle">(format: Nama: tipe 1, tipe 2)</span></label>
        <textarea name="services" class="textarea" rows="6">${esc(c.services.map((s) => `${s.label}${s.subs && s.subs.length ? ': ' + s.subs.join(', ') : ''}`).join('\n'))}</textarea></div>
      <div class="form-group"><label class="form-label">Cakupan gambar (pisahkan dengan koma)</label><textarea name="scopes" class="textarea" rows="2">${esc(c.scopes.join(', '))}</textarea></div>
      <div class="form-group"><label class="form-label">Opsi tambahan / toggle (pisahkan dengan koma)</label><textarea name="toggles" class="textarea" rows="2">${esc(c.toggles.join(', '))}</textarea></div>
      <div class="form-group"><label class="form-label">Tahap pengerjaan (satu baris satu tahap, berurutan)</label><textarea name="stages" class="textarea" rows="4">${esc(c.stages.map((s) => s.title).join('\n'))}</textarea></div>
      <div class="form-group"><label class="form-label">Aturan pengerjaan (muncul di PDF brief)</label><textarea name="rules" class="textarea" rows="4">${esc(c.rules)}</textarea></div>`;
    openEntityModal('⚙ Pengaturan Workflow', html, (fd) => { simpanCfg(Object.fromEntries(fd)); renderWf2(); showToast('Pengaturan workflow disimpan'); });
  }
  /** isi = teks dari formulir: satu baris satu pilihan */
  function simpanCfg(isi) {
    const list = (s) => String(s || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
    const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
    const old = cfg();
    const services = String(isi.services || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [name, subs] = l.split(/:(.*)/s);
      const label = name.trim();
      const prev = old.services.find((s) => s.label.toLowerCase() === label.toLowerCase());
      return { id: prev ? prev.id : slug(label), label, icon: prev ? prev.icon : '✨', subs: list(subs) };
    });
    const stages = String(isi.stages || '').split('\n').map((l) => l.trim()).filter(Boolean).map((t) => { const prev = old.stages.find((s) => s.title.toLowerCase() === t.toLowerCase()); return { id: prev ? prev.id : slug(t) + '-' + Math.random().toString(36).slice(2, 5), title: t }; });
    let item = cfgItem();
    if (!item) { item = { id: 'wfcfg', cardId: '__cfg', type: 'config' }; appState.wfBriefItems.push(item); }
    Object.assign(item, { services, scopes: list(isi.scopes), toggles: list(isi.toggles), stages, rules: String(isi.rules || '').trim() });
    save();
  }

  /* ---------- pasang ---------- */
  window.wfLinkStatus = function (c) {
    const s = stat(c);
    return { done: s === 'done', label: s === 'new' ? 'Baru' : s === 'queue' ? 'Antrian' : s === 'wip' ? stageTitle(c) : 'Selesai', due: c.due || '' };
  };
  // dipakai tampilan cozy (cozy.js)
  window.wfInfo = { stat, stageTitle, lastAct, missing, svcOf, thumb: (c, sz) => imgSrc(thumbFile(c), sz), cfg, stageOf, subsOf, detailsOf, ordersOf, orderRank, clientNames,
    imgSrc, isImg, imgFiles, thumbFile, driveId, dlUrl, touch, cardAct, briefChanged, newCard, addCard, removeCard, linkFilesTo, createRepeat, openExport, openCfg, simpanCfg, batas, setBatas, alurOf, hambatOf, setHambatan, umur, gerak, macet };
  window.renderWorkflow = renderWf2;
  window.openCardModal = function (existing, tab) { openCard(existing || null, tab); };
  window.openStageModal = function () { showToast('Tahap diatur di ⚙ Pengaturan'); };
})();
