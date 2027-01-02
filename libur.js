/* Hari libur: libur nasional & cuti bersama masuk otomatis, libur tim ditambahkan Koordinator.
   Libur tim:        discordTemplates['libur:<id>'] = { n: nama, a: mulai, z: sampai }
   Tim tetap masuk:  discordTemplates['libur:masuk-<tanggal>'] = { masuk: true }
   Memakai discordTemplates karena Code.gs sudah membagikannya ke semua anggota dan hanya Koordinator yang boleh
   menulis kunci yang bukan miliknya, jadi server tidak perlu dipasang ulang. */

/* SKB 3 Menteri No. 1205, 3, dan 2 Tahun 2026 (setneg.go.id, 15 September 2026). Awalan "Cuti bersama" = cuti bersama. */
const LIBUR_RESMI = {
  2027: {
    '01-01': 'Tahun Baru Masehi', '01-05': 'Isra Mikraj', '02-05': 'Cuti bersama Imlek', '02-06': 'Tahun Baru Imlek',
    '03-08': 'Hari Suci Nyepi', '03-09': 'Cuti bersama Idulfitri', '03-10': 'Idulfitri', '03-11': 'Idulfitri',
    '03-12': 'Cuti bersama Idulfitri', '03-15': 'Cuti bersama Idulfitri', '03-25': 'Cuti bersama Wafat Yesus Kristus',
    '03-26': 'Wafat Yesus Kristus', '03-28': 'Paskah', '05-01': 'Hari Buruh', '05-06': 'Kenaikan Yesus Kristus',
    '05-17': 'Iduladha', '05-18': 'Cuti bersama Iduladha', '05-19': 'Cuti bersama Waisak', '05-20': 'Hari Raya Waisak',
    '06-01': 'Hari Lahir Pancasila', '06-06': 'Tahun Baru Islam', '08-15': 'Maulid Nabi', '08-17': 'Hari Kemerdekaan',
    '12-24': 'Cuti bersama Natal', '12-25': 'Hari Natal', '12-26': 'Isra Mikraj',
  },
};
/* Tahun tanpa daftar resmi di atas diambil dari internet. Sumber ini hanya memuat tahun yang sedang berjalan. */
const LIBUR_URL = 'https://raw.githubusercontent.com/guangrei/APIHariLibur_V2/main/holidays.json';
const LIBUR_KEY = 'studio_task_hub_libur_v1';
let liburOnline = {};
try { liburOnline = JSON.parse(localStorage.getItem(LIBUR_KEY)) || {}; } catch (e) {}

function bacaLiburOnline(data) {
  const out = {};
  Object.keys(data || {}).forEach((k) => {
    const n = data[k] && data[k].summary;
    if (/^\d{4}-\d\d-\d\d$/.test(k) && typeof n === 'string' && n) out[k] = n.slice(0, 80);
  });
  return out;
}
async function ambilLibur() {
  const th = getTodayISO().slice(0, 4);
  if (LIBUR_RESMI[th]) return false;
  try {
    const baru = bacaLiburOnline(await (await fetch(LIBUR_URL)).json());
    if (!Object.keys(baru).some((k) => k.startsWith(th)) || JSON.stringify(baru) === JSON.stringify(liburOnline)) return false;
    liburOnline = baru;
    localStorage.setItem(LIBUR_KEY, JSON.stringify(baru));
    return true;
  } catch (e) { return false; } // offline: pakai yang tersimpan
}

/** Semua libur di satu tanggal, termasuk yang ditandai tetap masuk */
function liburDi(h) {
  const resmi = LIBUR_RESMI[h.slice(0, 4)], n = resmi ? resmi[h.slice(5)] : liburOnline[h], t = (appState && appState.discordTemplates) || {};
  const out = Object.keys(t).filter((k) => k.startsWith('libur:') && t[k] && t[k].a <= h && h <= t[k].z)
    .map((k) => ({ id: k.slice(6), n: String(t[k].n), j: 'Libur tim', a: t[k].a, z: t[k].z }));
  if (n) out.push({ n, j: /^cuti bersama/i.test(n) ? 'Cuti bersama' : 'Libur nasional', masuk: !!t['libur:masuk-' + h] });
  return out;
}
/** Libur yang benar-benar diliburkan; kosong = hari kerja biasa */
const hariLibur = (h) => liburDi(h).filter((l) => !l.masuk);
/** Task rutin berhenti saat libur, kecuali yang terikat tanggal (bulanan): kalau dilewati, sebulan penuh tidak muncul */
const rutinJatuh = (jadwal, h) => jadwalCocok(jadwal, h) && (bacaJadwal(jadwal).m === 'tgl' || !hariLibur(h).length);
/** Setelah libur berubah: task rutin hari ini yang belum disentuh ikut menyesuaikan */
function rutinIkutLibur() {
  const h = getTodayISO(), R = appState.routineTemplates || [];
  appState.dailyTasks = appState.dailyTasks.filter((t) => {
    const r = t.routineId && t.date === h && !t.done && !t.removed && !t.progress && !t.notes && R.find((x) => x.id === t.routineId);
    return !r || !jadwalCocok(r.jadwal, h) || rutinJatuh(r.jadwal, h);
  });
  generateRoutinesForDate(h, true);
}
