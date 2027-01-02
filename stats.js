/* Studio Task Hub — 📊 Statistik penyelesaian Task Harian
   Tepat hari  = selesai di hari yang sama dengan hari task dibuat
   Dilanjutkan = sempat pindah ke hari berikutnya (lewat jam 06.00) lalu selesai
   Tertunda    = belum selesai */
(function () {
  const st = { days: 14, who: 'all', noRoutine: false };
  const esc = (v) => escapeHTML(String(v == null ? '' : v));

  function collect() {
    const today = getTodayISO();
    const start = addDaysISO(today, -(st.days - 1));
    const all = liveDaily().filter((t) => canViewItem(t) && t.title);
    const tasks = all.filter((t) => (st.who === 'all' || t.assignee === st.who) && !(st.noRoutine && (t.isRoutine || t.routineId)));
    const doneDay = (t) => t.doneAt || t.date;
    const origin = (t) => (isCarried(t) && t.carriedDate) || t.date;
    const done = tasks.filter((t) => t.done && doneDay(t) >= start && doneDay(t) <= today);
    const pending = tasks.filter((t) => !t.done && t.date && t.date >= start && t.date <= today);
    const late = done.filter((t) => origin(t) < doneDay(t));
    const onTime = done.length - late.length;
    const avgDelay = late.length ? late.reduce((a, t) => a + daysBetweenISO(origin(t), doneDay(t)), 0) / late.length : 0;
    const perDay = [];
    for (let i = st.days - 1; i >= 0; i--) {
      const d = addDaysISO(today, -i);
      const dd = done.filter((t) => doneDay(t) === d);
      const l = dd.filter((t) => origin(t) < d).length;
      perDay.push({ d, on: dd.length - l, late: l, pend: d === today ? pending.length : 0 });
    }
    const people = (appState.users || []).filter((u) => st.who === 'all' || u.id === st.who).map((u) => {
      const D = done.filter((t) => t.assignee === u.id), P = pending.filter((t) => t.assignee === u.id);
      const L = D.filter((t) => origin(t) < doneDay(t)).length;
      return { u, done: D.length, pend: P.length, late: L, rate: D.length + P.length ? D.length / (D.length + P.length) : null };
    }).filter((p) => p.done + p.pend > 0);
    const stuck = pending.map((t) => ({ t, n: daysBetweenISO(origin(t), today) + 1 })).sort((a, b) => b.n - a.n).slice(0, 8);
    return { today, done, pending, late, onTime, avgDelay, perDay, people, stuck };
  }

  function chart(perDay) {
    const W = 640, H = 210, pl = 28, pb = 26, pt = 10, n = perDay.length;
    const max = Math.max(3, ...perDay.map((p) => p.on + p.late + p.pend));
    const bw = (W - pl - 8) / n, y = (v) => pt + (H - pt - pb) * (1 - v / max);
    let g = '';
    const step = max <= 6 ? 1 : Math.ceil(max / 5);
    for (let v = 0; v <= max; v += step) g += `<line x1="${pl}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}" class="st-grid"/><text x="${pl - 6}" y="${y(v) + 4}" class="st-ax" text-anchor="end">${v}</text>`;
    perDay.forEach((p, i) => {
      const x = pl + i * bw + bw * 0.18, w = bw * 0.64;
      let base = 0;
      [['on', 'st-on'], ['late', 'st-late'], ['pend', 'st-pend']].forEach(([k, cls]) => {
        if (!p[k]) return;
        g += `<rect x="${x}" y="${y(base + p[k])}" width="${w}" height="${y(base) - y(base + p[k])}" rx="3" class="${cls}"><title>${esc(shortDate(p.d))} — ${k === 'on' ? 'tepat hari' : k === 'late' ? 'selesai setelah dilanjutkan' : 'belum selesai'}: ${p[k]}</title></rect>`;
        base += p[k];
      });
      if (n <= 14 || i % Math.ceil(n / 10) === 0 || i === n - 1) g += `<text x="${x + w / 2}" y="${H - 8}" class="st-ax" text-anchor="middle">${esc(p.d.slice(8))}/${esc(p.d.slice(5, 7))}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="st-chart" role="img" aria-label="Task selesai per hari">${g}</svg>`;
  }

  function draw(ov) {
    const r = collect();
    const tot = r.done.length + r.pending.length;
    const rate = tot ? Math.round((r.done.length / tot) * 100) : 0;
    const users = (appState.users || []).filter((u) => canViewItem({ assignee: u.id }));
    ov.querySelector('.st-body').innerHTML = `
      <div class="st-ctrl">
        <span class="st-seg">${[7, 14, 30].map((d) => `<button type="button" data-days="${d}" class="${st.days === d ? 'on' : ''}">${d} hari</button>`).join('')}</span>
        <select class="input st-who"><option value="all">Semua orang</option>${users.map((u) => `<option value="${esc(u.id)}" ${st.who === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>
        <label class="st-ck"><input type="checkbox" ${st.noRoutine ? 'checked' : ''} class="st-nr"/> Tanpa task rutin</label>
      </div>
      <div class="st-tiles">
        <div class="st-tile"><b>${r.done.length}</b><span>Selesai</span></div>
        <div class="st-tile on"><b>${r.onTime}</b><span>Tepat hari</span></div>
        <div class="st-tile late"><b>${r.late.length}</b><span>Selesai setelah dilanjutkan</span></div>
        <div class="st-tile pend"><b>${r.pending.length}</b><span>Belum selesai</span></div>
        <div class="st-tile"><b>${rate}%</b><span>Tingkat penyelesaian</span></div>
        <div class="st-tile"><b>${r.avgDelay ? r.avgDelay.toFixed(1) : '0'}</b><span>Rata-rata hari tertunda</span></div>
      </div>
      <div class="st-card"><h4>Task selesai per hari</h4>${chart(r.perDay)}
        <div class="st-leg"><i class="st-on"></i>Tepat hari <i class="st-late"></i>Selesai setelah dilanjutkan <i class="st-pend"></i>Belum selesai (hari ini)</div></div>
      <div class="st-two">
        <div class="st-card"><h4>Per orang</h4>${r.people.map((p) => `<div class="st-person"><div class="st-pn"><b>${esc(p.u.name)}</b><small>${p.done} selesai${p.late ? ` (${p.late} dilanjutkan)` : ''} · ${p.pend} belum</small></div><div class="st-bar"><i style="width:${Math.round((p.rate || 0) * 100)}%"></i></div><span class="st-pct">${p.rate == null ? '–' : Math.round(p.rate * 100) + '%'}</span></div>`).join('') || '<p class="w2-muted">Belum ada data di periode ini.</p>'}</div>
        <div class="st-card"><h4>Paling lama tertunda</h4>${r.stuck.map((x) => `<div class="st-stuck"><span class="st-days">${x.n} hari</span><div><b>${esc(x.t.title)}</b><small>${esc(personName(x.t.assignee) || '')}${x.t.carriedDate ? ' · sejak ' + esc(shortDate(x.t.carriedDate)) : ''}</small></div></div>`).join('') || '<p class="w2-muted">Tidak ada task tertunda 🎉</p>'}</div>
      </div>
      <p class="w2-muted">Hari berganti jam 06.00. Task yang belum selesai pindah ke hari berikutnya sebagai task yang sama (tidak menumpuk), dengan tanda ↪ "lanjutan dari …".</p>`;
    ov.querySelectorAll('[data-days]').forEach((b) => b.addEventListener('click', () => { st.days = +b.dataset.days; draw(ov); }));
    ov.querySelector('.st-who').addEventListener('change', (e) => { st.who = e.target.value; draw(ov); });
    ov.querySelector('.st-nr').addEventListener('change', (e) => { st.noRoutine = e.target.checked; draw(ov); });
  }

  function open() {
    if (!currentUser) return;
    const ov = document.createElement('div');
    ov.className = 'w2-ov w2-ov2';
    ov.innerHTML = `<div class="w2-modal st-modal"><div class="w2-top"><button type="button" class="w2-x">✕</button><b style="font-size:1.05rem">📊 Statistik penyelesaian task</b><span class="w2-sp"></span></div><div class="st-body"></div></div>`;
    document.body.appendChild(ov);
    const close = () => { document.removeEventListener('keydown', k, true); ov.remove(); };
    const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', k, true);
    ov.addEventListener('pointerdown', (e) => { if (e.target === ov) close(); });
    ov.querySelector('.w2-x').addEventListener('click', close);
    if (!isKoordinator() && st.who === 'all') st.who = currentUser.id;
    draw(ov);
  }

  // dipakai Dashboard cozy
  window.statsInfo = (days, noRoutine) => { const s = { ...st }; Object.assign(st, { days, who: 'all', noRoutine: !!noRoutine }); try { return collect(); } finally { Object.assign(st, s); } };
  window.openTaskStats = open;
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#daily-stats-btn')) open(); });
})();
