/* Pembagian gunung tiap market, memakai app.js yang asli: node tests/gunung.test.js */
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const stub = { addEventListener() {}, matchMedia: () => ({ addEventListener() {} }) }, simpanan = {};
const ctx = vm.createContext({
  ...stub, console, setTimeout: () => 0, clearTimeout() {}, setInterval() {}, URL, navigator: {}, location: { protocol: 'file:' },
  document: { ...stub, readyState: 'loading', getElementById: () => null, querySelectorAll: () => [] },
  localStorage: { getItem: (k) => simpanan[k] ?? null, setItem(k, v) { simpanan[k] = v; }, removeItem(k) { delete simpanan[k]; } },
});
ctx.window = ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), ctx);
const run = (code) => vm.runInContext(code, ctx);
const peta = (m) => ({ ...ctx.petaGunung(m) });
const mk = (...nama) => nama.map((n) => ({ id: n, name: n }));

const A = mk('Market A', 'Market B', 'Market C', 'D');
A[1].gunung = 'Semua market'; // isian bawaan formulir lama, bukan pilihan
const a = peta(A);
assert.strictEqual(new Set(Object.values(a)).size, 4);
assert(!Object.values(a).includes('salju'));
// pilihan sendiri dihormati, termasuk salju dan yang kembar; market lain menghindarinya
const b = peta([...mk('x'), { id: 'y', name: 'y', gunung: 'berapi' }, { id: 'z', name: 'z', gunung: 'salju' }]);
assert.deepStrictEqual([b.y, b.z], ['berapi', 'salju']);
assert.notStrictEqual(b.x, 'berapi');
// berulang hanya setelah semuanya terpakai
const c = Object.values(peta(mk(...'abcdefghij')));
assert.strictEqual(new Set(c.slice(0, 7)).size, 7);
assert.strictEqual(new Set(c.slice(7)).size, 3);
assert.deepStrictEqual(peta(mk('VGen', 'Etsy')), { VGen: 'VGen', Etsy: 'Etsy' });
assert.strictEqual(peta([{ id: 'q', name: 'q', gunung: 'toString' }]).q, 'berapi');

// Google Sheets: pembagian dikirim ke server oleh Koordinator saja, lalu tidak berubah saat market lain dihapus
(async () => {
  const user = { boss: { id: 'boss', name: 'Bos', role: 'koordinator' }, rani: { id: 'rani', name: 'Rani', role: 'admin' } };
  const server = { users: Object.values(user), markets: [...A, { id: 'stg', name: 'Drive', kind: 'storage', storageUrl: 'x' }], dailyTasks: [], weeklyTasks: [], routineTemplates: [], kpis: [], targets: [] };
  let kirim = [];
  ctx.__server = server;
  ctx.__jawab = async (p) => { kirim = p.changes; kirim.forEach((x) => run('applyChangeLocal')(server, x)); return { ok: true, state: JSON.parse(JSON.stringify(server)) }; };
  run(`showToast = () => {}; renderAll = () => {}; safeRenderAfterSync = () => {}; getSheetsUrl = () => 'x'; callSheets = __jawab; getSession = () => ({ id: currentUser.id, hash: 'h' });`);
  const masuk = (id) => { ctx.__u = user[id]; run('currentUser = __u; appState = ensureStateShape(JSON.parse(JSON.stringify(__server))); saveSnapshot(entriesOf(appState));'); };
  masuk('rani'); await run('runSync()'); await run('runSync()');
  assert.strictEqual(kirim.length, 0);
  masuk('boss'); await run('runSync()'); await run('runSync()');
  assert.deepStrictEqual([...kirim].map((x) => x.k), A.map((m) => `markets:${m.id}`));
  assert.deepStrictEqual(peta(server.markets.filter((m) => !m.kind)), a);
  await run('runSync()'); assert.strictEqual(kirim.length, 0); // tidak dikirim berulang
  run(`appState.markets = appState.markets.filter((m) => m.id !== 'Market A')`); await run('runSync()');
  assert.strictEqual(server.markets.find((m) => m.id === 'D').gunung, a.D);
  assert.strictEqual(server.markets.find((m) => m.id === 'stg').gunung, undefined);
  console.log('Gunung market: semua cek lolos');
})().catch((e) => { console.error(e); process.exit(1); });
