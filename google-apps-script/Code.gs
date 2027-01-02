/**
 * Studio Task Hub — Google Apps Script Backend (v24)
 *
 * Cara pasang:
 * 1. Buka Google Spreadsheet → Extensions → Apps Script.
 * 2. Hapus isi editor, tempel SELURUH file ini, klik Save.
 * 3. Deploy → New deployment → Web app
 *      Execute as: Me
 *      Who has access: Anyone
 * 4. Copy URL Web App (…/exec) dan kirim ke pengelola aplikasi.
 *
 * Kalau file ini diperbarui: Deploy → Manage deployments → ✏️ Edit →
 * Version: New version → Deploy (URL tetap sama).
 *
 * Cara kerja sinkron:
 * - Setiap perangkat hanya mengirim PERUBAHAN (per task / per KPI / per catatan),
 *   bukan seluruh data, jadi perubahan dari anggota lain tidak tertimpa.
 * - Setiap permintaan dicek ID + password (hash). Role diambil dari data server,
 *   bukan dari perangkat.
 * - Item milik Koordinator tidak pernah dikirim ke Admin / Ilustrator.
 */

const SHEET_NAMES = {
  STATE: 'Studio_State_JSON',
  DAILY_LOG: 'Daily_Tasks_View',
  KPI_LOG: 'KPI_View',
};

// Satu sel Google Sheets maksimal 50.000 karakter, jadi data dipecah per baris.
const CHUNK_SIZE = 40000;

const ARRAY_COLLECTIONS = ['targets', 'kpis', 'weeklyTasks', 'dailyTasks', 'routineTemplates', 'users', 'markets', 'wfStages', 'wfCards', 'wfComments', 'wfBriefItems', 'wfFiles', 'freelancers'];
const MAP_COLLECTIONS = ['marketByDate', 'notesByDate', 'discordTemplates', 'passwordLog'];

/* ------------------------------------------------------------------------ */
/* Penyimpanan                                                              */
/* ------------------------------------------------------------------------ */

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length) sheet.appendRow(headers);
  }
  return sheet;
}

function readFullState(ss) {
  const cached = readStateCache();
  if (cached) return cached;
  const st = readFullStateFromSheet(ss);
  if (st) writeStateCache(st);
  return st;
}

function readStateCache() {
  try {
    const c = CacheService.getScriptCache();
    const n = Number(c.get('st_n') || 0);
    if (!n) return null;
    const keys = [];
    for (let i = 0; i < n; i++) keys.push('st_' + i);
    const got = c.getAll(keys);
    let json = '';
    for (let i = 0; i < n; i++) {
      if (got['st_' + i] === undefined) return null;
      json += got['st_' + i];
    }
    return JSON.parse(json);
  } catch (err) {
    return null;
  }
}

function writeStateCache(state) {
  try {
    const c = CacheService.getScriptCache();
    const json = JSON.stringify(state);
    const size = 90000;
    const put = {};
    let n = 0;
    for (let i = 0; i < json.length; i += size, n++) put['st_' + n] = json.slice(i, i + size);
    put.st_n = String(n);
    c.putAll(put, 21600);
  } catch (err) {
    try { CacheService.getScriptCache().remove('st_n'); } catch (e) {}
  }
}

function readFullStateFromSheet(ss) {
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.STATE, ['key', 'json_value', 'updated_at']);
  const rows = sheet.getDataRange().getValues();
  const chunks = [];
  let legacy = null;
  for (let i = 1; i < rows.length; i++) {
    const key = String(rows[i][0] || '');
    if (key.indexOf('chunk_') === 0) {
      chunks[Number(key.slice(6))] = String(rows[i][1] || '');
    } else if (key === 'main_state' && rows[i][1]) {
      legacy = String(rows[i][1]); // format versi lama (1 sel)
    }
  }
  const json = chunks.length ? chunks.join('') : legacy;
  if (!json) return null;
  return JSON.parse(json);
}

function writeFullState(ss, state) {
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.STATE, ['key', 'json_value', 'updated_at']);
  const json = JSON.stringify(state);
  const now = new Date().toISOString();
  const rows = [['key', 'json_value', 'updated_at']];
  for (let i = 0, n = 0; i < json.length || n === 0; i += CHUNK_SIZE, n++) {
    rows.push(['chunk_' + n, json.slice(i, i + CHUNK_SIZE), now]);
  }
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 3).setNumberFormat('@').setValues(rows);
  writeStateCache(state);
}

