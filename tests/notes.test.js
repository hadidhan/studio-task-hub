// node tests/notes.test.js — catatan task per hari dan isinya di laporan
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const code = src.slice(src.indexOf('function setTaskNote'), src.indexOf('function buildTaskReport'));
const { setTaskNote, reportNotes } = new Function(code + '; return { setTaskNote, reportNotes };')();
const t = { date: '2027-01-02' };
setTaskNote(t, 'Lineart selesai\n- kirim ke client\n*penting* dicek\n');
assert.equal(reportNotes([t], ''), '* Lineart selesai\n* kirim ke client\n* *penting* dicek');
assert.equal(reportNotes([t], 'Umum'), '* Umum\n* Lineart selesai\n* kirim ke client\n* *penting* dicek');
assert.equal(reportNotes([{ date: '2027-01-02' }], ' Umum '), 'Umum'); // tanpa catatan task: sama seperti dulu
assert.equal(reportNotes([], ''), '-');
t.date = '2027-01-03'; // berlanjut ke besok: catatan kemarin tidak terulang, tapi tetap tersimpan
assert.equal(reportNotes([t], ''), '-');
setTaskNote(t, '  ');
assert.deepEqual(Object.keys(t.notes), ['2027-01-02']);
console.log('Catatan task: semua cek lolos');
