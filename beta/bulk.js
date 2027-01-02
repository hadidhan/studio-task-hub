/* Studio Task Hub — 📥 Input Massal (khusus Koordinator)
   Satu "script" JSON → banyak perubahan market / target / KPI / task / rutin sekaligus.
   Script hanya DATA, tidak pernah dijalankan sebagai kode. Alurnya: periksa di salinan data → tampilkan
   perubahannya → baru diterapkan ke data asli. Kalau ada satu kesalahan, tidak ada yang diterapkan. */
(function () {
  const VALID_CODE = /^[A-Za-z0-9][\w.-]{0,59}$/;
  const fail = (msg) => { throw new Error(msg); };
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

  /* ---------- Pembaca nilai: (nilai dari script, salinan data) → nilai yang disimpan ---------- */
  const text = (v) => (v === null ? '' : ['string', 'number'].includes(typeof v) ? String(v).trim() : fail('harus berupa teks'));
  const title = (v) => text(v) || fail('tidak boleh kosong');
  const bool = (v) => (typeof v === 'boolean' ? v : fail('harus true atau false'));
  const amount = (v) => (v === null ? 0 : typeof v === 'number' && v >= 0 ? v : fail('harus berupa angka, contoh 500'));
  const date = (v) => {
    const s = text(v);
    if (!s) return '';
    const d = new Date(s + 'T00:00:00Z');
    return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(d) && d.toISOString().slice(0, 10) === s ? s : fail(`"${s}" bukan tanggal yang benar, pakai format 2027-01-31`);
  };
  const month = (v) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(text(v)) ? text(v) : fail('pakai format 2027-01'));
  const url = (v) => { const s = text(v); return !s || /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : fail('harus diawali https://'); };
  const color = (v) => (/^#[0-9a-f]{6}$/i.test(text(v)) ? text(v) : fail('pakai kode warna seperti #8b85ff'));
  const jadwal = (v) => {
    const s = text(v).toLowerCase();
    let a;
    if (!s || /^((se)?tiap hari|harian)$/.test(s)) return 'Tiap hari';
    if (s === 'hari kerja') return 'Hari kerja';
    if ((a = s.match(/^(?:(?:se)?tiap )?(\d+) hari(?: sekali)?(?: mulai (\d{4}-\d\d-\d\d))?$/)) && +a[1] > 0 && +a[1] <= 90) return tulisJadwal({ m: 'jarak', n: +a[1], a: a[2] ? date(a[2]) : getTodayISO() });
    if ((a = s.match(/^(?:tiap )?tanggal ([\d, ]+)$/))) { const t = [...new Set(a[1].split(',').map(Number))]; if (t.every((n) => n > 0 && n < 32)) return tulisJadwal({ m: 'tgl', t }); }
    const d = s.replace(/^(se)?tiap /, '').split(/\s*(?:,|\bdan\b)\s*/).map((x) => NAMA_HARI.findIndex((h) => h.toLowerCase() === x));
    return d.every((i) => i >= 0) ? tulisJadwal({ m: 'hari', d: [...new Set(d)] }) : fail(`"${text(v)}" tidak dikenal. Contoh: tiap hari, hari kerja, senin, rabu, tiap 2 hari, tanggal 1, 15`);
  };
  const icon = (v) => { const s = text(v); return s.length <= 4 && !/[<>&"']/.test(s) ? s : fail('cukup satu emoji'); };
  const oneOf = (map) => (v) => map[text(v).toLowerCase()] || fail(`"${text(v)}" tidak dikenal. Pilihan: ${Object.keys(map).join(', ')}`);
  /** Rujukan ke data lain: kode dulu, lalu nama yang persis sama */
  const ref = (what, listOf, name) => (v, st) => {
    const s = text(v);
    if (!s) return '';
    const list = listOf(st);
    const byName = list.filter((x) => String(x[name]).trim().toLowerCase() === s.toLowerCase());
    const hit = list.find((x) => x.id === s) || (byName.length === 1 ? byName[0] : null);
    if (hit) return hit.id;
    if (byName.length > 1) fail(`ada ${byName.length} ${what} bernama "${s}", pakai kodenya: ${byName.map((x) => x.id).join(', ')}`);
    return fail(`${what} "${s}" tidak ditemukan. Yang ada: ${list.slice(0, 20).map((x) => `${x[name]} (${x.id})`).join(', ') || 'belum ada'}`);
  };

  const marketsOf = (st) => st.markets.filter((m) => m.kind !== 'storage');
  const person = ref('anggota', (st) => st.users, 'name');
  const owner = ref('admin/koordinator', (st) => st.users.filter((u) => u.role !== 'ilustrator'), 'name');
  const marketRef = ref('market', marketsOf, 'name');
  const targetRef = ref('target', (st) => st.targets, 'title');
  const kpiRef = ref('KPI', (st) => st.kpis, 'title');
  const category = oneOf({ produksi: 'produksi', marketing: 'marketing', finansial: 'finansial', sdm: 'sdm' });
  const KIND = { pekerjaan: 'task', pemasukan: 'income' };

  /* Kolom tiap bagian: nama di script → [nama di data, label, pembaca nilai] */
  const SECTIONS = {
    market: { label: 'Market', coll: 'markets', name: 'name', fields: {
      nama: ['name', 'Nama', title], link: ['url', 'Link', url], jenis: ['type', 'Jenis', oneOf({ toko: 'toko', komisi: 'komisi' })],
      warna: ['color', 'Warna', color], ikon: ['icon', 'Ikon', icon], shop: ['shop', 'Shop', bool], pj: ['ownerId', 'Penanggung jawab', owner] } },
    target: { label: 'Target', coll: 'targets', name: 'title', fields: {
      nama: ['title', 'Nama', title], catatan: ['desc', 'Catatan', text], kategori: ['category', 'Kategori', category], market: ['marketId', 'Market', marketRef],
      jenis: ['kind', 'Jenis', oneOf(KIND)], bulan: ['month', 'Bulan', month], jumlah: ['amount', 'Jumlah ($)', amount] } },
    kpi: { label: 'KPI', coll: 'kpis', name: 'title', fields: {
      nama: ['title', 'Nama', title], catatan: ['desc', 'Catatan', text], target: ['targetId', 'Target', targetRef], kategori: ['category', 'Kategori', category],
      market: ['marketId', 'Market', marketRef], pic: ['pic', 'PIC', person], deadline: ['deadline', 'Deadline', date] } },
    rutin: { label: 'Rutin', coll: 'routineTemplates', name: 'title', fields: {
      nama: ['title', 'Nama', title], catatan: ['desc', 'Catatan', text], untuk: ['assignee', 'Untuk', person], aktif: ['active', 'Aktif', bool], jadwal: ['jadwal', 'Jadwal', jadwal] } },
    task: { label: 'Task', name: 'title', fields: {
      nama: ['title', 'Nama', title], catatan: ['desc', 'Catatan', text], untuk: ['assignee', 'Untuk', person], kpi: ['kpiId', 'KPI', kpiRef],
      tanggal: ['date', 'Tanggal', date], selesai: ['done', 'Selesai', bool] } },
  };
  const ORDER = ['market', 'target', 'kpi', 'rutin', 'task']; // yang dirujuk lebih dulu

  function showValue(prop, v, st) {
    if (v === true) return 'ya';
    if (v === false) return 'tidak';
    if (v === '' || v === undefined || v === null) return '—';
    const from = { ownerId: st.users, pic: st.users, assignee: st.users, marketId: st.markets, targetId: st.targets, kpiId: st.kpis }[prop];
    const hit = from && from.find((x) => x.id === v);
    if (hit) return hit.name || hit.title;
    if (prop === 'kind') return v === 'income' ? 'pemasukan' : 'pekerjaan';
    return String(v);
  }

  /* ---------- Task: satu hal bagi pengguna, dua tempat di data (terjadwal/KPI & Task Harian) ---------- */
  function findTask(st, code) {
    const w = st.weeklyTasks.find((t) => t.id === code);
    if (w) return { rec: w, coll: 'weeklyTasks', view: { ...w, date: w.scheduledDate || '' } };
    // sch_<kode> = task terjadwal tanpa KPI yang sudah pindah ke Task Harian
    const d = st.dailyTasks.find((t) => t.id === code && !t.removed) || st.dailyTasks.find((t) => t.id === `sch_${code}` && !t.removed);
    if (!d) return null;
    if (d.routineId) fail('ini task rutin otomatis, ubah lewat bagian "rutin"');
    if (d.kpiTaskId && st.weeklyTasks.some((t) => t.id === d.kpiTaskId)) fail(`ini salinan harian, pakai kode "${d.kpiTaskId}"`);
    return { rec: d, coll: 'dailyTasks', view: { ...d } };
  }

  function dropTask(st, id) {
    st.weeklyTasks = st.weeklyTasks.filter((t) => t.id !== id);
    st.dailyTasks = st.dailyTasks.filter((t) => t.id !== id && t.id !== `sch_${id}` && t.kpiTaskId !== id);
  }

  function writeTask(st, code, found, patch, today) {
    const next = { title: '', desc: '', assignee: '', kpiId: '', date: '', done: false, ...(found ? found.view : {}), ...patch };
    const copies = found && found.coll === 'weeklyTasks' ? st.dailyTasks.filter((d) => d.kpiTaskId === code && !d.removed) : [];
    const moved = !found || 'date' in patch || 'done' in patch;
    let coll = found ? found.coll : 'weeklyTasks';
    if (coll === 'dailyTasks' && !next.date) fail('tanggal: task yang sudah ada di Task Harian harus punya tanggal');
    if (coll === 'dailyTasks' && next.date > today) coll = 'weeklyTasks';
    // Task selesai di hari yang sudah lewat = riwayat, tempatnya di Task Harian
    else if (coll === 'weeklyTasks' && moved && !copies.length && next.done && next.date && next.date <= today) coll = 'dailyTasks';
    if ((!found || 'date' in patch || 'kpiId' in patch) && !next.date && !next.kpiId) fail('isi "tanggal" atau "kpi", supaya task ini tampil di aplikasi');

    let rec;
    if (found && found.coll === coll) rec = found.rec;
    else {
      rec = { ...(found ? found.rec : {}), id: code };
      ['date', 'scheduledDate', 'promoted', 'carried', 'carriedDate', 'carriedFrom', 'carryRoot', 'scheduledFor', 'fromWeekly', 'kpiTaskId'].forEach((k) => delete rec[k]);
      dropTask(st, code); // termasuk sisa salinan yang pernah dihapus, supaya ID-nya bisa dipakai lagi
      if (coll === 'dailyTasks') rec.isRoutine = false;
      st[coll].push(rec);
    }
    Object.assign(rec, { title: next.title, desc: next.desc || '', kpiId: next.kpiId || '' });
    assigneeFields(rec, next.assignee);
    if (!!rec.done !== !!next.done || rec.done === undefined) {
      rec.done = !!next.done;
      if (rec.done) rec.doneAt = !found && next.date && next.date <= today ? next.date : today;
      else delete rec.doneAt;
      delete rec.doneTs;
      copies.forEach((d) => { d.done = rec.done; if (rec.done) d.doneAt = rec.doneAt; else { delete d.doneAt; delete d.doneTs; } });
    }
    if (coll === 'dailyTasks') { rec.date = next.date; return; }
    if ((rec.scheduledDate || '') !== next.date) {
      // sama seperti Edit Task: salinan harian yang belum selesai dilepas lalu dijadwalkan ulang
      st.dailyTasks = st.dailyTasks.filter((d) => !(d.kpiTaskId === code && !d.done));
      rec.promoted = false;
    }
    rec.scheduledDate = next.date;
    copies.forEach((d) => {
      if (d.done) return;
      Object.assign(d, { title: rec.title, desc: rec.desc, kpiId: rec.kpiId });
      assigneeFields(d, rec.assignee);
    });
  }

  /* ---------- Data selain task ---------- */
  function defaultsFor(sec, patch, st) {
    if (sec === 'market') {
      const used = st.markets.map((m) => m.color);
      return { url: '', type: 'toko', icon: '🛒', ownerId: '', color: MARKET_COLOR_PRESETS.find((c) => !used.includes(c)) || MARKET_COLOR_PRESETS[0] };
    }
    if (sec === 'target') return { desc: '', category: 'marketing', marketId: '', kind: 'task', month: getTodayISO().slice(0, 7), amount: 0 };
    if (sec === 'kpi') {
      const tg = st.targets.find((t) => t.id === patch.targetId) || {};
      return { v: 2, desc: '', targetId: '', category: tg.category || 'produksi', marketId: tg.marketId || '', pic: currentUser.id, deadline: '' };
    }
    if (sec === 'rutin') return { desc: '', assignee: currentUser.id, active: true };
    const k = st.kpis.find((x) => x.id === patch.kpiId);
    return { assignee: (k && k.pic) || currentUser.id };
  }

  function writeItem(st, sec, code, rec, data, today) {
    if (!rec) { rec = { id: code }; st[SECTIONS[sec].coll].push(rec); }
    Object.assign(rec, data);
    if (sec === 'target' && rec.kind !== 'income') rec.amount = 0;
    if (sec !== 'rutin') return;
    assigneeFields(rec, rec.assignee);
    st.dailyTasks.forEach((t) => {
      if (t.routineId === rec.id && t.date >= today && !t.done && !t.removed) Object.assign(t, { title: rec.title, desc: rec.desc, assignee: rec.assignee, role: rec.role });
    });
  }

  function removeItem(st, sec, code) {
    if (sec === 'task') {
      const f = findTask(st, code);
      return dropTask(st, f.rec.id);
    }
    const coll = SECTIONS[sec].coll;
    st[coll] = st[coll].filter((x) => x.id !== code);
    if (sec === 'target') st.kpis.forEach((k) => { if (k.targetId === code) k.targetId = ''; });
    if (sec === 'kpi') [...st.weeklyTasks, ...st.dailyTasks].forEach((t) => { if (t.kpiId === code) t.kpiId = ''; });
  }

  /* ---------- Baca script ---------- */
  function parseScript(raw) {
    const a = raw.indexOf('{'), b = raw.lastIndexOf('}'); // abaikan ```json dan kalimat di sekitarnya
    if (a < 0 || b < a) fail('Script harus berupa JSON yang diawali { dan diakhiri }.');
    let data;
    try { data = JSON.parse(raw.slice(a, b + 1)); }
    catch (e) { fail('JSON-nya belum benar, mungkin terpotong atau kurang koma: ' + e.message); }
    // "timeline" dan "task" adalah hal yang sama
    if (data.timeline !== undefined) {
      if (data.task !== undefined && !(Array.isArray(data.task) && Array.isArray(data.timeline))) fail('Bagian "task" dan "timeline" harus berupa daftar [ … ].');
      data.task = (data.task || []).concat(data.timeline);
      delete data.timeline;
    }
    return data;
  }

  /** Terapkan script ke salinan data. Hasil: { state, rows, errors } */
  function plan(state, data) {
    const st = clone(state);
    const today = getTodayISO();
    const rows = [], errors = [], removals = [];
    Object.keys(data).forEach((k) => { if (!SECTIONS[k]) errors.push(`Bagian "${k}" tidak dikenal. Pilihan: ${ORDER.join(', ')}.`); });
    ORDER.forEach((sec) => {
      if (data[sec] === undefined) return;
      const S = SECTIONS[sec];
      if (!Array.isArray(data[sec])) { errors.push(`Bagian "${sec}" harus berupa daftar [ … ].`); return; }
      const seen = new Set();
      data[sec].forEach((item, i) => {
        let where = `${S.label} ke-${i + 1}`;
        try {
          if (!isObj(item)) fail('harus berupa { … }');
          const code = text(item.kode === undefined ? '' : item.kode);
          if (!code) fail('"kode" belum diisi');
          where += ` (${code})`;
          if (seen.has(code)) fail('kode ini dipakai dua kali di script');
          seen.add(code);
          const found = sec === 'task' ? findTask(st, code) : null;
          const rec = found ? found.rec : sec === 'task' ? null : st[S.coll].find((x) => x.id === code);
          if (rec && rec.kind === 'storage') fail('kode ini milik penyimpanan Drive, pakai kode lain');
          if (item.hapus !== undefined && bool(item.hapus)) {
            if (rec) removals.push({ sec, code, name: rec[S.name] });
            else rows.push({ act: 'lewati', sec, name: item.nama ? text(item.nama) : code, notes: ['Sudah tidak ada, jadi dilewati'] });
            return;
          }
          if (!rec && !VALID_CODE.test(code)) fail('kode hanya boleh huruf, angka, titik, - dan _ (maksimal 60, tanpa spasi)');

          const patch = {};
          const problems = [];
          Object.keys(item).forEach((k) => {
            if (k === 'kode' || k === 'hapus') return;
            const f = Object.prototype.hasOwnProperty.call(S.fields, k) ? S.fields[k] : null;
            if (!f) { problems.push(`kolom "${k}" tidak dikenal. Pilihan: ${Object.keys(S.fields).join(', ')}`); return; }
            try { patch[f[0]] = f[2](item[k], st); } catch (e) { problems.push(`${k}: ${e.message}`); }
          });
          if (!rec && item.nama === undefined) problems.push('"nama" wajib diisi untuk data baru');
          if (problems.length) fail(problems.join('; '));

          const notes = [];
          const view = found ? found.view : rec || {};
          const data2 = rec ? patch : { ...defaultsFor(sec, patch, st), ...patch };
          if (sec === 'task') {
            const done = 'done' in data2 ? data2.done : !!view.done;
            // Task Harian yang belum selesai sudah dilanjutkan ke hari ini: tanggal lama di script tidak menariknya mundur
            if (found && found.coll === 'dailyTasks' && !done && data2.date && data2.date < today) delete data2.date;
            if (!done && data2.date && data2.date < today && data2.date !== view.date) notes.push('Tanggalnya sudah lewat dan belum selesai, jadi masuk ke Task Harian hari ini');
          }
          if (!rec && sec !== 'task' && st[S.coll].some((x) => String(x[S.name]).trim().toLowerCase() === data2[S.name].toLowerCase())) notes.push('⚠ Sudah ada yang bernama sama dengan kode lain, hasilnya bisa dobel');
          const same = (x, y) => (x || '') === (y || ''); // kosong, 0, dan false dianggap sama
          const changes = Object.values(S.fields)
            .filter(([p]) => p in data2 && !same(view[p], data2[p]) && !(!rec && p === S.name))
            .map(([p, label]) => ({ label, from: rec ? showValue(p, view[p], st) : null, to: showValue(p, data2[p], st) }));
          if (rec && !changes.length) { rows.push({ act: 'sama', sec, name: view[S.name], notes }); return; }

          if (sec === 'task') writeTask(st, code, found, data2, today);
          else writeItem(st, sec, code, rec, data2, today);
          rows.push({ act: rec ? 'ubah' : 'baru', sec, name: rec ? view[S.name] : data2[S.name], changes, notes });
        } catch (e) { errors.push(`${where}: ${e.message}`); }
      });
    });
    // Hapus paling akhir, sesudah KPI / task sempat dipindah ke tempat lain oleh script yang sama
    removals.forEach(({ sec, code, name }) => {
      const notes = [];
      if (sec === 'target' && st.kpis.some((k) => k.targetId === code)) notes.push('KPI di dalamnya tetap ada, tanpa target');
      if (sec === 'kpi' && [...st.weeklyTasks, ...st.dailyTasks].some((t) => t.kpiId === code)) notes.push('Task di dalamnya tetap ada, tanpa KPI');
      removeItem(st, sec, code);
      rows.push({ act: 'hapus', sec, name, notes });
    });
    return { state: st, rows, errors };
  }

  /** Data sekarang dalam format script (tanpa sandi, tanpa task rutin otomatis) */
  function exportScript(state) {
    const since = addDaysISO(getTodayISO(), -31);
    const pack = (sec, rec) => {
      const o = { kode: rec.id };
      Object.entries(SECTIONS[sec].fields).forEach(([k, [p]]) => {
        let v = rec[p];
        if (v === undefined || v === null || v === '') return;
        if ((p === 'done' || p === 'shop') && !v) return; // "selesai: false" di script lama bisa membatalkan centang
        if (p === 'amount' && !v) return;
        if (p === 'kind') v = v === 'income' ? 'pemasukan' : 'pekerjaan';
        o[k] = v;
      });
      return o;
    };
    return {
      market: marketsOf(state).map((x) => pack('market', x)),
      target: state.targets.map((x) => pack('target', x)),
      kpi: state.kpis.map((x) => pack('kpi', x)),
      rutin: state.routineTemplates.map((x) => pack('rutin', x)),
      task: [
        ...state.weeklyTasks.filter((t) => !t.removed).map((t) => pack('task', { ...t, date: t.scheduledDate })),
        ...state.dailyTasks.filter((t) => !t.removed && !t.routineId && !t.isRoutine && !t.kpiTaskId && (!t.done || t.date >= since)).map((t) => pack('task', t)),
      ],
    };
  }

  const EXAMPLE = {
    market: [{ kode: 'kofi', nama: 'Ko-fi', link: 'https://ko-fi.com/contoh', jenis: 'komisi', warna: '#5aa9e6', ikon: '☕' }],
    target: [{ kode: '2027-01-order', nama: 'Naikkan order Januari', kategori: 'marketing', market: 'kofi', jenis: 'pekerjaan', bulan: '2027-01' }],
    kpi: [{ kode: '2027-01-porto', nama: 'Selesaikan portfolio baru', target: '2027-01-order', kategori: 'marketing', market: 'kofi', deadline: '2027-01-31' }],
    task: [
      { kode: '2027-01-porto-1', nama: 'Pilih 10 karya terbaik', kpi: '2027-01-porto', tanggal: '2027-01-05' },
      { kode: '2027-01-porto-2', nama: 'Susun halaman portfolio', kpi: '2027-01-porto', tanggal: '2027-01-12', catatan: 'Ukuran A4, maksimal 6 halaman' },
    ],
    rutin: [{ kode: 'cek-chat', nama: 'Cek chat masuk', aktif: true }],
  };

  function guideText(state) {
    const team = state ? `
## Data yang sudah ada di Task Hub
Anggota (isi "untuk", "pic", "pj" dengan kode ini):
${state.users.map((u) => `- ${u.id} = ${u.name} (${u.role})`).join('\n')}

Market:
${marketsOf(state).map((m) => `- ${m.id} = ${m.name}`).join('\n') || '- belum ada'}
` : '';
    return `# Format script Input Massal — Studio Task Hub

Buat SATU objek JSON dengan format di bawah. Script ini berisi data saja, bukan kode program. Kirim di dalam satu blok kode supaya mudah disalin.

## Aturan
- Bagian yang tersedia: market, target, kpi, task, rutin. Tulis hanya bagian yang dibutuhkan. "timeline" boleh dipakai sebagai nama lain dari "task".
- Setiap data wajib punya "kode": huruf, angka, titik, - atau _, tanpa spasi, maksimal 60 karakter. Kode tidak boleh dobel dalam satu bagian.
- Kode yang sudah ada di Task Hub = data itu DIUBAH. Kode baru = data DITAMBAH. Jadi pakai kode yang sama selamanya untuk hal yang sama.
- Saat mengubah, tulis "kode" dan kolom yang berubah saja. Kolom yang tidak ditulis tetap seperti semula. Isi "" untuk mengosongkan.
- Untuk menghapus: { "kode": "…", "hapus": true }. Data yang tidak disebut di script tidak dihapus.
- Tanggal: "2027-01-31". Bulan: "2027-01". Angka tanpa tanda kutip.
- Susunannya: target → kpi → task. Satu target berisi beberapa KPI, satu KPI berisi beberapa task.
- Progres KPI dihitung dari jumlah task yang selesai, jadi setiap KPI perlu punya task.

## Kolom
- market: kode, nama (wajib), link, jenis ("toko" seperti Etsy / "komisi" seperti VGen), warna ("#8b85ff"), ikon (satu emoji), shop (true/false, jual aset digital), pj (admin atau koordinator)
- target: kode, nama (wajib), catatan, kategori, market, jenis ("pekerjaan" / "pemasukan"), bulan, jumlah (dolar, hanya untuk "pemasukan")
- kpi: kode, nama (wajib), catatan, target (kode target), kategori, market, pic, deadline
- task: kode, nama (wajib), catatan, untuk, kpi (kode KPI), tanggal, selesai (true/false). Isi minimal salah satu dari kpi atau tanggal. Tulis "selesai" hanya kalau memang mau mengubah statusnya.
- rutin (muncul otomatis sesuai jadwal): kode, nama (wajib), catatan, untuk, aktif (true/false), jadwal ("tiap hari", "hari kerja", "senin, rabu", "tiap 2 hari mulai 2027-01-02", "tanggal 1, 15"). Tanpa jadwal berarti tiap hari
- Pilihan kategori: produksi, marketing, finansial, sdm.
- Kalau "untuk" kosong, task diberikan ke PIC KPI-nya. Kalau "pic" kosong, KPI diberikan ke koordinator yang memasukkan script.

## Contoh
\`\`\`json
${JSON.stringify(EXAMPLE, null, 2)}
\`\`\`
${team}`;
  }

  window.bulkInput = { parseScript, plan, exportScript, guideText, EXAMPLE };

  /* ---------- Tampilan ---------- */
  const $ = (id) => document.getElementById(id);
  const ACT = { baru: 'Baru', ubah: 'Diubah', hapus: 'Dihapus', lewati: 'Dilewati' };
  let checked = null; // hasil pemeriksaan terakhir (string baris), harus sama saat diterapkan
  let undo = null; // { before, after } dari penerapan terakhir

  function drawResult(res) {
    const esc = escapeHTML;
    const n = (act) => res.rows.filter((r) => r.act === act).length;
    const active = res.rows.filter((r) => ACT[r.act]);
    const willChange = n('baru') + n('ubah') + n('hapus');
    const ok = !res.errors.length && willChange > 0;
    let html;
    if (res.errors.length) {
      html = `<p class="bulk-sum">${esc(t(`${res.errors.length} masalah ditemukan. Belum ada yang diubah.`))}</p><ul class="bulk-err" data-no-i18n>${res.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`;
    } else {
      html = `<p class="bulk-sum">${esc(t(willChange ? `${n('baru')} baru, ${n('ubah')} diubah, ${n('hapus')} dihapus, ${n('sama')} tetap sama.` : 'Tidak ada yang berubah. Isi script sudah sama dengan data sekarang.'))}</p>`
        + ORDER.map((sec) => {
          const rows = active.filter((r) => r.sec === sec);
          return rows.length ? `<h4 class="bulk-h">${esc(SECTIONS[sec].label)}</h4><ul class="bulk-rows" data-no-i18n>${rows.map((r) => `<li><span class="bulk-act bulk-${r.act}">${esc(t(ACT[r.act]))}</span><div><b>${esc(r.name)}</b>${(r.changes || []).map((c) => `<small>${esc(t(c.label))}: ${c.from === null ? '' : `<s>${esc(c.from)}</s> → `}${esc(c.to)}</small>`).join('')}${r.notes.map((x) => `<small class="bulk-note">${esc(x)}</small>`).join('')}</div></li>`).join('')}</ul>` : '';
        }).join('');
    }
    $('bulk-result').innerHTML = html;
    $('bulk-apply-btn').classList.toggle('hidden', !ok);
    checked = ok ? JSON.stringify(res.rows) : null;
  }

  function check() {
    try {
      const res = plan(appState, parseScript($('bulk-input').value));
      drawResult(res);
      return res;
    } catch (e) {
      drawResult({ rows: [], errors: [e.message] });
      return null;
    }
  }

  /** dipakai tampilan cozy: res = hasil plan() tanpa kesalahan. Mengembalikan fungsi untuk membatalkan */
  window.bulkInput.terapkan = (res) => {
    const before = entriesOf(appState);
    commit(diffEntries(before, entriesOf(res.state)));
    const u = undo = { before, after: entriesOf(appState) };
    return () => { undo = u; undoLast(); };
  };
  window.bulkInput.namaBagian = (sec) => SECTIONS[sec].label;
  window.bulkInput.urutan = ORDER;
  const commit = (changes) => {
    changes.forEach((c) => applyChangeLocal(appState, c));
    promoteScheduledTasks();
    generateRoutinesForDate(getTodayISO(), true);
    syncToCloudIfConfigured();
    renderAll();
  };

  function apply() {
    if (!isKoordinator()) return;
    const seen = checked;
    const res = check(); // data bisa berubah karena sinkron sejak diperiksa
    if (!res || !checked) return;
    if (checked !== seen) { showToast('Data tim baru saja berubah. Cek lagi daftarnya, lalu terapkan.'); return; }
    const before = entriesOf(appState);
    commit(diffEntries(before, entriesOf(res.state)));
    undo = { before, after: entriesOf(appState) };
    const count = res.rows.filter((r) => ['baru', 'ubah', 'hapus'].includes(r.act)).length;
    $('bulk-input').value = '';
    clearResult();
    $('bulk-undo-btn').classList.remove('hidden');
    showToast(`${count} perubahan diterapkan ✅`);
  }

  function undoLast() {
    if (!undo || !isKoordinator()) return;
    const now = entriesOf(appState);
    const all = diffEntries(undo.after, undo.before);
    // Data yang sudah diubah lagi sesudahnya (oleh siapa pun) tidak ikut dikembalikan
    const safe = all.filter((c) => now[c.k] === undo.after[c.k]);
    safe.forEach((c) => applyChangeLocal(appState, c));
    syncToCloudIfConfigured();
    renderAll();
    undo = null;
    $('bulk-undo-btn').classList.add('hidden');
    showToast(all.length > safe.length ? `Dibatalkan, kecuali ${all.length - safe.length} data yang sudah diubah lagi` : 'Input terakhir dibatalkan');
  }

  function clearResult() {
    checked = null;
    $('bulk-result').innerHTML = '';
    $('bulk-apply-btn').classList.add('hidden');
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('bulk-check-btn').addEventListener('click', check);
    $('bulk-apply-btn').addEventListener('click', apply);
    $('bulk-undo-btn').addEventListener('click', undoLast);
    $('bulk-input').addEventListener('input', clearResult);
    const copy = async (txt, done) => showToast((await copyText(txt)) ? done : 'Gagal menyalin');
    $('bulk-guide-btn').addEventListener('click', () => copy(guideText(appState), 'Panduan disalin. Tempel ke Claude di project KPI.'));
    $('bulk-export-btn').addEventListener('click', () => copy(JSON.stringify(exportScript(appState), null, 2), 'Data sekarang disalin dalam format script'));
  });
})();
