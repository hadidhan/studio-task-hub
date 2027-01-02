/* Cek logika Input Massal memakai app.js yang asli: node tests/bulk.test.js */
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const stub = { addEventListener() {}, matchMedia: () => ({ addEventListener() {} }) };
const ctx = vm.createContext({
  ...stub, console, setTimeout: () => 0, clearTimeout() {}, setInterval() {}, URL, navigator: {}, location: { protocol: 'file:' },
  document: { ...stub, readyState: 'loading', getElementById: () => null, querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
});
ctx.window = ctx;
['app.js', 'bulk.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx));
const run = (code) => vm.runInContext(code, ctx);
const json = (v) => JSON.parse(JSON.stringify(v));
run(`showToast = () => {}; renderAll = () => {};
  appState = ensureStateShape({ users: [{ id: 'boss', name: 'Bos', role: 'koordinator' }, { id: 'rani', name: 'Rani', role: 'admin' }, { id: 'ilu', name: 'Ilu', role: 'ilustrator' }],
    kpis: [], weeklyTasks: [], dailyTasks: [], routineTemplates: [], markets: [{ id: 'etsy', name: 'Etsy', type: 'toko', color: '#f4a261', icon: '🛍️', ownerId: 'rani', storageToken: 'RAHASIA' }] });
  currentUser = appState.users[0];`);
const today = run('getTodayISO()'), day = (n) => run(`addDaysISO(getTodayISO(), ${n})`);
const B = ctx.bulkInput;
const plan = (s) => B.plan(run('appState'), B.parseScript(typeof s === 'string' ? s : JSON.stringify(s)));
const apply = (s) => {
  const r = plan(s);
  assert.deepStrictEqual(json(r.errors), []);
  ctx.__s = r.state;
  run('diffEntries(entriesOf(appState), entriesOf(__s)).forEach((c) => applyChangeLocal(appState, c)); promoteScheduledTasks(); carryOverUnfinished(); reconcileKpiTasks();');
  return json(r.rows);
};
const get = (coll, id) => run('appState')[coll].find((x) => x.id === id);
// gunung pilihan market tetap ada setelah diubah lewat script
run(`appState.markets[0].gunung = 'laut'`);
apply({ market: [{ kode: 'etsy', nama: 'Etsy', link: 'https://www.etsy.com/' }] });
assert.strictEqual(get('markets', 'etsy').gunung, 'laut');

const errs = (s) => plan(s).errors.join('\n');

// data baru + rujukan ke data yang dibuat di script yang sama, "timeline" = "task"
const script = {
  target: [{ kode: 'tg', nama: 'Target', kategori: 'marketing', market: 'Etsy' }],
  kpi: [{ kode: 'k1', nama: 'KPI 1', target: 'tg', pic: 'Rani', deadline: day(20) }],
  task: [{ kode: 'a', nama: 'A', kpi: 'k1', tanggal: day(3) }, { kode: 'b', nama: 'B', untuk: 'ilu', tanggal: today }],
  timeline: [{ kode: 'c', nama: 'C', kpi: 'k1', tanggal: day(-2) }, { kode: 'd', nama: 'D', kpi: 'k1', tanggal: day(-40), selesai: true }],
};
apply('Ini script-nya:\n```json\n' + JSON.stringify(script) + '\n```');
assert.strictEqual(get('kpis', 'k1').marketId, 'etsy');
assert.strictEqual(get('kpis', 'k1').v, 2);
assert.strictEqual(get('weeklyTasks', 'a').assignee, 'rani'); // ikut PIC KPI
assert.strictEqual(get('dailyTasks', 'sch_b').date, today);
assert.strictEqual(get('dailyTasks', 'sch_c').kpiTaskId, 'c');
assert.strictEqual(get('dailyTasks', 'd').doneAt, day(-40));
assert.strictEqual(run('kpiStats(kpiById("k1")).total'), 3);

// script yang sama dua kali: tidak ada yang dobel atau berubah
assert.ok(apply(script).every((r) => r.act === 'sama'));

// kolom yang tidak ditulis tetap; centang tim tidak hilang; salinan harian ikut diperbarui
run('appState.dailyTasks.find((t) => t.id === "sch_b").done = true');
apply({ task: [{ kode: 'b', nama: 'B2' }, { kode: 'c', nama: 'C2' }], kpi: [{ kode: 'k1', deadline: '' }] });
assert.deepStrictEqual([get('dailyTasks', 'sch_b').title, get('dailyTasks', 'sch_b').done], ['B2', true]);
assert.strictEqual(get('dailyTasks', 'sch_c').title, 'C2');
assert.deepStrictEqual([get('kpis', 'k1').deadline, get('kpis', 'k1').pic], ['', 'rani']);

// pindah tanggal: hari ini → nanti → hari ini lagi, tetap satu task
run('appState.dailyTasks.find((t) => t.id === "sch_b").done = false');
const copies = (id) => ['weeklyTasks', 'dailyTasks'].flatMap((c) => run('appState')[c]).filter((t) => t.id.endsWith(id)).length;
apply({ task: [{ kode: 'b', tanggal: day(5) }] });
assert.strictEqual(get('weeklyTasks', 'b').scheduledDate, day(5));
assert.strictEqual(copies('b'), 1);
apply({ task: [{ kode: 'b', tanggal: today }] });
assert.strictEqual(get('dailyTasks', 'sch_b').date, today);
assert.strictEqual(copies('b'), 1);

// ekspor → impor: tidak ada perubahan, tidak ada rahasia
const out = JSON.stringify(B.exportScript(run('appState')));
assert.ok(!out.includes('RAHASIA') && !out.includes('passwordHash'));
assert.ok(json(plan(out).rows).every((r) => r.act === 'sama'), JSON.stringify(plan(out).rows.filter((r) => r.act !== 'sama')));
assert.deepStrictEqual(json(plan(out).errors), []);

// contoh di panduan harus lolos
assert.deepStrictEqual(json(plan(B.EXAMPLE).errors), []);

// kesalahan ditolak dan data asli tidak tersentuh
const before = JSON.stringify(run('appState'));
assert.match(errs({ kpii: [] }), /tidak dikenal/);
assert.match(errs({ kpi: [{ kode: 'x', nama: 'X', deadlin: '2027-01-01' }] }), /deadlin/);
assert.match(errs({ kpi: [{ kode: 'x', nama: 'X', deadline: '2027-02-30' }] }), /bukan tanggal/);
assert.match(errs({ task: [{ kode: 'x', nama: 'X' }] }), /tanggal/);
assert.match(errs({ task: [{ kode: 'x', nama: 'X', tanggal: today, untuk: 'Budi' }] }), /Rani \(rani\)/);
assert.match(errs({ task: [{ kode: 'x', nama: 'X', tanggal: today }, { kode: 'x', nama: 'Y', tanggal: today }] }), /dua kali/);
assert.match(errs({ task: [{ kode: 'x y', nama: 'X', tanggal: today }] }), /kode hanya boleh/);
assert.match(errs({ market: [{ kode: 'm', nama: 'M', link: 'javascript:alert(1)' }] }), /https/);
assert.match(errs({ market: [{ kode: 'm', nama: 'M', warna: 'red"><img' }] }), /warna/);
assert.match(errs({ users: [{ kode: 'boss' }] }), /tidak dikenal/);
assert.throws(() => plan('halo'), /JSON/);
assert.throws(() => plan('{"kpi": [}'), /JSON/);
assert.strictEqual(JSON.stringify(run('appState')), before);

// hapus: KPI hilang, task tetap ada; menghapus lagi hanya dilewati
apply({ kpi: [{ kode: 'k1', hapus: true }], task: [{ kode: 'a', hapus: true }] });
assert.strictEqual(get('kpis', 'k1'), undefined);
assert.strictEqual(copies('a'), 0);
assert.strictEqual(get('dailyTasks', 'd').kpiId, '');
assert.strictEqual(apply({ kpi: [{ kode: 'k1', hapus: true }] })[0].act, 'lewati');

// jadwal task rutin: tanpa jadwal (data lama) = tiap hari; tanggal 31 = hari terakhir bulan pendek
const cocok = (h, d) => run(`jadwalCocok(${JSON.stringify(h)}, ${JSON.stringify(d)})`);
assert.deepStrictEqual([[undefined, '2027-01-03'], ['Hari kerja', '2027-01-04'], ['Tiap Senin, Rabu', '2027-01-06'], ['Tiap 2 hari mulai 2027-01-02', '2027-01-04'], ['Tanggal 1, 31', '2027-02-28'], ['Tanggal 1, 31', '2027-03-31']].map((a) => cocok(...a)), Array(6).fill(true));
assert.deepStrictEqual([['Hari kerja', '2027-01-03'], ['Tiap Senin, Rabu', '2027-01-05'], ['Tiap 2 hari mulai 2027-01-02', '2027-01-05'], ['Tiap 2 hari mulai 2027-01-02', '2026-12-31'], ['Tanggal 1, 31', '2027-03-30']].map((a) => cocok(...a)), Array(5).fill(false));
['Tiap hari', 'Hari kerja', 'Tiap Senin, Minggu', 'Tiap 3 hari mulai 2027-01-02', 'Tanggal 1, 15'].forEach((h) => assert.strictEqual(run(`tulisJadwal(bacaJadwal(${JSON.stringify(h)}))`), h));
console.log('Input Massal: semua cek lolos');