function writeReadableViews(ss, state) {
  const dailyHeaders = ['ID', 'Tanggal', 'Role', 'Judul', 'Deskripsi', 'Selesai', 'Rutin'];
  const daily = getOrCreateSheet(ss, SHEET_NAMES.DAILY_LOG, dailyHeaders);
  const dailyRows = [dailyHeaders].concat(
    (state.dailyTasks || [])
      .filter((t) => !t.removed) // task rutin yang dihapus tidak ditampilkan
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((t) => [t.id, t.date, t.role, t.title, t.desc || '', t.done ? 'YA' : 'BELUM', t.isRoutine ? 'YA' : 'TIDAK'])
  );
  daily.clearContents();
  daily.getRange(1, 1, dailyRows.length, dailyHeaders.length).setValues(dailyRows);

  const kpiHeaders = ['ID', 'Target', 'KPI', 'Kategori', 'Market', 'PIC', 'Deadline', 'Task Selesai', 'Total Task'];
  const kpi = getOrCreateSheet(ss, SHEET_NAMES.KPI_LOG, kpiHeaders);
  const kpiRows = [kpiHeaders].concat(
    (state.kpis || []).map((k) => {
      const tg = (state.targets || []).find((t) => t.id === k.targetId);
      const mk = (state.markets || []).find((m) => m.id === k.marketId);
      const tasks = kpiTasksOf(state, k.id);
      return [k.id, tg ? tg.title : '', k.title, k.category || '', mk ? mk.name : 'Umum', k.pic || '', k.deadline || '', tasks.filter((t) => t.done).length, tasks.length];
    })
  );
  kpi.clearContents();
  kpi.getRange(1, 1, kpiRows.length, kpiHeaders.length).setValues(kpiRows);
}

/** Task milik sebuah KPI (task KPI + task harian yang dihubungkan langsung, bukan salinan terjadwal) */
function kpiTasksOf(state, kpiId) {
  const w = (state.weeklyTasks || []).filter((t) => t.kpiId === kpiId && !t.removed);
  const d = (state.dailyTasks || []).filter((t) => t.kpiId === kpiId && !t.kpiTaskId && !t.removed);
  return w.concat(d);
}

/** Siapa boleh melihat KPI ini: Koordinator semua; PIC; Admin untuk kategori Produksi; penerima task di dalamnya */
function kpiVisibleTo(state, user, k) {
  if (!k) return false;
  if (user.role === 'koordinator') return true;
  if (k.pic === user.id) return true;
  if (user.role === 'admin' && k.category === 'produksi') return true;
  return kpiTasksOf(state, k.id).some((t) => t.assignee === user.id);
}

function targetVisibleTo(state, user, tg) {
  if (user.role === 'koordinator') return true;
  if (user.role === 'admin' && tg.category === 'produksi') return true;
  return (state.kpis || []).some((k) => k.targetId === tg.id && kpiVisibleTo(state, user, k));
}

/** Sesuaikan data versi lama: market per tanggal → per tanggal+market, pemilik market */
function migrateState(state) {
  if (!state) return false;
  let changed = false;
  const mbd = state.marketByDate || {};
  Object.keys(mbd).forEach((k) => {
    if (k.indexOf('|') >= 0) return;
    const day = mbd[k] || {};
    Object.keys(day).forEach((marketId) => {
      if (!mbd[k + '|' + marketId]) mbd[k + '|' + marketId] = day[marketId];
    });
    delete mbd[k];
    changed = true;
  });
  state.marketByDate = mbd;
  if (!Array.isArray(state.targets)) {
    state.targets = [];
    changed = true;
  }
  // KPI model lama (angka manual) dihapus; hanya KPI baru (v:2) yang dipakai
  const kept = (state.kpis || []).filter((k) => k && k.v === 2);
  if (kept.length !== (state.kpis || []).length) {
    state.kpis = kept;
    changed = true;
  }
  // Task, KPI & rutin lama (per role) → per orang
  ['kpis', 'weeklyTasks', 'dailyTasks', 'routineTemplates'].forEach((coll) => {
    (state[coll] || []).forEach((it) => {
      if (it && it.assignee === undefined) {
        const holder = (state.users || []).find((u) => u.role === it.role);
        it.assignee = it.role === 'studio' || !holder ? '' : holder.id;
        changed = true;
      }
    });
  });
  const admins = (state.users || []).filter((u) => u.role === 'admin');
  (state.markets || []).forEach((m) => {
    if (m.ownerId === undefined) {
      m.ownerId = admins.length === 1 ? admins[0].id : '';
      changed = true;
    }
  });
  return changed;
}

/* ------------------------------------------------------------------------ */
/* Perubahan per item                                                       */
/* ------------------------------------------------------------------------ */

