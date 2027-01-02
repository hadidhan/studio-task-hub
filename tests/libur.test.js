// node tests/libur.test.js — libur nasional, libur tim, tetap masuk, dan pengaruhnya ke task rutin
const fs = require('fs'), path = require('path'), assert = require('assert');
const baca = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const app = baca('app.js'), potong = app.slice(app.indexOf('const NAMA_HARI'), app.indexOf('/* ====', app.indexOf('function generateRoutinesForDate')));
const buat = (appState, hari) => new Function('appState', 'getTodayISO', 'localStorage', 'canViewItem', 'itemRole', 'syncToCloudIfConfigured', 'daysBetweenISO',
  baca('libur.js') + potong + '; return { liburDi, hariLibur, rutinJatuh, rutinIkutLibur, bacaLiburOnline, generateRoutinesForDate, LIBUR_RESMI };')(
  appState, () => hari, { getItem: () => null }, () => true, () => 'admin', () => {}, (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5));
const T = {}, s = { discordTemplates: T, dailyTasks: [], routineTemplates: [{ id: 'r', title: 'Cek', active: true }, { id: 'b', title: 'Bulanan', active: true, jadwal: 'Tanggal 17' }] };
const L = buat(s, '2027-08-17');
const resmi = Object.values(L.LIBUR_RESMI[2027]), cuti = resmi.filter((n) => n.startsWith('Cuti')).length;
assert.deepEqual([resmi.length - cuti, cuti], [18, 8]); // jumlah di SKB
assert.equal(L.hariLibur('2027-08-17')[0].j, 'Libur nasional');
assert.equal(L.hariLibur('2027-08-18').length, 0);
L.generateRoutinesForDate('2027-08-17');
assert.deepEqual(s.dailyTasks.map((t) => t.routineId), ['b']); // rutin harian libur, bulanan tetap muncul
T['libur:masuk-2027-08-17'] = { masuk: true };
L.rutinIkutLibur();
assert.equal(s.dailyTasks.length, 2);
T['libur:x'] = { n: 'Libur tim', a: '2027-08-16', z: '2027-08-18' }; // libur tim menang atas tetap masuk
s.dailyTasks.find((t) => t.routineId === 'r').progress = 10;
L.rutinIkutLibur();
assert.equal(s.dailyTasks.length, 2); // sudah dikerjakan: tidak dihapus
delete s.dailyTasks.find((t) => t.routineId === 'r').progress;
L.rutinIkutLibur();
assert.deepEqual(s.dailyTasks.map((t) => t.routineId), ['b']);
assert.deepEqual(['15', '16', '18', '19'].map((d) => L.hariLibur('2027-08-' + d).filter((l) => l.id).length), [0, 1, 1, 0]);
assert.deepEqual(L.bacaLiburOnline({ '2028-01-01': { summary: 'Tahun Baru' }, info: { a: 1 }, '2028-01-02': {} }), { '2028-01-01': 'Tahun Baru' });
console.log('Hari libur: semua cek lolos');