function splitKey(k) {
  const i = k.indexOf(':');
  return { coll: k.slice(0, i), key: k.slice(i + 1) };
}

function getEntry(state, coll, key) {
  if (ARRAY_COLLECTIONS.indexOf(coll) >= 0) {
    return (state[coll] || []).find((x) => x && x.id === key) || null;
  }
  if (MAP_COLLECTIONS.indexOf(coll) >= 0) {
    const m = state[coll] || {};
    return Object.prototype.hasOwnProperty.call(m, key) ? m[key] : null;
  }
  return null;
}

function itemExists(state, k) {
  const parts = splitKey(k);
  if (ARRAY_COLLECTIONS.indexOf(parts.coll) >= 0) {
    return (state[parts.coll] || []).some((x) => x && x.id === parts.key);
  }
  return !!(state[parts.coll] && Object.prototype.hasOwnProperty.call(state[parts.coll], parts.key));
}

function applyChange(state, change) {
  const parts = splitKey(change.k);
  const coll = parts.coll;
  const key = parts.key;
  if (ARRAY_COLLECTIONS.indexOf(coll) >= 0) {
    const arr = (state[coll] = state[coll] || []);
    const idx = arr.findIndex((x) => x && x.id === key);
    if (change.del) {
      if (idx >= 0) arr.splice(idx, 1);
    } else if (change.v && change.v.id === key) {
      if (idx >= 0) arr[idx] = change.v;
      else arr.push(change.v);
    }
  } else if (MAP_COLLECTIONS.indexOf(coll) >= 0) {
    const map = (state[coll] = state[coll] || {});
    if (change.del) delete map[key];
    else map[key] = change.v;
  }
}

function userRole(state, userId) {
  const u = (state.users || []).find((x) => x.id === userId);
  return u ? u.role : null;
}

/** Role efektif item = role orang yang ditugaskan (bukan label role lama) */
function effRole(state, item) {
  if (!item) return null;
  if (item.assignee) {
    const r = userRole(state, item.assignee);
    if (r) return r;
  }
  return item.role || null;
}

/** Nama baru: terisi, tidak terlalu panjang, belum dipakai anggota lain */
function namaBoleh(state, before, after) {
  if (after.name === before.name) return true;
  const n = typeof after.name === 'string' ? after.name.trim().toLowerCase() : '';
  return n.length > 0 && n.length <= 40 && !/[<>&"'`\\]/.test(n) &&
    !(state.users || []).some((u) => u.id !== before.id && String(u.name).toLowerCase() === n);
}

/** ID masuk pilihan anggota (kolom `masuk`); ID asli tetap dipakai di semua data */
function masukBoleh(state, before, after) {
  if (after.masuk === undefined || after.masuk === before.masuk) return true;
  return typeof after.masuk === 'string' && /^[a-z0-9._-]{3,20}$/.test(after.masuk) &&
    !(state.users || []).some((u) => u.id !== before.id && (String(u.id).toLowerCase() === after.masuk || u.masuk === after.masuk));
}

/** Siapa boleh mengubah item ini? */
function canWrite(state, user, change) {
  if (user.role === 'koordinator') return true;
  const parts = splitKey(change.k);
  const coll = parts.coll;
  const key = parts.key;
  const before = getEntry(state, coll, key);
  const after = change.del ? null : change.v;
  // Item milik sendiri boleh diubah; Admin juga boleh mengatur item Ilustrator
  const itemAllowed = (it) =>
    it.assignee === user.id || (user.role === 'admin' && effRole(state, it) === 'ilustrator');

  switch (coll) {
    case 'targets':
    case 'kpis':
      return false; // Target & KPI hanya diatur Koordinator
    case 'weeklyTasks': {
      // PIC sebuah KPI boleh membuat / mengatur task di KPI-nya (termasuk melempar ke Admin / Ilustrator)
      const items = [before, after].filter(Boolean);
      const picAllowed = (it) => {
        const kpi = it.kpiId ? (state.kpis || []).find((k) => k.id === it.kpiId) : null;
        return !!kpi && kpi.pic === user.id && effRole(state, it) !== 'koordinator';
      };
      return items.length > 0 && items.every((it) => itemAllowed(it) || picAllowed(it));
    }
    case 'dailyTasks': {
      const items = [before, after].filter(Boolean);
      return items.length > 0 && items.every(itemAllowed);
    }
    case 'routineTemplates':
      return false;
    case 'users':
      // Anggota hanya boleh mengganti nama, ID masuk, dan password miliknya sendiri (role tetap)
      return (
        key === user.id &&
        !!before &&
        !!after &&
        after.id === before.id &&
        namaBoleh(state, before, after) &&
        masukBoleh(state, before, after) &&
        after.role === before.role &&
        typeof after.passwordHash === 'string' &&
        after.passwordHash.length > 0
      );
    case 'passwordLog':
      // Catatan riwayat: anggota hanya boleh menambah catatan untuk dirinya sendiri
      return !before && !!after && after.userId === user.id && after.by === user.id;
    case 'wfStages':
    case 'freelancers':
      return user.role === 'admin'; // tahap & daftar freelance: Koordinator (di atas) dan Admin
    case 'wfComments':
      // Semua anggota boleh berkomentar; hanya penulisnya yang boleh menghapus komentarnya
      if (!before && after) return after.by === user.id;
      return !!before && !after && before.by === user.id;
    case 'wfFiles':
      // Semua anggota boleh menambah file ke kartu; hanya pengunggahnya (atau Koordinator) yang boleh menghapus
      if (!before && after) return after.by === user.id;
      return !!before && !after && before.by === user.id;
    case 'wfBriefItems': {
      if (user.role === 'admin') return true;
      const it = after || before;
      if (!it) return false;
      const card = (state.wfCards || []).find((c) => c.id === it.cardId);
      return !!card && (card.pic === user.id || (Array.isArray(card.workers) && card.workers.indexOf(user.id) >= 0));
    }
    case 'wfCards': {
      if (user.role === 'admin') return true;
      // Ilustrator: hanya kartu yang melibatkan dirinya (PIC atau pengerja)
      const mine = (it) => it.pic === user.id || (Array.isArray(it.workers) && it.workers.indexOf(user.id) >= 0);
      const items = [before, after].filter(Boolean);
      return items.length > 0 && items.every(mine);
    }
    case 'markets':
      return false; // tambah / ubah market khusus Koordinator
    case 'marketByDate': {
      // Admin hanya boleh mengisi data market yang menjadi tanggung jawabnya
      if (user.role !== 'admin' || key.indexOf('|') < 0) return false;
      const marketId = key.split('|')[1];
      const market = (state.markets || []).find((m) => m.id === marketId);
      return !!market && market.ownerId === user.id;
    }
    case 'notesByDate':
      return key.split('|')[1] === user.id;
    case 'discordTemplates':
      // Template & pilihan layanan per orang: "<jenis>:<userId>"
      return key.indexOf(':') >= 0 && key.split(':')[1] === user.id;
    default:
      return false;
  }
}

/** Data yang boleh dilihat user ini */
function filterStateForUser(state, user) {
  if (!state) return null;
  if (user.role === 'koordinator') return state;
  const notKoor = (x) => x && effRole(state, x) !== 'koordinator';
  const notes = {};
  Object.keys(state.notesByDate || {}).forEach((k) => {
    if (userRole(state, k.split('|')[1]) !== 'koordinator') notes[k] = state.notesByDate[k];
  });
  const templates = {};
  Object.keys(state.discordTemplates || {}).forEach((k) => {
    const owner = k.indexOf(':') >= 0 ? k.split(':')[1] : null;
    const isKoor = owner ? userRole(state, owner) === 'koordinator' : k === 'koordinator';
    if (!isKoor) templates[k] = state.discordTemplates[k];
  });
  const copy = JSON.parse(JSON.stringify(state));
  const visibleKpi = {};
  copy.kpis = (state.kpis || []).filter((k) => {
    const ok = kpiVisibleTo(state, user, k);
    if (ok) visibleKpi[k.id] = true;
    return ok;
  });
  copy.targets = (state.targets || []).filter((tg) => targetVisibleTo(state, user, tg));
  // Task Koordinator di KPI yang boleh dilihat dikirim tanpa isinya, hanya supaya progres KPI tetap akurat
  const tutup = (t) => (notKoor(t) ? t : { id: t.id, title: 'Task Koordinator', desc: '', role: t.role, assignee: t.assignee, kpiId: t.kpiId, date: t.date, scheduledDate: t.scheduledDate, done: !!t.done, doneAt: t.doneAt, removed: t.removed, progress: t.progress });
  copy.weeklyTasks = (state.weeklyTasks || []).filter((t) => notKoor(t) || (t.kpiId && visibleKpi[t.kpiId])).map(tutup);
  copy.dailyTasks = (state.dailyTasks || []).filter((t) => notKoor(t) || (t.kpiId && visibleKpi[t.kpiId] && !t.kpiTaskId)).map(tutup);
  copy.routineTemplates = (state.routineTemplates || []).filter(notKoor);
  copy.notesByDate = notes;
  copy.discordTemplates = templates;
  delete copy.passwordLog; // riwayat ganti password hanya untuk Koordinator
  // Hash password orang lain tidak dikirim (hanya milik sendiri)
  copy.users = (state.users || []).map((u) =>
    u.id === user.id ? u : { id: u.id, name: u.name, role: u.role, masuk: u.masuk }
  );
  return copy;
}

function authenticate(state, auth) {
  if (!auth || !auth.id || !auth.hash) return null;
  const id = String(auth.id).toLowerCase();
  const u = (state.users || []).find((x) => (String(x.id).toLowerCase() === id || x.masuk === id) && x.passwordHash === auth.hash);
  return u ? { id: u.id, name: u.name, role: u.role } : null;
}

/* ------------------------------------------------------------------------ */
/* Endpoint                                                                 */
/* ------------------------------------------------------------------------ */

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function handleRequest(ss, payload, readOnly) {
  // readOnly = jalur cepat tanpa kunci: bila ternyata perlu menulis, minta diulang dengan kunci
  const action = payload.action;
  let state = readFullState(ss);
  const migrated = migrateState(state);
  if (readOnly && (migrated || !state)) return { ok: false, error: 'NEEDLOCK' };

  if (action === 'login') {
    if (!state) return { ok: false, error: 'EMPTY' };
    const user = authenticate(state, payload.auth);
    if (!user) return { ok: false, error: 'AUTH' };
    return { ok: true, user: user, state: filterStateForUser(state, user), serverTime: Date.now() };
  }

  if (action === 'sync') {
    const changes = Array.isArray(payload.changes) ? payload.changes : [];
    let seeded = false;
    if (readOnly && (!state || (changes.length && !payload.firstSync))) return { ok: false, error: 'NEEDLOCK' };

    if (!state) {
      // Spreadsheet masih kosong: perangkat pertama mengisi data awal.
      state = { users: [] };
      changes.forEach((c) => applyChange(state, c));
      if (!authenticate(state, payload.auth)) return { ok: false, error: 'AUTH' };
      seeded = true;
    }

    const user = authenticate(state, payload.auth);
    if (!user) return { ok: false, error: 'AUTH' };

    let applied = 0;
    let rejected = 0;
    let viewsDirty = !!(seeded || migrated);
    const VIEW_COLLS = { dailyTasks: 1, weeklyTasks: 1, kpis: 1, targets: 1, markets: 1 };
    // firstSync = perangkat baru: ambil data server, jangan kirim data lokalnya.
    if (!seeded && !payload.firstSync) {
      changes.forEach((c) => {
        if (!c || typeof c.k !== 'string' || c.k.indexOf(':') < 0) return;
        if (c.ifAbsent && itemExists(state, c.k)) {
          rejected++; // sudah ada di server: jangan ditimpa
        } else if (canWrite(state, user, c)) {
          applyChange(state, c);
          applied++;
          if (VIEW_COLLS[c.k.split(':')[0]]) viewsDirty = true;
        } else {
          rejected++;
        }
      });
    }

    if (seeded || applied > 0 || migrated) {
      writeFullState(ss, state);
      // lembar baca-saja hanya perlu ditulis ulang bila task/KPI berubah (menulisnya lambat & menahan kunci)
      if (viewsDirty) {
        try {
          writeReadableViews(ss, state);
        } catch (err) {
          // tampilan bantu boleh gagal, data utama sudah aman
        }
      }
    }

    const fresh = authenticate(state, payload.auth); // password bisa saja baru diganti
    return {
      ok: true,
      user: fresh || user,
      state: filterStateForUser(state, fresh || user),
      applied: applied,
      rejected: rejected,
      serverTime: Date.now(),
    };
  }

  return { ok: false, error: 'Unknown action' };
}

function doPost(e) {
  // Jalur cepat tanpa kunci untuk perangkat yang hanya menarik data (login / sinkron tanpa perubahan)
  try {
    const p0 = JSON.parse(e.postData.contents);
    if (p0.action === 'login' || p0.action === 'sync') {
      const r0 = handleRequest(SpreadsheetApp.getActiveSpreadsheet(), p0, true);
      if (!(r0 && r0.error === 'NEEDLOCK')) return reply(r0);
    }
  } catch (err0) {
    // gagal di jalur cepat: lanjut ke jalur berkunci di bawah
  }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    const payload = JSON.parse(e.postData.contents);
    return reply(handleRequest(SpreadsheetApp.getActiveSpreadsheet(), payload));
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (err) {}
  }
}

function doGet() {
  return reply({ ok: true, app: 'Studio Task Hub', version: 24 });
}
