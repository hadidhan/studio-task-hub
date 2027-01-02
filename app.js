/* ==========================================================================
   Studio Task Hub — Core Application Logic
   ========================================================================== */

const STORAGE_KEY = 'studio_task_hub_state_v1';
const SESSION_KEY = 'studio_task_hub_session_v1';
const THEME_KEY = 'studio_task_hub_theme_v1';
const SHEETS_URL_KEY = 'studio_task_hub_sheets_url_v1';
const VIEW_STYLE_KEY = 'studio_task_hub_view_style_v1';
const SYNC_SNAPSHOT_KEY = 'studio_task_hub_sync_snapshot_v2';
const LAST_DB_KEY = 'studio_task_hub_last_db_v1';
const LAST_SYNC_KEY = 'studio_task_hub_last_sync_v2';

/* Template lama per role (dipakai hanya untuk memindahkan template yang sudah diubah) */
const LEGACY_ROLE_TEMPLATES = {
  koordinator: `Selamat malam semua. Aku izin untuk mengirimkan timeline {{nama}} untuk hari {{tanggal}}

*To-do list:*
{{todo_numbered}}

{{market_blocks}}

💰Total earn:
 *{{bulan}}: \${{total_earn}}*

Catatan:
{{catatan}}

Challenge:
{{challenge}}`,

  admin: `Selamat malam semua. Berikut laporan Market & Task {{nama}} untuk hari {{tanggal}}

*To-do list:*
{{todo_numbered}}

{{market_blocks}}

💰Total earn:
 *{{bulan}}: \${{total_earn}}*

Catatan:
{{catatan}}`,

  ilustrator: `Selamat malam semua. Berikut update task {{nama}} untuk hari {{tanggal}}

*To-do list:*
{{todo_numbered}}

Catatan:
{{catatan}}`,
};

/* Template laporan per orang (v16) */
const DEFAULT_REPORT_TEMPLATES = {
  timeline: `{{salam}} teman-teman. Aku izin untuk mengirimkan timeline tim untuk hari {{tanggal}}:

{{timeline_tim}}

Semangaatt teman-teman ✨`,
  task: `{{salam}} semua. Izin mengirimkan update {{nama}} untuk hari {{tanggal}}

*To-do list:*
{{todo_numbered}}

Catatan:
{{catatan}}

Challenge:
{{challenge}}`,
  market: `{{salam}} semua ✨ Aku izin update laporan market untuk hari {{tanggal}}

{{market_blocks}}

💰Total earn:
 *{{bulan}}: \${{total_earn}}*`,
  order: `{{salam}} semuanya, izin update untuk {{market}}, Puji Tuhan mendapatkan {{layanan}} dengan nominal \${{nominal}}

Terimakasih, semoga kita semua selalu diberikan kemudahan dalam segala hal 🙏`,
};

const DEFAULT_ORDER_SERVICES = [
  'order baru',
  'perilisan milestone 1',
  'perilisan milestone 2',
  'perilisan milestone 3',
  'pelunasan (full payment)',
];

const TEMPLATE_VARS = {
  timeline: ['salam', 'tanggal', 'timeline_tim', 'nama'],
  task: ['salam', 'nama', 'tanggal', 'bulan', 'role', 'todo_numbered', 'catatan', 'challenge'],
  market: ['salam', 'nama', 'tanggal', 'bulan', 'market_blocks', 'total_earn'],
  order: ['salam', 'nama', 'market', 'layanan', 'nominal', 'tanggal'],
};

/* Salam yang boleh dipakai: pagi khusus Koordinator, malam Koordinator & Admin, Ilustrator siang & sore */
const GREETINGS = ['pagi', 'siang', 'sore', 'malam'];
const GREETINGS_BY_ROLE = {
  koordinator: ['pagi', 'siang', 'sore', 'malam'],
  admin: ['siang', 'sore', 'malam'],
  ilustrator: ['siang', 'sore'],
};

/* Jenis isian market: "komisi" (seperti VGen) & "toko" (seperti Etsy) */
const MARKET_TYPES = {
  komisi: {
    label: 'Komisi (ada chat, seperti VGen)',
    fields: [
      ['newChat', 'New Chat'], ['ongoingChat', 'On Going Chat'], ['newRequest', 'New Request'],
      ['newOrder', 'New Order'], ['onProgress', 'On Progress'], ['delivered', 'Delivered'],
      ['completed', 'Completed'], ['earnToday', 'Earn Today ($)'], ['earnMonth', 'Earn Bulan Ini ($)'],
    ],
  },
  toko: {
    label: 'Toko (order saja, seperti Etsy)',
    fields: [
      ['newOrder', 'New Order'], ['onProgress', 'On Progress'], ['delivered', 'Delivered'],
      ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['earnToday', 'Earn Today ($)'],
      ['earnMonth', 'Earn Bulan Ini ($)'],
    ],
  },
};

/* Kolom jumlah yang diinput per hari (reset 0 tiap hari) dan punya total bulan ini otomatis.
   On Going Chat, On Progress, Completed, dan Cancelled (total sejak toko dibuka) tetap terbawa ke hari berikutnya. */
const FLOW_KEYS = ['newChat', 'newRequest', 'newOrder', 'delivered'];
function flowMonthFields(type) {
  return (MARKET_TYPES[type] || MARKET_TYPES.toko).fields
    .filter(([key]) => FLOW_KEYS.includes(key))
    .map(([key, label]) => [key + 'Month', label + ' (bulan ini)', key]);
}

/* Shop: penjualan asset digital siap pakai (non-custom), diaktifkan per market */
const SHOP_FIELDS = [['shopSold', 'Terjual Hari Ini'], ['shopSoldMonth', 'Terjual Bulan Ini'], ['shopEarnToday', 'Earn Today ($)'], ['shopEarnMonth', 'Earn Bulan Ini ($)']];

const MARKET_COLOR_PRESETS = ['#8b85ff', '#f4a261', '#5cc8a1', '#f27d8c', '#5aa9e6', '#e9c46a', '#b07cd8', '#9aa3b5'];

function getDefaultMarket() {
  return {
    vgen: {
      newChat: 0, ongoingChat: 1, newRequest: 0, newOrder: 0, onProgress: 10,
      delivered: 1, completed: 45, earnToday: 0, earnMonth: 228,
    },
    etsy: {
      newOrder: 0, onProgress: 3, delivered: 2, completed: 73, cancelled: 3,
      earnToday: 0, earnMonth: 0,
    },
  };
}

/** hari kerja berganti jam 06.00: sebelum jam 6 pagi masih dihitung hari kemarin */
const DAY_START_HOUR = 6;
function getTodayISO() {
  const now = new Date();
  if (now.getHours() < DAY_START_HOUR) now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateIndo(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Tanggal untuk TAMPILAN (ikut bahasa tampilan). Laporan tetap pakai formatDateIndo. */
function fmtUIDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(uiLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatMonthIndo(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', { month: 'long' });
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function hashPassword(text) {
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fnv_' + (h >>> 0).toString(16);
}

async function createDefaultState() {
  const today = getTodayISO();
  const kooHash = await hashPassword('koordinator123');
  const admHash = await hashPassword('admin123');
  const ilsHash = await hashPassword('ilustrator123');

  return {
    users: [
      { id: 'koordinator', name: 'Koordinator', role: 'koordinator', passwordHash: kooHash },
      { id: 'admin', name: 'Admin', role: 'admin', passwordHash: admHash },
      { id: 'ilustrator', name: 'Ilustrator', role: 'ilustrator', passwordHash: ilsHash },
    ],
    targets: [],
    kpis: [],
    weeklyTasks: [
      {
        id: 'wk_1',
        title: 'Rekap Pembayaran & Update Market VGen / Etsy',
        desc: 'Pastikan orderan aktif dan catatan earn ter-update.',
        role: 'admin',
        kpiId: '',
        done: false,
      },
      {
        id: 'wk_2',
        title: 'Selesaikan 3 Karakter Sheet Batch Bulan Ini',
        desc: 'Lineart + base color sesuai brief klien.',
        role: 'ilustrator',
        kpiId: '',
        done: false,
      },
      {
        id: 'wk_3',
        title: 'Audit Workflow & Evaluasi KPI Tengah Bulan',
        desc: 'Cek bottleneck produksi antara Admin dan Ilustrator.',
        role: 'koordinator',
        kpiId: '',
        done: false,
      },
    ],
    routineTemplates: [
      {
        id: 'rt_koor_1',
        title: 'Cek Progres Harian Tim & Review Brief Masuk',
        desc: 'Task rutin pagi koordinator.',
        role: 'koordinator',
        active: true,
      },
      {
        id: 'rt_admin_1',
        title: 'Update Client & Cek Antrian Order',
        desc: 'Task rutin harian admin.',
        role: 'admin',
        active: true,
      },
      {
        id: 'rt_admin_2',
        title: 'Update Freelance & Backup File Kerja',
        desc: 'Pastikan aset hari ini aman di folder Drive studio.',
        role: 'admin',
        active: true,
      },
    ],
    dailyTasks: [
      {
        id: 'dy_init_1',
        title: 'Finishing Sketsa Klien A (Pose 1 & 2)',
        desc: 'Kirim preview ke folder review sebelum sore.',
        role: 'ilustrator',
        date: today,
        done: false,
        isRoutine: false,
        weeklyId: 'wk_2',
      },
    ],
    markets: getDefaultMarkets(),
    marketByDate: {
      [today]: getDefaultMarket(),
    },
    notesByDate: {
      [today]: { catatan: '', challenge: '' },
    },
    discordTemplates: {},
  };
}

function getDefaultMarkets() {
  return [
    { id: 'vgen', name: 'VGen', url: 'https://vgen.co/', color: '#8b85ff', type: 'komisi', icon: '🎨' },
    { id: 'etsy', name: 'Etsy', url: 'https://www.etsy.com/', color: '#f4a261', type: 'toko', icon: '🛍️' },
  ];
}

function ensureStateShape(state) {
  if (!Array.isArray(state.targets)) state.targets = [];
  ['wfStages', 'wfCards', 'wfComments', 'wfBriefItems', 'wfFiles', 'freelancers'].forEach((k) => { if (!Array.isArray(state[k])) state[k] = []; });
  // KPI model lama (angka manual) dihapus; hanya KPI baru (v:2) yang dipakai
  state.kpis = (state.kpis || []).filter((k) => k && k.v === 2);
  if (!state.marketByDate) state.marketByDate = {};
  if (!state.notesByDate) state.notesByDate = {};
  if (!state.passwordLog) state.passwordLog = {};
  migrateMarketData(state);
  if (!Array.isArray(state.markets)) {
    // Migrasi dari format lama (marketConfig: { vgen, etsy })
    const defaults = getDefaultMarkets();
    const old = state.marketConfig || {};
    state.markets = defaults.map((d) => ({ ...d, ...(old[d.id] || {}) }));
  }
  delete state.marketConfig;
  if (!state.discordTemplates) {
    state.discordTemplates = {};
  }
  Object.keys(state.discordTemplates).forEach((role) => {
    const tpl = state.discordTemplates[role];
    if (typeof tpl === 'string' && tpl.includes('{{vgen_block}}') && tpl.includes('{{etsy_block}}')) {
      state.discordTemplates[role] = tpl
        .replace(/\{\{vgen_block\}\}\s*\{\{etsy_block\}\}/, '{{market_blocks}}');
    }
  });
  return state;
}

/* Data market lama (per tanggal) → per tanggal + market, dan pemilik market */
function migrateMarketData(state) {
  const mbd = state.marketByDate || {};
  Object.keys(mbd).forEach((k) => {
    if (k.includes('|')) return;
    const day = mbd[k] || {};
    Object.keys(day).forEach((marketId) => {
      if (!mbd[`${k}|${marketId}`]) mbd[`${k}|${marketId}`] = day[marketId];
    });
    delete mbd[k];
  });
  state.marketByDate = mbd;
  const admins = (state.users || []).filter((u) => u.role === 'admin');
  (state.markets || []).forEach((m) => {
    if (m.ownerId === undefined) m.ownerId = admins.length === 1 ? admins[0].id : '';
  });
  // Task, KPI & rutin lama (per role) → per orang (sama persis dengan server)
  ['kpis', 'weeklyTasks', 'dailyTasks', 'routineTemplates'].forEach((coll) => {
    (state[coll] || []).forEach((it) => {
      if (it && it.assignee === undefined) {
        const holder = (state.users || []).find((u) => u.role === it.role);
        it.assignee = it.role === 'studio' || !holder ? '' : holder.id;
      }
    });
  });
}

/* Jenis gunung target tiap market, digambar di cozy.js. 'Semua market' di data lama adalah isian bawaan formulir, bukan pilihan, jadi dianggap belum diatur */
const AUTO_GUNUNG = ['berapi', 'terasering', 'gurun', 'danau', 'sakura', 'laut', 'malam']; // 'salju' khusus target tanpa market, kecuali dipilih sendiri
const GUNUNG_LAMA = ['Etsy', 'VGen']; // market dengan nama ini sudah punya bentuk sendiri

/** id market → jenis gunung. Yang belum diatur mendapat jenis yang paling sedikit dipakai */
function petaGunung(markets) {
  const peta = {}, pakai = {};
  const beri = (m, j) => { peta[m.id] = j; pakai[j] = (pakai[j] || 0) + 1; };
  const sisa = markets.filter((m) => ['salju', ...AUTO_GUNUNG, ...GUNUNG_LAMA].includes(m.gunung) ? beri(m, m.gunung) : true);
  sisa.forEach((m) => {
    const lama = GUNUNG_LAMA.find((j) => !pakai[j] && String(m.name || '').toLowerCase().includes(j.toLowerCase()));
    beri(m, lama || AUTO_GUNUNG.reduce((a, j) => ((pakai[j] || 0) < (pakai[a] || 0) ? j : a)));
  });
  return peta;
}

/** Simpan pembagian otomatis ke data market, supaya tidak berubah saat market lain ditambah atau dihapus. Market hanya boleh ditulis Koordinator */
function simpanGunung() {
  if (!isKoordinator()) return false;
  const markets = getMarkets(), peta = petaGunung(markets);
  const baru = markets.filter((m) => m.gunung !== peta[m.id]);
  baru.forEach((m) => { m.gunung = peta[m.id]; });
  return baru.length > 0;
}

function getMarkets() {
  return (appState.markets || []).filter((m) => m.kind !== 'storage');
}
/** Penyimpanan file bersama (Drive 1, Drive 2, …). Disimpan di daftar market dengan kind 'storage' agar ikut tersinkron. */
function getStorages() {
  return (appState.markets || []).filter((m) => m.kind === 'storage' && m.storageUrl).sort((a, b) => (a.order || 0) - (b.order || 0));
}
const storageQuota = {}; // id → { used, limit, at }
async function storageQuotaOf(st, force) {
  const q = storageQuota[st.id];
  if (q && !force && Date.now() - q.at < 10 * 60000) return q;
  try { const j = await storageCall(st, { action: 'quota' }); storageQuota[st.id] = { used: j.used || 0, limit: j.limit || 0, email: j.email || '', at: Date.now() }; }
  catch (e) { storageQuota[st.id] = { err: e.message, at: Date.now() }; }
  return storageQuota[st.id];
}
/** Drive pertama yang masih muat untuk file sebesar `size` (sisa ruang minimal 200 MB setelah file masuk) */
async function pickStorage(size) {
  const list = getStorages();
  for (const st of list) {
    const q = await storageQuotaOf(st);
    if (q.err) continue;
    if (!q.limit || q.limit <= 0 || q.limit - q.used - (size || 0) > 200 * 1048576) return st;
  }
  if (list.length) throw new Error('Semua Drive penyimpanan penuh atau tidak bisa dihubungi. Tambah Drive baru di Pengaturan → 📦 Penyimpanan File.');
  return null;
}
const hasSharedStorage = () => getStorages().length > 0;
/** folder Drive untuk kartu di penyimpanan bersama: "Market/Client (Order N)" */
function wfStoragePath(card) {
  const mk = getMarkets().find((m) => m.id === card.marketId);
  return `${(mk && mk.name) || 'Tanpa Market'}/${wfFolderOf(card)}`;
}

function pickTextColor(hex) {
  const h = (hex || '#888888').replace('#', '');
  const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#2d274b' : '#ffffff';
}

/* ==========================================================================
   Application State & Storage Adapter
   ========================================================================== */

let appState = null;
let currentUser = null;
let selectedDate = getTodayISO();
let dailyRoleFilter = 'mine';
let dailyStatusFilter = 'all';
let taskViewStyle = localStorage.getItem(VIEW_STYLE_KEY) || 'cards';
let activeTab = 'daily';
let editingContext = null;
let guestMode = false; // Mode Tamu: contoh data, tanpa simpan & sinkron

function getSheetsUrl() {
  if (guestMode) return '';
  const override = localStorage.getItem(SHEETS_URL_KEY);
  if (override !== null) return override; // '' berarti sengaja Mode Lokal
  return (window.STUDIO_CONFIG && window.STUDIO_CONFIG.sheetsUrl) || '';
}

function loadLocalState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return ensureStateShape(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveLocalState() {
  if (guestMode) return; // Mode Tamu: tidak pernah menyimpan
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    window.__localFull = false;
  } catch (e) {
    // Penyimpanan perangkat penuh: jangan sampai merusak alur sinkron / login
    if (!window.__localFull) {
      window.__localFull = true;
      setTimeout(() => showToast('Penyimpanan di perangkat ini penuh. Data tetap dikirim ke Google Sheets.'), 0);
    }
  }
}

/* ==========================================================================
   Sinkron Google Sheets (v12)
   - Hanya PERUBAHAN per item yang dikirim, jadi edit anggota lain tidak tertimpa
   - Data terbaru ditarik saat login, saat aplikasi dibuka lagi, dan tiap 60 detik
   ========================================================================== */

const SYNC_ARRAYS = ['targets', 'kpis', 'weeklyTasks', 'dailyTasks', 'routineTemplates', 'users', 'markets', 'wfStages', 'wfCards', 'wfComments', 'wfBriefItems', 'wfFiles', 'freelancers'];
const SYNC_MAPS = ['marketByDate', 'notesByDate', 'discordTemplates', 'passwordLog'];

let syncTimer = null;
let syncInFlight = false;
let syncAgain = false;
let needsRender = false;

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

function setSession(user, hash) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, name: user.name, role: user.role, hash }));
}

function entriesOf(state) {
  const out = {};
  SYNC_ARRAYS.forEach((c) => {
    (state[c] || []).forEach((item) => {
      if (item && item.id) out[`${c}:${item.id}`] = JSON.stringify(item);
    });
  });
  SYNC_MAPS.forEach((c) => {
    Object.keys(state[c] || {}).forEach((k) => {
      out[`${c}:${k}`] = JSON.stringify(state[c][k]);
    });
  });
  return out;
}

function diffEntries(prev, cur) {
  const changes = [];
  Object.keys(cur).forEach((k) => {
    if (prev[k] !== cur[k]) {
      const c = { k, v: JSON.parse(cur[k]) };
      // Task yang dibuat otomatis (rutin / salinan jadwal) tidak boleh menimpa versi server
      // yang mungkin sudah dicentang di perangkat lain.
      if (prev[k] === undefined && /^dailyTasks:(rt_|sch_|cf_)/.test(k)) c.ifAbsent = true;
      changes.push(c);
    }
  });
  Object.keys(prev).forEach((k) => {
    if (!(k in cur)) changes.push({ k, del: true });
  });
  return changes;
}

function applyChangeLocal(state, change) {
  const i = change.k.indexOf(':');
  const coll = change.k.slice(0, i);
  const key = change.k.slice(i + 1);
  if (SYNC_ARRAYS.includes(coll)) {
    const arr = (state[coll] = state[coll] || []);
    const idx = arr.findIndex((x) => x && x.id === key);
    if (change.del) {
      if (idx >= 0) arr.splice(idx, 1);
    } else if (idx >= 0) replaceContents(arr[idx], change.v);
    else arr.push(change.v);
  } else if (SYNC_MAPS.includes(coll)) {
    state[coll] = state[coll] || {};
    if (change.del) delete state[coll][key];
    else state[coll][key] = change.v;
  }
}

function replaceContents(target, source) {
  Object.keys(target).forEach((k) => {
    if (!(k in source)) delete target[k];
  });
  Object.assign(target, source);
  return target;
}

/* Perbarui appState DI TEMPATNYA (objek task/user yang sama tetap dipakai),
   supaya tombol & form yang sedang tampil tidak memegang data basi. */
function reconcileInPlace(target, source) {
  Object.keys(source).forEach((key) => {
    if (SYNC_ARRAYS.includes(key) && Array.isArray(target[key]) && Array.isArray(source[key])) {
      const byId = {};
      target[key].forEach((it) => {
        if (it && it.id) byId[it.id] = it;
      });
      const merged = source[key].map((it) => (it && byId[it.id] ? replaceContents(byId[it.id], it) : it));
      target[key].length = 0;
      merged.forEach((it) => target[key].push(it));
    } else {
      target[key] = source[key];
    }
  });
  return target;
}

function loadSnapshot() {
  try {
    const snap = JSON.parse(localStorage.getItem(SYNC_SNAPSHOT_KEY) || 'null');
    if (!snap) return null;
    // format market lama di catatan sinkron → format baru (supaya tidak dianggap perubahan)
    Object.keys(snap).forEach((k) => {
      if (k.startsWith('marketByDate:') && !k.includes('|')) {
        const day = JSON.parse(snap[k]) || {};
        Object.keys(day).forEach((id) => {
          snap[`${k}|${id}`] = JSON.stringify(day[id]);
        });
        delete snap[k];
      }
    });
    return snap;
  } catch {
    return null;
  }
}

function saveSnapshot(entries) {
  try {
    if (entries === null) localStorage.removeItem(SYNC_SNAPSHOT_KEY);
    else localStorage.setItem(SYNC_SNAPSHOT_KEY, JSON.stringify(entries));
  } catch (e) { /* penyimpanan penuh: sinkron berikutnya mengirim ulang diff penuh */ }
}

async function callSheets(payload, timeoutMs = 60000) {
  // Tanpa batas waktu, permintaan yang menggantung membuat status "Menyinkronkan…" macet selamanya
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(getSheetsUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: ctl.signal,
    });
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function setSyncStatus(text, kind) {
  const chip = document.getElementById('sync-chip');
  const ct = document.getElementById('sync-chip-text');
  if (ct) ct.textContent = text;
  if (chip) {
    chip.classList.remove('saving', 'saved', 'error');
    if (kind) chip.classList.add(kind);
    chip.title = 'Muat ulang data' + (kind === 'error' && lastSyncError ? ' — ' + lastSyncError : '');
  }
  const el = document.getElementById('sync-status-text');
  if (el) el.textContent = text;
  const dot = document.getElementById('drawer-sync-status');
  if (dot) dot.textContent = text;
}

function describeLastSync() {
  if (!getSheetsUrl()) return '💾 Tersimpan di perangkat ini';
  const t = Number(localStorage.getItem(LAST_SYNC_KEY) || 0);
  if (!t) return '☁️ Google Sheets: belum pernah sinkron';
  const d = new Date(t);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `✓ Tersimpan pukul ${hh}:${mm}`;
}

// Dipanggil setiap ada perubahan data (nama lama dipertahankan)
async function syncToCloudIfConfigured() {
  reconcileKpiTasks();
  if (!getSheetsUrl()) simpanGunung(); // dengan Sheets, dibagikan setelah data server ditarik
  saveLocalState();
  if (getSheetsUrl() && currentUser) setSyncStatus('✏️ Menyimpan…', 'saving');
  else if (currentUser) setSyncStatus(describeLastSync(), 'saved');
  scheduleSync(900);
}

/** Tombol muat ulang: kirim perubahan yang tertunda, tarik data terbaru, gambar ulang tampilan */
async function refreshNow() {
  if (!currentUser) return;
  if (!getSheetsUrl()) { renderAll(); showToast('Data dimuat ulang'); return; }
  const chip = document.getElementById('sync-chip');
  if (chip) chip.classList.add('spin');
  setSyncStatus('🔄 Menyinkronkan...', 'saving');
  clearTimeout(syncTimer);
  let ok = false;
  for (let i = 0; i < 40 && syncInFlight; i++) await new Promise((r) => setTimeout(r, 250));
  if (syncInFlight) { if (chip) chip.classList.remove('spin'); showToast('Masih menyimpan ke Google Sheets, mohon tunggu sebentar.'); return; }
  ok = await runSync({ quiet: true });
  if (chip) chip.classList.remove('spin');
  if (ok) {
    const open = [...document.querySelectorAll('.modal-backdrop')].some((m) => !m.classList.contains('hidden'));
    if (!open) renderAll();
    showToast('Data dimuat ulang ☁️');
  } else {
    showToast(lastSyncError === 'timeout' ? 'Google Sheets terlalu lama membalas. Data aman di perangkat ini, dicoba lagi otomatis.' : 'Sinkron gagal' + (lastSyncError ? ': ' + lastSyncError : '') + '. Data aman di perangkat ini.');
  }
}

function scheduleSync(delay = 900) {
  if (!getSheetsUrl() || !currentUser) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => runSync(), delay);
}

function isUserBusy() {
  const openModal = [...document.querySelectorAll('.modal-backdrop')].some((m) => !m.classList.contains('hidden'));
  const a = document.activeElement;
  const typing = a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) && a.closest('#app-shell, .modal-backdrop');
  return openModal || typing || activeTab === 'market' || activeTab === 'routine';
}

function safeRenderAfterSync() {
  if (!currentUser) return;
  try { checkMentions(); } catch (e) {}
  if (isUserBusy()) {
    needsRender = true;
    return;
  }
  needsRender = false;
  renderAll();
}

let lastSyncError = '';
let syncBusyTries = 0; // berapa kali berturut-turut server sibuk (Lock timeout)
const isBusyErr = (m) => /lock timeout|another process|too many simultaneous|service invoked too many|server sibuk|try again/i.test(String(m || ''));
async function runSync({ quiet = true } = {}) {
  const session = getSession();
  if (!getSheetsUrl() || !currentUser || !session || !session.hash) return false;
  if (syncInFlight) {
    syncAgain = true;
    return false;
  }
  syncInFlight = true;
  const snapshot = loadSnapshot();
  const firstSync = !snapshot;
  const sentEntries = entriesOf(appState);
  const changes = diffEntries(snapshot || {}, sentEntries);
  let ok = false;
  setSyncStatus(changes.length ? '✏️ Menyimpan…' : '🔄 Menyinkronkan...', changes.length ? 'saving' : '');

  try {
    const res = await callSheets({
      action: 'sync',
      auth: { id: session.id, hash: session.hash },
      firstSync,
      changes,
    });

    if (!res.ok) {
      if (res.error === 'AUTH') {
        showToast('Password akun ini sudah diganti. Silakan login dengan password terbaru.');
        logout();
      } else if (isBusyErr(res.error)) {
        // Server Google sedang melayani perangkat lain: bukan kesalahan, cukup dicoba lagi sebentar lagi
        syncBusyTries++;
        lastSyncError = 'busy';
        if (syncBusyTries >= 4 && !quiet) showToast('Server sedang ramai, data aman di perangkat ini dan dicoba lagi otomatis.');
      } else {
        showToast('Gagal sinkron: ' + (res.error || 'tidak diketahui'));
      }
    } else {
      syncBusyTries = 0;
      // Perubahan yang dibuat selama menunggu balasan diterapkan ulang di atas data server
      const during = diffEntries(sentEntries, entriesOf(appState));
      const before = JSON.stringify(appState);
      const serverState = ensureStateShape(res.state);
      saveSnapshot(entriesOf(serverState));
      reconcileInPlace(appState, serverState);
      during.forEach((c) => applyChangeLocal(appState, c));
      saveLocalState();
      localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
      if (res.user) currentUser = { id: res.user.id, name: res.user.name, role: res.user.role };
      const me = appState.users.find((u) => u.id === session.id);
      if (session.pendingHash && me && me.passwordHash === session.pendingHash) {
        setSession(currentUser, session.pendingHash);
      }
      if (during.length) syncAgain = true;
      if (promoteScheduledTasks()) syncAgain = true;
      if (carryOverUnfinished()) syncAgain = true;
      if (simpanGunung()) syncAgain = true;
      if (!quiet) showToast(firstSync ? 'Data diambil dari Google Sheets ☁️' : 'Tersinkron dengan Google Sheets ☁️');
      if (JSON.stringify(appState) !== before) safeRenderAfterSync();
      ok = true;
    }
  } catch (err) {
    console.error('Sinkron gagal:', err);
    const timedOut = err && err.name === 'AbortError';
    if (!quiet) showToast(timedOut ? 'Google Sheets terlalu lama membalas. Data aman di perangkat ini, dicoba lagi otomatis.' : 'Sinkron gagal: ' + ((err && err.message) || 'tidak diketahui') + '. Data aman di perangkat ini.');
    lastSyncError = timedOut ? 'timeout' : String((err && err.message) || err);
  }

  syncInFlight = false;
  const busy = !ok && lastSyncError === 'busy' && syncBusyTries > 0;
  setSyncStatus(ok ? describeLastSync() : busy ? '⏳ Server sibuk, mencoba lagi…' : '⚠️ Belum tersimpan (akan dicoba lagi)', ok ? 'saved' : busy ? 'saving' : 'error');
  if (syncAgain) {
    syncAgain = false;
    scheduleSync(400);
  } else if (!ok && currentUser && getSheetsUrl()) {
    // coba lagi otomatis; saat server sibuk jedanya acak & makin panjang supaya perangkat tidak berebut kunci
    scheduleSync(busy ? Math.min(30000, 2500 * syncBusyTries) + Math.random() * 3000 : 8000);
  }
  return ok;
}

/** Login lewat server bila tersambung; jatuh ke data lokal bila offline / sheet kosong */
async function loginViaSheets(id, hash) {
  if (!getSheetsUrl()) return { mode: 'local' };
  try {
    const res = await callSheets({ action: 'login', auth: { id, hash } });
    if (res.ok) {
      appState = ensureStateShape(res.state);
      saveSnapshot(entriesOf(appState));
      saveLocalState();
      localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
      return { mode: 'server', user: res.user };
    }
    if (res.error === 'AUTH') return { mode: 'denied' };
    if (res.error === 'EMPTY') return { mode: 'empty' };
    return { mode: 'local' };
  } catch {
    return { mode: 'local', offline: true };
  }
}

/* ==========================================================================
   Role Privacy & Permissions Helpers
   ========================================================================== */

function isKoordinator() {
  return currentUser && currentUser.role === 'koordinator';
}

function canAccessMarket() {
  return currentUser && (currentUser.role === 'koordinator' || currentUser.role === 'admin');
}

/* ---------- Per orang: setiap task / KPI / rutin punya "assignee" ---------- */
const ROLE_ORDER = ['koordinator', 'admin', 'ilustrator'];

function userById(id) {
  return (appState.users || []).find((u) => u.id === id) || null;
}

/** Role efektif = role orang yang ditugaskan saat ini */
function itemRole(item) {
  const u = item && item.assignee ? userById(item.assignee) : null;
  return u ? u.role : item ? item.role : '';
}

function canViewItem(item) {
  if (!currentUser) return false;
  if (isKoordinator()) return true;
  return itemRole(item) !== 'koordinator';
}

/** Milik sendiri boleh diubah; Admin juga mengatur item Ilustrator; Koordinator semua */
function canEditItem(item) {
  if (!currentUser) return false;
  if (isKoordinator()) return true;
  if (item.assignee && item.assignee === currentUser.id) return true;
  return currentUser.role === 'admin' && itemRole(item) === 'ilustrator';
}

function sortPeople(list) {
  return list.slice().sort((a, b) =>
    ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || a.name.localeCompare(b.name)
  );
}

/** Orang yang boleh diberi task oleh user ini */
function assignableUsers() {
  const users = appState.users || [];
  if (isKoordinator()) return sortPeople(users);
  if (currentUser.role === 'admin') {
    return sortPeople(users.filter((u) => u.id === currentUser.id || u.role === 'ilustrator'));
  }
  return users.filter((u) => u.id === currentUser.id);
}

function personSelectOptions(selectedId, { studioOption = false } = {}) {
  const opts = assignableUsers().map(
    (u) => `<option value="${escapeHTML(u.id)}" ${u.id === selectedId ? 'selected' : ''}>${escapeHTML(u.name)}${u.id === currentUser.id ? ME_LABEL() : ''} · ${roleShortLabel(u.role)}</option>`
  );
  if (studioOption) {
    opts.unshift(`<option value="" ${!selectedId ? 'selected' : ''}>Seluruh studio (bersama)</option>`);
  }
  return opts.join('');
}

/** Siapa saja yang ditampilkan: "Task Saya" = saya; "Semua" = saya dulu, lalu tim */
function peopleForDisplay(filterKey, items) {
  const me = userById(currentUser.id) || { id: currentUser.id, name: currentUser.name, role: currentUser.role };
  if (filterKey === 'mine') return [me];
  const others = sortPeople((appState.users || []).filter((u) => u.id !== me.id && canViewItem({ assignee: u.id })));
  const list = [me, ...others];
  if (isKoordinator() && (items || []).some((t) => !userById(t.assignee))) {
    list.push({ id: '__none', name: 'Belum ditugaskan', role: 'studio' });
  }
  return list;
}

/* ---------- Status task: ✅ selesai · ⏳ on progress (%) · ❌ tidak dikerjakan ---------- */
/** Jam pelaporan terakhir hari itu (update sore). Setelah jam ini task tanpa progres ditandai ❌ */
const FINAL_REPORT_AT = '16:45';

function taskProgress(t) {
  const p = Number(t.progress);
  return Number.isFinite(p) && p > 0 && p < 100 ? Math.round(p) : 0;
}

function reportTimePassed(dateISO) {
  const today = getTodayISO();
  if (dateISO < today) return true;
  if (dateISO > today) return false;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return hhmm >= FINAL_REPORT_AT;
}

/** 'done' | 'progress' | 'missed' | 'todo' */
function taskStatus(t, atReport = false) {
  if (t.done) return 'done';
  if (taskProgress(t)) return 'progress';
  return atReport || reportTimePassed(t.date) ? 'missed' : 'todo';
}

function taskStatusMark(t, atReport = false) {
  const st = taskStatus(t, atReport);
  if (st === 'done') return '✅';
  if (st === 'progress') return `⏳ ${taskProgress(t)}%`;
  if (st === 'missed') return '❌';
  return '';
}

/** ❌ hanya berlaku di laporan sore & malam (dan untuk tanggal yang sudah lewat) — tidak di laporan pagi/siang */
function missedCountsInReport() {
  return selectedDate < getTodayISO() || ['sore', 'malam'].includes(currentGreeting());
}

function reportTaskMark(t) {
  const st = taskStatus(t, true);
  if (st === 'missed' && !missedCountsInReport()) return '';
  return taskStatusMark(t, true);
}

function taskStatusBadgeHTML(t) {
  const st = taskStatus(t);
  if (st === 'progress') return `<span class="badge status-progress">⏳ ${taskProgress(t)}%</span>`;
  if (st === 'missed') return '<span class="badge status-missed">❌ Tidak dikerjakan</span>';
  return '';
}

function progressButtonHTML(t, compact = false) {
  if (t.done) return '';
  const p = taskProgress(t);
  return `<button type="button" class="btn btn-secondary btn-sm progress-btn" title="Isi persentase progres">${p ? `⏳ ${p}%` : compact ? '⏳' : '⏳ Progres'}</button>`;
}

function openProgressModal(task, rerender) {
  const p = taskProgress(task);
  const html = `
    <p class="section-subtitle" style="margin:0 0 10px;"><strong>${escapeHTML(task.title)}</strong></p>
    <div class="form-group">
      <label class="form-label">Persentase yang sudah dikerjakan (%)</label>
      <input name="progress" type="number" min="0" max="100" step="5" class="input" value="${p || ''}" placeholder="Contoh: 60" />
      <div class="progress-quick">
        ${[25, 50, 75, 90].map((v) => `<button type="button" class="btn btn-ghost btn-sm pq" data-v="${v}">${v}%</button>`).join('')}
      </div>
    </div>
    <div class="progress-legend">
      <div>✅ Selesai: cukup centang task-nya.</div>
      <div>⏳ Diisi persentase: task dianggap <strong>on progress</strong>.</div>
      <div>❌ Tidak diisi & tidak dicentang sampai jam ${FINAL_REPORT_AT}: task dianggap <strong>tidak dikerjakan</strong>.</div>
    </div>
    <p class="progress-note">💡 Jika belum selesai, jelaskan kendalanya di kolom <strong>Challenge / Pembelajaran</strong>.</p>
  `;
  openEntityModal('⏳ Progres Task', html, (fd) => {
    const v = Math.max(0, Math.min(100, Math.round(Number(fd.get('progress')) || 0)));
    if (v >= 100) {
      if (Object.prototype.hasOwnProperty.call(task, 'date')) markDailyDone(task, true); else task.done = true;
      task.progress = 0;
      showToast('Task selesai ✅');
    } else {
      task.progress = v;
      showToast(v ? `Progres ${v}% disimpan ⏳` : 'Progres dikosongkan');
    }
    syncToCloudIfConfigured();
    rerender();
  });
  document.querySelectorAll('#entity-form .pq').forEach((b) =>
    b.addEventListener('click', () => {
      document.querySelector('#entity-form [name=progress]').value = b.dataset.v;
    })
  );
}

/* ---------- Task terjadwal & Timeline ---------- */
function addDaysISO(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

const ME_LABEL = () => (uiLang() === 'en' ? ' (me)' : ' (saya)');
const uiLang = () => (window.uiLang ? window.uiLang() : 'id');
const uiLocale = () => (window.uiLocale ? window.uiLocale() : 'id-ID');
function shortDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Task mingguan terjadwal yang tanggalnya sudah tiba → pindah ke Task Harian hari ini */
function promoteScheduledTasks() {
  if (!appState || !currentUser) return 0;
  const today = getTodayISO();
  let moved = 0;
  appState.weeklyTasks.slice().forEach((w) => {
    if (!w.scheduledDate || w.scheduledDate > today || w.done || w.promoted || !canEditItem(w)) return;
    // Dengan KPI: task tetap di KPI (progres), dan salinannya tampil di Task Harian
    const linked = !!kpiById(w.kpiId);
    const id = `sch_${w.id}`;
    if (!appState.dailyTasks.some((t) => t.id === id)) {
      appState.dailyTasks.push({
        id,
        title: w.title,
        desc: w.desc || '',
        role: itemRole(w),
        assignee: w.assignee || '',
        date: today,
        done: false,
        isRoutine: false,
        fromWeekly: w.id,
        scheduledFor: w.scheduledDate,
        ...(linked ? { kpiId: w.kpiId, kpiTaskId: w.id } : {}),
        ...(w.wfCardId ? { wfCardId: w.wfCardId } : {}),
        ...(taskProgress(w) ? { progress: w.progress } : {}), // task yang ditunda membawa progres dan catatannya
        ...(w.notes ? { notes: w.notes } : {}),
        ...(w.jurnal ? { jurnal: w.jurnal } : {}), // dari rencana di Jurnal studio
      });
    }
    if (linked) w.promoted = true;
    else appState.weeklyTasks = appState.weeklyTasks.filter((x) => x.id !== w.id);
    moved++;
  });
  if (moved) {
    syncToCloudIfConfigured();
    showToast(`${moved} task terjadwal pindah ke Task Harian hari ini 📅`);
  }
  return moved;
}

/* ==========================================================================
   v36 — Lanjutan otomatis: task yang belum selesai (⏳ on progress & ❌ belum dikerjakan)
   dari hari-hari lalu muncul lagi di Task Harian hari ini. Riwayat hari lalu tetap utuh.
   ========================================================================== */
const CARRY_WINDOW_DAYS = 7; // task yang belum selesai lebih lama dari ini tidak dipindah lagi

function carriedFromIds() {
  // Termasuk salinan yang sudah dihapus (removed), supaya tidak dibuat ulang
  return new Set((appState.dailyTasks || []).map((t) => t.carriedFrom).filter(Boolean));
}
const isCarried = (t) => !!(t && (t.carried || t.carriedFrom));
const daysBetweenISO = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);

/** Gabungkan salinan lama (cara lama: tiap hari dibuat task baru) menjadi satu task yang berlanjut. */
function mergeCarryCopies() {
  const groups = new Map();
  (appState.dailyTasks || []).forEach((t) => {
    if (t.removed || !(t.carryRoot || t.carriedFrom)) return;
    const root = t.carryRoot || t.carriedFrom;
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(t);
  });
  let n = 0;
  groups.forEach((list, root) => {
    const orig = (appState.dailyTasks || []).find((x) => x.id === root && !x.removed);
    if (orig && !list.includes(orig)) list.push(orig);
    if (list.length < 2) return;
    list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const keep = list.find((x) => x.done) || list[list.length - 1];
    const first = list[0];
    list.forEach((x) => {
      if (x === keep || x.done || !canEditItem(x)) return;
      x.removed = true; x.mergedInto = keep.id; n++;
    });
    if (canEditItem(keep)) { keep.carried = true; keep.carriedDate = keep.carriedDate || first.carriedDate || first.date; }
  });
  return n;
}

/** Task yang belum selesai pindah ke hari ini (task yang sama, bukan salinan baru) */
function carryOverUnfinished() {
  if (!appState || !currentUser) return 0;
  const today = getTodayISO();
  const oldest = addDaysISO(today, -CARRY_WINDOW_DAYS);
  let moved = 0;
  const merged = mergeCarryCopies();
  (appState.dailyTasks || []).forEach((t) => {
    if (t.removed || t.done || t.isRoutine || t.routineId) return;
    if (!t.date || t.date >= today || t.date < oldest) return;
    if (!canEditItem(t)) return;
    t.carriedDate = t.carriedDate || t.date;
    t.carried = true;
    t.date = today;
    moved++;
  });
  if (moved || merged) syncToCloudIfConfigured();
  if (moved) showToast(`${moved} task belum selesai dilanjutkan ke hari ini ↪`);
  return moved + merged;
}

/** tandai selesai + catat waktunya (untuk statistik) */
function markDailyDone(task, done) {
  task.done = done;
  if (done) { task.doneAt = getTodayISO(); task.doneTs = Date.now(); }
  else { delete task.doneAt; delete task.doneTs; }
}

let tlDate = null;
let tlFilter = 'all';
let tlMonth = null; // 'YYYY-MM' bulan yang tampil di kalender

function setTlDate(iso) {
  tlDate = iso;
  tlMonth = iso.slice(0, 7);
}

/** Task yang dihitung untuk kepadatan kalender (rutin otomatis tidak dihitung supaya terlihat slot yang benar-benar kosong) */
function calTasksFor(dateISO) {
  return tlItemsFor(dateISO)
    .filter(({ t, kind }) => kind !== 'routine' && !t.isRoutine)
    .filter(({ t }) => tlFilter === 'all' || t.assignee === currentUser.id);
}

function calKpiDeadlines(dateISO) {
  return (appState.kpis || []).filter((k) => k.deadline === dateISO && kpiVisible(k) && (tlFilter === 'all' || k.pic === currentUser.id));
}

function renderCalendar() {
  const grid = document.getElementById('tl-calendar');
  if (!grid) return;
  const today = getTodayISO();
  if (!tlMonth) tlMonth = (tlDate || today).slice(0, 7);
  const [y, m] = tlMonth.split('-').map(Number);
  document.getElementById('cal-label').textContent = new Date(y, m - 1, 1).toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric' });

  const first = `${tlMonth}-01`;
  const start = weekStartOf(first);
  const daysInMonth = new Date(y, m, 0).getDate();
  const last = `${tlMonth}-${String(daysInMonth).padStart(2, '0')}`;
  const weeks = Math.ceil(((new Date(last) - new Date(start)) / 86400000 + 1) / 7);

  let html = '';
  for (let i = 0; i < 7; i++) {
    const wd = new Date(2024, 0, 1 + i).toLocaleDateString(uiLocale(), { weekday: 'short' });
    html += `<div class="cal-dow">${escapeHTML(wd)}</div>`;
  }
  let emptyAhead = 0;
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDaysISO(start, i);
    const inMonth = d.slice(0, 7) === tlMonth;
    const dow = i % 7; // 0 = Senin
    const weekend = dow >= 5;
    const tasks = calTasksFor(d);
    const done = tasks.filter(({ t }) => t.done).length;
    const kpis = calKpiDeadlines(d);
    const future = d >= today;
    const isEmpty = !tasks.length;
    if (inMonth && future && isEmpty && !weekend) emptyAhead++;
    const load = tasks.length >= 4 ? 'load-3' : tasks.length >= 2 ? 'load-2' : tasks.length === 1 ? 'load-1' : 'load-0';
    const cls = ['cal-day', load, inMonth ? '' : 'out', weekend ? 'weekend' : '', d === today ? 'today' : '', d === tlDate ? 'selected' : '', future && isEmpty && inMonth && !weekend ? 'free' : ''].filter(Boolean).join(' ');
    const kchips = kpis.slice(0, 2).map((k) => {
      const st = kpiStats(k).status;
      return `<span class="cal-kpi kst-${st}" title="${escapeHTML(k.title)}">🎯 ${escapeHTML(k.title)}</span>`;
    }).join('') + (kpis.length > 2 ? `<span class="cal-more">+${kpis.length - 2} KPI</span>` : '');
    const count = tasks.length
      ? `<span class="cal-count">${future && d > today ? '📅' : done === tasks.length ? '✅' : '⬜'} ${d > today ? tasks.length : `${done}/${tasks.length}`}</span>`
      : (future && inMonth && !weekend ? '<span class="cal-free-label">kosong</span>' : '');
    html += `<button type="button" class="${cls}" data-date="${d}" aria-label="${escapeHTML(fmtUIDate(d))}">
      <span class="cal-num">${Number(d.slice(8))}</span>${count}<div class="cal-kpis">${kchips}</div></button>`;
  }
  grid.innerHTML = html;
  grid.querySelectorAll('.cal-day').forEach((b) =>
    b.addEventListener('click', () => {
      setTlDate(b.dataset.date);
      renderTimeline();
      document.getElementById('tl-day-label').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    })
  );
  document.getElementById('cal-legend').innerHTML =
    `<span><i class="lg lg-free"></i> kosong (bisa diisi)</span><span><i class="lg lg-1"></i> 1 task</span><span><i class="lg lg-2"></i> 2–3</span><span><i class="lg lg-3"></i> 4+</span><span>🎯 deadline KPI</span>` +
    (emptyAhead ? `<strong class="cal-empty-note">${emptyAhead} hari kerja kosong di bulan ini</strong>` : '');
}


function tlItemsFor(dateISO) {
  const today = getTodayISO();
  if (dateISO <= today) {
    return liveDaily().filter((t) => t.date === dateISO && canViewItem(t)).map((t) => ({ t, kind: 'daily' }));
  }
  const scheduled = appState.weeklyTasks
    .filter((w) => w.scheduledDate === dateISO && canViewItem(w))
    .map((t) => ({ t, kind: 'scheduled' }));
  const routines = appState.routineTemplates
    .filter((r) => r.active && canViewItem(r))
    .map((t) => ({ t, kind: 'routine' }));
  return [...scheduled, ...routines];
}

function renderTimeline() {
  const vp = document.getElementById('tl-viewport');
  if (!vp || !currentUser) return;
  const today = getTodayISO();
  if (!tlDate) tlDate = today;
  if (!tlMonth) tlMonth = tlDate.slice(0, 7);
  document.getElementById('tl-date').value = tlDate;
  renderCalendar();
  renderRoleFilterPills('tl-role-filters', tlFilter, (key) => {
    tlFilter = key;
    renderTimeline();
  });
  const rel = tlDate === today ? 'Hari ini' : tlDate < today ? 'Sudah lewat' : 'Akan datang';
  document.getElementById('tl-day-label').innerHTML = `<strong>${escapeHTML(fmtUIDate(tlDate))}</strong> <span class="badge badge-studio">${rel}</span>`;

  const items = tlItemsFor(tlDate).filter(({ t }) => tlFilter === 'all' || t.assignee === currentUser.id);
  const people = peopleForDisplay(tlFilter, items.map((x) => x.t));
  vp.innerHTML = '';
  let total = 0;
  people.forEach((person) => {
    const mine = byOrder(items.filter(({ t }) => belongsTo(t, person)).map((x) => x.t))
      .map((t) => items.find((x) => x.t === t));
    if (!mine.length) return;
    total += mine.length;
    const block = document.createElement('div');
    block.className = 'role-group-block';
    block.innerHTML = `
      <div class="role-group-title"><span class="badge badge-${person.role}">${personHeader(person)}</span></div>
      <div class="tl-list">
        ${mine.map(({ t, kind }) => `
          <div class="tl-item ${t.done ? 'is-done' : ''}" data-id="${escapeHTML(t.id)}" data-kind="${kind}">
            <span class="tl-mark">${kind === 'routine' ? '🔄' : kind === 'scheduled' ? '📅' : taskStatusMark(t) || '⬜'}</span>
            <span class="tl-title">${isCarried(t) ? '↪ ' : ''}${escapeHTML(t.title)}${kind === 'routine' ? ' <em class="tl-note">(rutin otomatis)</em>' : ''}</span>
            ${kind === 'scheduled' && canEditItem(t) ? '<button type="button" class="btn btn-ghost btn-sm tl-edit">Edit</button>' : ''}
          </div>`).join('')}
      </div>`;
    block.querySelectorAll('.tl-edit').forEach((btn) => {
      const id = btn.closest('.tl-item').dataset.id;
      btn.addEventListener('click', () => openWeeklyModal(appState.weeklyTasks.find((w) => w.id === id)));
    });
    vp.appendChild(block);
  });
  if (!total) {
    vp.innerHTML = `<div class="empty-state">${tlDate > today ? 'Belum ada task yang dijadwalkan untuk tanggal ini.' : 'Tidak ada task pada tanggal ini.'}</div>`;
  }

  // Daftar akan datang (30 hari)
  const up = document.getElementById('tl-upcoming');
  const limit = addDaysISO(today, 30);
  const sched = appState.weeklyTasks
    .filter((w) => w.scheduledDate && w.scheduledDate > today && w.scheduledDate <= limit && canViewItem(w))
    .filter((w) => tlFilter === 'all' || w.assignee === currentUser.id)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  if (!sched.length) {
    up.innerHTML = '<div class="empty-state">Belum ada task terjadwal 30 hari ke depan.</div>';
    return;
  }
  const byDate = {};
  sched.forEach((w) => (byDate[w.scheduledDate] = byDate[w.scheduledDate] || []).push(w));
  up.innerHTML = Object.keys(byDate)
    .map((d) => `
      <div class="tl-up-day">
        <button type="button" class="tl-up-date" data-date="${d}">${escapeHTML(fmtUIDate(d))}</button>
        ${byDate[d].map((w) => `<div class="tl-up-item">• ${escapeHTML(w.title)} <span class="tl-note">— ${escapeHTML((userById(w.assignee) || { name: '?' }).name)}</span></div>`).join('')}
      </div>`)
    .join('');
  up.querySelectorAll('.tl-up-date').forEach((b) =>
    b.addEventListener('click', () => {
      setTlDate(b.dataset.date);
      renderTimeline();
      document.getElementById('tl-day-label').scrollIntoView({ behavior: 'smooth' });
    })
  );
}

/* Task harian yang tampil (task rutin yang dihapus disimpan sebagai tanda "removed" supaya tidak dibuat ulang) */
function liveDaily() {
  return appState.dailyTasks.filter((t) => !t.removed);
}

function removeDailyTask(task) {
  if (task.routineId || isCarried(task)) {
    task.removed = true;
    task.done = false;
  } else {
    appState.dailyTasks = appState.dailyTasks.filter((t) => t.id !== task.id);
  }
  syncToCloudIfConfigured();
}

/* Urutan prioritas: angka "order" kecil = paling atas */
function byOrder(list) {
  return list
    .map((t, i) => ({ t, i }))
    .sort((a, b) => (a.t.order ?? 1e9) - (b.t.order ?? 1e9) || a.i - b.i)
    .map((x) => x.t);
}

/** Geser task naik/turun di antara task milik orang yang sama (dan tanggal yang sama untuk harian) */
function moveTask(collection, task, dir) {
  const siblings = byOrder(
    appState[collection].filter(
      (t) => !t.removed && t.assignee === task.assignee && (collection !== 'dailyTasks' || t.date === task.date)
    )
  );
  const idx = siblings.indexOf(task);
  const to = idx + dir;
  if (idx < 0 || to < 0 || to >= siblings.length) return;
  [siblings[idx], siblings[to]] = [siblings[to], siblings[idx]];
  siblings.forEach((t, i) => {
    if (t.order !== i + 1) t.order = i + 1;
  });
  syncToCloudIfConfigured();
}

let dragActive = false;
let dragPendingRender = null;

function orderButtonsHTML() {
  return `<button type="button" class="drag-handle" title="Tahan & geser untuk mengubah urutan" aria-label="Ubah urutan task"><svg viewBox="0 0 12 18" width="12" height="18" aria-hidden="true"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></svg></button>`;
}

/** Simpan urutan baru: task yang tampil menempati "slot" urutan yang sama, task tersembunyi (filter) tidak bergeser */
function applyVisibleOrder(collection, task, visibleIds) {
  const siblings = byOrder(
    appState[collection].filter(
      (t) => !t.removed && t.assignee === task.assignee && (collection !== 'dailyTasks' || t.date === task.date)
    )
  );
  const set = new Set(visibleIds);
  const slots = siblings.map((t, i) => (set.has(t.id) ? i : -1)).filter((i) => i >= 0);
  const ordered = visibleIds.map((id) => siblings.find((t) => t.id === id)).filter(Boolean);
  slots.forEach((slot, k) => { if (ordered[k]) siblings[slot] = ordered[k]; });
  siblings.forEach((t, i) => { if (t.order !== i + 1) t.order = i + 1; });
  syncToCloudIfConfigured();
}

/** Geser pakai handle ⋮⋮ (sentuh & mouse). Item lain bergeser halus (FLIP). */
function wireOrderButtons(el, collection, task, rerender) {
  el.dataset.taskId = task.id;
  el.dataset.dragItem = '1';
  const handle = el.querySelector('.drag-handle');
  if (!handle) return;

  handle.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    moveTask(collection, task, e.key === 'ArrowUp' ? -1 : 1);
    rerender();
  });

  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const container = el.parentElement;
    const items = () => [...container.children].filter((c) => c.dataset.dragItem === '1' && c !== el);
    const ty = new WeakMap();
    const startRect = el.getBoundingClientRect();
    const grabY = e.clientY - startRect.top;
    const grabX = e.clientX - startRect.left;
    let lastX = e.clientX, lastY = e.clientY, raf = null, moved = false;

    dragActive = true;
    el.classList.add('dragging');
    container.classList.add('is-sorting');
    el.style.transition = 'none';
    el.style.zIndex = '30';
    ty.set(el, 0);

    const naturalTop = (node) => node.getBoundingClientRect().top - (ty.get(node) || 0);

    const place = () => {
      // posisi alami elemen (tanpa transform) lalu ikuti pointer
      el.style.transform = 'none';
      const nat = el.getBoundingClientRect();
      const dy = lastY - grabY - nat.top;
      const dx = lastX - grabX - nat.left;
      ty.set(el, dy);
      el.style.transform = `translate(${dx * 0.15}px, ${dy}px) scale(1.02)`;
    };

    const naturalLeft = (node) => node.getBoundingClientRect().left;
    const reorder = () => {
      const cx = lastX - grabX + startRect.width / 2;
      const cy = lastY - grabY + startRect.height / 2;
      const others = items();
      if (!others.length) return;
      // sisipkan sebelum kartu pertama yang "masih di depan" posisi pusat kartu yang diseret (atas→bawah, kiri→kanan)
      let wanted = null;
      const multiCol = others.some((o) => Math.abs(o.getBoundingClientRect().left - startRect.left) > 20);
      for (const o of others) {
        const r = o.getBoundingClientRect();
        const oCy = naturalTop(o) + r.height / 2, oCx = r.left + r.width / 2;
        const sameRow = multiCol && Math.abs(cy - oCy) < r.height / 2;
        if (sameRow ? cx < oCx : cy < oCy) { wanted = o; break; }
      }
      const kidsNow = [...container.children].filter((c) => c.dataset.dragItem === '1');
      const nextItem = kidsNow[kidsNow.indexOf(el) + 1] || null;
      if (wanted === nextItem) return;
      // FLIP
      const first = new Map(others.map((o) => { const r = o.getBoundingClientRect(); return [o, [r.left, r.top]]; }));
      if (wanted) container.insertBefore(el, wanted); else others[others.length - 1].after(el);
      others.forEach((o) => {
        o.style.transition = 'none';
        o.style.transform = 'none';
        ty.set(o, 0);
      });
      others.forEach((o) => {
        const r = o.getBoundingClientRect();
        const dx = first.get(o)[0] - r.left, delta = first.get(o)[1] - r.top;
        if (Math.abs(delta) < 1 && Math.abs(dx) < 1) return;
        o.style.transform = `translate(${dx}px, ${delta}px)`;
        ty.set(o, delta || 0.001);
      });
      void container.offsetHeight;
      others.forEach((o) => {
        if (!ty.get(o)) return;
        o.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)';
        o.style.transform = 'none';
        ty.set(o, 0);
      });
      moved = true;
    };

    const frame = () => {
      raf = null;
      // gulir otomatis di dekat tepi layar
      if (lastY < 80) window.scrollBy(0, -14);
      else if (lastY > window.innerHeight - 80) window.scrollBy(0, 14);
      reorder();
      place();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const pid = e.pointerId;
    const onMove = (ev) => {
      if (ev.pointerId !== pid) return;
      ev.preventDefault();
      lastX = ev.clientX; lastY = ev.clientY;
    };
    const finish = (ev) => {
      if (ev && ev.pointerId !== undefined && ev.pointerId !== pid) return;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      if (raf) cancelAnimationFrame(raf);
      // animasi "mendarat" ke slot
      el.style.transition = 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.2s ease';
      el.style.transform = 'none';
      setTimeout(() => {
        el.classList.remove('dragging');
        container.classList.remove('is-sorting');
        el.style.transition = '';
        el.style.zIndex = '';
        el.style.transform = '';
        items().forEach((o) => { o.style.transition = ''; o.style.transform = ''; });
      }, 210);
      dragActive = false;
      if (dragPendingRender) { const fn = dragPendingRender; dragPendingRender = null; setTimeout(fn, 260); }
      if (moved) {
        const ids = [...container.children].filter((c) => c.dataset.dragItem === '1').map((c) => c.dataset.taskId);
        applyVisibleOrder(collection, task, ids);
      }
    };
    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
  });
}

function belongsTo(item, person) {
  return person.id === '__none' ? !userById(item.assignee) : item.assignee === person.id;
}

function personHeader(person) {
  return `${escapeHTML(person.name)}${person.id === currentUser.id ? ME_LABEL() : ''} <span class="role-mini">${roleShortLabel(person.role)}</span>`;
}

function assigneeFields(item, assigneeId) {
  const u = userById(assigneeId);
  item.assignee = u ? u.id : '';
  item.role = u ? u.role : 'studio';
  return item;
}

function roleLabel(role) {
  const map = {
    koordinator: 'Koordinator',
    admin: 'Admin',
    ilustrator: 'Ilustrator',
    studio: 'Studio',
  };
  return map[role] || role;
}

function roleShortLabel(role) {
  const map = {
    koordinator: 'Koordinator',
    admin: 'Admin',
    ilustrator: 'Ilustrator',
    studio: 'Studio',
  };
  return map[role] || role;
}

function roleSuit(role) {
  const map = {
    koordinator: '♠',
    admin: '♦',
    ilustrator: '♥',
    studio: '✅',
  };
  return map[role] || '✅';
}

/* ==========================================================================
   Daily Routine Auto-Generator
   ========================================================================== */

/* ---------- Jadwal task rutin ----------
   Disimpan sebagai kalimat di template (jadwal): "Tiap hari", "Hari kerja", "Tiap Senin, Rabu", "Tiap 2 hari mulai 2027-01-02", "Tanggal 1, 15".
   Template lama tanpa jadwal tetap muncul tiap hari. */
const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function bacaJadwal(h) {
  const s = String(h || '');
  let a;
  if (s === 'Hari kerja') return { m: 'hari', d: [1, 2, 3, 4, 5] };
  if ((a = s.match(/^Tiap (\d+) hari mulai (\d{4}-\d\d-\d\d)$/))) return { m: 'jarak', n: Math.max(1, +a[1]), a: a[2] };
  if ((a = s.match(/^Tanggal ([\d, ]+)$/))) return { m: 'tgl', t: a[1].split(',').map(Number).filter((n) => n > 0 && n < 32) };
  const d = s.replace(/^Tiap /, '').split(',').map((x) => NAMA_HARI.indexOf(x.trim())).filter((i) => i >= 0);
  return { m: 'hari', d: d.length ? d : [0, 1, 2, 3, 4, 5, 6] };
}
function tulisJadwal(j) {
  if (j.m === 'jarak') return `Tiap ${j.n} hari mulai ${j.a}`;
  if (j.m === 'tgl') return `Tanggal ${[...j.t].sort((a, b) => a - b).join(', ')}`;
  if (j.d.length === 7) return 'Tiap hari';
  return [...j.d].sort().join() === '1,2,3,4,5' ? 'Hari kerja' : `Tiap ${[1, 2, 3, 4, 5, 6, 0].filter((i) => j.d.includes(i)).map((i) => NAMA_HARI[i]).join(', ')}`;
}
/** Tanggal 29–31 jatuh di hari terakhir untuk bulan yang lebih pendek */
function jadwalCocok(h, dateISO) {
  const j = bacaJadwal(h), d = new Date(dateISO + 'T12:00:00');
  if (j.m === 'hari') return j.d.includes(d.getDay());
  if (j.m === 'jarak') { const n = daysBetweenISO(j.a, dateISO); return n >= 0 && n % j.n === 0; }
  const akhir = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return j.t.includes(d.getDate()) || (d.getDate() === akhir && j.t.some((t) => t > akhir));
}

function generateRoutinesForDate(dateISO, silent = true) {
  if (!appState || !appState.routineTemplates) return 0;
  let added = 0;

  appState.routineTemplates.forEach((tpl) => {
    if (!tpl.active || !rutinJatuh(tpl.jadwal, dateISO)) return;
    if (!canViewItem(tpl)) return;

    const alreadyExists = appState.dailyTasks.some(
      (t) => t.date === dateISO && t.routineId === tpl.id
    );

    if (!alreadyExists) {
      appState.dailyTasks.push({
        id: `rt_${tpl.id}_${dateISO}`, // ID tetap: HP & laptop tidak membuat task rutin ganda
        title: tpl.title,
        desc: tpl.desc || '',
        role: itemRole(tpl),
        assignee: tpl.assignee || '',
        date: dateISO,
        done: false,
        isRoutine: true,
        routineId: tpl.id,
      });
      added++;
    }
  });

  if (added > 0) {
    syncToCloudIfConfigured();
    if (!silent) showToast(`${added} task rutin harian ditambahkan`);
  } else if (!silent) {
    showToast('Semua task rutin hari ini sudah ada.');
  }
  return added;
}

/* ==========================================================================
   Theme, Drawer & View Style Management
   ========================================================================== */

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  const label = theme === 'dark' ? '☀️ Mode Terang' : '🌙 Mode Gelap';
  const btn = document.getElementById('theme-toggle-btn');
  const loginBtn = document.getElementById('login-theme-toggle');
  if (btn) btn.textContent = label;
  if (loginBtn) loginBtn.textContent = label;
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

function setViewStyle(style) {
  taskViewStyle = style;
  localStorage.setItem(VIEW_STYLE_KEY, style);
  document.getElementById('style-cards-btn').classList.toggle('active', style === 'cards');
  document.getElementById('style-poker-btn').classList.toggle('active', style === 'poker');
  renderDailyTasks();
}

function openDrawer() {
  document.getElementById('drawer-backdrop').classList.remove('hidden');
}

function closeDrawer() {
  const bd = document.getElementById('drawer-backdrop');
  if (bd.classList.contains('hidden') || bd.classList.contains('closing')) return;
  bd.classList.add('closing');
  setTimeout(() => {
    bd.classList.add('hidden');
    bd.classList.remove('closing');
  }, 170);
}

function switchTab(tabName) {
  activeTab = tabName;
  if (tabName === 'workflow') renderWorkflow();
  document.querySelectorAll('.drawer-item, .side-item').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
  document.getElementById(`tab-${tabName}`).classList.remove('hidden');
  if (tabName === 'market') renderMarketAndNotes();
  if (tabName === 'timeline') renderTimeline();
  closeDrawer();
}

/* ==========================================================================
   Toast Notification
   ========================================================================== */

let toastTimer = null;
function showToast(msg, ms) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.classList.remove('toast-in'); void el.offsetWidth; el.classList.add('toast-in');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms || 2800);
}

/* ==========================================================================
   Rendering Functions
   ========================================================================== */

function updateHeaderUI() {
  document.getElementById('today-date-label').textContent = fmtUIDate(getTodayISO());
  document.getElementById('current-user-name').textContent = currentUser.name;
  document.getElementById('drawer-user-name').textContent = currentUser.name;
  document.getElementById('drawer-user-avatar').textContent = currentUser.name.charAt(0).toUpperCase();
  const drawerRole = document.getElementById('drawer-user-role');
  drawerRole.textContent = roleShortLabel(currentUser.role);
  drawerRole.className = `badge badge-${currentUser.role}`;
  const avatarEl = document.getElementById('current-user-avatar');
  if (avatarEl) avatarEl.textContent = currentUser.name.charAt(0).toUpperCase();
  const badge = document.getElementById('current-user-role-badge');
  badge.textContent = roleShortLabel(currentUser.role);
  badge.className = `badge badge-${currentUser.role}`;

  const themeBtn = document.getElementById('theme-toggle-btn');
  if (themeBtn) {
    const isDark = (document.documentElement.getAttribute('data-theme') || 'light') === 'dark';
    themeBtn.textContent = isDark ? '☀️ Mode Terang' : '🌙 Mode Gelap';
  }

  document.getElementById('style-cards-btn').classList.toggle('active', taskViewStyle === 'cards');
  document.getElementById('style-poker-btn').classList.toggle('active', taskViewStyle === 'poker');

  // Market button only for Admin & Koordinator; Ilustrator uses Notes modal button next to it
  const marketBtn = document.getElementById('open-market-quick-btn');
  if (marketBtn) {
    marketBtn.classList.toggle('hidden', !canAccessMarket());
  }
  ['drawer-market-btn', 'side-market-btn'].forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.classList.toggle('hidden', !canAccessMarket());
  });
  ['drawer-bulk-btn', 'side-bulk-btn'].forEach((id) => document.getElementById(id).classList.toggle('hidden', !isKoordinator()));
  const heroActions = document.getElementById('hero-peach-actions');
  if (heroActions) {
    heroActions.style.gridTemplateColumns = canAccessMarket() ? '1fr 1fr' : '1fr';
  }
  const heroMarketBox = document.getElementById('hero-market-summary');
  if (heroMarketBox) {
    heroMarketBox.classList.toggle('hidden', !canAccessMarket());
  }
  document.getElementById('market-platforms-section').classList.toggle('hidden', !canAccessMarket());

  document.getElementById('add-kpi-btn').classList.toggle('hidden', !isKoordinator());
  document.getElementById('add-routine-btn').classList.toggle('hidden', !isKoordinator());
  document.getElementById('users-manager-panel').classList.toggle('hidden', !isKoordinator());
}

function renderRoleFilterPills(containerId, activeFilter, onSelect) {
  const container = document.getElementById(containerId);
  const options = [
    { key: 'mine', label: 'Task Saya' },
    {
      key: 'all',
      label: isKoordinator() ? 'Semua Tim' : 'Saya + Tim',
    },
  ];

  container.innerHTML = '';
  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill ${activeFilter === opt.key ? 'active' : ''}`;
    btn.textContent = opt.label;
    btn.addEventListener('click', () => onSelect(opt.key));
    container.appendChild(btn);
  });
}

let pulseTaskId = null;
function pulseAfterRender() {
  if (!pulseTaskId) return;
  const id = pulseTaskId;
  pulseTaskId = null;
  document.querySelectorAll(`[data-task-id="${CSS.escape(id)}"]`).forEach((el) => {
    el.classList.add('pulse');
    setTimeout(() => el.classList.remove('pulse'), 600);
  });
}

function renderDailyTasks() {
  if (dragActive) { dragPendingRender = renderDailyTasks; return; }
  renderRoleFilterPills('daily-role-filters', dailyRoleFilter, (key) => {
    dailyRoleFilter = key;
    renderDailyTasks();
  });

  const viewport = document.getElementById('daily-tasks-viewport');
  const visibleToday = liveDaily().filter(
    (t) => t.date === selectedDate && canViewItem(t) && (dailyRoleFilter === 'all' || t.assignee === currentUser.id)
  );
  const doneCount = visibleToday.filter((t) => t.done).length;
  const ratioEl = document.getElementById('hero-task-ratio');
  if (ratioEl) ratioEl.textContent = `${doneCount} / ${visibleToday.length}`;
  document.getElementById('daily-summary-text').textContent =
    `${fmtUIDate(selectedDate)}`;

  const m = getMarketForDate(selectedDate);
  const heroEarn = document.getElementById('hero-studio-earn');
  if (heroEarn) {
    heroEarn.textContent = formatMoney(getStudioTotal(m));
  }

  const rolesToShow = peopleForDisplay(dailyRoleFilter, liveDaily().filter((t) => t.date === selectedDate));

  const filterStatus = (t) => {
    if (t.date !== selectedDate) return false;
    if (dailyStatusFilter === 'todo' && t.done) return false;
    if (dailyStatusFilter === 'done' && !t.done) return false;
    return true;
  };

  if (taskViewStyle === 'poker') {
    renderDailyPokerStyle(viewport, rolesToShow, filterStatus);
  } else {
    renderDailyCardsStyle(viewport, rolesToShow, filterStatus);
  }
  renderDailyUpcoming();
  renderDailySide();
}

/* ---------- Tampilan layar lebar (laptop & iPad): panel kanan ---------- */
const wideMQ = window.matchMedia('(min-width: 1100px)');

function renderDailySide() {
  const side = document.getElementById('daily-side');
  if (!side || !currentUser) return;
  // Kotak "Akan Datang" pindah ke panel kanan di layar lebar
  const up = document.getElementById('daily-upcoming');
  const slot = document.getElementById('side-upcoming-slot');
  const mainVp = document.getElementById('daily-tasks-viewport');
  if (wideMQ.matches && up.parentElement !== slot) slot.appendChild(up);
  if (!wideMQ.matches && up.parentElement === slot) mainVp.after(up);

  const notes = getNotesForDate(selectedDate);
  const n = document.getElementById('side-notes');
  const c = document.getElementById('side-challenge');
  if (document.activeElement !== n) n.value = notes.catatan || '';
  if (document.activeElement !== c) c.value = notes.challenge || '';
  autoGrow(n); autoGrow(c);

  const card = document.getElementById('side-market-card');
  card.classList.toggle('hidden', guestMode ? false : !canAccessMarket());
  if (card.classList.contains('hidden')) return;
  const { mine } = getOrderedMarkets();
  const list = mine.length ? mine : getMarkets();
  const data = getMarketForDate(selectedDate);
  document.getElementById('side-market').innerHTML = list.length
    ? list
        .map((mk) => {
          const v = data[mk.id] || {};
          return `<div class="side-mk" style="--market-color:${escapeHTML(mk.color || '#8b85ff')}">
            <span class="side-mk-name">${escapeHTML(mk.name)}</span>
            <span class="side-mk-nums">🛒 ${Number(v.newOrder || 0)} · ${formatMoney(v.earnToday)} / ${formatMoney(v.earnMonth)}</span>
          </div>${mk.shop ? `<div class="side-mk side-mk-shop" style="--market-color:${escapeHTML(mk.color || '#8b85ff')}"><span class="side-mk-name">🛍️ Shop</span><span class="side-mk-nums">${Number(v.shopSold || 0)} terjual (${Number(v.shopSoldMonth || 0)} bln ini) · ${formatMoney(v.shopEarnToday)} / ${formatMoney(v.shopEarnMonth)}</span></div>` : ''}`;
        })
        .join('') + '<div class="side-status">🛒 new order · earn hari ini / bulan ini</div>'
    : '<div class="side-status">Belum ada market.</div>';
}

function autoGrow(el) {
  if (el.closest('.ta-wrap.is-expanded')) return; // mode diperbesar: tinggi diatur tombol ⤢/tarikan pengguna
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight + 2, 260) + 'px';
}

let sideNotesTimer = null;
function onSideNotesInput() {
  const catatan = document.getElementById('side-notes').value;
  const challenge = document.getElementById('side-challenge').value;
  autoGrow(document.getElementById('side-notes'));
  autoGrow(document.getElementById('side-challenge'));
  appState.notesByDate[notesKey(selectedDate)] = { catatan, challenge };
  // samakan dengan kolom di jendela laporan
  document.getElementById('daily-notes-input').value = catatan;
  document.getElementById('daily-challenge-input').value = challenge;
  saveLocalState();
  const st = document.getElementById('side-notes-status');
  st.textContent = 'Menyimpan...';
  clearTimeout(sideNotesTimer);
  sideNotesTimer = setTimeout(() => {
    syncToCloudIfConfigured();
    st.textContent = 'Tersimpan otomatis';
  }, 1200);
}

/** Kotak "Akan Datang" di Task Harian — terhubung ke halaman Timeline */
function renderDailyUpcoming() {
  const box = document.getElementById('daily-upcoming');
  if (!box || !currentUser) return;
  const today = getTodayISO();
  const future = selectedDate > today;
  const from = future ? selectedDate : addDaysISO(today, 1);
  const to = future ? selectedDate : addDaysISO(today, 7);
  const items = appState.weeklyTasks
    .filter((w) => w.scheduledDate && w.scheduledDate >= from && w.scheduledDate <= to && canViewItem(w))
    .filter((w) => dailyRoleFilter === 'all' || w.assignee === currentUser.id)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  if (!items.length && !future) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  const byDate = {};
  items.forEach((w) => (byDate[w.scheduledDate] = byDate[w.scheduledDate] || []).push(w));
  box.innerHTML = `
    <div class="du-head">
      <strong>${future ? '📅 Dijadwalkan untuk tanggal ini' : '📅 Akan Datang (7 hari)'}</strong>
      <button type="button" class="btn btn-ghost btn-sm du-open" data-date="${from}">Buka Timeline →</button>
    </div>
    ${future ? '<p class="du-note">Task ini akan otomatis masuk ke Task Harian saat tanggalnya tiba.</p>' : ''}
    ${items.length ? '' : '<div class="du-note">Belum ada task yang dijadwalkan untuk tanggal ini.</div>'}
    ${Object.keys(byDate).map((d) => `
      <div class="du-day">
        ${future ? '' : `<button type="button" class="du-date" data-date="${d}">${escapeHTML(shortDate(d))}</button>`}
        ${byDate[d].map((w) => `
          <div class="du-item" data-id="${escapeHTML(w.id)}">
            <span class="task-title">${escapeHTML(w.title)}</span>
            <span class="du-who">${escapeHTML((userById(w.assignee) || { name: '' }).name)}</span>
            ${canEditItem(w) ? '<button type="button" class="btn btn-ghost btn-sm du-edit">Edit</button>' : ''}
          </div>`).join('')}
      </div>`).join('')}`;
  box.querySelectorAll('.du-open,.du-date').forEach((b) =>
    b.addEventListener('click', () => {
      tlDate = b.dataset.date;
      switchTab('timeline');
    })
  );
  box.querySelectorAll('.du-edit').forEach((b) =>
    b.addEventListener('click', () => openWeeklyModal(appState.weeklyTasks.find((w) => w.id === b.closest('.du-item').dataset.id)))
  );
}

function renderDailyCardsStyle(viewport, rolesToShow, filterStatus) {
  viewport.innerHTML = '';
  let totalRendered = 0;

  rolesToShow.forEach((person) => {
    const role = person.role;
    const tasks = byOrder(liveDaily().filter((t) => belongsTo(t, person) && filterStatus(t)));
    if (tasks.length === 0 && rolesToShow.length > 1) return;
    totalRendered += tasks.length;

    const block = document.createElement('div');
    block.className = 'role-group-block';

    const editable = canEditItem({ assignee: person.id, role });
    const doneNum = tasks.filter((t) => t.done).length;

    block.innerHTML = `
      <div class="role-group-header">
        <div class="role-group-title">
          <span class="badge badge-${role}">${personHeader(person)}</span>
          <span style="font-size:0.82rem; color: var(--text-secondary); font-weight:600;">
            ${doneNum}/${tasks.length} selesai
          </span>
        </div>
        ${!editable ? '<span style="font-size:0.76rem; color:var(--text-muted);">👁️ Hanya Lihat</span>' : ''}
      </div>
      <div class="cards-grid"></div>
    `;

    const grid = block.querySelector('.cards-grid');
    if (tasks.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p style="font-weight: 600;">Belum ada task untuk tanggal ini</p>
        </div>`;
    } else {
      tasks.forEach((task) => {
        const card = document.createElement('div');
        card.className = `task-card role-${role} ${task.done ? 'is-done' : ''} st-${taskStatus(task)}`;
        card.innerHTML = `
          <div class="task-card-top">
            <label class="task-check-wrap" style="cursor: ${editable ? 'pointer' : 'default'};">
              <input type="checkbox" class="task-checkbox" ${task.done ? 'checked' : ''} ${editable ? '' : 'disabled'} />
              <div>
                <div class="task-title">${escapeHTML(task.title)}</div>
                ${task.desc ? `<div class="task-desc">${escapeHTML(task.desc)}</div>` : ''}
                ${wfChipHTML(task)}
              </div>
            </label>
          </div>
          <div class="task-card-meta">
            <div class="task-meta-left">
              ${task.isRoutine ? '<span class="badge badge-routine">🔄 Rutin</span>' : '<span class="badge badge-studio">📌 Task</span>'}
              ${taskStatusBadgeHTML(task)}
              ${isCarried(task) && task.carriedDate && task.carriedDate !== task.date ? `<span class="badge badge-carry" title="Belum selesai sejak hari sebelumnya">↪ lanjutan dari ${escapeHTML(shortDate(task.carriedDate))} · hari ke-${daysBetweenISO(task.carriedDate, task.date) + 1}</span>` : ''}
            </div>
            ${
              editable
                ? `<div class="task-actions">
                     ${progressButtonHTML(task)}
                     ${tasks.length > 1 ? orderButtonsHTML() : ''}
                     <button class="btn btn-secondary btn-sm edit-daily-btn" type="button">Edit</button>
                   </div>`
                : ''
            }
          </div>
        `;

        const checkbox = card.querySelector('.task-checkbox');
        checkbox.addEventListener('change', () => {
          markDailyDone(task, checkbox.checked);
          pulseTaskId = task.id; requestAnimationFrame(pulseAfterRender);
          syncToCloudIfConfigured();
          renderDailyTasks();
        });

        if (editable) {
          card.querySelector('.progress-btn')?.addEventListener('click', () => openProgressModal(task, renderDailyTasks));
          wireOrderButtons(card, 'dailyTasks', task, renderDailyTasks);
          card.querySelector('.edit-daily-btn').addEventListener('click', () => openDailyModal(task));
        }
        grid.appendChild(card);
      });
    }

    viewport.appendChild(block);
  });

  if (totalRendered === 0 && rolesToShow.length > 1) {
    viewport.innerHTML = `
      <div class="empty-state">
        <p style="font-weight: 600; margin-bottom: 4px;">Belum ada task untuk filter ini</p>
        <p style="font-size: 0.82rem;">Klik "+ Tambah Task" atau ambil dari menu Task Mingguan.</p>
      </div>`;
  }
}

/* ---------- Daftar otomatis ala Discord: "* poin", "- poin", "1. poin" lanjut ke baris berikutnya ---------- */
const LIST_RE = /^(\s*)(?:([*\-•])|(\d{1,3})([.)]))\s(.*)$/;

function continueListOnEnter(ta) {
  if (ta.selectionStart !== ta.selectionEnd) return false;
  const pos = ta.selectionStart;
  const text = ta.value;
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
  const before = text.slice(lineStart, pos);
  const m = LIST_RE.exec(before);
  if (!m) return false;
  const [, indent, bullet, num, sep, content] = m;
  if (!content.trim()) {
    // Enter di poin kosong = keluar dari daftar (hapus penanda)
    ta.setRangeText('', lineStart, pos, 'end');
  } else {
    const next = bullet ? `${indent}${bullet} ` : `${indent}${Number(num) + 1}${sep} `;
    ta.setRangeText('\n' + next, pos, pos, 'end');
  }
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
  const ta = e.target;
  if (!ta || ta.tagName !== 'TEXTAREA' || ta.readOnly || ta.disabled) return;
  if (continueListOnEnter(ta)) e.preventDefault();
});
// Keyboard HP (Android) sering tidak mengirim keydown Enter yang jelas → tangani lewat beforeinput
document.addEventListener('beforeinput', (e) => {
  if (e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph') return;
  const ta = e.target;
  if (!ta || ta.tagName !== 'TEXTAREA' || ta.readOnly || ta.disabled) return;
  if (continueListOnEnter(ta)) e.preventDefault();
});

let pokerFocusId = null;

function renderDailyPokerStyle(viewport, rolesToShow, filterStatus) {
  viewport.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'poker-wrapper';

  const carousel = document.createElement('div');
  carousel.className = `poker-carousel ${rolesToShow.length === 1 ? 'single-card' : ''}`;

  let restoring = true; // jangan timpa pilihan kartu saat posisi dipulihkan
  if (rolesToShow.length > 1) {
    const navBar = document.createElement('div');
    navBar.className = 'poker-nav-bar';
    navBar.innerHTML = `
      <button type="button" class="btn btn-secondary btn-sm poker-prev" title="Kartu sebelumnya">◀</button>
      <span class="section-subtitle poker-indicator"></span>
      <button type="button" class="btn btn-secondary btn-sm poker-next" title="Kartu berikutnya">▶</button>`;
    wrapper.appendChild(navBar);
    const go = (dir) => {
      const cards = [...carousel.querySelectorAll('.poker-card')];
      const cur = pokerIndex(carousel, cards);
      const target = cards[Math.max(0, Math.min(cards.length - 1, cur + dir))];
      if (target) carousel.scrollTo({ left: target.offsetLeft - carousel.offsetLeft - (carousel.clientWidth - target.clientWidth) / 2, behavior: 'smooth' });
    };
    navBar.querySelector('.poker-prev').addEventListener('click', () => go(-1));
    navBar.querySelector('.poker-next').addEventListener('click', () => go(1));
    const updateIndicator = () => {
      const cards = [...carousel.querySelectorAll('.poker-card')];
      const i = pokerIndex(carousel, cards);
      const p = rolesToShow[i];
      if (p && !restoring) pokerFocusId = p.id;
      navBar.querySelector('.poker-indicator').textContent = p ? `${p.name} · ${i + 1}/${cards.length}` : '';
      navBar.querySelector('.poker-prev').disabled = i <= 0;
      navBar.querySelector('.poker-next').disabled = i >= cards.length - 1;
    };
    carousel.addEventListener('scroll', () => requestAnimationFrame(updateIndicator));
    setTimeout(updateIndicator, 0);
  }

  rolesToShow.forEach((person) => {
    const role = person.role;
    const tasks = byOrder(liveDaily().filter((t) => belongsTo(t, person) && filterStatus(t)));
    const editable = canEditItem({ assignee: person.id, role });
    const doneNum = tasks.filter((t) => t.done).length;

    const card = document.createElement('div');
    card.className = `poker-card role-${role}`;
    card.innerHTML = `
      <div class="poker-card-header">
        <div>
          <div class="poker-role-name">${personHeader(person)}</div>
          <div class="poker-count">${uiLang() === 'en' ? `${doneNum} of ${tasks.length} done` : `${doneNum} dari ${tasks.length} selesai`} ${!editable ? '• 👁️ Hanya Lihat' : ''}</div>
        </div>
        <span class="poker-suit badge badge-${role}">${roleSuit(role)}</span>
      </div>
      <div class="poker-checklist"></div>
      <div class="poker-card-footer">
        <span>${fmtUIDate(selectedDate)}</span>
        ${editable ? `<button type="button" class="btn btn-secondary btn-sm poker-add-btn">+ Task</button>` : ''}
      </div>
    `;

    const listEl = card.querySelector('.poker-checklist');
    if (tasks.length === 0) {
      listEl.innerHTML = `<div class="empty-state" style="margin:auto 0; padding:24px 12px;">Belum ada task.</div>`;
    } else {
      tasks.forEach((task) => {
        const row = document.createElement('div');
        row.className = `poker-item ${task.done ? 'is-done' : ''} st-${taskStatus(task)}`;
        row.innerHTML = `
          <label class="task-check-wrap" style="cursor: ${editable ? 'pointer' : 'default'};">
            <input type="checkbox" class="task-checkbox" ${task.done ? 'checked' : ''} ${editable ? '' : 'disabled'} />
            <div>
              <div class="poker-item-title">${escapeHTML(task.title)}</div>
              ${taskStatusBadgeHTML(task)}
              ${isCarried(task) && task.carriedDate && task.carriedDate !== task.date ? `<span class="badge badge-carry" title="Belum selesai sejak hari sebelumnya">↪ lanjutan dari ${escapeHTML(shortDate(task.carriedDate))} · hari ke-${daysBetweenISO(task.carriedDate, task.date) + 1}</span>` : ''}
              ${task.desc ? `<div class="poker-item-sub">${escapeHTML(task.desc)}</div>` : ''}
              ${wfChipHTML(task)}
            </div>
          </label>
          ${
            editable
              ? `<div class="poker-row-actions">${progressButtonHTML(task, true)}${tasks.length > 1 ? orderButtonsHTML() : ''}<button type="button" class="btn btn-ghost btn-sm poker-edit-btn" style="padding:4px 8px;" title="Edit">✏️</button></div>`
              : ''
          }
        `;

        const cb = row.querySelector('.task-checkbox');
        cb.addEventListener('change', () => {
          markDailyDone(task, cb.checked);
          pulseTaskId = task.id; requestAnimationFrame(pulseAfterRender);
          syncToCloudIfConfigured();
          renderDailyTasks();
        });

        if (editable) {
          row.querySelector('.progress-btn')?.addEventListener('click', () => openProgressModal(task, renderDailyTasks));
          wireOrderButtons(row, 'dailyTasks', task, renderDailyTasks);
          row.querySelector('.poker-edit-btn').addEventListener('click', () => openDailyModal(task));
        }
        listEl.appendChild(row);
      });
    }

    if (editable) {
      card.querySelector('.poker-add-btn').addEventListener('click', () => openDailyModal(null, person.id === '__none' ? currentUser.id : person.id));
    }

    carousel.appendChild(card);
  });

  wrapper.appendChild(carousel);
  viewport.appendChild(wrapper);

  // Setelah render ulang (urut task, sinkron, centang) tetap di kartu orang yang sedang dilihat
  const keepIdx = pokerFocusId ? rolesToShow.findIndex((p) => p.id === pokerFocusId) : -1;
  if (keepIdx > 0) {
    const target = carousel.querySelectorAll('.poker-card')[keepIdx];
    if (target) {
      const prev = carousel.style.scrollBehavior;
      carousel.style.scrollBehavior = 'auto';
      carousel.scrollLeft = target.offsetLeft - carousel.offsetLeft - (carousel.clientWidth - target.clientWidth) / 2;
      carousel.style.scrollBehavior = prev;
    }
  }
  setTimeout(() => { restoring = false; }, 120);
}

/** Kartu mana yang paling dekat ke tengah carousel */
function pokerIndex(carousel, cards) {
  const center = carousel.scrollLeft + carousel.clientWidth / 2;
  let best = 0;
  let bestDist = Infinity;
  cards.forEach((c, i) => {
    const mid = c.offsetLeft - carousel.offsetLeft + c.clientWidth / 2;
    const d = Math.abs(mid - center);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  return best;
}

/* ==========================================================================
   Target → KPI → Task (v30)
   Target dibuat Koordinator → KPI (PIC + deadline) → Task (diberikan ke siapa saja).
   Progres tidak diketik manual: dihitung dari task yang dicentang.
   ========================================================================== */

const KPI_CATEGORIES = [
  { id: 'produksi', label: 'Produksi', icon: '🛠️' },
  { id: 'marketing', label: 'Marketing', icon: '📣' },
  { id: 'finansial', label: 'Finansial', icon: '💰' },
  { id: 'sdm', label: 'SDM', icon: '👥' },
];

function catInfo(id) {
  return KPI_CATEGORIES.find((c) => c.id === id) || { id: '', label: 'Umum', icon: '📁' };
}
function targetById(id) {
  return id ? (appState.targets || []).find((t) => t.id === id) || null : null;
}
function kpiById(id) {
  return id ? (appState.kpis || []).find((k) => k.id === id) || null : null;
}
function marketById(id) {
  return id ? getMarkets().find((m) => m.id === id) || null : null;
}
function marketLabel(id) {
  const m = marketById(id);
  return m ? `${m.icon || '🛒'} ${m.name}` : '🌐 Umum';
}
function personName(id) {
  const u = userById(id);
  return u ? u.name : '—';
}

/** Task milik sebuah KPI: task di Weekly/KPI + task harian yang dihubungkan langsung (bukan salinan terjadwal) */
function kpiTasksOf(kpiId) {
  const w = (appState.weeklyTasks || []).filter((t) => t.kpiId === kpiId && !t.removed).map((t) => ({ t, coll: 'weeklyTasks' }));
  const d = (appState.dailyTasks || []).filter((t) => t.kpiId === kpiId && !t.kpiTaskId && !t.removed).map((t) => ({ t, coll: 'dailyTasks' }));
  return [...w, ...d];
}

function kpiVisible(k) {
  if (!currentUser || !k) return false;
  if (isKoordinator()) return true;
  if (k.pic === currentUser.id) return true;
  if (currentUser.role === 'admin' && k.category === 'produksi') return true;
  return kpiTasksOf(k.id).some(({ t }) => t.assignee === currentUser.id);
}
function targetVisible(tg) {
  if (!currentUser || !tg) return false;
  if (isKoordinator()) return true;
  if (currentUser.role === 'admin' && tg.category === 'produksi') return true;
  return (appState.kpis || []).some((k) => k.targetId === tg.id && kpiVisible(k));
}
function canManageKpiTasks(k) {
  return !!k && (isKoordinator() || k.pic === currentUser.id);
}

const KPI_STATUS = {
  ok: { mark: '✅', label: 'Selesai tepat waktu' },
  late: { mark: '⏳', label: 'Selesai terlambat' },
  bad: { mark: '❌', label: 'Tidak terkejar' },
  run: { mark: '🔄', label: 'Berjalan' },
  empty: { mark: '📝', label: 'Belum ada task' },
};

function kpiStats(kpi) {
  const items = kpiTasksOf(kpi.id).map((x) => x.t);
  const total = items.length;
  const done = items.filter((t) => t.done).length;
  const complete = total > 0 && done === total;
  const doneDates = items.map((t) => t.doneAt || '').filter(Boolean).sort();
  const completedAt = complete ? doneDates[doneDates.length - 1] || '' : '';
  const today = getTodayISO();
  let status;
  if (!total) status = 'empty';
  else if (complete) status = kpi.deadline && completedAt && completedAt > kpi.deadline ? 'late' : 'ok';
  else if (kpi.deadline && today > kpi.deadline) status = 'bad';
  else if (kpi.deadline && items.some((t) => !t.done && t.scheduledDate && t.scheduledDate > kpi.deadline)) status = 'bad';
  else status = 'run';
  return { total, done, complete, completedAt, status, pct: total ? Math.round((done / total) * 100) : 0 };
}

function monthEndISO(month) {
  const [y, m] = month.split('-').map(Number);
  return `${y}-${String(m).padStart(2, '0')}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
}

/** Pemasukan nyata bulan target (dari Laporan Market: entri earn bulan terakhir tiap market) */
function incomeActual(tg) {
  const mbd = appState.marketByDate || {};
  const month = tg.month || getTodayISO().slice(0, 7);
  const ids = tg.marketId ? [tg.marketId] : getMarkets().map((m) => m.id);
  return ids.reduce((sum, id) => {
    const suffix = `|${id}`;
    const keys = Object.keys(mbd).filter((k) => k.endsWith(suffix) && k.slice(0, 7) === month).sort();
    const last = keys.length ? mbd[keys[keys.length - 1]] : null;
    return sum + (last ? Number(last.earnMonth || 0) + Number(last.shopEarnMonth || 0) : 0);
  }, 0);
}

function targetStats(tg) {
  const kpis = (appState.kpis || []).filter((k) => k.targetId === tg.id && kpiVisible(k));
  const stats = kpis.map((k) => ({ k, s: kpiStats(k) }));
  const doneKpis = stats.filter((x) => x.s.complete).length;
  const kpiPct = kpis.length ? Math.round((doneKpis / kpis.length) * 100) : 0;
  const isIncome = tg.kind === 'income' && Number(tg.amount) > 0;
  const actual = isIncome ? incomeActual(tg) : 0;
  const incomePct = isIncome ? Math.min(100, Math.round((actual / Number(tg.amount)) * 100)) : 0;
  let status;
  const anyBad = stats.some((x) => x.s.status === 'bad');
  const anyLate = stats.some((x) => x.s.status === 'late');
  if (isIncome) {
    const end = monthEndISO(tg.month || getTodayISO().slice(0, 7));
    if (actual >= Number(tg.amount)) status = anyLate ? 'late' : 'ok';
    else if (getTodayISO() > end || anyBad) status = 'bad';
    else status = 'run';
  } else if (!kpis.length) status = 'empty';
  else if (anyBad) status = 'bad';
  else if (doneKpis === kpis.length) status = anyLate ? 'late' : 'ok';
  else status = 'run';
  return { kpis, stats, doneKpis, kpiPct, isIncome, actual, incomePct, status, pct: isIncome ? incomePct : kpiPct };
}

/* ---------- Penyelarasan data task ↔ KPI ---------- */
function reconcileKpiTasks() {
  if (!appState) return;
  const today = getTodayISO();
  // Salinan harian (hasil penjadwalan) → status selesai ikut ke task KPI-nya
  const superseded = carriedFromIds();
  (appState.dailyTasks || []).forEach((d) => {
    if (!d.kpiTaskId || d.removed || superseded.has(d.id)) return;
    const w = (appState.weeklyTasks || []).find((x) => x.id === d.kpiTaskId);
    if (w && !!w.done !== !!d.done && canEditItem(w)) w.done = !!d.done;
  });
  // Catat tanggal selesai (untuk menilai tepat waktu / terlambat)
  [...(appState.weeklyTasks || []), ...(appState.dailyTasks || [])].forEach((t) => {
    if (!t.kpiId || t.removed) return;
    if (t.done && !t.doneAt) t.doneAt = today;
    else if (!t.done && t.doneAt) delete t.doneAt;
  });
}

function setKpiTaskDone(t, coll, checked) {
  t.done = checked;
  if (coll === 'weeklyTasks') {
    const sup = carriedFromIds();
    const copy = (appState.dailyTasks || []).find((d) => d.kpiTaskId === t.id && !d.removed && !sup.has(d.id));
    if (copy && canEditItem(copy)) copy.done = checked;
  }
  pulseTaskId = t.id;
  syncToCloudIfConfigured();
  renderKPIs();
  renderWeeklyTasks();
  renderDailyTasks();
  renderTimeline();
}

/* ---------- Filter ---------- */
let kpiMarketFilter = 'all';
let kpiCatFilter = 'all';
let wkMarketFilter = 'all';
let wkWeekStart = null;
const kpiOpen = new Set();
const tgCollapsed = new Set(JSON.parse((() => { try { return localStorage.getItem('studio-tg-collapsed') || '[]'; } catch (e) { return '[]'; } })()));
function saveTgCollapsed() {
  try { localStorage.setItem('studio-tg-collapsed', JSON.stringify([...tgCollapsed])); } catch (e) { /* abaikan */ }
}

function marketFilterOptions() {
  return [
    { key: 'all', label: 'Semua Market' },
    ...getMarkets().map((m) => ({ key: m.id, label: `${m.icon || '🛒'} ${m.name}` })),
    { key: 'none', label: '🌐 Umum' },
  ];
}
function renderChips(containerId, options, current, onPick) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';
  options.forEach((o) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `filter-pill ${current === o.key ? 'active' : ''}`;
    b.textContent = o.label;
    b.addEventListener('click', () => onPick(o.key));
    el.appendChild(b);
  });
}
function matchMarket(item, f) {
  return f === 'all' || (f === 'none' ? !item.marketId : item.marketId === f);
}

function fmtDeadline(iso) {
  return iso ? shortDate(iso) : 'Tanpa deadline';
}

/* ---------- Tampilan KPI ---------- */
function kpiRowEl(kpi) {
  const s = kpiStats(kpi);
  const meta = KPI_STATUS[s.status];
  const cat = catInfo(kpi.category);
  const tasks = kpiTasksOf(kpi.id);
  const row = document.createElement('div');
  row.className = `kpi-row kst-${s.status}`;
  row.dataset.kpiId = kpi.id;
  const manage = canManageKpiTasks(kpi);
  row.innerHTML = `
    <div class="kpi-row-head">
      <span class="kpi-mark" title="${escapeHTML(meta.label)}">${meta.mark}</span>
      <div class="kpi-row-main">
        <div class="kpi-row-title">${escapeHTML(kpi.title)}</div>
        <div class="kpi-row-meta">
          <span class="chip-cat">${cat.icon} ${cat.label}</span>
          <span class="chip-market">${escapeHTML(marketLabel(kpi.marketId))}</span>
          <span>👤 PIC: <strong>${escapeHTML(personName(kpi.pic))}</strong></span>
          <span>⏰ ${escapeHTML(fmtDeadline(kpi.deadline))}</span>
          <span class="kst-label kl-${s.status}">${escapeHTML(meta.label)}</span>
        </div>
      </div>
      <div class="kpi-row-count">${s.done}/${s.total}<small>task</small></div>
    </div>
    <div class="progress-track"><div class="progress-fill" style="width:${s.pct}%"></div></div>
    <div class="kpi-row-actions">
      <button type="button" class="btn btn-ghost btn-sm kpi-toggle">${kpiOpen.has(kpi.id) ? '▾' : '▸'} Task (${s.total})</button>
      ${manage ? '<button type="button" class="btn btn-primary btn-sm kpi-add-task">+ Task</button>' : ''}
      ${isKoordinator() ? '<button type="button" class="btn btn-secondary btn-sm kpi-edit">Edit</button>' : ''}
    </div>
    <div class="kpi-tasks ${kpiOpen.has(kpi.id) ? '' : 'hidden'}"></div>
  `;
  const list = row.querySelector('.kpi-tasks');
  if (!tasks.length) list.innerHTML = '<div class="kt-empty">Belum ada task. Klik "+ Task" untuk membuat.</div>';
  tasks
    .slice()
    .sort((a, b) => Number(!!a.t.done) - Number(!!b.t.done) || (a.t.scheduledDate || '9').localeCompare(b.t.scheduledDate || '9'))
    .forEach(({ t, coll }) => {
      const editable = canEditItem(t);
      const item = document.createElement('div');
      item.className = `kt-item ${t.done ? 'is-done' : ''}`;
      item.innerHTML = `
        <label class="kt-check"><input type="checkbox" class="task-checkbox" ${t.done ? 'checked' : ''} ${editable ? '' : 'disabled'} />
          <span class="kt-title">${escapeHTML(t.title)}</span></label>
        <span class="kt-who">${escapeHTML(personName(t.assignee))}</span>
        ${t.scheduledDate ? `<span class="kt-date">📅 ${escapeHTML(shortDate(t.scheduledDate))}</span>` : coll === 'dailyTasks' ? `<span class="kt-date">📅 ${escapeHTML(shortDate(t.date))}</span>` : '<span class="kt-date kt-nodate">Tanpa tanggal</span>'}
        ${(manage || editable) ? '<button type="button" class="btn btn-ghost btn-sm kt-edit">Edit</button>' : ''}`;
      item.querySelector('.task-checkbox').addEventListener('change', (e) => setKpiTaskDone(t, coll, e.target.checked));
      item.querySelector('.kt-edit')?.addEventListener('click', () => (coll === 'weeklyTasks' ? openWeeklyModal(t) : openDailyModal(t)));
      list.appendChild(item);
    });
  row.querySelector('.kpi-toggle').addEventListener('click', () => {
    if (kpiOpen.has(kpi.id)) kpiOpen.delete(kpi.id);
    else kpiOpen.add(kpi.id);
    renderKPIs();
  });
  row.querySelector('.kpi-add-task')?.addEventListener('click', () => {
    kpiOpen.add(kpi.id);
    openWeeklyModal(null, null, kpi.id);
  });
  row.querySelector('.kpi-edit')?.addEventListener('click', () => openKPIModal(kpi));
  return row;
}

function targetCardEl(tg) {
  const ts = targetStats(tg);
  const meta = KPI_STATUS[ts.status];
  const cat = catInfo(tg.category);
  const card = document.createElement('section');
  card.className = `tk-target kst-${ts.status}`;
  card.innerHTML = `
    <div class="tk-target-head">
      <button type="button" class="tg-toggle" aria-expanded="${!tgCollapsed.has(tg.id)}" title="Ciutkan / buka">${tgCollapsed.has(tg.id) ? '▸' : '▾'}</button>
      <span class="kpi-mark">${meta.mark}</span>
      <div class="kpi-row-main">
        <div class="tk-target-title">🎯 ${escapeHTML(tg.title)}</div>
        <div class="kpi-row-meta">
          <span class="chip-cat">${cat.icon} ${cat.label}</span>
          <span class="chip-market">${escapeHTML(marketLabel(tg.marketId))}</span>
          ${tg.month ? `<span>🗓️ ${escapeHTML(tg.month)}</span>` : ''}
          <span class="kst-label kl-${ts.status}">${escapeHTML(meta.label)}</span>
        </div>
        ${tg.desc ? `<div class="tk-desc">${escapeHTML(tg.desc)}</div>` : ''}
      </div>
      ${isKoordinator() ? '<div class="kpi-row-actions"><button type="button" class="btn btn-ghost btn-sm tg-add-kpi">+ KPI</button><button type="button" class="btn btn-secondary btn-sm tg-edit">Edit</button></div>' : ''}
    </div>
    <div class="tk-progress">
      ${ts.isIncome
        ? `<div class="tk-money"><strong>${formatMoney(ts.actual)}</strong> / ${formatMoney(tg.amount)} <small>pemasukan (${ts.incomePct}%)</small></div>
           <div class="progress-track"><div class="progress-fill" style="width:${ts.incomePct}%"></div></div>`
        : ''}
      <div class="tk-kpisum">KPI selesai: <strong>${ts.doneKpis}/${ts.kpis.length}</strong> ${ts.isIncome ? '' : `<small>(${ts.kpiPct}%)</small>`}</div>
      ${ts.isIncome ? '' : `<div class="progress-track"><div class="progress-fill" style="width:${ts.kpiPct}%"></div></div>`}
    </div>
    <div class="tk-kpis"></div>
  `;
  const box = card.querySelector('.tk-kpis');
  const list = ts.kpis.filter((k) => matchesKpiFilters(k));
  if (!list.length) box.innerHTML = `<div class="kt-empty">${ts.kpis.length ? 'Tidak ada KPI untuk filter ini.' : 'Belum ada KPI di target ini.'}</div>`;
  list.forEach((k) => box.appendChild(kpiRowEl(k)));
  box.classList.toggle('hidden', tgCollapsed.has(tg.id));
  card.classList.toggle('is-collapsed', tgCollapsed.has(tg.id));
  const toggle = () => {
    if (tgCollapsed.has(tg.id)) tgCollapsed.delete(tg.id);
    else tgCollapsed.add(tg.id);
    saveTgCollapsed();
    renderKPIs();
  };
  card.querySelector('.tg-toggle').addEventListener('click', toggle);
  card.querySelector('.tk-target-title').addEventListener('click', toggle);
  card.querySelector('.tg-edit')?.addEventListener('click', () => openTargetModal(tg));
  card.querySelector('.tg-add-kpi')?.addEventListener('click', () => openKPIModal(null, tg.id));
  return card;
}

function matchesKpiFilters(item) {
  return matchMarket(item, kpiMarketFilter) && (kpiCatFilter === 'all' || item.category === kpiCatFilter);
}

function renderKPIs() {
  const container = document.getElementById('kpi-cards-container');
  if (!container || !currentUser) return;
  const koor = isKoordinator();
  document.getElementById('add-target-btn').classList.toggle('hidden', !koor);
  document.getElementById('add-kpi-btn').classList.toggle('hidden', !koor);
  document.getElementById('add-market-quick-btn').classList.toggle('hidden', !koor);
  const visibleTargets = (appState.targets || []).filter((tg) => targetVisible(tg));
  const allCollapsed = visibleTargets.length > 0 && visibleTargets.every((tg) => tgCollapsed.has(tg.id));
  const colBtn = document.getElementById('tg-collapse-all');
  colBtn.classList.toggle('hidden', !visibleTargets.length);
  colBtn.textContent = allCollapsed ? '▸ Buka semua' : '▾ Ciutkan semua';
  renderChips('kpi-market-filters', marketFilterOptions(), kpiMarketFilter, (k) => { kpiMarketFilter = k; renderKPIs(); });
  renderChips('kpi-cat-filters', [{ key: 'all', label: 'Semua Kategori' }, ...KPI_CATEGORIES.map((c) => ({ key: c.id, label: `${c.icon} ${c.label}` }))], kpiCatFilter, (k) => { kpiCatFilter = k; renderKPIs(); });

  container.innerHTML = '';
  const targets = (appState.targets || []).filter((tg) => targetVisible(tg) && matchesKpiFilters(tg));
  // Target tampil bila cocok filter sendiri atau punya KPI yang cocok
  const allTargets = (appState.targets || []).filter((tg) => targetVisible(tg));
  const shown = allTargets.filter((tg) => targets.includes(tg) || (appState.kpis || []).some((k) => k.targetId === tg.id && kpiVisible(k) && matchesKpiFilters(k)));
  shown.forEach((tg) => container.appendChild(targetCardEl(tg)));

  const loose = (appState.kpis || []).filter((k) => !targetById(k.targetId) && kpiVisible(k) && matchesKpiFilters(k));
  if (loose.length) {
    const box = document.createElement('section');
    box.className = 'tk-target tk-loose';
    box.innerHTML = '<div class="tk-target-head"><div class="kpi-row-main"><div class="tk-target-title">📎 KPI belum terhubung ke Target</div></div></div><div class="tk-kpis"></div>';
    loose.forEach((k) => box.querySelector('.tk-kpis').appendChild(kpiRowEl(k)));
    container.appendChild(box);
  }
  if (!shown.length && !loose.length) {
    container.innerHTML = `<div class="empty-state">${koor ? 'Belum ada Target. Mulai dengan "+ Target", lalu tambahkan KPI di dalamnya.' : 'Belum ada KPI yang bisa kamu lihat.'}</div>`;
  }
}

/* ---------- Weekly: rangkuman KPI per minggu ---------- */
function weekStartOf(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const shift = (dt.getDay() + 6) % 7; // Senin = 0
  return addDaysISO(iso, -shift);
}

function renderWeeklyTasks() {
  const viewport = document.getElementById('weekly-tasks-viewport');
  if (!viewport || !currentUser) return;
  const today = getTodayISO();
  if (!wkWeekStart) wkWeekStart = weekStartOf(today);
  const from = wkWeekStart;
  const to = addDaysISO(from, 6);
  const lbl = document.getElementById('wk-label');
  lbl.textContent = `${shortDate(from)} – ${shortDate(to)}${from === weekStartOf(today) ? ' · Minggu ini' : ''}`;
  renderChips('wk-market-filters', marketFilterOptions(), wkMarketFilter, (k) => { wkMarketFilter = k; renderWeeklyTasks(); });

  const inWeek = (iso) => !!iso && iso >= from && iso <= to;
  const rows = [];
  (appState.kpis || []).forEach((k) => {
    if (!kpiVisible(k) || !matchMarket(k, wkMarketFilter)) return;
    const tasks = kpiTasksOf(k.id).map((x) => x.t);
    const weekTasks = tasks.filter((t) => inWeek(t.scheduledDate) || inWeek(t.date) || inWeek(t.doneAt));
    const dueThisWeek = inWeek(k.deadline);
    const overdueOpen = k.deadline && k.deadline < from && !kpiStats(k).complete;
    if (!weekTasks.length && !dueThisWeek && !overdueOpen) return;
    rows.push({ k, s: kpiStats(k), weekTasks, dueThisWeek, overdueOpen });
  });

  // Ringkasan angka
  const allWeekTasks = rows.flatMap((r) => r.weekTasks);
  const stat = (n, l) => `<div class="wk-stat"><strong>${n}</strong><span>${l}</span></div>`;
  document.getElementById('weekly-stats').innerHTML = [
    stat(rows.filter((r) => r.dueThisWeek).length, 'KPI deadline minggu ini'),
    stat(`${allWeekTasks.filter((t) => t.done).length}/${allWeekTasks.length}`, 'Task selesai'),
    stat(rows.filter((r) => r.s.status === 'bad').length, 'KPI ❌ bermasalah'),
    stat(rows.filter((r) => r.s.status === 'late').length, 'KPI ⏳ terlambat'),
  ].join('');

  viewport.innerHTML = '';
  if (!rows.length) {
    viewport.innerHTML = '<div class="empty-state">Belum ada KPI atau task terjadwal di minggu ini.</div>';
  }
  rows
    .sort((a, b) => (a.k.deadline || '9').localeCompare(b.k.deadline || '9'))
    .forEach(({ k, s, weekTasks, dueThisWeek, overdueOpen }) => {
      const meta = KPI_STATUS[s.status];
      const tg = targetById(k.targetId);
      const el = document.createElement('div');
      el.className = `kpi-row kst-${s.status}`;
      el.innerHTML = `
        <div class="kpi-row-head">
          <span class="kpi-mark">${meta.mark}</span>
          <div class="kpi-row-main">
            <div class="kpi-row-title">${escapeHTML(k.title)}</div>
            <div class="kpi-row-meta">
              ${tg ? `<span>🎯 ${escapeHTML(tg.title)}</span>` : ''}
              <span class="chip-cat">${catInfo(k.category).icon} ${catInfo(k.category).label}</span>
              <span class="chip-market">${escapeHTML(marketLabel(k.marketId))}</span>
              <span>👤 ${escapeHTML(personName(k.pic))}</span>
              <span>⏰ ${escapeHTML(fmtDeadline(k.deadline))}${dueThisWeek ? ' · <strong>minggu ini</strong>' : overdueOpen ? ' · <strong>sudah lewat</strong>' : ''}</span>
            </div>
          </div>
          <div class="kpi-row-count">${s.done}/${s.total}<small>task</small></div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${s.pct}%"></div></div>
        <div class="kpi-tasks"></div>`;
      const list = el.querySelector('.kpi-tasks');
      if (!weekTasks.length) list.innerHTML = '<div class="kt-empty">Tidak ada task terjadwal di minggu ini.</div>';
      weekTasks.forEach((t) => {
        const it = document.createElement('div');
        it.className = `kt-item ${t.done ? 'is-done' : ''}`;
        it.innerHTML = `<span class="kt-mark">${t.done ? '✅' : '⬜'}</span><span class="kt-title">${escapeHTML(t.title)}</span><span class="kt-who">${escapeHTML(personName(t.assignee))}</span><span class="kt-date">📅 ${escapeHTML(shortDate(t.scheduledDate || t.date || t.doneAt))}</span>`;
        list.appendChild(it);
      });
      viewport.appendChild(el);
    });

  // Task lama tanpa KPI (dibiarkan, bisa dihubungkan lewat Edit)
  const orphan = (appState.weeklyTasks || []).filter((t) => !t.removed && !kpiById(t.kpiId) && canViewItem(t));
  if (orphan.length) {
    const box = document.createElement('section');
    box.className = 'tk-target tk-loose';
    box.innerHTML = '<div class="tk-target-head"><div class="kpi-row-main"><div class="tk-target-title">📎 Task belum terhubung ke KPI</div><div class="tk-desc">Klik Edit lalu pilih KPI untuk menghubungkannya.</div></div></div><div class="kpi-tasks"></div>';
    orphan.forEach((t) => {
      const editable = canEditItem(t);
      const it = document.createElement('div');
      it.className = `kt-item ${t.done ? 'is-done' : ''}`;
      it.innerHTML = `<label class="kt-check"><input type="checkbox" class="task-checkbox" ${t.done ? 'checked' : ''} ${editable ? '' : 'disabled'} /><span class="kt-title">${escapeHTML(t.title)}</span></label><span class="kt-who">${escapeHTML(personName(t.assignee))}</span>${t.scheduledDate ? `<span class="kt-date">📅 ${escapeHTML(shortDate(t.scheduledDate))}</span>` : ''}${editable ? '<button type="button" class="btn btn-ghost btn-sm kt-edit">Edit</button>' : ''}`;
      it.querySelector('.task-checkbox').addEventListener('change', (e) => setKpiTaskDone(t, 'weeklyTasks', e.target.checked));
      it.querySelector('.kt-edit')?.addEventListener('click', () => openWeeklyModal(t));
      box.querySelector('.kpi-tasks').appendChild(it);
    });
    viewport.appendChild(box);
  }
}


/* ==========================================================================
   Market (VGen & Etsy) & Daily Notes/Challenge
   ========================================================================== */

function emptyMarketData(type, mk) {
  const obj = {};
  (MARKET_TYPES[type] || MARKET_TYPES.toko).fields.forEach(([key]) => { obj[key] = 0; });
  if (mk && mk.shop) SHOP_FIELDS.forEach(([key]) => { obj[key] = 0; });
  flowMonthFields(type).forEach(([mkey]) => { obj[mkey] = 0; });
  return obj;
}

function canEditMarket(mk) {
  if (!currentUser) return false;
  if (isKoordinator()) return true;
  return currentUser.role === 'admin' && mk.ownerId === currentUser.id;
}

function marketOwnerName(mk) {
  const u = (appState.users || []).find((x) => x.id === mk.ownerId);
  return u ? u.name : 'Koordinator';
}

/* Market milik sendiri paling atas, market tim lain sesudahnya */
function getOrderedMarkets() {
  const mine = [];
  const others = [];
  getMarkets().forEach((mk) => (mk.ownerId && currentUser && mk.ownerId === currentUser.id ? mine : others).push(mk));
  return { mine, others };
}

function getMarketForDate(dateISO) {
  const mbd = appState.marketByDate || {};
  const result = {};
  getMarkets().forEach((mk) => {
    const exact = mbd[`${dateISO}|${mk.id}`];
    let values = exact;
    if (values) {
      // Data lama tanpa total bulan: hitung dari tanggal-tanggal sebelumnya + input hari ini
      values = { ...values };
      flowMonthFields(mk.type).forEach(([mkey, , fkey]) => {
        if (values[mkey] === undefined) values[mkey] = earnMonthBase(mk.id, dateISO, mkey) + Number(values[fkey] || 0);
      });
    }
    if (!values) {
      // Ambil angka terakhir market ini supaya total tidak diketik ulang
      const suffix = `|${mk.id}`;
      const earlier = Object.keys(mbd)
        .filter((k) => k.endsWith(suffix) && k.slice(0, -suffix.length) < dateISO)
        .sort();
      const lastKey = earlier.length ? earlier[earlier.length - 1] : null;
      const last = lastKey ? mbd[lastKey] : null;
      values = last ? { ...last, earnToday: 0, shopSold: 0, shopEarnToday: 0 } : {};
      if (last) FLOW_KEYS.forEach((k) => { values[k] = 0; });
      if (last) flowMonthFields(mk.type).forEach(([mkey, , fkey]) => {
        if (values[mkey] === undefined) values[mkey] = lastKey.slice(0, 7) === dateISO.slice(0, 7) ? Number(last[fkey] || 0) : 0;
      });
      // Ganti bulan → Earn Bulan Ini mulai dari 0 lagi
      if (last && lastKey.slice(0, 7) !== dateISO.slice(0, 7)) { values.earnMonth = 0; values.shopEarnMonth = 0; values.shopSoldMonth = 0; flowMonthFields(mk.type).forEach(([mkey]) => { values[mkey] = 0; }); }
    }
    result[mk.id] = { ...emptyMarketData(mk.type, mk), ...values };
  });
  return result;
}

function notesKey(dateISO) {
  return `${dateISO}|${currentUser ? currentUser.id : '_'}`;
}

function getNotesForDate(dateISO) {
  return appState.notesByDate[notesKey(dateISO)] || { catatan: '', challenge: '' };
}

function getStudioTotal(data) {
  return getMarkets().reduce((sum, mk) => sum + Number((data[mk.id] || {}).earnMonth || 0) + Number((data[mk.id] || {}).shopEarnMonth || 0), 0);
}

/** Earn bulan ini sebelum tanggal ini (entri terakhir di bulan yang sama), untuk hitung otomatis */
function earnMonthBase(marketId, dateISO, field = 'earnMonth') {
  const mbd = appState.marketByDate || {};
  const suffix = `|${marketId}`;
  const month = dateISO.slice(0, 7);
  const earlier = Object.keys(mbd)
    .filter((k) => k.endsWith(suffix) && k.slice(0, 7) === month && k.slice(0, -suffix.length) < dateISO)
    .sort();
  if (!earlier.length) return 0;
  const prev = mbd[earlier[earlier.length - 1]];
  // Data lama (sebelum ada total bulan): angka lama adalah total berjalan
  if (prev[field] === undefined && field.endsWith('Month') && field !== 'earnMonth') return Number(prev[field.slice(0, -5)] || 0);
  return Number(prev[field] || 0);
}

function formatMoney(n) {
  return `$${Math.round(Number(n || 0) * 100) / 100}`;
}

function updateStudioTotalDisplay() {
  let total = 0;
  document.querySelectorAll('#market-cards-container input[data-field="earnMonth"], #market-cards-container input[data-field="shopEarnMonth"]').forEach((inp) => {
    total += Number(inp.value || 0);
  });
  document.getElementById('studio-total-display').textContent = formatMoney(total);
}

function marketCardHTML(mk, values, editable) {
  const type = MARKET_TYPES[mk.type] || MARKET_TYPES.toko;
  return `
      <div class="market-card-head">
        <div class="market-head-row">
          <h3>${escapeHTML(mk.icon || '🛒')} ${escapeHTML(mk.name)}</h3>
          <span class="market-owner-chip">${editable ? '✏️' : '👀'} ${escapeHTML(marketOwnerName(mk))}</span>
        </div>
        ${mk.url ? `<a href="${escapeHTML(mk.url)}" target="_blank" rel="noopener" class="market-link-text">${escapeHTML(mk.url)}</a>` : ''}
      </div>
      <div class="market-fields-grid">
        ${type.fields.map(([key, label]) => `
          <div class="form-group">
            <label class="form-label">${label}</label>
            <input type="number" min="0" ${key.startsWith('earn') ? 'step="0.01"' : ''} class="input"
              data-market="${mk.id}" data-field="${key}" value="${values[key] ?? 0}" ${editable ? '' : 'disabled'} />
          </div>`).join('')}
      </div>
      <div class="market-shop-title">📆 Total bulan ini (otomatis dari input hari ini)</div>
      <div class="market-fields-grid">
        ${flowMonthFields(mk.type).map(([key, label]) => `
          <div class="form-group">
            <label class="form-label">${label}</label>
            <input type="number" min="0" class="input" data-market="${mk.id}" data-field="${key}" value="${values[key] ?? 0}" ${editable ? '' : 'disabled'} />
          </div>`).join('')}
      </div>
      ${mk.shop ? `<div class="market-shop-title">🛍️ Shop · asset digital siap pakai</div>
      <div class="market-fields-grid">
        ${SHOP_FIELDS.map(([key, label]) => `
          <div class="form-group">
            <label class="form-label">${label}</label>
            <input type="number" min="0" ${/earn/i.test(key) ? 'step="0.01"' : ''} class="input"
              data-market="${mk.id}" data-field="${key}" value="${values[key] ?? 0}" ${editable ? '' : 'disabled'} />
          </div>`).join('')}
      </div>` : ''}`;
}

function renderMarketAndNotes() {
  document.getElementById('market-date-subtitle').textContent =
    (uiLang() === 'en' ? `Date: ${fmtUIDate(selectedDate)} (goes into the Discord report automatically)` : `Tanggal: ${formatDateIndo(selectedDate)} (otomatis masuk ke Laporan Discord)`);

  const data = getMarketForDate(selectedDate);
  const container = document.getElementById('market-cards-container');
  container.innerHTML = '';
  const { mine, others } = getOrderedMarkets();
  const koor = isKoordinator();
  const addCard = (mk) => {
    const editable = canEditMarket(mk);
    const card = document.createElement('div');
    card.className = `market-card ${editable ? '' : 'market-card-readonly'}`;
    card.style.setProperty('--market-color', mk.color || '#8b85ff');
    card.style.setProperty('--market-text', pickTextColor(mk.color));
    card.innerHTML = marketCardHTML(mk, data[mk.id], editable);
    container.appendChild(card);
  };
  const addHeading = (text) => {
    const h = document.createElement('div');
    h.className = 'market-section-title';
    h.textContent = text;
    container.appendChild(h);
  };

  if (getMarkets().length === 0) {
    container.innerHTML = `<div class="empty-state">Belum ada market.${koor ? ' Tambahkan di ⚙️ Pengaturan.' : ' Koordinator bisa menambahkannya.'}</div>`;
  } else if (koor) {
    if (mine.length) {
      addHeading('✏️ Market tanggung jawabmu');
      mine.forEach(addCard);
      if (others.length) addHeading('🗂️ Market tim (bisa kamu ubah sebagai Koordinator)');
    }
    others.forEach(addCard);
  } else {
    if (mine.length) {
      addHeading('✏️ Market tanggung jawabmu');
      mine.forEach(addCard);
    } else {
      addHeading('Belum ada market yang ditugaskan padamu. Hubungi Koordinator.');
    }
    if (others.length) {
      addHeading('👀 Market tim lain (hanya dilihat)');
      others.forEach(addCard);
    }
  }
  const anyEditable = getMarkets().some(canEditMarket);
  ['save-market-btn', 'save-market-btn-bottom'].forEach((id) =>
    document.getElementById(id).classList.toggle('hidden', !anyEditable)
  );
  container.querySelectorAll('input[data-field="earnMonth"]').forEach((inp) => {
    inp.addEventListener('input', updateStudioTotalDisplay);
  });
  // Earn Today → Earn Bulan Ini terisi otomatis (earn bulan ini s/d kemarin + earn hari ini); berlaku juga untuk Shop
  [['delivered', 'completed', 'Delivered hari ini', '', 'life'], ['earnToday', 'earnMonth', 'Earn Today', '$'], ['shopEarnToday', 'shopEarnMonth', 'Earn Today Shop', '$'], ['shopSold', 'shopSoldMonth', 'Terjual Hari Ini', '']].concat(FLOW_KEYS.map((k) => [k, k + 'Month', k, null])).forEach(([todayF, monthF, lbl, pre, life]) => {
    container.querySelectorAll(`input[data-field="${todayF}"]`).forEach((inp) => {
      const monthInp = container.querySelector(`input[data-market="${inp.dataset.market}"][data-field="${monthF}"]`);
      if (!monthInp || inp.disabled) return;
      const base = life ? 0 : earnMonthBase(inp.dataset.market, selectedDate, monthF);
      // Total sejak awal: nilai yang tampil sekarang + perubahan Delivered (tidak menimpa total yang sudah diketik)
      const startTotal = Number(monthInp.value || 0);
      const startToday = Number(inp.value || 0);
      inp.addEventListener('input', () => {
        monthInp.value = String(Math.round((life ? startTotal + Number(inp.value || 0) - startToday : base + Number(inp.value || 0)) * 100) / 100);
        monthInp.classList.add('auto-filled');
        updateStudioTotalDisplay();
      });
      if (pre === null || life) return;
      const hint = document.createElement('div');
      hint.className = 'auto-hint';
      hint.textContent = `Otomatis: ${pre}${base} (s/d kemarin) + ${lbl}`;
      monthInp.after(hint);
    });
  });
  updateStudioTotalDisplay();

  const notes = getNotesForDate(selectedDate);
  document.getElementById('daily-notes-input').value = notes.catatan || '';
  document.getElementById('daily-challenge-input').value = notes.challenge || '';
}

function saveMarket() {
  if (!canAccessMarket()) return;
  let saved = 0;
  getMarkets().forEach((mk) => {
    if (!canEditMarket(mk)) return;
    const values = emptyMarketData(mk.type, mk);
    document.querySelectorAll(`#market-cards-container input[data-market="${mk.id}"]`).forEach((inp) => {
      values[inp.dataset.field] = Number(inp.value || 0);
    });
    appState.marketByDate[`${selectedDate}|${mk.id}`] = values;
    saved++;
  });
  if (!saved) return;
  syncToCloudIfConfigured();
  renderDailyTasks();
  showToast('Data Market tersimpan! 💾');
}

function saveNotes() {
  appState.notesByDate[notesKey(selectedDate)] = {
    catatan: document.getElementById('daily-notes-input').value,
    challenge: document.getElementById('daily-challenge-input').value,
  };
  syncToCloudIfConfigured();
}

/* ---------- 📦 Penyimpanan File bersama (Drive 1, Drive 2, …) ---------- */
let storageDraft = [];
const fmtGB = (b) => (b >= 1073741824 ? (b / 1073741824).toFixed(1) + ' GB' : Math.round(b / 1048576) + ' MB');
function renderStorageList() {
  const box = document.getElementById('storage-list');
  if (!box) return;
  const legacy = getMarkets().filter((m) => m.storageUrl);
  box.innerHTML = storageDraft.map((st, i) => {
    const q = storageQuota[st.id];
    const bar = q && !q.err && q.limit > 0 ? `<div class="stg-bar ${q.used / q.limit > 0.9 ? 'full' : ''}"><i style="width:${Math.min(100, (q.used / q.limit) * 100).toFixed(1)}%"></i></div><small>${fmtGB(q.used)} / ${fmtGB(q.limit)} terpakai${q.email ? ' · ' + escapeHTML(q.email) : ''}</small>` : q && q.err ? `<small class="stg-err">❌ ${escapeHTML(q.err)}</small>` : q ? `<small>Tanpa batas${q.email ? ' · ' + escapeHTML(q.email) : ''}</small>` : '<small>Klik Tes untuk melihat sisa ruang</small>';
    return `<div class="stg-row" data-i="${i}"><div class="stg-head"><b>Drive ${i + 1}</b>${i === 0 ? '<span class="stg-tag">dipakai dulu</span>' : ''}<span class="stg-sp"></span>
      <button type="button" class="btn btn-ghost btn-sm" data-up="${i}" ${i === 0 ? 'disabled' : ''} title="Naikkan urutan">↑</button><button type="button" class="btn btn-ghost btn-sm" data-del="${i}" title="Hapus dari daftar (file di Drive tidak terhapus)">Hapus</button></div>
      <div class="stg-grid"><input class="input" data-k="name" placeholder="Nama (mis. Drive Studio 1)" value="${escapeHTML(st.name || '')}" />
      <input class="input" data-k="storageUrl" type="url" placeholder="https://script.google.com/macros/s/…/exec" value="${escapeHTML(st.storageUrl || '')}" />
      <div style="display:flex;gap:6px"><input class="input" data-k="storageToken" placeholder="SECRET di Storage.gs" value="${escapeHTML(st.storageToken || '')}" style="flex:1" /><button type="button" class="btn btn-ghost btn-sm" data-test="${i}">Tes</button></div></div>
      <div class="stg-q">${bar}</div></div>`;
  }).join('') || `<div class="empty-state">Belum ada Drive bersama. File masih memakai penyimpanan per market (lama).${legacy.length ? '' : ''}</div>`;
  const imp = document.getElementById('storage-import-btn');
  if (imp) imp.classList.toggle('hidden', !!storageDraft.length || !legacy.length);
  box.querySelectorAll('input[data-k]').forEach((el) => el.addEventListener('input', () => { storageDraft[+el.closest('.stg-row').dataset.i][el.dataset.k] = el.value.trim(); }));
  box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { storageDraft.splice(+b.dataset.del, 1); renderStorageList(); }));
  box.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.up; [storageDraft[i - 1], storageDraft[i]] = [storageDraft[i], storageDraft[i - 1]]; renderStorageList(); }));
  box.querySelectorAll('[data-test]').forEach((b) => b.addEventListener('click', async () => {
    const st = storageDraft[+b.dataset.test]; b.textContent = '…';
    try { await storageCall(st, { action: 'ping' }); } catch (e) { storageQuota[st.id] = { err: e.message, at: Date.now() }; renderStorageList(); return; }
    const q = await storageQuotaOf(st, true);
    if (q.err && /tidak dikenal/i.test(q.err)) storageQuota[st.id] = { err: 'Tersambung, tapi Storage.gs masih versi lama — perbarui ke v6.', at: Date.now() };
    renderStorageList();
  }));
}
function saveStorageConfig() {
  const clean = storageDraft.filter((s) => s.storageUrl).map((s, i) => ({ ...s, kind: 'storage', order: i, name: s.name || `Drive ${i + 1}` }));
  appState.markets = getMarkets().concat(clean);
  storageDraft = JSON.parse(JSON.stringify(clean));
  syncToCloudIfConfigured(); renderStorageList();
  showToast(clean.length ? `📦 ${clean.length} Drive penyimpanan disimpan — semua market memakai daftar ini` : 'Penyimpanan bersama dikosongkan (kembali per market)');
}

/* ---------- Pengaturan Market (nama, link, jenis, warna) ---------- */
let marketConfigDraft = [];

function renderMarketConfigList() {
  const list = document.getElementById('market-config-list');
  list.innerHTML = '';
  if (marketConfigDraft.length === 0) {
    list.innerHTML = '<div class="empty-state">Belum ada market. Klik "+ Tambah Market".</div>';
  }
  marketConfigDraft.forEach((mk, idx) => {
    const row = document.createElement('div');
    row.className = 'market-config-item';
    row.style.setProperty('--market-color', mk.color);
    row.innerHTML = `
      <div class="market-config-top">
        <span class="market-color-dot"></span>
        <strong>${escapeHTML(mk.name || 'Market baru')}</strong>
        <button type="button" class="btn btn-ghost btn-sm del-market-btn">Hapus</button>
      </div>
      <div class="market-config-fields">
        <div class="form-group" style="grid-column: span 1;"><label class="form-label">Ikon</label><input class="input cfg-icon" maxlength="4" value="${escapeHTML(mk.icon || '')}" placeholder="🛒" /></div>
        <div class="form-group" style="grid-column: span 3;"><label class="form-label">Nama Market</label><input class="input cfg-name" value="${escapeHTML(mk.name)}" placeholder="Contoh: Ko-fi" /></div>
        <div class="form-group" style="grid-column: 1 / -1;"><label class="form-label">Link Market</label><input class="input cfg-url" type="url" value="${escapeHTML(mk.url)}" placeholder="https://..." /></div>
        <div class="form-group" style="grid-column: 1 / -1;"><label class="form-label">📦 URL Penyimpanan khusus market ini (cara lama — hanya dipakai bila 📦 Penyimpanan File bersama kosong)</label><input class="input cfg-storage" type="url" value="${escapeHTML(mk.storageUrl || '')}" placeholder="https://script.google.com/macros/s/…/exec" /></div>
        <div class="form-group" style="grid-column: 1 / -1;"><label class="form-label">Kata sandi penyimpanan</label>
          <div style="display:flex; gap:6px;"><input class="input cfg-token" type="text" autocomplete="off" value="${escapeHTML(mk.storageToken || '')}" placeholder="SECRET di Storage.gs" style="flex:1" /><button type="button" class="btn btn-ghost btn-sm cfg-storage-test">Tes</button></div>
          <div class="cfg-storage-msg section-subtitle"></div></div>
        <div class="form-group" style="grid-column: 1 / -1;"><label class="form-label">Jenis Isian</label>
          <select class="select input cfg-type">
            ${Object.entries(MARKET_TYPES).map(([k, t]) => `<option value="${k}" ${mk.type === k ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="grid-column: 1 / -1;"><label class="cfg-check"><input type="checkbox" class="cfg-shop" ${mk.shop ? 'checked' : ''} /> 🛍️ Aktifkan Shop (penjualan asset digital siap pakai, non-custom)</label></div>
        <div class="form-group" style="grid-column: 1 / -1;"><label class="form-label">Penanggung jawab</label>
          <select class="select input cfg-owner">
            <option value="">Belum ditugaskan (dikelola Koordinator)</option>
            ${sortPeople((appState.users || []).filter((u) => u.role === 'admin' || u.role === 'koordinator')).map((u) => `<option value="${escapeHTML(u.id)}" ${mk.ownerId === u.id ? 'selected' : ''}>${escapeHTML(u.name)}${u.id === currentUser.id ? ME_LABEL() : ''} · ${roleShortLabel(u.role)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="grid-column: 1 / -1; margin-bottom:0;"><label class="form-label">Warna Card</label>
          <div class="color-swatches">
            ${MARKET_COLOR_PRESETS.map((c) => `<button type="button" class="swatch ${c.toLowerCase() === (mk.color || '').toLowerCase() ? 'active' : ''}" data-color="${c}" style="background:${c}" title="${c}"></button>`).join('')}
            <label class="swatch swatch-custom" title="Warna lain"><input type="color" class="cfg-color" value="${mk.color || '#8b85ff'}" />🎨</label>
          </div>
        </div>
      </div>`;
    const sync = () => {
      mk.icon = row.querySelector('.cfg-icon').value.trim();
      mk.name = row.querySelector('.cfg-name').value;
      mk.url = row.querySelector('.cfg-url').value.trim();
      mk.type = row.querySelector('.cfg-type').value;
      mk.ownerId = row.querySelector('.cfg-owner').value;
      mk.shop = row.querySelector('.cfg-shop').checked;
      mk.storageUrl = row.querySelector('.cfg-storage').value.trim();
      mk.storageToken = row.querySelector('.cfg-token').value.trim();
    };
    row.querySelector('.cfg-storage-test').addEventListener('click', async () => {
      sync();
      const msg = row.querySelector('.cfg-storage-msg');
      msg.textContent = 'Menguji…';
      try {
        const j = await storageCall(mk, { action: 'ping' });
        msg.textContent = '✅ Tersambung. Folder: ' + (j.folder || 'siap');
      } catch (err) { msg.textContent = '❌ ' + err.message; }
    });
    row.querySelectorAll('input:not(.cfg-color), select').forEach((el) => el.addEventListener('input', () => {
      sync();
      row.querySelector('.market-config-top strong').textContent = mk.name || 'Market baru';
    }));
    const setColor = (c) => {
      sync();
      mk.color = c;
      row.style.setProperty('--market-color', c);
      row.querySelectorAll('.swatch').forEach((sw) => sw.classList.toggle('active', sw.dataset.color === c));
      row.querySelector('.cfg-color').value = c;
    };
    row.querySelectorAll('.swatch[data-color]').forEach((sw) => sw.addEventListener('click', () => setColor(sw.dataset.color)));
    row.querySelector('.cfg-color').addEventListener('input', (e) => setColor(e.target.value));
    row.querySelector('.del-market-btn').addEventListener('click', () => {
      sync();
      if (!confirmInline(row, `Hapus market "${mk.name}"? Data harian lama tetap tersimpan.`)) return;
      marketConfigDraft.splice(idx, 1);
      renderMarketConfigList();
    });
    list.appendChild(row);
  });
}

// Konfirmasi tanpa dialog browser: klik "Hapus" dua kali
function confirmInline(row, msg) {
  if (row.dataset.confirm === '1') return true;
  row.dataset.confirm = '1';
  const btn = row.querySelector('.del-market-btn');
  btn.textContent = 'Yakin? Klik lagi';
  btn.classList.add('btn-danger-soft');
  showToast(msg);
  setTimeout(() => {
    if (row.isConnected) {
      row.dataset.confirm = '';
      btn.textContent = 'Hapus';
      btn.classList.remove('btn-danger-soft');
    }
  }, 3500);
  return false;
}

function saveMarketConfig() {
  const cleaned = marketConfigDraft
    .map((mk) => ({ ...mk, name: (mk.name || '').trim() }))
    .filter((mk) => mk.name);
  appState.markets = cleaned.concat((appState.markets || []).filter((m) => m.kind === 'storage'));
  marketConfigDraft = JSON.parse(JSON.stringify(cleaned));
  syncToCloudIfConfigured();
  renderMarketConfigList();
  renderMarketAndNotes();
  renderDailyTasks();
  showToast('Pengaturan Market disimpan! 🎨');
}

function renderRoutinesAndSettings() {
  const container = document.getElementById('routine-cards-container');
  const routines = appState.routineTemplates.filter((r) => canViewItem(r));

  container.innerHTML = '';
  if (routines.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">Belum ada template task rutin.</div>`;
  } else {
    routines.forEach((rt) => {
      const card = document.createElement('div');
      const rtOwner = userById(rt.assignee);
      card.className = `task-card role-${itemRole(rt)}`;
      card.innerHTML = `
        <div>
          <div class="task-title">${escapeHTML(rt.title)}</div>
          ${rt.desc ? `<div class="task-desc">${escapeHTML(rt.desc)}</div>` : ''}
        </div>
        <div class="task-card-meta">
          <div class="task-meta-left">
            <span class="badge badge-${itemRole(rt)}">${rtOwner ? escapeHTML(rtOwner.name) : 'Belum ditugaskan'}</span>
            <span class="badge badge-routine">${rt.active ? 'Aktif' : 'Nonaktif'}</span>
          </div>
          ${
            isKoordinator()
              ? `<div class="task-actions">
                   <button class="btn btn-secondary btn-sm edit-rt-btn" type="button">Edit</button>
                   <button class="btn btn-secondary btn-sm toggle-rt-btn" type="button">${rt.active ? 'Jeda' : 'Aktifkan'}</button>
                   <button class="btn btn-ghost btn-sm delete-rt-btn" type="button">Hapus</button>
                 </div>`
              : ''
          }
        </div>
      `;

      if (isKoordinator()) {
        card.querySelector('.edit-rt-btn').addEventListener('click', () => openRoutineModal(rt));
        card.querySelector('.toggle-rt-btn').addEventListener('click', () => {
          rt.active = !rt.active;
          syncToCloudIfConfigured();
          renderRoutinesAndSettings();
        });
        card.querySelector('.delete-rt-btn').addEventListener('click', () => {
          appState.routineTemplates = appState.routineTemplates.filter((r) => r.id !== rt.id);
          syncToCloudIfConfigured();
          renderRoutinesAndSettings();
        });
      }

      container.appendChild(card);
    });
  }

  // Koneksi Google Sheets: khusus Koordinator (dan tidak di Mode Tamu)
  document.getElementById('sheets-panel').classList.toggle('hidden', !isKoordinator() || guestMode);
  document.getElementById('sheets-url-input').value = getSheetsUrl() || '(belum tersambung — Mode Lokal)';
  document.getElementById('invite-link-input').value = getSheetsUrl() ? inviteLink() : '';
  setSyncStatus(describeLastSync());

  // Penyimpanan file bersama
  document.getElementById('storage-settings-panel')?.classList.toggle('hidden', !isKoordinator());
  if (isKoordinator()) { storageDraft = JSON.parse(JSON.stringify(getStorages())); renderStorageList(); }

  // Pengaturan Market
  document.getElementById('market-settings-panel').classList.toggle('hidden', !isKoordinator());
  if (isKoordinator()) {
    marketConfigDraft = JSON.parse(JSON.stringify(getMarkets()));
    renderMarketConfigList();
  }

  renderPasswordLog();
  renderReminderSettings();
  renderChannelSettings();

  if (isKoordinator()) {
    const usersList = document.getElementById('users-password-list');
    usersList.innerHTML = '';
    if (!getSheetsUrl() || !appState.users.some((u) => u.id === currentUser.id)) {
      usersList.innerHTML = `<div class="empty-state" style="grid-column:1/-1">⚠ Perangkat ini sedang <b>Mode Lokal</b> (belum tersambung ke database tim), jadi anggota tim tidak tampil di sini. Buka link undangan tim di perangkat ini, atau tempel alamat database di kolom <b>Database tim ini</b> di atas, lalu login lagi.</div>`;
    }
    appState.users.forEach((u) => {
      const card = document.createElement('div');
      card.className = `task-card role-${u.role}`;
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div class="task-title">${escapeHTML(u.name)}</div>
            <div class="task-desc">ID: <code>${escapeHTML(u.masuk || u.id)}</code></div>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            ${u.id === currentUser.id
              ? `<span class="badge badge-${u.role}">${roleShortLabel(u.role)}${ME_LABEL()}</span>`
              : `<select class="select input role-select" title="Ubah role">
                   ${ROLE_ORDER.map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${roleShortLabel(r)}</option>`).join('')}
                 </select>
                 <button type="button" class="btn btn-ghost btn-sm del-member-btn" title="Hapus anggota">🗑</button>`}
          </div>
        </div>
        <div style="display:flex; gap:6px; margin-top:6px;">
          <input type="password" class="input new-pass-input" placeholder="Password baru..." />
          <button type="button" class="btn btn-primary btn-sm save-pass-btn">Ubah</button>
        </div>
      `;
      card.querySelector('.save-pass-btn').addEventListener('click', async () => {
        const val = card.querySelector('.new-pass-input').value.trim();
        if (val.length < 4) {
          showToast('Password minimal 4 karakter');
          return;
        }
        u.passwordHash = await hashPassword(val);
        addPasswordLog(u.id);
        if (u.id === currentUser.id) {
          // Server masih kenal password lama: pakai yang baru setelah sinkron berhasil
          const sess = getSession();
          if (getSheetsUrl() && sess) {
            sess.pendingHash = u.passwordHash;
            localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
          } else {
            setSession(currentUser, u.passwordHash);
          }
        }
        card.querySelector('.new-pass-input').value = '';
        await syncToCloudIfConfigured();
        showToast(`Password ${u.name} berhasil diperbarui`);
      });
      const roleSel = card.querySelector('.role-select');
      if (roleSel) {
        roleSel.addEventListener('change', () => {
          const newRole = roleSel.value;
          u.role = newRole;
          // Label role di task/KPI/rutin miliknya ikut diperbarui
          ['kpis', 'weeklyTasks', 'dailyTasks', 'routineTemplates'].forEach((c) =>
            (appState[c] || []).forEach((it) => { if (it.assignee === u.id) it.role = newRole; })
          );
          let released = 0;
          if (newRole === 'ilustrator') {
            (appState.markets || []).forEach((m) => { if (m.ownerId === u.id) { m.ownerId = ''; released++; } });
          }
          syncToCloudIfConfigured();
          renderAll();
          showToast(`${u.name} sekarang ${roleShortLabel(newRole)}${released ? ` · ${released} market dilepas` : ''}`);
        });
      }
      const delBtn = card.querySelector('.del-member-btn');
      if (delBtn) {
        delBtn.addEventListener('click', () => {
          if (delBtn.dataset.confirm !== '1') {
            delBtn.dataset.confirm = '1';
            delBtn.textContent = 'Yakin hapus?';
            delBtn.classList.add('btn-danger-soft');
            setTimeout(() => {
              if (delBtn.isConnected) {
                delBtn.dataset.confirm = '';
                delBtn.textContent = '🗑';
                delBtn.classList.remove('btn-danger-soft');
              }
            }, 3500);
            return;
          }
          appState.users = appState.users.filter((x) => x.id !== u.id);
          (appState.markets || []).forEach((m) => { if (m.ownerId === u.id) m.ownerId = ''; });
          syncToCloudIfConfigured();
          renderRoutinesAndSettings();
          showToast(`${u.name} dihapus dari tim. Task-nya tetap ada.`);
        });
      }
      usersList.appendChild(card);
    });
  }
}

/* ---------- Jam & pengingat ---------- */
const REMINDER_KEY = 'studio_task_hub_reminders_v1';
const REMINDERS = [
  { at: '12:00', title: '⏰ 12.00 — Waktunya istirahat!', body: 'Jangan lupa kirim update siang ☀️', greeting: 'siang' },
  { at: '16:45', title: '⏰ 16.45 — Waktunya pulang!', body: 'Centang task yang selesai, isi ⏳ progres yang belum, lalu kirim update sore 🌇', greeting: 'sore' },
];
let activeReminder = null;

function remindersEnabled() {
  return localStorage.getItem(REMINDER_KEY) !== 'off';
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function tickClock() {
  const now = new Date();
  const el = document.getElementById('live-clock');
  if (el) el.textContent = `${pad2(now.getHours())}.${pad2(now.getMinutes())}.${pad2(now.getSeconds())}`;
  if (now.getSeconds() === 0) {
    const dl = document.getElementById('today-date-label');
    if (dl) dl.textContent = fmtUIDate(getTodayISO());
  }
}

function checkReminders() {
  if (currentUser && (promoteScheduledTasks() + (getSheetsUrl() ? 0 : carryOverUnfinished()))) renderAll(); // ganti hari → task terjadwal pindah
  if (!currentUser || !remindersEnabled()) return;
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = getTodayISO();
  REMINDERS.forEach((r) => {
    const [h, m] = r.at.split(':').map(Number);
    const start = h * 60 + m;
    const key = `studio_task_hub_reminded_${today}_${r.at}`;
    if (mins >= start && mins < start + 60 && !localStorage.getItem(key)) {
      localStorage.setItem(key, '1');
      showReminder(r);
    }
  });
}

function showReminder(r) {
  activeReminder = r;
  document.getElementById('reminder-title').textContent = r.title;
  document.getElementById('reminder-body').textContent = r.body;
  document.getElementById('reminder-banner').classList.remove('hidden');
  if (navigator.vibrate) navigator.vibrate([150, 80, 150]);
  if ('Notification' in window && Notification.permission === 'granted') {
    const opts = { body: r.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: `reminder-${r.at}` };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then((reg) => reg.showNotification(r.title, opts)).catch(() => {
        try { new Notification(r.title, opts); } catch (e) {}
      });
    } else {
      try { new Notification(r.title, opts); } catch (e) {}
    }
  }
}

function hideReminder() {
  document.getElementById('reminder-banner').classList.add('hidden');
}

function renderReminderSettings() {
  const cb = document.getElementById('reminder-enabled');
  if (cb) cb.checked = remindersEnabled();
  const st = document.getElementById('notif-status');
  if (!st) return;
  if (!('Notification' in window)) st.textContent = 'Browser ini belum mendukung notifikasi; pengingat tetap muncul di dalam aplikasi.';
  else if (Notification.permission === 'granted') st.textContent = '🔔 Notifikasi diizinkan di perangkat ini.';
  else if (Notification.permission === 'denied') st.textContent = 'Notifikasi diblokir browser. Pengingat tetap muncul di dalam aplikasi.';
  else st.textContent = 'Notifikasi belum diizinkan; pengingat tetap muncul di dalam aplikasi.';
}

/* ---------- Anggota tim ---------- */
async function addMember() {
  const msg = document.getElementById('new-member-msg');
  const say = (t, ok = false) => { msg.textContent = t; msg.className = `form-hint ${ok ? 'hint-ok' : 'hint-error'}`; };
  const name = document.getElementById('new-member-name').value.trim();
  const id = document.getElementById('new-member-id').value.trim().toLowerCase();
  const role = document.getElementById('new-member-role').value;
  const pass = document.getElementById('new-member-pass').value.trim();
  if (!name) return say('Isi nama anggota.');
  if (!/^[a-z0-9._-]{3,20}$/.test(id)) return say('User ID 3–20 karakter: huruf kecil, angka, titik, - atau _ (tanpa spasi).');
  if (appState.users.some((u) => u.id === id || u.masuk === id)) return say('User ID itu sudah dipakai.');
  if (pass.length < 6) return say('Password awal minimal 6 karakter.');
  appState.users.push({ id, name, role, passwordHash: await hashPassword(pass) });
  addPasswordLog(id);
  ['new-member-name', 'new-member-id', 'new-member-pass'].forEach((x) => (document.getElementById(x).value = ''));
  syncToCloudIfConfigured();
  renderRoutinesAndSettings();
  say(`✅ ${name} ditambahkan sebagai ${roleShortLabel(role)}. Kirim ID & password awalnya lewat pesan pribadi.`, true);
}

/* ---------- Mode Tamu ---------- */

async function enterGuestMode(role) {
  guestMode = true;
  clearTimeout(syncTimer);
  appState = ensureStateShape(await createDefaultState());
  const demo = appState.users.find((u) => u.role === role) || appState.users[0];
  currentUser = { id: demo.id, name: demo.name, role: demo.role };
  document.getElementById('guest-banner').classList.remove('hidden');
  generateRoutinesForDate(getTodayISO(), true);
  enterApp();
  showToast(`Mode Tamu: melihat sebagai ${roleShortLabel(role)}`);
}

/* ---------- Database tim (tim lain bisa pakai spreadsheet sendiri) ---------- */
function defaultSheetsUrl() {
  return (window.STUDIO_CONFIG && window.STUDIO_CONFIG.sheetsUrl) || '';
}

function inviteLink() {
  const base = location.origin + location.pathname;
  return getSheetsUrl() === defaultSheetsUrl() ? base : `${base}?db=${encodeURIComponent(getSheetsUrl())}`;
}

function updateTeamLabel() {
  const url = getSheetsUrl();
  const el = document.getElementById('team-label');
  if (!el) return;
  if (!url) el.textContent = 'Database: lokal (offline)';
  else if (url === defaultSheetsUrl()) el.textContent = 'Database: tim bawaan';
  else el.textContent = `Database: ${defaultSheetsUrl() ? 'tim lain' : 'tim'} (…${url.replace(/\/exec$/, '').slice(-6)})`;
  const db = document.getElementById('team-default-btn');
  if (db) db.textContent = defaultSheetsUrl() ? 'Kembali ke Tim Bawaan' : 'Putuskan (Mode Lokal)';
}

async function switchTeam(url) {
  const def = defaultSheetsUrl();
  if (!url || url === def) localStorage.removeItem(SHEETS_URL_KEY);
  else localStorage.setItem(SHEETS_URL_KEY, url);
  // Bersihkan data tim sebelumnya dari perangkat ini
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LAST_SYNC_KEY);
  saveSnapshot(null);
  localStorage.setItem(LAST_DB_KEY, getSheetsUrl());
  appState = ensureStateShape(await createEmptyState());
  saveLocalState();
  updateTeamLabel();
  document.getElementById('login-mode-label').textContent = getSheetsUrl() ? '☁️ Tersambung Google Sheets' : 'Mode: Lokal';
}

/** Data awal tanpa contoh (untuk tim baru) */
async function createEmptyState() {
  const base = await createDefaultState();
  return {
    ...base,
    users: [],
    targets: [], kpis: [],
    weeklyTasks: [],
    dailyTasks: [],
    routineTemplates: [],
    markets: [],
    marketByDate: {},
    notesByDate: {},
    passwordLog: {},
  };
}

function showSetupForm(show) {
  document.getElementById('setup-form').classList.toggle('hidden', !show);
  document.getElementById('login-form').classList.toggle('hidden', show);
  document.querySelector('.login-extra').classList.toggle('hidden', show);
}

async function createFirstKoordinator(e) {
  e.preventDefault();
  const msg = document.getElementById('setup-msg');
  const say = (t) => { msg.textContent = t; msg.className = 'form-hint hint-error'; };
  const name = document.getElementById('setup-name').value.trim();
  const id = document.getElementById('setup-id').value.trim().toLowerCase();
  const pass = document.getElementById('setup-pass').value.trim();
  const pass2 = document.getElementById('setup-pass2').value.trim();
  if (!name) return say('Isi nama.');
  if (!/^[a-z0-9._-]{3,20}$/.test(id)) return say('User ID 3–20 karakter: huruf kecil, angka, titik, - atau _.');
  if (pass.length < 6) return say('Password minimal 6 karakter.');
  if (pass !== pass2) return say('Ulangi password belum sama.');
  const hash = await hashPassword(pass);
  appState = ensureStateShape(await createEmptyState());
  appState.users = [{ id, name, role: 'koordinator', passwordHash: hash }];
  saveSnapshot(null);
  saveLocalState();
  currentUser = { id, name, role: 'koordinator' };
  setSession(currentUser, hash);
  const ok = await runSync({ quiet: true });
  if (!ok) {
    currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    return say('Gagal menyimpan ke database. Cek koneksi / URL database lalu coba lagi.');
  }
  showSetupForm(false);
  enterApp();
  showToast('Tim baru siap! Tambahkan anggota di ⚙️ Pengaturan.');
}

/* ---------- Ganti password sendiri & riwayatnya ---------- */
function addPasswordLog(targetId) {
  const at = new Date().toISOString();
  appState.passwordLog[`${Date.now()}_${targetId}`] = { userId: targetId, by: currentUser.id, at };
}

function markPendingPassword(hash) {
  const sess = getSession();
  if (getSheetsUrl() && sess) {
    sess.pendingHash = hash; // dipakai setelah server menerima password baru
    localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
  } else {
    setSession(currentUser, hash);
  }
}

async function changeMyPassword() {
  const cur = document.getElementById('my-pass-current').value.trim();
  const next = document.getElementById('my-pass-new').value.trim();
  const confirmPw = document.getElementById('my-pass-confirm').value.trim();
  const msg = document.getElementById('my-pass-msg');
  const say = (text, ok = false) => {
    msg.textContent = text;
    msg.className = `form-hint ${ok ? 'hint-ok' : 'hint-error'}`;
  };

  const me = appState.users.find((u) => u.id === currentUser.id);
  const sess = getSession();
  const curHash = await hashPassword(cur);
  const knownHash = (sess && sess.hash) || (me && me.passwordHash);
  if (!me || curHash !== knownHash) return say('Password lama tidak cocok. Tekan 👁 untuk cek ejaannya.');
  if (next.length < 4) return say('Password baru minimal 4 karakter.');
  if (next !== confirmPw) return say('Ulangi password baru belum sama persis.');
  if (next === cur) return say('Password baru sama dengan yang lama.');

  me.passwordHash = await hashPassword(next);
  addPasswordLog(me.id);
  markPendingPassword(me.passwordHash);
  saveLocalState();
  ['my-pass-current', 'my-pass-new', 'my-pass-confirm'].forEach((id) => (document.getElementById(id).value = ''));

  if (getSheetsUrl()) {
    say('Menyimpan ke Google Sheets...', true);
    clearTimeout(syncTimer);
    const ok = await runSync();
    if (ok) say('✅ Password berhasil diganti. Pakai password baru saat login berikutnya.', true);
    else say('Tersimpan di perangkat ini. Akan dikirim otomatis saat online, jadi jangan login di perangkat lain dulu.', true);
  } else {
    say('✅ Password berhasil diganti di perangkat ini.', true);
  }
}

function renderPasswordLog() {
  const box = document.getElementById('password-log-list');
  if (!box) return;
  const nameOf = (id) => (appState.users.find((u) => u.id === id) || { name: id }).name;
  const items = Object.values(appState.passwordLog || {})
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, 20);
  if (!items.length) {
    box.innerHTML = '<div class="empty-state">Belum ada perubahan password.</div>';
    return;
  }
  box.innerHTML = items
    .map((e) => {
      const d = new Date(e.at);
      const when = d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const what = e.by === e.userId
        ? `<strong>${escapeHTML(nameOf(e.userId))}</strong> mengganti password sendiri`
        : `<strong>${escapeHTML(nameOf(e.by))}</strong> mengganti password <strong>${escapeHTML(nameOf(e.userId))}</strong>`;
      return `<div class="pw-log-item"><span>${what}</span><span class="pw-log-time">${when}</span></div>`;
    })
    .join('');
}

/* Ikon mata 👁 di setiap kolom password (otomatis, termasuk yang dibuat belakangan) */
function enhancePasswordInputs(root = document) {
  root.querySelectorAll('input[type="password"]:not([data-pw-ready])').forEach((input) => {
    input.dataset.pwReady = '1';
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('spellcheck', 'false');
    const wrap = document.createElement('div');
    wrap.className = 'pw-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pw-eye';
    btn.title = 'Lihat password';
    btn.setAttribute('aria-label', 'Lihat password');
    btn.textContent = '👁';
    btn.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? '🙈' : '👁';
      btn.title = show ? 'Sembunyikan password' : 'Lihat password';
      input.focus();
    });
    wrap.appendChild(btn);
  });
}

/** satu bagian yang error tidak boleh membuat bagian lain (mis. Pengaturan) ikut hilang */
let renderErrShown = 0;
function renderAll() {
  const steps = [
    ['Header', updateHeaderUI], ['Notifikasi', checkMentions],
    ['Timeline', () => { if (activeTab === 'timeline') renderTimeline(); }],
    ['Task Harian', renderDailyTasks], ['Weekly', renderWeeklyTasks], ['Target & KPI', renderKPIs],
    ['Workflow', renderWorkflow], ['Kanvas', cvRefreshIfOpen], ['Laporan Market', renderMarketAndNotes],
    ['Pengaturan', renderRoutinesAndSettings],
  ];
  const failed = [];
  steps.forEach(([name, fn]) => {
    try { fn(); } catch (e) { console.error('[render] ' + name, e); failed.push(`${name}: ${e && e.message ? e.message : e}`); }
  });
  if (failed.length && Date.now() - renderErrShown > 30000) {
    renderErrShown = Date.now();
    showToast('⚠ Ada bagian yang gagal tampil — ' + failed.join(' | ') + ' (kirim screenshot ini ke Claude)', 12000);
  }
}

/* ==========================================================================
   v32 — Workflow Studio (papan seperti Trello)
   Tahap (kolom) bisa ditambah sendiri; kartu punya market (opsional), PIC, pengerja
   (tim + daftar freelance). Geser kartu / kolom lewat handle ⋮⋮.
   ========================================================================== */

const WF_DEFAULT_STAGES = ['Antrian', 'Sketsa', 'Lineart & Warna', 'Revisi', 'Selesai'];
const WF_SERVICES = [
  { id: 'pngtuber', label: 'PNGTuber', icon: '🐸' },
  { id: 'vtuber', label: 'VTuber', icon: '🎭' },
  { id: 'ilustrasi', label: 'Ilustrasi', icon: '🎨' },
  { id: 'emote', label: 'Emote', icon: '😀' },
  { id: 'lainnya', label: 'Lainnya', icon: '✨' },
];
function wfServiceLabel(c) {
  const sv = WF_SERVICES.find((x) => x.id === c.service);
  if (!sv) return '';
  return `${sv.icon} ${sv.id === 'lainnya' && c.serviceOther ? c.serviceOther : sv.label}`;
}
let wfService = 'all';
let wfMarket = 'all';
let wfMine = false;

function canManageBoard() {
  return currentUser && (currentUser.role === 'koordinator' || currentUser.role === 'admin');
}

function wfEnsureStages() {
  if (appState.wfStages.length || currentUser.role !== 'koordinator') return;
  WF_DEFAULT_STAGES.forEach((title, i) => {
    appState.wfStages.push({ id: `stg_default_${i + 1}`, title, order: i + 1 });
  });
  syncToCloudIfConfigured();
}

function wfStagesSorted() {
  return appState.wfStages.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
}

function wfCardsOf(stageId) {
  return appState.wfCards
    .filter((c) => c.stageId === stageId)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

function wfPersonName(id) {
  const u = userById(id);
  if (u) return u.name;
  const f = (appState.freelancers || []).find((x) => x.id === id);
  return f ? f.name : '';
}

function wfInvolves(card, id) {
  return card.pic === id || (card.workers || []).includes(id);
}

function wfCanEdit(card) {
  return canManageBoard() || wfInvolves(card, currentUser.id);
}

function wfVisibleCards(stageId) {
  return wfCardsOf(stageId).filter((c) => {
    if (wfMarket !== 'all' && (c.marketId || '') !== (wfMarket === 'none' ? '' : wfMarket)) return false;
    if (wfService !== 'all' && (c.service || '') !== wfService) return false;
    if (wfMine && !wfInvolves(c, currentUser.id)) return false;
    return true;
  });
}

function wfInitials(name) {
  return (name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function wfCardEl(c) {
  const mk = c.marketId ? getMarkets().find((m) => m.id === c.marketId) : null;
  const workers = (c.workers || []).map(wfPersonName).filter(Boolean);
  const fileN = wfFilesOf(c).length;
  const overdue = c.due && c.due < getTodayISO() && !wfIsDoneStage(c.stageId);
  const briefN = appState.wfBriefItems.filter((i) => i.cardId === c.id && i.type !== 'arrow' && i.type !== 'presence').length;
  const el = document.createElement('div');
  el.className = 'wf-card';
  el.dataset.cardId = c.id;
  el.innerHTML = `
    <div class="wf-card-top">
      ${wfCanEdit(c) ? orderButtonsHTML() : ''}
      <button type="button" class="wf-card-title">${escapeHTML(c.title)}</button>
    </div>
    ${c.service ? `<span class="wf-service">${escapeHTML(wfServiceLabel(c))}</span>` : ''}
    ${mk ? `<span class="wf-market" style="--mk:${escapeHTML(mk.color || '#999')}">${mk.icon || '🛒'} ${escapeHTML(mk.name)}</span>` : ''}
    ${c.desc ? `<div class="wf-desc">${escapeHTML(c.desc)}</div>` : ''}
    <div class="wf-meta">
      <button type="button" class="wf-brief-btn" title="Buka brief (kanvas)">🎨 Brief${briefN ? ` (${briefN})` : ''}</button>
      ${fileN ? `<span class="wf-file-count" title="${fileN} file di dalam kartu">📎 ${fileN}</span>` : ''}
      ${wfCommentsOf(c.id).length ? `<span class="wf-cmt-count" title="Komentar">💬 ${wfCommentsOf(c.id).length}</span>` : ''}
      ${c.due ? `<span class="wf-due ${overdue ? 'is-late' : ''}">⏰ ${escapeHTML(c.due)}</span>` : ''}
      ${c.pic ? `<span class="wf-pic" title="PIC: ${escapeHTML(wfPersonName(c.pic))}">PIC ${escapeHTML(wfPersonName(c.pic))}</span>` : ''}
      ${workers.length ? `<span class="wf-workers" title="Pengerja">🛠 ${workers.map(escapeHTML).join(', ')}</span>` : ''}
    </div>`;
  el.querySelector('.wf-card-title').addEventListener('click', () => openCardModal(c));
  el.querySelector('.wf-brief-btn').addEventListener('click', () => openBrief(c));
  return el;
}

function wfCommentsOf(cardId) {
  return (appState.wfComments || []).filter((m) => m.cardId === cardId).sort((a, b) => (a.at || 0) - (b.at || 0));
}

function wfIsDoneStage(stageId) {
  const sorted = wfStagesSorted();
  return sorted.length > 1 && sorted[sorted.length - 1].id === stageId;
}

function renderWorkflow() {
  const board = document.getElementById('wf-board');
  if (!board || !currentUser) return;
  if (dragActive) { dragPendingRender = renderWorkflow; return; }
  wfEnsureStages();
  document.querySelectorAll('.manage-only').forEach((b) => b.classList.toggle('hidden', !canManageBoard()));

  renderChips('wf-market-filters', [{ key: 'all', label: 'Semua' }, ...getMarkets().map((m) => ({ key: m.id, label: `${m.icon || '🛒'} ${m.name}` })), { key: 'none', label: '🌐 Umum' }], wfMarket, (k) => { wfMarket = k; renderWorkflow(); });
  renderChips('wf-service-filters', [{ key: 'all', label: 'Semua layanan' }, ...WF_SERVICES.map((v) => ({ key: v.id, label: `${v.icon} ${v.label}` }))], wfService, (k) => { wfService = k; renderWorkflow(); });
  document.getElementById('wf-mine').checked = wfMine;

  board.innerHTML = '';
  const stages = wfStagesSorted();
  if (!stages.length) {
    board.innerHTML = '<div class="empty-state">Belum ada tahap. Koordinator / Admin bisa menambahkan lewat tombol "+ Tahap".</div>';
    return;
  }
  stages.forEach((st) => {
    const col = document.createElement('div');
    col.className = 'wf-col';
    col.dataset.stageId = st.id;
    const cards = wfVisibleCards(st.id);
    col.innerHTML = `
      <div class="wf-col-head">
        ${canManageBoard() ? orderButtonsHTML().replace('drag-handle', 'drag-handle wf-stage-handle') : ''}
        <button type="button" class="wf-col-title" ${canManageBoard() ? '' : 'disabled'}>${escapeHTML(st.title)}</button>
        <span class="wf-count">${cards.length}</span>
      </div>
      <div class="wf-cards"></div>
      <button type="button" class="wf-add-in">+ Tambah kartu</button>`;
    const list = col.querySelector('.wf-cards');
    cards.forEach((c) => list.appendChild(wfCardEl(c)));
    col.querySelector('.wf-col-title').addEventListener('click', () => openStageModal(st));
    col.querySelector('.wf-add-in').addEventListener('click', () => openCardModal(null, st.id));
    board.appendChild(col);
    wfWireCardDrags(col);
  });
  board.querySelectorAll('.wf-stage-handle').forEach((h) => wfWireStageDrag(h));
}

/* ---------- Geser kartu: antar kolom & urutan ---------- */
function wfWireCardDrags(col) {
  col.querySelectorAll('.wf-card').forEach((el) => {
    const handle = el.querySelector('.drag-handle');
    if (!handle) return;
    handle.addEventListener('pointerdown', (e) => wfStartDrag(e, el, 'card'));
  });
}

function wfWireStageDrag(handle) {
  const el = handle.closest('.wf-col');
  handle.addEventListener('pointerdown', (e) => wfStartDrag(e, el, 'stage'));
}

function wfStartDrag(e, el, kind) {
  if (e.button !== undefined && e.button !== 0) return;
  e.preventDefault();
  const board = document.getElementById('wf-board');
  const rect = el.getBoundingClientRect();
  const grabX = e.clientX - rect.left, grabY = e.clientY - rect.top;
  const ghost = el.cloneNode(true);
  ghost.classList.add('wf-ghost');
  ghost.style.width = rect.width + 'px';
  ghost.style.left = rect.left + 'px';
  ghost.style.top = rect.top + 'px';
  document.body.appendChild(ghost);
  const placeholder = document.createElement('div');
  placeholder.className = kind === 'card' ? 'wf-placeholder' : 'wf-placeholder wf-placeholder-col';
  placeholder.style.height = rect.height + 'px';
  placeholder.style.width = kind === 'stage' ? rect.width + 'px' : '';
  el.after(placeholder);
  el.classList.add('wf-hidden');
  dragActive = true;
  document.body.classList.add('wf-dragging');
  let lastX = e.clientX, lastY = e.clientY, raf = null;
  const pid = e.pointerId;

  const position = () => {
    ghost.style.left = lastX - grabX + 'px';
    ghost.style.top = lastY - grabY + 'px';
    if (kind === 'card') {
      const cols = [...board.querySelectorAll('.wf-col')];
      let target = cols.find((c) => { const r = c.getBoundingClientRect(); return lastX >= r.left && lastX <= r.right; });
      if (!target) target = lastX < cols[0].getBoundingClientRect().left ? cols[0] : cols[cols.length - 1];
      const list = target.querySelector('.wf-cards');
      const others = [...list.querySelectorAll('.wf-card:not(.wf-hidden)')];
      const before = others.find((o) => { const r = o.getBoundingClientRect(); return lastY < r.top + r.height / 2; });
      if (before) { if (placeholder.nextSibling !== before) list.insertBefore(placeholder, before); }
      else if (list.lastElementChild !== placeholder) list.appendChild(placeholder);
    } else {
      const others = [...board.querySelectorAll('.wf-col:not(.wf-hidden)')];
      const before = others.find((o) => { const r = o.getBoundingClientRect(); return lastX < r.left + r.width / 2; });
      if (before) { if (placeholder.nextSibling !== before) board.insertBefore(placeholder, before); }
      else if (board.lastElementChild !== placeholder) board.appendChild(placeholder);
    }
    // gulir otomatis di tepi
    if (lastY < 70) window.scrollBy(0, -12); else if (lastY > window.innerHeight - 70) window.scrollBy(0, 12);
    const br = board.getBoundingClientRect();
    if (lastX < br.left + 50) board.scrollLeft -= 14; else if (lastX > Math.min(br.right, window.innerWidth) - 50) board.scrollLeft += 14;
  };
  const frame = () => { position(); raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);

  const onMove = (ev) => { if (ev.pointerId !== pid) return; ev.preventDefault(); lastX = ev.clientX; lastY = ev.clientY; };
  const finish = (ev) => {
    if (ev && ev.pointerId !== undefined && ev.pointerId !== pid) return;
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', finish);
    document.removeEventListener('pointercancel', finish);
    cancelAnimationFrame(raf);
    wfCommitDrop(kind, el, placeholder);
    ghost.remove();
    document.body.classList.remove('wf-dragging');
    dragActive = false;
    renderWorkflow();
  };
  document.addEventListener('pointermove', onMove, { passive: false });
  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);
}

/** Hanya kartu/kolom yang dipindah yang berubah: urutan pecahan di antara tetangganya */
function wfMidOrder(prev, next) {
  if (prev == null && next == null) return 1;
  if (prev == null) return next - 1;
  if (next == null) return prev + 1;
  return (prev + next) / 2;
}

function wfCommitDrop(kind, el, placeholder) {
  if (kind === 'card') {
    const card = appState.wfCards.find((c) => c.id === el.dataset.cardId);
    const col = placeholder.closest('.wf-col');
    if (!card || !col) return;
    const stageId = col.dataset.stageId;
    const prevCard = (() => { let n = placeholder.previousElementSibling; while (n && (n.classList.contains('wf-hidden') || !n.dataset.cardId)) n = n.previousElementSibling; return n ? appState.wfCards.find((c) => c.id === n.dataset.cardId) : null; })();
    const nextCard = (() => { let n = placeholder.nextElementSibling; while (n && (n.classList.contains('wf-hidden') || !n.dataset.cardId)) n = n.nextElementSibling; return n ? appState.wfCards.find((c) => c.id === n.dataset.cardId) : null; })();
    const order = wfMidOrder(prevCard ? prevCard.order : null, nextCard ? nextCard.order : null);
    if (card.stageId === stageId && card.order === order) return;
    card.stageId = stageId;
    card.order = order;
    if (wfIsDoneStage(stageId)) card.doneAt = Date.now(); else delete card.doneAt;
  } else {
    const st = appState.wfStages.find((s) => s.id === el.dataset.stageId);
    if (!st) return;
    const nb = (dir) => { let n = placeholder[dir]; while (n && (n.classList.contains('wf-hidden') || !n.dataset.stageId)) n = n[dir]; return n ? appState.wfStages.find((s) => s.id === n.dataset.stageId) : null; };
    const p = nb('previousElementSibling'), n = nb('nextElementSibling');
    st.order = wfMidOrder(p ? p.order : null, n ? n.order : null);
  }
  syncToCloudIfConfigured();
}

/* ---------- Modal: kartu, tahap, freelance ---------- */
function wfWorkerChoices(selected) {
  const people = [
    ...(appState.users || []).map((u) => ({ id: u.id, name: u.name, tag: roleShortLabel(u.role) })),
    ...(appState.freelancers || []).map((f) => ({ id: f.id, name: f.name, tag: 'Freelance' })),
  ];
  return people.map((p) => `<label class="wf-check"><input type="checkbox" name="workers" value="${escapeHTML(p.id)}" ${selected.includes(p.id) ? 'checked' : ''}/> ${escapeHTML(p.name)} <span class="role-mini">${escapeHTML(p.tag)}</span></label>`).join('');
}

function openCardModal(existing = null, stageId = '') {
  const stages = wfStagesSorted();
  const st0 = existing ? existing.stageId : stageId || (stages[0] && stages[0].id) || '';
  const editable = !existing || wfCanEdit(existing);
  const html = `
    <div class="form-group"><label class="form-label">Judul</label>
      <input name="title" class="input" required value="${existing ? escapeHTML(existing.title) : ''}" placeholder="Contoh: Model PNGTuber — klien A" /></div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">Tahap</label>
        <select name="stageId" class="select">${stages.map((s) => `<option value="${escapeHTML(s.id)}" ${s.id === st0 ? 'selected' : ''}>${escapeHTML(s.title)}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">Market</label>
        <select name="marketId" class="select">${marketOptions(existing ? existing.marketId : wfMarket !== 'all' && wfMarket !== 'none' ? wfMarket : '')}</select></div>
    </div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">Layanan</label>
        <select name="service" class="select"><option value="">-- Belum dipilih --</option>${WF_SERVICES.map((v) => `<option value="${v.id}" ${existing && existing.service === v.id ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">Layanan lainnya (jika "Lainnya")</label>
        <input name="serviceOther" class="input" value="${existing ? escapeHTML(existing.serviceOther || '') : ''}" placeholder="Contoh: Logo" /></div>
    </div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">PIC (memastikan update)</label>
        <select name="pic" class="select">${(appState.users || []).map((u) => `<option value="${escapeHTML(u.id)}" ${(existing ? existing.pic : currentUser.id) === u.id ? 'selected' : ''}>${escapeHTML(u.name)}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">⏰ Deadline</label>
        <input name="due" type="date" class="input" value="${existing ? existing.due || '' : ''}" /></div>
    </div>
    <div class="form-group"><label class="form-label">Pengerja</label>
      <div class="wf-checks">${wfWorkerChoices(existing ? existing.workers || [] : [])}</div></div>
    <div class="form-group"><label class="form-label">Deskripsi (opsional)</label>
      <textarea name="desc" class="textarea">${existing ? escapeHTML(existing.desc || '') : ''}</textarea></div>
    <div class="form-group wf-files-box"><div class="wf-files-head"><label class="form-label">📎 Media & file</label>
      <div class="wf-up-row"><button type="button" id="wf-upload-btn" class="btn btn-secondary btn-sm">⬆ Unggah media</button><button type="button" id="wf-folder-btn" class="btn btn-secondary btn-sm" title="Buka folder Drive kartu (untuk file besar)">📁 Folder Drive</button><button type="button" id="wf-brief-open" class="btn btn-secondary btn-sm">🎨 Buka Brief</button></div></div>
      <div id="wf-folder-msg" class="section-subtitle"></div>
      <div id="wf-files-list" class="wf-files-list"></div></div>
    ${editable ? '' : '<p class="section-subtitle">Kamu tidak terlibat di kartu ini, jadi tidak bisa mengubahnya.</p>'}
    ${existing ? `<div class="form-group wf-comments"><label class="form-label">💬 Komentar (PIC & tim produksi)</label><div id="wf-cmt-list" class="wf-cmt-list"></div><div class="wf-cmt-new"><textarea id="wf-cmt-input" class="input wf-cmt-ta" rows="1" placeholder="Tulis komentar…  (Enter kirim · Shift+Enter baris baru)" autocomplete="off"></textarea><button type="button" id="wf-cmt-send" class="btn btn-primary btn-sm">Kirim</button></div></div>` : ''}`;
  openEntityModal(existing ? 'Edit Kartu' : 'Tambah Kartu', html, (fd) => {
    if (!editable) return;
    const data = {
      title: fd.get('title').trim(),
      desc: fd.get('desc').trim(),
      stageId: fd.get('stageId'),
      marketId: fd.get('marketId') || '',
      service: fd.get('service') || '',
      serviceOther: (fd.get('serviceOther') || '').trim(),
      pic: fd.get('pic'),
      due: fd.get('due') || '',
      workers: fd.getAll('workers'),
    };
    if (existing) {
      if (existing.stageId !== data.stageId) {
        const last = wfCardsOf(data.stageId).pop();
        existing.order = last ? (last.order || 0) + 1 : 1;
      }
      Object.assign(existing, data);
    } else {
      const last = wfCardsOf(data.stageId).pop();
      appState.wfCards.push({ id: uid('wf'), ...data, order: last ? (last.order || 0) + 1 : 1, createdAt: Date.now() });
    }
    syncToCloudIfConfigured();
    renderWorkflow();
    showToast('Kartu disimpan');
  }, existing && wfCanEdit(existing) ? () => {
    appState.wfCards = appState.wfCards.filter((c) => c.id !== existing.id);
    appState.wfComments = (appState.wfComments || []).filter((m) => m.cardId !== existing.id);
    appState.wfBriefItems = (appState.wfBriefItems || []).filter((m) => m.cardId !== existing.id);
    appState.wfFiles = (appState.wfFiles || []).filter((m) => m.cardId !== existing.id);
    syncToCloudIfConfigured();
    renderWorkflow();
    showToast('Kartu dihapus');
  } : null);
  if (existing) wfWireComments(existing);
  wfWireUpload(existing);
}

/* ---------- v38: Media & file di dalam kartu ---------- */
function wfFilesOf(card) {
  const own = (appState.wfFiles || []).filter((f) => f.cardId === card.id && !f.deleted).sort((x, y) => (y.at || 0) - (x.at || 0));
  const legacy = (card.links || []).map((l, i) => ({ id: 'lk' + i, name: l.label || 'Link', url: l.url, at: 0, legacy: true, idx: i }));
  return own.concat(legacy);
}

function wfFileIcon(name) {
  const e = (String(name).split('.').pop() || '').toLowerCase();
  if (/^(png|jpe?g|gif|webp|bmp|svg)$/.test(e)) return '🖼️';
  if (/^(mp4|mov|webm|mkv|avi)$/.test(e)) return '🎬';
  if (/^(psd|clip|kra|ai|sai2?|procreate)$/.test(e)) return '🎨';
  if (/^(zip|rar|7z)$/.test(e)) return '📦';
  return '📄';
}

function fmtFileSize(n) {
  if (!n) return '';
  return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
}

let wfFilesExpanded = false;
/* ---------- file kartu <-> folder Drive ---------- */
/** folder Drive kartu: nama client, + "(Order N)" untuk order berikutnya dari client yang sama */
function wfFolderOf(card) {
  const t = String((card && card.title) || '').trim() || 'Umum';
  return card && card.orderNo > 1 ? `${t} (Order ${card.orderNo})` : t;
}
function driveIdOf(url) {
  const m = /\/d\/([\w-]{10,})/.exec(url || '') || /[?&]id=([\w-]{10,})/.exec(url || '');
  return m ? m[1] : '';
}
function driveThumbUrl(id, w) { return `https://drive.google.com/thumbnail?id=${id}&sz=w${w || 400}`; }
const IMG_EXT_RE = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i;

/** catat file yang baru diunggah ke daftar file kartu (id tetap supaya tidak dobel dengan sinkron Drive) */
function wfRegisterUpload(card, up, size) {
  const id = `wfd_${card.id}_${up.id}`;
  const old = appState.wfFiles.find((f) => f.id === id);
  if (old) { old.deleted = false; return old; }
  const rec = { id, cardId: card.id, by: currentUser.id, at: Date.now(), name: up.name, url: up.url, size: size || up.size || 0, kind: 'upload' };
  appState.wfFiles.push(rec);
  return rec;
}

/** unggah banyak file sekaligus (2 paralel). onStep(selesai, total, nama) */
async function wfUploadMany(card, files, onStep) {
  const list = [...files];
  const total = list.length;
  let done = 0; const failed = [];
  const worker = async () => {
    while (list.length) {
      const f = list.shift();
      try {
        const up = await uploadToMarket(card.marketId, f, wfFolderOf(card), (p) => { if (onStep) onStep(done, total, `${f.name} ${Math.round(p * 100)}%`); }, wfStoragePath(card));
        wfRegisterUpload(card, up, f.size);
      } catch (err) { failed.push(`${f.name}: ${err.message}`); }
      done++;
      if (onStep) onStep(done, total, f.name);
    }
  };
  await Promise.all([worker(), worker()]);
  if (done > failed.length) syncToCloudIfConfigured();
  return { ok: done - failed.length, failed };
}

const wfDriveSyncAt = {};
/** baca isi folder Drive kartu, tambahkan yang belum ada di daftar file kartu */
async function wfSyncDriveFolder(card, { force = false } = {}) {
  const mk = card.marketId ? getMarkets().find((m) => m.id === card.marketId) : null;
  // semua tempat file kartu ini bisa berada: tiap Drive bersama + penyimpanan market lama
  const spots = getStorages().map((st) => [st, wfStoragePath(card)]);
  if (mk && mk.storageUrl) spots.push([mk, wfFolderOf(card)]);
  if (!spots.length) return { added: 0, nostore: true };
  if (!force && Date.now() - (wfDriveSyncAt[card.id] || 0) < 45000) return { added: 0 };
  wfDriveSyncAt[card.id] = Date.now();
  const res = { files: [] }; let lastErr = null, outdated = false;
  for (const [ep, folder] of spots) {
    try { const r = await storageCall(ep, { action: 'list', folder }); res.files.push(...(r.files || [])); }
    catch (err) { lastErr = err.message; if (/tidak dikenal/i.test(err.message)) outdated = true; }
  }
  if (!res.files.length && lastErr) return { added: 0, error: lastErr, outdated };
  const known = new Set((appState.wfFiles || []).filter((f) => f.cardId === card.id).map((f) => driveIdOf(f.url)).filter(Boolean));
  let added = 0;
  (res.files || []).forEach((f) => {
    if (known.has(f.id)) return;
    appState.wfFiles.push({ id: `wfd_${card.id}_${f.id}`, cardId: card.id, by: currentUser.id, at: f.at || Date.now(), name: f.name, url: f.url, size: f.size || 0, kind: 'drive' });
    added++;
  });
  if (added) syncToCloudIfConfigured();
  return { added };
}

/** hapus dari kartu; file asal Drive hanya ditandai terhapus agar tidak muncul lagi saat sinkron */
function wfRemoveFile(id) {
  const f = (appState.wfFiles || []).find((x) => x.id === id);
  if (!f) return;
  if (f.id.startsWith('wfd_')) f.deleted = true;
  else appState.wfFiles = appState.wfFiles.filter((x) => x.id !== id);
  syncToCloudIfConfigured();
}

function wfDrawFiles(card) {
  const box = document.getElementById('wf-files-list');
  if (!box) return;
  if (!card) { box.innerHTML = '<p class="section-subtitle">Simpan kartu dulu, lalu buka lagi untuk mengunggah media.</p>'; return; }
  const items = wfFilesOf(card);
  const LIMIT = 3;
  const when = (t) => (t ? new Date(t).toLocaleString(uiLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  const row = (f, idx) => {
    const who = f.by ? wfPersonName(f.by) || f.by : '';
    const meta = [who, when(f.at), fmtFileSize(f.size)].filter(Boolean).join(' · ');
    const canDel = f.legacy ? wfCanEdit(card) : f.by === currentUser.id || isKoordinator();
    return `<div class="wf-file ${idx >= LIMIT && !wfFilesExpanded ? 'hidden' : ''}">
      <a class="wf-file-link" href="${escapeHTML(f.url)}" target="_blank" rel="noopener" title="${escapeHTML(f.name)}${meta ? '\n' + escapeHTML(meta) : ''}"><span class="wf-file-ico">${wfFileIcon(f.name)}</span><span class="wf-file-name">${escapeHTML(f.name)}</span></a>
      <span class="wf-file-meta">${escapeHTML(meta)}</span>
      ${canDel ? `<button type="button" class="wf-file-del" data-id="${escapeHTML(f.id)}" data-legacy="${f.legacy ? 1 : 0}" title="Hapus dari kartu">✕</button>` : ''}
    </div>`;
  };
  const more = items.length - LIMIT;
  box.innerHTML = items.length
    ? items.map(row).join('') + (more > 0 ? `<button type="button" class="wf-file-more">${wfFilesExpanded ? 'Sembunyikan' : `Lihat ${more} lainnya`}</button>` : '')
    : '<p class="section-subtitle">Belum ada file.</p>';
  box.querySelector('.wf-file-more')?.addEventListener('click', () => { wfFilesExpanded = !wfFilesExpanded; wfDrawFiles(card); });
  box.querySelectorAll('.wf-file-del').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.legacy === '1') {
      const idx = Number(b.dataset.id.slice(2));
      card.links = (card.links || []).filter((_, i) => i !== idx);
    } else {
      wfRemoveFile(b.dataset.id);
    }
    syncToCloudIfConfigured(); wfDrawFiles(card); renderWorkflow();
  }));
}

function wfWireUpload(card) {
  const btn = document.getElementById('wf-upload-btn');
  const briefBtn = document.getElementById('wf-brief-open');
  if (!btn) return;
  wfFilesExpanded = false;
  wfDrawFiles(card);
  if (briefBtn) {
    if (!card) briefBtn.classList.add('hidden');
    else briefBtn.addEventListener('click', () => { closeEntityModal(); openBrief(card); });
  }
  const fb = document.getElementById('wf-folder-btn');
  if (!card) { btn.disabled = true; if (fb) fb.disabled = true; return; }
  if (fb) fb.addEventListener('click', () => wfOpenCardFolder(card, document.getElementById('wf-folder-msg')));
  btn.addEventListener('click', () => openUploadForm(card, () => { wfDrawFiles(card); renderWorkflow(); }));
}

async function wfOpenCardFolder(card, msg) {
  if (hasSharedStorage()) {
    // buka folder kartu di Drive yang berisi file terbaru (atau Drive 1)
    msg.textContent = 'Membuka…';
    for (const st of getStorages()) {
      try { const r = await storageCall(st, { action: 'folder', folder: wfStoragePath(card) }); window.open(r.folderUrl, '_blank', 'noopener'); msg.textContent = ''; return; }
      catch (e) { msg.textContent = '❌ ' + e.message; }
    }
    return;
  }
  const mk = card.marketId ? getMarkets().find((m) => m.id === card.marketId) : null;
  const folderName = wfFolderOf(card);
  if (!mk || !mk.storageUrl) { msg.textContent = 'Kartu ini belum punya Market dengan penyimpanan Drive (pilih Market di kartu, atau atur Pengaturan → Market).'; return; }
  msg.textContent = 'Membuka…';
  try {
    let res;
    try { res = await storageCall(mk, { action: 'folder', folder: folderName }); window.open(res.folderUrl, '_blank', 'noopener'); msg.textContent = ''; }
    catch (err) {
      if (!/tidak dikenal/i.test(err.message)) throw err;
      res = await storageCall(mk, { action: 'ping' });
      window.open(res.folder, '_blank', 'noopener');
      msg.textContent = `Terbuka folder utama market. Masuk ke folder "${folderName}" (buat jika belum ada). Perbarui Storage.gs agar langsung masuk ke folder kartu.`;
    }
  } catch (err) { msg.textContent = '❌ ' + err.message; }
}

function openUploadForm(card, onDone) {
  const mk = card.marketId ? getMarkets().find((m) => m.id === card.marketId) : null;
  const canStore = hasSharedStorage() || !!(mk && mk.storageUrl);
  const folderName = wfFolderOf(card);
  const ov = document.createElement('div');
  ov.className = 'up-overlay';
  ov.innerHTML = `
    <form class="up-box" autocomplete="off">
      <h3 class="up-title">⬆ Unggah media</h3>
      <p class="section-subtitle">Kartu: <strong>${escapeHTML(card.title)}</strong>${mk ? ` · ${escapeHTML(mk.name)}` : ''}</p>
      <div class="form-group"><label class="form-label">Nama file</label>
        <input id="up-name" class="input" placeholder="Kosongkan untuk memakai nama file asli" /></div>
      <div id="up-drop" class="up-drop" tabindex="0" role="button">
        <div class="up-drop-t">Seret file ke sini, atau klik untuk memilih</div>
        <div id="up-picked" class="up-picked"></div>
        <input type="file" id="up-file" hidden />
      </div>
      <div id="up-nostore" class="section-subtitle ${canStore ? 'hidden' : ''}">Kartu ini belum punya Market dengan penyimpanan, jadi unggah langsung belum tersedia. Pilih Market di kartu (atau atur Pengaturan → Market), atau tempel link Drive di bawah.</div>
      <div id="up-big" class="up-big hidden">
        <div>⚠ File lebih dari 18 MB tidak bisa diunggah dari sini. Unggah lewat Drive, lalu salin linknya dan tempel di kolom bawah.</div>
      </div>
      <div class="up-folder-row">
        <button type="button" id="up-folder" class="btn btn-secondary btn-sm">📁 Buka folder Drive</button>
        <span class="section-subtitle">Untuk file lebih dari 18 MB: unggah di folder ini, lalu tempel link-nya di bawah.</span>
        <div id="up-folder-msg" class="section-subtitle"></div>
      </div>
      <details id="up-linkbox" class="up-linkbox"><summary>Sudah punya link Drive? Tempel di sini</summary>
        <input id="up-link" class="input" placeholder="https://drive.google.com/…" /></details>
      <div id="up-msg" class="up-msg"></div>
      <div class="up-actions"><button type="button" id="up-cancel" class="btn btn-ghost btn-sm">Batal</button><button type="submit" id="up-go" class="btn btn-primary btn-sm">Simpan</button></div>
    </form>`;
  document.body.appendChild(ov);
  const $ = (id) => ov.querySelector('#' + id);
  let picked = null;
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  ov.addEventListener('pointerdown', (e) => { if (e.target === ov) close(); });
  $('up-cancel').addEventListener('click', close);
  const pick = (f) => {
    picked = f || null;
    $('up-picked').textContent = f ? `📄 ${f.name} (${fmtFileSize(f.size)})` : '';
    const big = !!(f && f.size > STORAGE_MAX_BYTES);
    $('up-big').classList.toggle('hidden', !big);
    if (big) $('up-linkbox').open = true;
    $('up-msg').textContent = '';
  };
  const drop = $('up-drop');
  drop.addEventListener('click', () => $('up-file').click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('up-file').click(); } });
  $('up-file').addEventListener('change', (e) => pick(e.target.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
  drop.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) pick(f); });
  $('up-folder').addEventListener('click', () => wfOpenCardFolder(card, $('up-folder-msg')));
  const finalName = (custom, f) => {
    let n = custom.trim();
    if (!n) return f ? f.name : 'Link Drive';
    if (f && !/\.[A-Za-z0-9]{1,8}$/.test(n)) { const m = /\.[A-Za-z0-9]{1,8}$/.exec(f.name); if (m) n += m[0]; }
    return n;
  };
  ov.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('up-msg');
    const custom = $('up-name').value;
    let link = $('up-link').value.trim();
    if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
    const useFile = picked && picked.size <= STORAGE_MAX_BYTES && canStore;
    const rec = { id: uid('wfl'), cardId: card.id, by: currentUser.id, at: Date.now() };
    if (useFile) {
      $('up-go').disabled = true; msg.textContent = `Mengunggah ${picked.name}…`;
      try {
        const name = finalName(custom, picked);
        const up = await uploadToMarket(card.marketId, new File([picked], name, { type: picked.type }), folderName, null, wfStoragePath(card));
        Object.assign(rec, { name: up.name || name, url: up.url, size: picked.size, kind: 'upload' });
      } catch (err) { msg.textContent = '❌ ' + err.message; $('up-go').disabled = false; return; }
    } else if (link && /^https?:\/\/\S+$/i.test(link)) {
      Object.assign(rec, { name: finalName(custom, picked), url: link, kind: 'link', ...(picked ? { size: picked.size } : {}) });
    } else if (picked && picked.size > STORAGE_MAX_BYTES) { msg.textContent = 'File besar: unggah lewat Drive lalu tempel linknya di kolom link.'; return; }
    else if (picked && !canStore) { msg.textContent = 'Belum ada penyimpanan untuk Market kartu ini. Tempel link Drive, atau atur penyimpanan Market.'; return; }
    else { msg.textContent = 'Pilih file, atau tempel link Drive.'; return; }
    appState.wfFiles.push(rec);
    syncToCloudIfConfigured();
    showToast('Media tersimpan ✅');
    close();
    if (onDone) onDone();
  });
  setTimeout(() => $('up-name').focus(), 30);
}

function cmtFit(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight + 2, 140) + 'px';
}

function wfWireComments(card) {
  const list = document.getElementById('wf-cmt-list');
  const input = document.getElementById('wf-cmt-input');
  const send = document.getElementById('wf-cmt-send');
  if (!list || !input || !send) return;
  cmtFileCard = card;
  const fmt = (t) => new Date(t).toLocaleString(uiLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  let lastN = -1;
  const draw = () => {
    const items = wfCommentsOf(card.id);
    if (!list.isConnected) return;
    const grew = items.length !== lastN; lastN = items.length;
    list.innerHTML = items.length ? items.map((m) => `
      <div class="wf-cmt ${m.by === currentUser.id ? 'mine' : ''}">
        <div class="wf-cmt-head"><strong>${escapeHTML(wfPersonName(m.by) || m.by)}</strong><span>${fmt(m.at)}</span>
          ${m.by === currentUser.id || isKoordinator() ? `<button type="button" class="wf-cmt-del" data-id="${escapeHTML(m.id)}" title="Hapus komentar">✕</button>` : ''}</div>
        <div class="wf-cmt-text">${commentHTML(m)}</div></div>`).join('') : '<p class="section-subtitle">Belum ada komentar.</p>';
    list.querySelectorAll('.wf-cmt-del').forEach((b) => b.addEventListener('click', () => {
      appState.wfComments = appState.wfComments.filter((m) => m.id !== b.dataset.id);
      syncToCloudIfConfigured(); draw(); renderWorkflow();
    }));
    if (grew) list.scrollTop = list.scrollHeight;
  };
  list._redraw = draw;
  const post = () => {
    const text = input.value.trim();
    if (!text) return;
    const mentions = parseMentions(text);
    const files = parseFileTags(text, card);
    appState.wfComments.push({ id: uid('cm'), cardId: card.id, by: currentUser.id, at: Date.now(), text, ...(mentions.length ? { mentions } : {}), ...(files.length ? { files } : {}) });
    input.value = '';
    cmtFit(input);
    mentionPopClose();
    syncToCloudIfConfigured(); draw(); renderWorkflow();
  };
  send.addEventListener('click', post);
  const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  input.addEventListener('keydown', (e) => {
    if (mentionPopKey(e, input)) return;
    // Enter = kirim; Shift+Enter = baris baru (di layar sentuh, Enter = baris baru, kirim lewat tombol)
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !touch) { e.preventDefault(); post(); }
  });
  input.addEventListener('input', () => { cmtFit(input); mentionPopUpdate(input); });
  input.addEventListener('blur', () => setTimeout(mentionPopClose, 150));
  draw();
}

/* ==========================================================================
   v41 — Sebut orang (@) di komentar kartu + notifikasi (lonceng 🔔, toast, notifikasi perangkat)
   ========================================================================== */
const MENTION_STORE_KEY = 'studio_task_hub_mentions_v1';

function mentionTokenFor(u) { return String(u.id).toLowerCase(); }

function parseMentions(text) {
  const found = new Set();
  const users = appState.users || [];
  String(text || '').replace(/@([\p{L}\p{N}_.-]+)/gu, (_, w) => {
    const k = w.toLowerCase().replace(/[.\-]+$/, '');
    const u = users.find((x) => String(x.id).toLowerCase() === k || String(x.name || '').toLowerCase().replace(/\s+/g, '') === k || String(x.name || '').toLowerCase().split(/\s+/)[0] === k);
    if (u) found.add(u.id);
    return _;
  });
  return [...found];
}

function mentionHTML(text) {
  const users = appState.users || [];
  return escapeHTML(text).replace(/@([\p{L}\p{N}_.-]+)/gu, (all, w) => {
    const k = w.toLowerCase();
    const u = users.find((x) => String(x.id).toLowerCase() === k || String(x.name || '').toLowerCase().replace(/\s+/g, '') === k || String(x.name || '').toLowerCase().split(/\s+/)[0] === k);
    return u ? `<span class="mention${u.id === (currentUser && currentUser.id) ? ' me' : ''}">@${w}</span>` : all;
  });
}

let mentionPop = null;
function mentionPopClose() { if (mentionPop) { mentionPop.el.remove(); mentionPop = null; } }

/* v47 — Tag file kartu di komentar dengan "#" */
let cmtFileCard = null;
function fileTagToken(name) { return '#' + String(name || 'file').trim().replace(/\s+/g, '_'); }
function parseFileTags(text, card) {
  return wfFilesOf(card)
    .filter((f) => {
      const t = fileTagToken(f.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(t + '(?=$|[\\s,;:!?)])').test(text);
    })
    .map((f) => ({ id: f.id, name: f.name, url: f.url }));
}
function commentHTML(m) {
  let h = mentionHTML(m.text);
  (m.files || []).forEach((f) => {
    const tok = escapeHTML(fileTagToken(f.name));
    const chip = `<a class="file-tag" href="${escapeHTML(f.url)}" target="_blank" rel="noopener" title="Buka file">${wfFileIcon(f.name)} ${escapeHTML(f.name)}</a>`;
    h = h.split(tok).join(chip);
  });
  return h;
}

function mentionPopUpdate(input) {
  const upto = input.value.slice(0, input.selectionStart);
  const fm = /(^|\s)#([^\s#]*)$/u.exec(upto);
  if (fm && cmtFileCard) {
    const q = fm[2].toLowerCase();
    const flist = wfFilesOf(cmtFileCard).filter((f) => !q || fileTagToken(f.name).toLowerCase().includes(q));
    if (!flist.length) return mentionPopClose();
    if (!mentionPop) {
      const el = document.createElement('div');
      el.className = 'mention-pop';
      (input.closest('.wf-cmt-new') || input.parentElement).appendChild(el);
      mentionPop = { el, idx: 0, list: [], start: 0 };
    }
    mentionPop.kind = 'file';
    mentionPop.list = flist;
    mentionPop.idx = Math.min(mentionPop.idx, flist.length - 1);
    mentionPop.start = upto.length - fm[2].length - 1;
    mentionPop.el.innerHTML = flist.map((f, i) => `<button type="button" class="mention-opt ${i === mentionPop.idx ? 'active' : ''}" data-i="${i}">${wfFileIcon(f.name)} <strong>${escapeHTML(f.name)}</strong></button>`).join('');
    mentionPop.el.querySelectorAll('.mention-opt').forEach((b) => b.addEventListener('mousedown', (e) => { e.preventDefault(); mentionPick(input, Number(b.dataset.i)); }));
    return;
  }
  const m = /(^|\s)@([\p{L}\p{N}_.-]*)$/u.exec(upto);
  if (!m) return mentionPopClose();
  const q = m[2].toLowerCase();
  const list = (appState.users || []).filter((u) => !q || String(u.id).toLowerCase().startsWith(q) || String(u.name || '').toLowerCase().startsWith(q));
  if (!list.length) return mentionPopClose();
  if (!mentionPop) {
    const el = document.createElement('div');
    el.className = 'mention-pop';
    (input.closest('.wf-cmt-new') || input.parentElement).appendChild(el);
    mentionPop = { el, idx: 0, list: [], start: 0 };
  }
  mentionPop.kind = 'user';
  mentionPop.list = list;
  mentionPop.idx = Math.min(mentionPop.idx, list.length - 1);
  mentionPop.start = upto.length - m[2].length - 1;
  mentionPop.el.innerHTML = list.map((u, i) => `<button type="button" class="mention-opt ${i === mentionPop.idx ? 'active' : ''}" data-i="${i}"><strong>${escapeHTML(u.name)}</strong> <span>@${escapeHTML(mentionTokenFor(u))} · ${escapeHTML(roleShortLabel(u.role))}</span></button>`).join('');
  mentionPop.el.querySelectorAll('.mention-opt').forEach((b) => b.addEventListener('mousedown', (e) => { e.preventDefault(); mentionPick(input, Number(b.dataset.i)); }));
}

function mentionPick(input, i) {
  if (!mentionPop) return;
  const u = mentionPop.list[i];
  const before = input.value.slice(0, mentionPop.start);
  const after = input.value.slice(input.selectionStart);
  const ins = (mentionPop.kind === 'file' ? fileTagToken(u.name) : '@' + mentionTokenFor(u)) + ' ';
  input.value = before + ins + after;
  const pos = (before + ins).length;
  input.setSelectionRange(pos, pos);
  mentionPopClose();
  input.focus();
}

function mentionPopKey(e, input) {
  if (!mentionPop) return false;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const n = mentionPop.list.length;
    mentionPop.idx = (mentionPop.idx + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
    mentionPopUpdate(input);
    return true;
  }
  if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); mentionPick(input, mentionPop.idx); return true; }
  if (e.key === 'Escape') { e.preventDefault(); mentionPopClose(); return true; }
  return false;
}

function mentionStoreLoad() {
  try { return JSON.parse(localStorage.getItem(MENTION_STORE_KEY + '_' + currentUser.id)) || null; } catch { return null; }
}
function mentionStoreSave(s) { localStorage.setItem(MENTION_STORE_KEY + '_' + currentUser.id, JSON.stringify(s)); }

/** isi lonceng: disebut di komentar kartu, disebut di revisi, revisimu ditandai selesai (chat tidak masuk sini) */
function mentionsForMe() {
  const me = currentUser.id, out = [];
  (appState.wfComments || []).forEach((m) => {
    if (m.cardId === CHAT_CARD || m.by === me || !Array.isArray(m.mentions) || !m.mentions.includes(me)) return;
    out.push({ ...m, kind: 'cmt' });
  });
  (appState.wfCards || []).forEach((c) => (c.revisions || []).forEach((r) => {
    if (r.by !== me && Array.isArray(r.mentions) && r.mentions.includes(me)) out.push({ id: 'rv:' + r.id, cardId: c.id, by: r.by, at: r.at, text: r.text, kind: 'rev' });
    if (r.done && r.by === me && r.doneBy && r.doneBy !== me) out.push({ id: 'rvd:' + r.id, cardId: c.id, by: r.doneBy, at: r.doneAt || r.at, text: r.text, kind: 'revdone' });
  }));
  return out.sort((a, b) => (b.at || 0) - (a.at || 0));
}
const CHAT_CARD = '__chat'; // chat tim sudah dihapus; pesan lama tetap ada di data, jadi harus tetap dilewati
const NOTIF_VERB = { cmt: 'menyebutmu di komentar', rev: 'menyebutmu di revisi', revdone: 'menandai revisimu selesai' };

function osNotify(title, body, tag, data) {
  if (navigator.vibrate) navigator.vibrate([150, 80, 150]);
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body: String(body || '').slice(0, 240), icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag, renotify: true, data: data || {} };
  if (navigator.serviceWorker && navigator.serviceWorker.ready) {
    navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, opts)).catch(() => { try { new Notification(title, opts); } catch (e) {} });
  } else { try { new Notification(title, opts); } catch (e) {} }
}

function checkMentions() {
  if (!currentUser || !appState) return;
  const mine = mentionsForMe();
  let st = mentionStoreLoad();
  if (!st) { // pertama kali di perangkat ini: sebutan lama dianggap sudah dibaca, tidak diumumkan
    st = { read: mine.map((m) => m.id), notified: mine.map((m) => m.id) };
    mentionStoreSave(st);
  }
  const fresh = mine.filter((m) => !st.notified.includes(m.id));
  if (fresh.length) {
    fresh.forEach((m) => {
      const card = (appState.wfCards || []).find((c) => c.id === m.cardId);
      osNotify(`🔔 ${wfPersonName(m.by) || m.by} ${NOTIF_VERB[m.kind] || 'menyebutmu'}`, `${card ? card.title + ': ' : ''}${m.text}`, 'mention-' + m.id, { card: m.cardId, tab: m.kind === 'cmt' ? '' : 'rev' });
      st.notified.push(m.id);
    });
    mentionStoreSave(st);
    const m0 = fresh[0];
    showToast(fresh.length > 1 ? `🔔 ${fresh.length} notifikasi baru untukmu` : `🔔 ${wfPersonName(m0.by) || m0.by} ${NOTIF_VERB[m0.kind] || 'menyebutmu'}`);
  }
  renderBell();
}

function renderBell() {
  const btn = document.getElementById('bell-btn');
  if (!btn || !currentUser) return;
  const st = mentionStoreLoad() || { read: [] };
  const unread = mentionsForMe().filter((m) => !st.read.includes(m.id)).length;
  const c = document.getElementById('bell-count');
  c.textContent = unread > 9 ? '9+' : String(unread);
  c.classList.toggle('hidden', unread === 0);
  btn.classList.toggle('has-unread', unread > 0);
  if (!document.getElementById('bell-panel').classList.contains('hidden')) drawBellPanel();
}

function drawBellPanel() {
  const p = document.getElementById('bell-panel');
  const st = mentionStoreLoad() || { read: [] };
  const items = mentionsForMe().slice(0, 30);
  const fmt = (t) => new Date(t).toLocaleString(uiLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  p.innerHTML = `<div class="bell-head"><strong>🔔 Notifikasi</strong>${items.some((m) => !st.read.includes(m.id)) ? '<button type="button" id="bell-readall" class="btn btn-ghost btn-sm">Tandai semua dibaca</button>' : ''}</div>` +
    (items.length ? items.map((m) => {
      const card = (appState.wfCards || []).find((c) => c.id === m.cardId);
      return `<button type="button" class="bell-item ${st.read.includes(m.id) ? '' : 'unread'}" data-id="${escapeHTML(m.id)}"><div><strong>${escapeHTML(wfPersonName(m.by) || m.by)}</strong> ${escapeHTML(NOTIF_VERB[m.kind] || 'menyebutmu')} · <em>${escapeHTML(card ? card.title : 'kartu dihapus')}</em></div><div class="bell-text">${mentionHTML(m.text)}</div><small>${fmt(m.at)}</small></button>`;
    }).join('') : '<p class="section-subtitle" style="padding:10px 12px">Belum ada notifikasi.</p>');
  p.querySelector('#bell-readall')?.addEventListener('click', () => {
    const s = mentionStoreLoad() || { read: [], notified: [] };
    items.forEach((m) => { if (!s.read.includes(m.id)) s.read.push(m.id); });
    mentionStoreSave(s); renderBell();
  });
  p.querySelectorAll('.bell-item').forEach((b) => b.addEventListener('click', () => {
    const m = items.find((x) => x.id === b.dataset.id);
    const s = mentionStoreLoad() || { read: [], notified: [] };
    if (!s.read.includes(m.id)) s.read.push(m.id);
    mentionStoreSave(s);
    p.classList.add('hidden');
    renderBell();
    const card = (appState.wfCards || []).find((c) => c.id === m.cardId);
    if (card) { switchTab('workflow'); openCardModal(card, m.kind === 'cmt' ? '' : 'rev'); }
  }));
}

function setupBell() {
  const btn = document.getElementById('bell-btn');
  if (!btn) return;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const p = document.getElementById('bell-panel');
    p.classList.toggle('hidden');
    if (!p.classList.contains('hidden')) drawBellPanel();
  });
  document.addEventListener('click', (e) => {
    const p = document.getElementById('bell-panel');
    if (p && !p.classList.contains('hidden') && !p.contains(e.target)) p.classList.add('hidden');
  });
}

function openStageModal(existing = null) {
  const html = `<div class="form-group"><label class="form-label">Nama tahap</label>
    <input name="title" class="input" required value="${existing ? escapeHTML(existing.title) : ''}" placeholder="Contoh: Rigging" /></div>
    ${existing ? '<p class="section-subtitle">Kalau tahap dihapus, kartunya dipindah ke tahap pertama.</p>' : ''}`;
  openEntityModal(existing ? 'Edit Tahap' : 'Tambah Tahap', html, (fd) => {
    const title = fd.get('title').trim();
    if (existing) existing.title = title;
    else {
      const last = wfStagesSorted().pop();
      appState.wfStages.push({ id: uid('stg'), title, order: last ? (last.order || 0) + 1 : 1 });
    }
    syncToCloudIfConfigured();
    renderWorkflow();
  }, existing ? () => {
    const rest = wfStagesSorted().filter((s) => s.id !== existing.id);
    const first = rest[0];
    if (!first) { showToast('Minimal harus ada satu tahap'); return; }
    wfCardsOf(existing.id).forEach((c) => { c.stageId = first.id; c.order = (wfCardsOf(first.id).pop() || { order: 0 }).order + 1; });
    appState.wfStages = appState.wfStages.filter((s) => s.id !== existing.id);
    syncToCloudIfConfigured();
    renderWorkflow();
  } : null);
}

function openFreelancerModal() {
  const html = `<div class="form-group"><label class="form-label">Daftar freelance</label><div id="wf-fl-list" class="wf-fl-list"></div></div>
    <div class="form-group"><label class="form-label">Tambah freelance <span class="section-subtitle">(Enter = tambah, form tetap terbuka)</span></label>
      <input name="name" id="wf-fl-name" class="input" placeholder="Nama freelance" autocomplete="off" /></div>`;
  // Nama terisi → ditambahkan & form TETAP terbuka untuk nama berikutnya. Kolom kosong + Simpan → menutup.
  openEntityModal('Daftar Freelance', html, (fd) => {
    const name = (fd.get('name') || '').trim();
    if (!name) return true;
    appState.freelancers.push({ id: uid('fl'), name });
    syncToCloudIfConfigured();
    renderWorkflow();
    const input = document.getElementById('wf-fl-name');
    input.value = '';
    draw();
    const list = document.getElementById('wf-fl-list');
    list.scrollTop = list.scrollHeight;
    input.focus();
    showToast(`Freelance "${name}" ditambahkan`);
    return false;
  });
  const list = document.getElementById('wf-fl-list');
  const draw = () => {
    const fl = appState.freelancers || [];
    list.innerHTML = fl.length
      ? fl.map((f) => `<div class="wf-fl-row"><span>${escapeHTML(f.name)}</span><button type="button" class="btn btn-ghost btn-sm" data-del="${escapeHTML(f.id)}">Hapus</button></div>`).join('')
      : '<p class="section-subtitle">Belum ada freelance.</p>';
    list.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.del;
      appState.freelancers = appState.freelancers.filter((f) => f.id !== id);
      appState.wfCards.forEach((c) => { if ((c.workers || []).includes(id)) c.workers = c.workers.filter((w) => w !== id); });
      syncToCloudIfConfigured();
      draw();
      renderWorkflow();
    }));
  };
  draw();
  setTimeout(() => document.getElementById('wf-fl-name').focus(), 30);
}

/* ==========================================================================
   v34 — Penyimpanan per market + Brief kanvas (ala Milanote)
   ========================================================================== */

const STORAGE_MAX_BYTES = 18 * 1024 * 1024;

async function storageCall(mk, payload) {
  if (!mk || !mk.storageUrl) throw new Error('Market ini belum punya URL penyimpanan (Pengaturan → Market).');
  let res;
  try {
    res = await fetch(mk.storageUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: mk.storageToken || '', ...payload }),
      redirect: 'follow',
    });
  } catch (err) {
    throw new Error('Tidak bisa terhubung ke penyimpanan. Cek URL dan koneksi.');
  }
  let j;
  try { j = await res.json(); } catch (err) { throw new Error('Balasan penyimpanan tidak valid. Cek URL deployment.'); }
  if (!j.ok) throw new Error(j.error || 'Penyimpanan menolak permintaan.');
  return j;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('File tidak bisa dibaca.'));
    r.readAsDataURL(file);
  });
}

/** file besar: buka sesi di skrip penyimpanan, lalu kirim isi file langsung ke Drive per potongan 8 MB */
const BIG_CHUNK = 8 * 1024 * 1024; // kelipatan 256 KB
async function uploadBigToMarket(mk, file, folder, onProgress) {
  let ses;
  try {
    ses = await storageCall(mk, { action: 'startUpload', name: file.name || 'file', mime: file.type || 'application/octet-stream', size: file.size, folder, origin: location.origin });
  } catch (err) {
    if (/tidak dikenal/i.test(err.message)) throw new Error(`${file.name}: lebih dari 18 MB — perbarui Storage.gs market ke v5 agar file besar bisa diunggah dari aplikasi.`);
    throw err;
  }
  let off = 0, res = null;
  while (off < file.size) {
    const end = Math.min(file.size, off + BIG_CHUNK);
    let r;
    try {
      r = await fetch(ses.uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes ${off}-${end - 1}/${file.size}` }, body: file.slice(off, end) });
    } catch (e) { throw new Error(`${file.name}: koneksi ke Drive terputus di ${Math.round((off / file.size) * 100)}%. Coba lagi.`); }
    if (r.status === 308) { const rg = r.headers.get('Range'); off = rg ? Number(rg.split('-')[1]) + 1 : end; }
    else if (r.ok) { res = await r.json().catch(() => null); off = file.size; }
    else throw new Error(`${file.name}: Drive menolak unggahan (${r.status}).`);
    if (onProgress) onProgress(Math.min(1, off / file.size));
  }
  if (!res || !res.id) throw new Error(`${file.name}: unggahan selesai tetapi ID file tidak diterima.`);
  return storageCall(mk, { action: 'finishUpload', id: res.id });
}

async function uploadToMarket(marketId, file, folder, onProgress, sharedPath) {
  // penyimpanan bersama (bila ada) didahulukan; kalau belum diatur, pakai penyimpanan market lama
  const st = await pickStorage(file.size);
  let mk = st;
  if (st) folder = sharedPath || folder;
  else mk = getMarkets().find((m) => m.id === marketId);
  if (!mk || !mk.storageUrl) throw new Error('Belum ada penyimpanan file. Atur di Pengaturan → 📦 Penyimpanan File.');
  if (file.size > STORAGE_MAX_BYTES) return uploadBigToMarket(mk, file, folder, onProgress);
  const data = await fileToBase64(file);
  return storageCall(mk, { action: 'upload', name: file.name || 'file', mime: file.type || 'application/octet-stream', folder, data });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak bisa dibuka.'));
    img.src = src;
  });
}

/** Perkecil gambar untuk disimpan langsung di data (tanpa penyimpanan market) */
async function compressForInline(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    let max = 720, q = 0.7;
    for (let i = 0; i < 6; i++) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = c.getContext('2d');
      const png = /png|webp|gif/i.test(file.type || '');
      ctx.drawImage(img, 0, 0, c.width, c.height);
      if (png) { const p = c.toDataURL('image/png'); if (p.length <= 90000) return { src: p, w: c.width, h: c.height }; } // tetap transparan bila muat
      ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      const out = c.toDataURL('image/jpeg', q);
      if (out.length <= 90000) return { src: out, w: c.width, h: c.height };
      max = Math.round(max * 0.8); q = Math.max(0.45, q - 0.06);
    }
    throw new Error('Gambar terlalu detail untuk disimpan langsung. Isi URL penyimpanan market atau pakai link Drive.');
  } finally { URL.revokeObjectURL(url); }
}

/* Kanvas brief: lihat brief.js */

/* v35 — Tombol perbesar/kecilkan untuk kolom Catatan & Challenge */
function setupExpandableTextareas() {
  ['side-notes', 'side-challenge', 'daily-notes-input', 'daily-challenge-input'].forEach((id) => {
    const ta = document.getElementById(id);
    if (!ta || ta.dataset.expandReady) return;
    ta.dataset.expandReady = '1';
    const wrap = document.createElement('div');
    wrap.className = 'ta-wrap';
    ta.parentNode.insertBefore(wrap, ta);
    wrap.appendChild(ta);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ta-expand';
    btn.title = 'Perbesar';
    btn.setAttribute('aria-label', 'Perbesar');
    btn.textContent = '⤢';
    wrap.appendChild(btn);
    // Hanya membesar mengikuti isi; tidak pernah menyusutkan tinggi yang diatur pengguna (tarik/perbesar)
    const fit = () => {
      const max = Math.round(window.innerHeight * 0.7);
      if (ta.scrollHeight > ta.clientHeight) ta.style.height = Math.min(max, ta.scrollHeight + 8) + 'px';
    };
    btn.addEventListener('click', () => {
      const on = !wrap.classList.contains('is-expanded');
      wrap.classList.toggle('is-expanded', on);
      btn.textContent = on ? '⤡' : '⤢';
      btn.title = on ? 'Kecilkan' : 'Perbesar';
      btn.setAttribute('aria-label', btn.title);
      if (on) { ta.style.height = Math.max(260, Math.min(Math.round(window.innerHeight * 0.7), ta.scrollHeight + 8)) + 'px'; } else ta.style.height = '';
    });
    ta.addEventListener('input', () => { if (wrap.classList.contains('is-expanded')) fit(); });
  });
}

/* ==========================================================================
   Modals (Add / Edit Entities)
   ========================================================================== */

let deletingContext = null;

/** onDelete diisi saat mengedit item yang sudah ada → tombol Hapus muncul (klik 2x untuk yakin) */
function openEntityModal(title, fieldsHtml, onSubmit, onDelete = null) {
  document.getElementById('entity-modal-title').textContent = title;
  document.getElementById('entity-form-fields').innerHTML = fieldsHtml;
  const delBtn = document.getElementById('delete-entity-btn');
  delBtn.classList.toggle('hidden', !onDelete);
  delBtn.dataset.confirm = '';
  delBtn.textContent = '🗑 Hapus';
  delBtn.classList.remove('btn-danger-soft');
  deletingContext = onDelete;
  document.getElementById('entity-modal').classList.remove('hidden');
  editingContext = onSubmit;
}

function deleteFromEntityModal() {
  const btn = document.getElementById('delete-entity-btn');
  if (!deletingContext) return;
  if (btn.dataset.confirm !== '1') {
    btn.dataset.confirm = '1';
    btn.textContent = 'Yakin hapus? Klik lagi';
    btn.classList.add('btn-danger-soft');
    return;
  }
  const fn = deletingContext;
  closeEntityModal();
  fn();
}

function closeEntityModal() {
  document.getElementById('entity-modal').classList.add('hidden');
  editingContext = null;
  deletingContext = null;
}

/* ==========================================================================
   Tag kartu Workflow di task (1 kartu per task)
   Field khusus di form + ketik "@" di judul/catatan; chip di task membuka kartunya.
   ========================================================================== */
function wfLinkInfo(c) {
  if (typeof window.wfLinkStatus === 'function') return window.wfLinkStatus(c);
  return { done: c.status === 'done', label: c.status === 'done' ? 'Selesai' : 'Aktif', due: c.due || '' };
}
function wfLinkCards() { return (appState.wfCards || []).filter((c) => !c.removed); }
function wfLinkSearch(q) {
  q = String(q || '').trim().toLowerCase();
  const mk = (id) => ((typeof getMarkets === 'function' ? getMarkets() : []).find((m) => m.id === id) || {}).name || '';
  return wfLinkCards()
    .filter((c) => !q || [c.title, c.contact, c.service, c.subtype, mk(c.marketId)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (wfLinkInfo(a).done ? 1 : 0) - (wfLinkInfo(b).done ? 1 : 0) || String(a.due || '9').localeCompare(String(b.due || '9')))
    .slice(0, 8);
}
function wfLinkItemHTML(c) {
  const i = wfLinkInfo(c);
  return `<button type="button" class="wfl-item" data-id="${escapeHTML(c.id)}"><b>${escapeHTML(c.title || 'Tanpa judul')}</b><span>${escapeHTML(i.label)}${c.due ? ' · ⏰ ' + escapeHTML(shortDate(c.due)) : ''}</span></button>`;
}
function wfLinkFieldHTML(selectedId) {
  return `<div class="form-group wfl-group">
    <label class="form-label">🧩 Kartu Workflow (opsional, 1 kartu)</label>
    <input type="hidden" name="wfCardId" value="${escapeHTML(selectedId || '')}" />
    <div class="wfl-sel"></div>
    <input type="text" class="input wfl-q" autocomplete="off" placeholder="Cari kartu… (atau ketik @ di judul / catatan)" />
    <div class="wfl-list hidden"></div>
  </div>`;
}
function wfChipHTML(task) {
  if (!task || !task.wfCardId) return '';
  const c = (appState.wfCards || []).find((x) => x.id === task.wfCardId);
  if (!c || c.removed) return '<span class="wfl-chip gone" title="Kartu Workflow ini sudah dihapus">🧩 kartu dihapus</span>';
  const i = wfLinkInfo(c);
  return `<button type="button" class="wfl-chip ${i.done ? 'is-done' : ''}" data-wfcard="${escapeHTML(c.id)}" title="Buka kartu di Workflow">🧩 ${escapeHTML(c.title || 'Kartu')} · ${escapeHTML(i.label)}${c.due ? ' · ⏰ ' + escapeHTML(shortDate(c.due)) : ''}</button>`;
}
function wfOpenCardById(id) {
  const c = (appState.wfCards || []).find((x) => x.id === id);
  if (!c) { showToast('Kartu Workflow tidak ditemukan'); return; }
  if (document.getElementById('entity-modal') && !document.getElementById('entity-modal').classList.contains('hidden')) closeEntityModal();
  switchTab('workflow');
  setTimeout(() => { if (typeof window.openCardModal === 'function') window.openCardModal(c); }, 30);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.wfl-chip[data-wfcard]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  wfOpenCardById(b.dataset.wfcard);
}, true);

function wfLinkWire(initialId) {
  const root = document.getElementById('entity-form-fields');
  const grp = root && root.querySelector('.wfl-group');
  if (!grp) return;
  const hid = grp.querySelector('input[name="wfCardId"]');
  const selEl = grp.querySelector('.wfl-sel');
  const qEl = grp.querySelector('.wfl-q');
  const list = grp.querySelector('.wfl-list');
  const floatL = document.createElement('div');
  floatL.className = 'wfl-list wfl-float hidden';
  document.body.appendChild(floatL);
  const cleanup = () => { if (!document.body.contains(root) || document.getElementById('entity-modal').classList.contains('hidden')) floatL.remove(); };
  const setCard = (id) => {
    hid.value = id || '';
    const c = id && (appState.wfCards || []).find((x) => x.id === id);
    selEl.innerHTML = id
      ? `<span class="wfl-pick">${c ? '🧩 ' + escapeHTML(c.title || 'Kartu') + ' · ' + escapeHTML(wfLinkInfo(c).label) : '🧩 (kartu tidak ditemukan)'}<button type="button" class="wfl-x" title="Lepas kartu">✕</button></span>`
      : '';
    qEl.classList.toggle('hidden', !!id);
    list.classList.add('hidden'); floatL.classList.add('hidden');
  };
  selEl.addEventListener('click', (e) => { if (e.target.closest('.wfl-x')) { setCard(''); qEl.focus(); } });
  const fill = (el, q) => {
    const r = wfLinkSearch(q);
    el.innerHTML = r.length ? r.map(wfLinkItemHTML).join('') : '<div class="wfl-empty">Tidak ada kartu yang cocok</div>';
    el.classList.remove('hidden');
  };
  const choose = (e) => { const it = e.target.closest('.wfl-item'); if (it) { e.preventDefault(); setCard(it.dataset.id); } };
  list.addEventListener('mousedown', choose);
  qEl.addEventListener('focus', () => fill(list, qEl.value));
  qEl.addEventListener('input', () => fill(list, qEl.value));
  qEl.addEventListener('blur', () => setTimeout(() => list.classList.add('hidden'), 150));

  // ketik "@kata" di judul / catatan
  let atInput = null, atRange = null, active = 0;
  const atToken = (el) => {
    const pos = el.selectionStart == null ? el.value.length : el.selectionStart;
    const m = /(^|\s)@([^\s@]{0,30})$/.exec(el.value.slice(0, pos));
    return m ? { start: pos - m[2].length - 1, end: pos, q: m[2] } : null;
  };
  const hideAt = () => { floatL.classList.add('hidden'); atInput = null; atRange = null; };
  const showAt = (el, tok) => {
    atInput = el; atRange = tok; active = 0;
    fill(floatL, tok.q);
    const r = el.getBoundingClientRect();
    floatL.style.left = Math.max(8, r.left) + 'px';
    floatL.style.top = (r.bottom + 4) + 'px';
    floatL.style.width = Math.min(r.width, window.innerWidth - 16) + 'px';
    floatL.querySelectorAll('.wfl-item').forEach((n, i) => n.classList.toggle('on', i === active));
  };
  ['title', 'desc'].forEach((nm) => {
    const el = root.querySelector(`[name="${nm}"]`);
    if (!el) return;
    el.addEventListener('input', () => { const t = atToken(el); if (t) showAt(el, t); else hideAt(); });
    el.addEventListener('blur', () => setTimeout(hideAt, 150));
    el.addEventListener('keydown', (e) => {
      if (floatL.classList.contains('hidden') || atInput !== el) return;
      const items = [...floatL.querySelectorAll('.wfl-item')];
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % Math.max(items.length, 1);
        items.forEach((n, i) => n.classList.toggle('on', i === active));
      } else if (e.key === 'Enter' && items[active]) { e.preventDefault(); e.stopPropagation(); pickAt(items[active].dataset.id); }
      else if (e.key === 'Escape') { e.stopPropagation(); hideAt(); }
    }, true);
  });
  function pickAt(id) {
    if (!atInput || !atRange) return;
    const el = atInput, t = atRange;
    el.value = (el.value.slice(0, t.start) + el.value.slice(t.end)).replace(/ {2,}/g, ' ');
    setCard(id); hideAt();
    el.focus();
  }
  floatL.addEventListener('mousedown', (e) => { const it = e.target.closest('.wfl-item'); if (it) { e.preventDefault(); pickAt(it.dataset.id); } }, true);
  const obs = new MutationObserver(cleanup);
  obs.observe(document.getElementById('entity-modal'), { attributes: true, attributeFilter: ['class'] });
  setCard(initialId || '');
}

function openDailyModal(existing = null, forcedAssignee = null) {
  const defaultAssignee = existing ? existing.assignee : forcedAssignee || currentUser.id;
  const html = `
    <div class="form-group">
      <label class="form-label">Judul Task Harian</label>
      <input name="title" class="input" required value="${existing ? escapeHTML(existing.title) : ''}" placeholder="Contoh: Lanjut rigging Aster" />
    </div>
    <div class="form-group">
      <label class="form-label">Catatan / Detail (Opsional)</label>
      <textarea name="desc" class="textarea" placeholder="Detail singkat atau link referensi...">${existing ? escapeHTML(existing.desc || '') : ''}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Untuk Siapa</label>
      <select name="assignee" class="select">${personSelectOptions(defaultAssignee)}</select>
    </div>
    ${existing && existing.kpiTaskId ? '' : `<div class="form-group">
      <label class="form-label">Terkait KPI (opsional)</label>
      <select name="kpiId" class="select">
        <option value="">-- Tidak terhubung ke KPI --</option>
        ${(appState.kpis || []).filter((k) => kpiVisible(k)).map((k) => `<option value="${escapeHTML(k.id)}" ${existing && existing.kpiId === k.id ? 'selected' : ''}>${escapeHTML(k.title)}</option>`).join('')}
      </select>
    </div>`}
    <div class="form-group">
      <label class="form-label">Tanggal</label>
      <input name="date" type="date" class="input" required value="${existing ? existing.date : selectedDate}" />
    </div>
    ${wfLinkFieldHTML(existing ? existing.wfCardId : '')}
  `;

  openEntityModal(existing ? 'Edit Task Harian' : 'Tambah Task Harian', html, (fd) => {
    // Tanggal di masa depan → disimpan sebagai task terjadwal di Task Mingguan
    if (fd.get('date') > getTodayISO()) {
      appState.weeklyTasks.push(assigneeFields({
        id: uid('wk'),
        title: fd.get('title').trim(),
        desc: fd.get('desc').trim(),
        kpiId: fd.get('kpiId') || '',
        scheduledDate: fd.get('date'),
        done: false,
        ...(fd.get('wfCardId') ? { wfCardId: fd.get('wfCardId') } : {}),
      }, fd.get('assignee')));
      if (existing) removeDailyTask(existing);
      syncToCloudIfConfigured();
      renderDailyTasks();
      renderWeeklyTasks();
      renderTimeline();
      showToast(`Dijadwalkan untuk ${fmtUIDate(fd.get('date'))} — lihat di Timeline 📅`);
      return;
    }
    if (existing) {
      existing.title = fd.get('title').trim();
      existing.desc = fd.get('desc').trim();
      assigneeFields(existing, fd.get('assignee'));
      existing.date = fd.get('date');
      if (!existing.kpiTaskId && fd.has('kpiId')) existing.kpiId = fd.get('kpiId') || '';
      if (fd.get('wfCardId')) existing.wfCardId = fd.get('wfCardId'); else delete existing.wfCardId;
    } else {
      appState.dailyTasks.push(assigneeFields({
        id: uid('dy'),
        title: fd.get('title').trim(),
        desc: fd.get('desc').trim(),
        date: fd.get('date'),
        kpiId: fd.get('kpiId') || '',
        done: false,
        isRoutine: false,
        ...(fd.get('wfCardId') ? { wfCardId: fd.get('wfCardId') } : {}),
      }, fd.get('assignee')));
    }
    syncToCloudIfConfigured();
    renderDailyTasks();
    showToast('Task harian disimpan');
  }, existing ? () => {
    removeDailyTask(existing);
    renderDailyTasks();
    showToast('Task harian dihapus');
  } : null);
  wfLinkWire(existing ? existing.wfCardId : '');
}

function openWeeklyModal(existing = null, forcedAssignee = null, forcedKpiId = '', forcedDate = '') {
  const defaultAssignee = existing ? existing.assignee : forcedAssignee || currentUser.id;
  const selectedKpiId = existing ? existing.kpiId : forcedKpiId;
  const kpiOpts = appState.kpis
    .filter((k) => kpiVisible(k) && (canManageKpiTasks(k) || k.id === selectedKpiId || currentUser.role === 'admin'))
    .map((k) => `<option value="${k.id}" ${selectedKpiId === k.id ? 'selected' : ''}>${escapeHTML(k.title)}</option>`)
    .join('');

  const html = `
    <div class="form-group">
      <label class="form-label">Judul Task</label>
      <input name="title" class="input" required value="${existing ? escapeHTML(existing.title) : ''}" />
    </div>
    <div class="form-group">
      <label class="form-label">Deskripsi</label>
      <textarea name="desc" class="textarea">${existing ? escapeHTML(existing.desc || '') : ''}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Untuk Siapa</label>
      <select name="assignee" class="select">${personSelectOptions(defaultAssignee)}</select>
    </div>
    <div class="form-group">
      <label class="form-label">Terkait KPI</label>
      <select name="kpiId" class="select">
        <option value="">-- Tidak terhubung ke KPI --</option>
        ${kpiOpts}
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">📅 Jadwalkan untuk tanggal (opsional)</label>
      <input name="scheduledDate" type="date" class="input" min="${getTodayISO()}" value="${existing ? existing.scheduledDate || '' : forcedDate || ''}" />
      <p class="section-subtitle" style="margin-top:4px;">Task muncul di Task Harian pada tanggal itu. Tanpa tanggal = tersimpan di KPI saja.</p>
    </div>
  `;

  openEntityModal(existing ? 'Edit Task' : 'Tambah Task', html, (fd) => {
    const sched = fd.get('scheduledDate') || '';
    if (existing) {
      existing.title = fd.get('title').trim();
      existing.desc = fd.get('desc').trim();
      assigneeFields(existing, fd.get('assignee'));
      existing.kpiId = fd.get('kpiId');
      if ((existing.scheduledDate || '') !== sched) {
        // tanggal diubah: salinan harian lama dilepas dan dijadwalkan ulang
        appState.dailyTasks = appState.dailyTasks.filter((d) => !(d.kpiTaskId === existing.id && !d.done));
        existing.promoted = false;
      }
      existing.scheduledDate = sched;
    } else {
      appState.weeklyTasks.push(assigneeFields({
        id: uid('wk'),
        title: fd.get('title').trim(),
        desc: fd.get('desc').trim(),
        kpiId: fd.get('kpiId'),
        scheduledDate: sched,
        done: false,
      }, fd.get('assignee')));
    }
    promoteScheduledTasks();
    syncToCloudIfConfigured();
    renderWeeklyTasks();
    renderKPIs();
    renderTimeline();
    renderDailyTasks();
    showToast(sched ? `Task dijadwalkan untuk ${fmtUIDate(sched)}` : 'Task mingguan disimpan');
  }, existing ? () => {
    appState.weeklyTasks = appState.weeklyTasks.filter((t) => t.id !== existing.id);
    appState.dailyTasks = appState.dailyTasks.filter((d) => d.kpiTaskId !== existing.id);
    syncToCloudIfConfigured();
    renderWeeklyTasks();
    renderKPIs();
    renderDailyTasks();
    showToast('Task dihapus');
  } : null);
}

function categoryOptions(sel) {
  return KPI_CATEGORIES.map((c) => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${c.icon} ${c.label}</option>`).join('');
}
function marketOptions(sel) {
  return `<option value="" ${!sel ? 'selected' : ''}>🌐 Umum (semua market)</option>` +
    getMarkets().map((m) => `<option value="${escapeHTML(m.id)}" ${sel === m.id ? 'selected' : ''}>${m.icon || '🛒'} ${escapeHTML(m.name)}</option>`).join('');
}

function openTargetModal(existing = null) {
  const html = `
    <div class="form-group">
      <label class="form-label">Nama Target</label>
      <input name="title" class="input" required value="${existing ? escapeHTML(existing.title) : ''}" placeholder="Contoh: Naikkan order Etsy bulan ini" />
    </div>
    <div class="form-group">
      <label class="form-label">Deskripsi (opsional)</label>
      <textarea name="desc" class="textarea">${existing ? escapeHTML(existing.desc || '') : ''}</textarea>
    </div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">Kategori</label>
        <select name="category" class="select">${categoryOptions(existing ? existing.category : 'marketing')}</select></div>
      <div class="form-group"><label class="form-label">Market</label>
        <select name="marketId" class="select">${marketOptions(existing ? existing.marketId : '')}</select></div>
    </div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">Jenis Target</label>
        <select name="kind" class="select">
          <option value="task" ${!existing || existing.kind !== 'income' ? 'selected' : ''}>Pekerjaan (progres dari KPI)</option>
          <option value="income" ${existing && existing.kind === 'income' ? 'selected' : ''}>Pemasukan ($)</option>
        </select></div>
      <div class="form-group"><label class="form-label">Periode</label>
        <input name="month" type="month" class="input" required value="${existing ? existing.month || getTodayISO().slice(0, 7) : getTodayISO().slice(0, 7)}" /></div>
    </div>
    <div class="form-group">
      <label class="form-label">Nominal target pemasukan ($) — hanya untuk jenis Pemasukan</label>
      <input name="amount" type="number" min="0" step="any" class="input" value="${existing && existing.amount ? existing.amount : ''}" placeholder="Contoh: 500" />
      <p class="section-subtitle" style="margin-top:4px;">Pemasukan nyata diambil otomatis dari Laporan Market (Earn bulan ini).</p>
    </div>`;
  openEntityModal(existing ? 'Edit Target' : 'Tambah Target', html, (fd) => {
    const data = {
      title: fd.get('title').trim(),
      desc: fd.get('desc').trim(),
      category: fd.get('category'),
      marketId: fd.get('marketId') || '',
      kind: fd.get('kind'),
      month: fd.get('month'),
      amount: fd.get('kind') === 'income' ? Number(fd.get('amount') || 0) : 0,
    };
    if (existing) Object.assign(existing, data);
    else appState.targets.push({ id: uid('tg'), ...data });
    syncToCloudIfConfigured();
    renderKPIs();
    showToast('Target disimpan');
  }, existing ? () => {
    appState.targets = appState.targets.filter((t) => t.id !== existing.id);
    appState.kpis.forEach((k) => { if (k.targetId === existing.id) k.targetId = ''; });
    syncToCloudIfConfigured();
    renderKPIs();
    showToast('Target dihapus (KPI-nya tetap ada)');
  } : null);
}

function openKPIModal(existing = null, forcedTargetId = '') {
  const targetId = existing ? existing.targetId : forcedTargetId;
  const tg0 = targetById(targetId);
  const html = `
    <div class="form-group">
      <label class="form-label">Nama KPI</label>
      <input name="title" class="input" required value="${existing ? escapeHTML(existing.title) : ''}" placeholder="Contoh: Selesaikan portfolio baru" />
    </div>
    <div class="form-group">
      <label class="form-label">Untuk mencapai Target</label>
      <select name="targetId" class="select">
        <option value="">-- Belum dihubungkan --</option>
        ${(appState.targets || []).map((t) => `<option value="${escapeHTML(t.id)}" ${targetId === t.id ? 'selected' : ''}>${escapeHTML(t.title)}</option>`).join('')}
      </select>
    </div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">Kategori</label>
        <select name="category" class="select">${categoryOptions(existing ? existing.category : tg0 ? tg0.category : 'produksi')}</select></div>
      <div class="form-group"><label class="form-label">Market</label>
        <select name="marketId" class="select">${marketOptions(existing ? existing.marketId : tg0 ? tg0.marketId : '')}</select></div>
    </div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">PIC (penanggung jawab)</label>
        <select name="pic" class="select">${personSelectOptions(existing ? existing.pic : currentUser.id)}</select></div>
      <div class="form-group"><label class="form-label">⏰ Deadline</label>
        <input name="deadline" type="date" class="input" value="${existing ? existing.deadline || '' : ''}" /></div>
    </div>
    <div class="form-group">
      <label class="form-label">Deskripsi (opsional)</label>
      <textarea name="desc" class="textarea">${existing ? escapeHTML(existing.desc || '') : ''}</textarea>
    </div>`;
  openEntityModal(existing ? 'Edit KPI' : 'Tambah KPI', html, (fd) => {
    const data = {
      v: 2,
      title: fd.get('title').trim(),
      desc: fd.get('desc').trim(),
      targetId: fd.get('targetId') || '',
      category: fd.get('category'),
      marketId: fd.get('marketId') || '',
      pic: fd.get('pic'),
      deadline: fd.get('deadline') || '',
    };
    if (existing) Object.assign(existing, data);
    else appState.kpis.push({ id: uid('kpi'), ...data });
    syncToCloudIfConfigured();
    renderKPIs();
    renderWeeklyTasks();
    showToast('KPI disimpan');
  }, existing ? () => {
    appState.kpis = appState.kpis.filter((k) => k.id !== existing.id);
    [...appState.weeklyTasks, ...appState.dailyTasks].forEach((t) => { if (t.kpiId === existing.id) t.kpiId = ''; });
    syncToCloudIfConfigured();
    renderKPIs();
    renderWeeklyTasks();
    showToast('KPI dihapus (task-nya tetap ada)');
  } : null);
  // Kategori & market mengikuti target yang dipilih
  const form = document.getElementById('entity-form');
  form.querySelector('[name=targetId]').addEventListener('change', (e) => {
    const t = targetById(e.target.value);
    if (!t) return;
    form.querySelector('[name=category]').value = t.category || 'produksi';
    form.querySelector('[name=marketId]').value = t.marketId || '';
  });
}

function openMarketQuickModal() {
  const owners = (appState.users || []).filter((u) => u.role === 'admin' || u.role === 'koordinator');
  const used = getMarkets().map((m) => m.color);
  const color = MARKET_COLOR_PRESETS.find((c) => !used.includes(c)) || MARKET_COLOR_PRESETS[0];
  const html = `
    <div class="form-group"><label class="form-label">Nama Market</label>
      <input name="name" class="input" required placeholder="Contoh: Market A" /></div>
    <div class="form-group"><label class="form-label">Link (opsional)</label>
      <input name="url" class="input" placeholder="https://..." /></div>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
      <div class="form-group"><label class="form-label">Jenis</label>
        <select name="type" class="select"><option value="toko">Toko (seperti Etsy)</option><option value="komisi">Komisi (seperti VGen)</option></select></div>
      <div class="form-group"><label class="form-label">Pemilik / PIC market</label>
        <select name="ownerId" class="select">${owners.map((u) => `<option value="${escapeHTML(u.id)}">${escapeHTML(u.name)}</option>`).join('')}</select></div>
    </div>
    <input type="hidden" name="color" value="${color}" />`;
  openEntityModal('Tambah Market', html, (fd) => {
    appState.markets.push({
      id: uid('mk'),
      name: fd.get('name').trim(),
      url: fd.get('url').trim(),
      color: fd.get('color'),
      type: fd.get('type'),
      icon: '🛒',
      ownerId: fd.get('ownerId'),
    });
    marketConfigDraft = JSON.parse(JSON.stringify(getMarkets()));
    syncToCloudIfConfigured();
    renderAll();
    showToast('Market ditambahkan');
  });
}

function openRoutineModal(existing = null) {
  const html = `
    <div class="form-group">
      <label class="form-label">Judul Task Rutin Harian</label>
      <input name="title" class="input" required placeholder="Contoh: Cek antrian revisi klien" value="${existing ? escapeHTML(existing.title) : ''}" />
    </div>
    <div class="form-group">
      <label class="form-label">Catatan (Opsional)</label>
      <textarea name="desc" class="textarea">${existing ? escapeHTML(existing.desc || '') : ''}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Otomatis Muncul Untuk</label>
      <select name="assignee" class="select">${personSelectOptions(existing ? existing.assignee : currentUser.id)}</select>
    </div>
    ${existing ? '<p class="section-subtitle">Perubahan juga diterapkan ke task rutin hari ini yang belum dicentang.</p>' : ''}
  `;

  if (existing) {
    openEntityModal('Edit Template Task Rutin', html, (fd) => {
      existing.title = fd.get('title').trim();
      existing.desc = fd.get('desc').trim();
      assigneeFields(existing, fd.get('assignee'));
      // Task rutin hari ini yang belum selesai ikut diperbarui
      appState.dailyTasks.forEach((t) => {
        if (t.routineId === existing.id && t.date >= getTodayISO() && !t.done && !t.removed) {
          t.title = existing.title;
          t.desc = existing.desc;
          t.assignee = existing.assignee;
          t.role = existing.role;
        }
      });
      syncToCloudIfConfigured();
      renderRoutinesAndSettings();
      renderDailyTasks();
      showToast('Template rutin diperbarui');
    }, () => {
      appState.routineTemplates = appState.routineTemplates.filter((r) => r.id !== existing.id);
      syncToCloudIfConfigured();
      renderRoutinesAndSettings();
      showToast('Template rutin dihapus (task yang sudah dibuat tetap ada)');
    });
    return;
  }

  openEntityModal('Tambah Template Task Rutin', html, (fd) => {
    appState.routineTemplates.push(assigneeFields({
      id: uid('rt'),
      title: fd.get('title').trim(),
      desc: fd.get('desc').trim(),
      active: true,
    }, fd.get('assignee')));
    generateRoutinesForDate(selectedDate, true);
    syncToCloudIfConfigured();
    renderRoutinesAndSettings();
    renderDailyTasks();
    showToast('Template rutin ditambahkan');
  });
}

/* ==========================================================================
   Discord Report Generator & 1-Tap Copy
   ========================================================================== */

let reportGreeting = null;
let reportTab = 'task';

function allowedGreetings() {
  return GREETINGS_BY_ROLE[currentUser.role] || ['siang', 'sore'];
}

/** Salam otomatis menurut jam, disesuaikan dengan yang boleh dipakai role */
function defaultGreeting() {
  const h = new Date().getHours();
  const byTime = h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam';
  const allowed = allowedGreetings();
  if (allowed.includes(byTime)) return byTime;
  const idx = GREETINGS.indexOf(byTime);
  return allowed.slice().sort((a, b) => Math.abs(GREETINGS.indexOf(a) - idx) - Math.abs(GREETINGS.indexOf(b) - idx))[0];
}

function currentGreeting() {
  if (!reportGreeting || !allowedGreetings().includes(reportGreeting)) reportGreeting = defaultGreeting();
  return reportGreeting;
}

function templateKey(kind) {
  return `${kind}:${currentUser.id}`;
}

/** Template milik orang ini; kalau belum ada, pakai template lama yang pernah diubah, atau bawaan */
function getReportTemplate(kind) {
  const own = appState.discordTemplates && appState.discordTemplates[templateKey(kind)];
  if (typeof own === 'string' && own.trim()) return own;
  if (kind === 'task') {
    const legacy = appState.discordTemplates && appState.discordTemplates[currentUser.role];
    const legacyDefault = LEGACY_ROLE_TEMPLATES[currentUser.role];
    if (typeof legacy === 'string' && legacy.trim() && legacy !== legacyDefault) {
      return legacy.replace(/^Selamat (pagi|siang|sore|malam)/i, '{{salam}}');
    }
  }
  return DEFAULT_REPORT_TEMPLATES[kind];
}

function getOrderServices() {
  const list = appState.discordTemplates && appState.discordTemplates[`services:${currentUser.id}`];
  return Array.isArray(list) && list.length ? list : DEFAULT_ORDER_SERVICES;
}

function fillTemplate(tpl, vars) {
  let out = tpl;
  Object.keys(vars).forEach((k) => {
    out = out.split(`{{${k}}}`).join(vars[k]);
  });
  if (vars.total_earn != null) out = out.replace(/\{\{[a-z]+_total\}\}/g, vars.total_earn); // nama lama placeholder total di template tersimpan
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

function baseVars() {
  const g = currentGreeting();
  return {
    salam: `Selamat ${g}`,
    nama: currentUser.name,
    tanggal: formatDateIndo(selectedDate),
    bulan: formatMonthIndo(selectedDate),
    role: roleShortLabel(currentUser.role),
  };
}

function reportMarkets() {
  const mine = getOrderedMarkets().mine;
  if (isKoordinator()) {
    const pick = appState.discordTemplates && appState.discordTemplates[`marketpick:${currentUser.id}`];
    if (Array.isArray(pick)) return getMarkets().filter((m) => pick.includes(m.id));
    return mine.length ? mine : getMarkets();
  }
  return mine;
}

/* ---------- Timeline Tim (Koordinator, pagi) ---------- */
function timelineMembers() {
  return sortPeople((appState.users || []).filter((u) => u.role !== 'koordinator'));
}

function timelinePick() {
  const pick = appState.discordTemplates && appState.discordTemplates[`timelinepick:${currentUser.id}`];
  return Array.isArray(pick) ? pick : timelineMembers().map((u) => u.id);
}

function buildTimelineReport() {
  const pick = timelinePick();
  const blocks = sortPeople((appState.users || []).filter((u) => pick.includes(u.id))).map((u) => {
    const tasks = byOrder(liveDaily().filter((t) => t.date === selectedDate && t.assignee === u.id));
    const lines = tasks.length ? tasks.map((t, i) => `${i + 1}. ${t.title}`).join('\n') : '1. (belum ada task)';
    return `${u.name}:\n${lines}`;
  });
  return fillTemplate(getReportTemplate('timeline'), {
    ...baseVars(),
    timeline_tim: blocks.length ? blocks.join('\n\n') : '(belum ada anggota dipilih)',
  });
}

function renderPickList(boxId, items, selected, storeKey) {
  const box = document.getElementById(boxId);
  box.innerHTML = items
    .map((it) => `<label><input type="checkbox" value="${escapeHTML(it.id)}" ${selected.includes(it.id) ? 'checked' : ''} /> ${escapeHTML(it.label)}</label>`)
    .join('') || '<span class="section-subtitle">Belum ada data.</span>';
  box.querySelectorAll('input').forEach((cb) =>
    cb.addEventListener('change', () => {
      appState.discordTemplates[storeKey] = [...box.querySelectorAll('input:checked')].map((x) => x.value);
      syncToCloudIfConfigured();
      refreshDiscordPreview();
    })
  );
}

/* Catatan task disimpan per hari, supaya task yang berlanjut ke besok tidak mengulang catatan kemarin di laporan */
function setTaskNote(task, text) {
  const notes = { ...task.notes };
  if (text.trim()) notes[task.date] = text.trim();
  else delete notes[task.date];
  task.notes = notes;
}
/* Tiap baris menjadi poin "* " yang dikenali Discord dan WhatsApp. Bintang yang sudah ada dibiarkan; *tebal* bukan poin */
function notePoints(text) {
  return text.split('\n').filter((l) => l.trim()).map((l) => {
    const [, indent, body] = l.match(/^(\s*)(.*?)\s*$/);
    const m = body.match(/^(?:\*\s+|[-•]\s*|\*(?=[^*]+$))(.+)$/);
    return `${indent}* ${m ? m[1] : body}`;
  }).join('\n');
}
function reportNotes(tasks, general) {
  const taskNotes = tasks.map((t) => t.notes?.[t.date]).filter(Boolean);
  if (!taskNotes.length) return general?.trim() || '-';
  return [general || '', ...taskNotes].map(notePoints).filter(Boolean).join('\n');
}

function buildTaskReport() {
  const tasks = byOrder(liveDaily().filter((t) => t.date === selectedDate && t.assignee === currentUser.id));
  const notes = getNotesForDate(selectedDate);
  return fillTemplate(getReportTemplate('task'), {
    ...baseVars(),
    todo_numbered: tasks.length
      ? tasks.map((t, idx) => `${idx + 1}. ${t.title} ${reportTaskMark(t)}`.trimEnd()).join('\n')
      : '1. (Belum ada task hari ini)',
    catatan: reportNotes(tasks, notes.catatan),
    challenge: notes.challenge?.trim() || '-',
    // template lama yang masih memuat market tetap berjalan
    market_blocks: '',
    total_earn: String(Math.round(getStudioTotal(getMarketForDate(selectedDate)) * 100) / 100),
  });
}

function buildMarketReport() {
  const data = getMarketForDate(selectedDate);
  const monthName = formatMonthIndo(selectedDate);
  const markets = reportMarkets();
  return fillTemplate(getReportTemplate('market'), {
    ...baseVars(),
    market_blocks: markets.length
      ? markets.map((mk) => buildMarketBlock(mk, data[mk.id], monthName)).join('\n\n')
      : '(Belum ada market yang kamu pegang)',
    total_earn: String(Math.round(getStudioTotal(data) * 100) / 100),
  });
}

function buildOrderReport() {
  const mk = getMarkets().find((m) => m.id === document.getElementById('order-market').value);
  const nominalRaw = document.getElementById('order-nominal').value;
  const nominal = nominalRaw === '' ? '…' : String(Math.round(Number(nominalRaw) * 100) / 100);
  return fillTemplate(getReportTemplate('order'), {
    ...baseVars(),
    market: mk ? mk.name : '…',
    layanan: document.getElementById('order-service').value || '…',
    nominal,
  });
}

/* Dipertahankan untuk kode lama: laporan task */
function buildDiscordReportText() {
  return buildTaskReport();
}

/* Format blok market: semua market memakai tanda yang sama
   (CHAT & EARN pakai "•", detail ORDER pakai kutipan ">") */
function buildMarketBlock(mk, v, monthName) {
  const head = `*${mk.name}* ${mk.url || ''}`.trim();
  const order =
    mk.type === 'komisi'
      ? [['New Request', v.newRequest], ['New Order', v.newOrder], ['On Progress', v.onProgress], ['Delivered', v.delivered], ['Completed', v.completed]]
      : [['New Order', v.newOrder], ['On Progress', v.onProgress], ['Delivered', v.delivered], ['Completed', v.completed], ['Cancelled', v.cancelled]];
  const parts = [head];
  if (mk.type === 'komisi') {
    parts.push('', '📩 CHAT:', `• New chat: ${v.newChat} (${monthName}: ${v.newChatMonth || 0})`, `• On going chat: ${v.ongoingChat}`, '');
  }
  const mval = { 'New Request': v.newRequestMonth, 'New Order': v.newOrderMonth, Delivered: v.deliveredMonth };
  parts.push('📥 ORDER:', ...order.map(([label, val]) => `> ${label}: ${val}${mval[label] !== undefined ? ` (${monthName}: ${mval[label]})` : ''}`));
  parts.push('', '💵 EARN :', `• Today: $${v.earnToday}`, `• ${monthName}: $${v.earnMonth}`);
  if (mk.shop) parts.push('', '🛍️ SHOP (asset digital):', `• Terjual hari ini: ${v.shopSold || 0}`, `• Terjual ${monthName}: ${v.shopSoldMonth || 0}`, `• Earn today: $${v.shopEarnToday || 0}`, `• ${monthName}: $${v.shopEarnMonth || 0}`);
  return parts.join('\n');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Cadangan untuk browser HP lama / bukan https
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

function renderGreetingPills() {
  const box = document.getElementById('greeting-pills');
  const cur = currentGreeting();
  box.innerHTML = allowedGreetings()
    .map((g) => `<button type="button" class="filter-pill ${g === cur ? 'active' : ''}" data-greeting="${g}">${g[0].toUpperCase() + g.slice(1)}</button>`)
    .join('');
  box.querySelectorAll('[data-greeting]').forEach((b) =>
    b.addEventListener('click', () => {
      reportGreeting = b.dataset.greeting;
      renderGreetingPills();
      refreshDiscordPreview();
    })
  );
}

function fillOrderSelects() {
  const mSel = document.getElementById('order-market');
  const prevM = mSel.value;
  const markets = reportMarkets();
  mSel.innerHTML = markets.map((m) => `<option value="${escapeHTML(m.id)}">${escapeHTML(m.name)}</option>`).join('')
    || '<option value="">(belum ada market)</option>';
  if (markets.some((m) => m.id === prevM)) mSel.value = prevM;
  const sSel = document.getElementById('order-service');
  const prevS = sSel.value;
  const services = getOrderServices();
  sSel.innerHTML = services.map((x) => `<option value="${escapeHTML(x)}">${escapeHTML(x)}</option>`).join('');
  if (services.includes(prevS)) sSel.value = prevS;
  document.getElementById('order-services-input').value = services.join('\n');
}

function refreshDiscordPreview() {
  if (reportTab === 'timeline') document.getElementById('preview-timeline').textContent = buildTimelineReport();
  if (reportTab === 'task') document.getElementById('preview-task').textContent = buildTaskReport();
  if (reportTab === 'market') document.getElementById('preview-market').textContent = buildMarketReport();
  if (reportTab === 'order') document.getElementById('preview-order').textContent = buildOrderReport();
}

function showTemplateEditor() {
  const kind = document.getElementById('template-kind').value;
  document.getElementById('discord-template-input').value = getReportTemplate(kind);
  document.getElementById('template-vars').innerHTML =
    'Variabel: ' + TEMPLATE_VARS[kind].map((v) => `<code>{{${v}}}</code>`).join(', ') +
    '<br>Template ini milikmu sendiri; anggota lain punya template masing-masing.';
}

function setReportTab(tab) {
  const market = canAccessMarket();
  if (!market && (tab === 'market' || tab === 'order')) tab = 'task';
  if (!isKoordinator() && tab === 'timeline') tab = 'task';
  // Timeline pagi memakai "Selamat pagi"; keluar dari timeline kembali ke salam sesuai jam.
  // Pindah antar tab lain tidak mengubah salam yang sudah dipilih.
  if (tab === 'timeline' && reportTab !== 'timeline') {
    reportGreeting = allowedGreetings().includes('pagi') ? 'pagi' : defaultGreeting();
    renderGreetingPills();
  } else if (reportTab === 'timeline' && tab !== 'timeline' && tab !== 'template') {
    reportGreeting = defaultGreeting();
    renderGreetingPills();
  }
  reportTab = tab;
  if (tab === 'timeline') {
    renderPickList('timeline-pick', timelineMembers().map((u) => ({ id: u.id, label: `${u.name} · ${roleShortLabel(u.role)}` })), timelinePick(), `timelinepick:${currentUser.id}`);
  }
  if (tab === 'market' && isKoordinator()) {
    renderPickList('market-pick', getMarkets().map((m) => ({ id: m.id, label: `${m.icon || '🛒'} ${m.name}` })), reportMarkets().map((m) => m.id), `marketpick:${currentUser.id}`);
  }
  document.getElementById('market-report-hint').textContent = isKoordinator()
    ? 'Centang market yang ingin dilaporkan (misalnya untuk grup mentor). Pilihan tersimpan.'
    : 'Berisi market yang kamu pegang. Pastikan angkanya sudah diisi & disimpan di halaman Laporan Market.';
  document.querySelectorAll('[data-report-tab]').forEach((b) => b.classList.toggle('active', b.dataset.reportTab === tab));
  document.querySelectorAll('.report-pane').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== tab));
  document.getElementById('greeting-row').classList.toggle('hidden', tab === 'template');
  if (tab === 'order') fillOrderSelects();
  if (tab === 'template') showTemplateEditor();
  updateCopyLabels();
  refreshDiscordPreview();
}

function openDiscordModal(tab = 'task') {
  renderMarketAndNotes();
  const market = canAccessMarket();
  const koor = isKoordinator();
  document.querySelectorAll('#discord-modal .market-only').forEach((el) => {
    el.classList.toggle('hidden', !market);
    if (el.tagName === 'OPTION') el.disabled = !market;
  });
  document.querySelectorAll('#discord-modal .koor-only').forEach((el) => {
    el.classList.toggle('hidden', !koor);
    if (el.tagName === 'OPTION') el.disabled = !koor;
  });
  // "auto": Koordinator di pagi hari langsung ke Timeline Tim
  if (tab === 'auto') tab = koor && new Date().getHours() < 11 ? 'timeline' : 'task';
  if (tab === 'preview') tab = 'task';
  reportGreeting = tab === 'timeline' && allowedGreetings().includes('pagi') ? 'pagi' : defaultGreeting();
  renderGreetingPills();
  document.getElementById('discord-modal').classList.remove('hidden');
  reportTab = tab;
  setReportTab(tab);
}

/* ---------- Copy lalu buka channel Discord ---------- */
const DISCORD_APP_KEY = 'studio_task_hub_discord_app_v1';

function teamChannels() {
  const c = appState.discordTemplates && appState.discordTemplates['channels:team'];
  return c && typeof c === 'object' ? c : {};
}

/** Nomor WhatsApp mentor (boleh kosong → pilih grup/kontak di WhatsApp) */
function mentorWa() {
  const c = appState.discordTemplates && appState.discordTemplates[`channels:${currentUser.id}`];
  return isKoordinator() && c && c.mentorWa ? c.mentorWa : '';
}

function normalizeWa(num) {
  let d = String(num || '').replace(/[^\d]/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  return d;
}

/** Buka WhatsApp dengan teks laporan sudah terisi */
function whatsappUrl(text) {
  const phone = mentorWa();
  const t = encodeURIComponent(text);
  return phone ? `https://wa.me/${phone}?text=${t}` : `https://api.whatsapp.com/send?text=${t}`;
}

/** Link channel untuk jenis laporan: task/timeline → studio, market → market, order → order/market, mentor */
function channelFor(kind) {
  const c = teamChannels();
  if (kind === 'task' || kind === 'timeline') return c.studio || '';
  if (kind === 'market') return c.market || '';
  if (kind === 'order') return c.order || c.market || '';
  return '';
}

function isDiscordLink(url) {
  return /^(https:\/\/(www\.|ptb\.|canary\.)?discord(app)?\.com\/channels\/(\d+|@me)\/\d+|discord:\/\/)/.test(url || '');
}

function openDiscordChannel(url) {
  if (!url) return;
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(url)) {
    window.open(url, '_blank', 'noopener');
    return;
  }
  let target = url;
  // Mode aplikasi desktop: https://discord.com/channels/... → discord://-/channels/...
  if (localStorage.getItem(DISCORD_APP_KEY) === 'on') {
    target = url.replace(/^https:\/\/(www\.|ptb\.|canary\.)?discord(app)?\.com\//, 'discord://-/');
  }
  const w = window.open(target, '_blank', 'noopener');
  if (!w && target.startsWith('discord://')) location.href = target;
}

/** Copy teks; kalau channel diatur, Discord langsung dibuka di channel tersebut */
/* Buka Discord / WhatsApp otomatis dimatikan (v21) — cukup copy biasa */
const AUTO_OPEN_CHANNELS = false;

async function copyReport(text, label, kind = null) {
  const url = !AUTO_OPEN_CHANNELS ? '' : kind === 'mentor' ? whatsappUrl(text) : kind ? channelFor(kind) : '';
  const copying = copyText(text); // mulai copy selagi halaman masih aktif
  if (url) openDiscordChannel(url); // dibuka dalam klik yang sama supaya tidak diblokir browser
  const ok = await copying;
  if (!ok) showToast('Gagal copy otomatis — salin manual dari preview');
  else if (kind === 'mentor') showToast('WhatsApp dibuka dengan laporan sudah terisi — pilih grup mentor lalu kirim');
  else showToast(url ? `${label} di-copy 📋 — tinggal tempel di Discord` : `${label} berhasil di-copy! 📋`);
  return ok;
}

function updateCopyLabels() {
  const set = (id, kind, plain, withCh) => {
    const el = document.getElementById(id);
    if (el) el.textContent = AUTO_OPEN_CHANNELS && channelFor(kind) ? withCh : plain;
  };
  set('copy-timeline-btn', 'timeline', '📋 Copy Timeline Tim', '📋 Copy & Buka Discord');
  set('copy-task-btn', 'task', '📋 Simpan & Copy', '📋 Simpan, Copy & Buka Discord');
  set('copy-market-btn', 'market', '📋 Copy Laporan Market', '📋 Copy & Buka Channel Market');
  set('copy-order-btn', 'order', '📋 Copy Pengumuman Order', '📋 Copy & Buka Discord');
  const mentorBtn = document.getElementById('copy-mentor-btn');
  if (mentorBtn) mentorBtn.classList.toggle('hidden', !AUTO_OPEN_CHANNELS || !isKoordinator());
}

function renderChannelSettings() {
  document.getElementById('discord-channel-panel').classList.toggle('hidden', !AUTO_OPEN_CHANNELS);
  if (!AUTO_OPEN_CHANNELS) return;
  const koor = isKoordinator() && !guestMode;
  const c = teamChannels();
  document.getElementById('channel-fields').classList.toggle('hidden', !koor);
  const ro = document.getElementById('channel-readonly');
  ro.classList.toggle('hidden', koor);
  if (koor) {
    document.getElementById('ch-studio').value = c.studio || '';
    document.getElementById('ch-market').value = c.market || '';
    document.getElementById('ch-order').value = c.order || '';
    document.getElementById('ch-mentor-wa').value = mentorWa();
  } else {
    const rows = [
      ['Update studio', c.studio],
      ...(canAccessMarket() ? [['Laporan market', c.market], ['Order masuk', c.order || c.market]] : []),
    ];
    ro.innerHTML = rows.map(([n, v]) => `${n}: ${v ? '✅ sudah diatur' : '— belum diatur Koordinator'}`).join('<br>');
  }
  document.getElementById('discord-app-mode').checked = localStorage.getItem(DISCORD_APP_KEY) === 'on';
}

function saveChannels() {
  const msg = document.getElementById('channel-msg');
  const vals = {};
  let bad = '';
  ['studio', 'market', 'order'].forEach((k) => {
    const v = document.getElementById(`ch-${k}`).value.trim();
    if (v && !isDiscordLink(v)) bad = bad || k;
    vals[k] = v;
  });
  if (bad) {
    msg.textContent = 'Link harus berupa link channel Discord, contoh: https://discord.com/channels/123…/456…';
    msg.className = 'form-hint hint-error';
    return;
  }
  appState.discordTemplates['channels:team'] = { studio: vals.studio, market: vals.market, order: vals.order };
  const wa = normalizeWa(document.getElementById('ch-mentor-wa').value);
  if (wa && (wa.length < 9 || wa.length > 15)) {
    msg.textContent = 'Nomor WhatsApp mentor sepertinya belum lengkap.';
    msg.className = 'form-hint hint-error';
    return;
  }
  document.getElementById('ch-mentor-wa').value = wa;
  appState.discordTemplates[`channels:${currentUser.id}`] = { mentorWa: wa };
  syncToCloudIfConfigured();
  msg.textContent = '✅ Channel disimpan & berlaku untuk seluruh tim.';
  msg.className = 'form-hint hint-ok';
}

/* ==========================================================================
   Authentication & Initialization
   ========================================================================== */

function escapeHTML(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function handleLogin(e) {
  e.preventDefault();
  const idInput = document.getElementById('login-id').value.trim().toLowerCase();
  const passInput = document.getElementById('login-password').value.trim(); // spasi dari keyboard HP diabaikan
  const errEl = document.getElementById('login-error');
  errEl.classList.add('hidden');

  const passHash = await hashPassword(passInput);
  const submitBtn = document.querySelector('#login-form button[type=submit]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Memeriksa...';
  const result = await loginViaSheets(idInput, passHash);
  submitBtn.disabled = false;
  submitBtn.textContent = 'Masuk ke Dashboard';

  if (result.mode === 'empty') {
    showSetupForm(true);
    return;
  }

  let matched = null;
  if (result.mode === 'server') {
    matched = result.user;
  } else if (result.mode === 'local') {
    matched = appState.users.find(
      (u) => (u.id.toLowerCase() === idInput || u.masuk === idInput) && u.passwordHash === passHash
    );
  }

  if (!matched && !getSheetsUrl()) {
    errEl.textContent = 'Perangkat ini belum tersambung ke database tim, jadi akunmu belum dikenali. Buka link undangan dari Koordinator, atau tekan 🏢 Database · Ganti di bawah lalu tempel alamat database tim.';
    errEl.classList.remove('hidden');
    document.getElementById('team-box')?.classList.remove('hidden');
    return;
  }
  if (!matched) {
    errEl.textContent = result.mode === 'denied'
      ? 'User ID atau password salah. Tekan 👁 untuk cek ejaannya. Kalau lupa, minta Koordinator mengganti password-mu.'
      : 'User ID atau password salah. Tekan 👁 untuk cek ejaannya.';
    errEl.classList.remove('hidden');
    return;
  }

  currentUser = { id: matched.id, name: matched.name, role: matched.role };
  setSession(currentUser, passHash);
  if (result.offline) showToast('Offline: masuk dengan data di perangkat ini.');

  generateRoutinesForDate(getTodayISO(), true);
  enterApp();
  scheduleSync(300);
}

function migrateLegacyNotes() {
  Object.keys(appState.notesByDate || {}).forEach((k) => {
    if (k.includes('|')) return;
    const mine = `${k}|${currentUser.id}`;
    if (!appState.notesByDate[mine]) appState.notesByDate[mine] = appState.notesByDate[k];
    delete appState.notesByDate[k];
  });
}

function enterApp() {
  setSyncStatus(describeLastSync(), 'saved');
  migrateLegacyNotes();
  promoteScheduledTasks();
  if (!getSheetsUrl() && simpanGunung()) saveLocalState();
  if (!getSheetsUrl()) carryOverUnfinished(); // mode lokal; dengan Sheets, dijalankan setelah data server ditarik
  setSyncStatus(describeLastSync());
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('daily-date-picker').value = selectedDate;
  renderAll();
  switchTab('daily');
}

function logout() {
  if (guestMode) {
    location.reload(); // keluar Mode Tamu: kembali ke data asli
    return;
  }
  closeDrawer();
  currentUser = null;
  localStorage.removeItem(SESSION_KEY);
  clearTimeout(syncTimer);
  document.getElementById('login-password').value = '';
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-view').classList.remove('hidden');
}

async function init() {
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(savedTheme);

  // Link undangan tim: ?db=<URL Apps Script>
  const params = new URLSearchParams(location.search);
  const dbParam = params.get('db');
  if (dbParam && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(dbParam) && dbParam !== getSheetsUrl()) {
    await switchTeam(dbParam);
  }
  if (dbParam) history.replaceState(null, '', location.pathname);

  // Alamat database tidak lagi ditulis di kode publik: perangkat yang dulu tersambung ke database bawaan
  // memakai alamat terakhirnya, jadi tetap tersambung tanpa perlu menempel ulang.
  if (!defaultSheetsUrl() && localStorage.getItem(SHEETS_URL_KEY) === null) {
    const last = localStorage.getItem(LAST_DB_KEY);
    if (last && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(last)) localStorage.setItem(SHEETS_URL_KEY, last);
  }
  // Server data dipindah (alamat bawaan berganti): buang data lokal lama supaya tidak menimpa server baru
  {
    const curDb = getSheetsUrl();
    const ov = localStorage.getItem(SHEETS_URL_KEY);
    const lastDb = localStorage.getItem(LAST_DB_KEY) ?? (ov !== null ? ov : null);
    if (curDb && lastDb && lastDb !== curDb && localStorage.getItem(STORAGE_KEY)) {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LAST_SYNC_KEY);
      saveSnapshot(null);
      appState = ensureStateShape(await createEmptyState());
      saveLocalState();
      window.__dbMoved = true;
    }
    if (curDb) localStorage.setItem(LAST_DB_KEY, curDb);
  }

  const existing = loadLocalState();
  if (existing) {
    appState = existing;
  } else {
    appState = ensureStateShape(await createDefaultState());
    saveLocalState();
  }

  document.getElementById('login-mode-label').textContent = getSheetsUrl()
    ? '☁️ Tersambung Google Sheets'
    : 'Mode: Lokal';

  if (window.__dbMoved) setTimeout(() => showToast('Data tim dipindahkan ke server baru. Silakan masuk lagi 🔄'), 400);

  // minta browser menyimpan data aplikasi secara permanen (tidak dihapus otomatis saat penyimpanan penuh / lama tidak dibuka)
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* abaikan */ }

  const sessionRaw = localStorage.getItem(SESSION_KEY);
  if (sessionRaw) {
    let parsed = null;
    try { parsed = JSON.parse(sessionRaw); } catch { localStorage.removeItem(SESSION_KEY); }
    if (parsed) {
      let valid = parsed.hash && appState.users.find((u) => u.id === parsed.id);
      if (!valid && parsed.hash && getSheetsUrl()) {
        // Data lokal kosong/hilang (mis. penyimpanan penuh): pulihkan dari server pakai sesi yang tersimpan
        const res = await loginViaSheets(parsed.id, parsed.hash);
        if (res.mode === 'server' && res.user) valid = res.user;
      }
      if (valid) {
        currentUser = { id: valid.id, name: valid.name, role: valid.role };
        // Error tampilan TIDAK boleh menghapus sesi login (dulu bisa memaksa login ulang tiap refresh)
        try {
          generateRoutinesForDate(getTodayISO(), true);
          enterApp();
        } catch (err) {
          console.error('Gagal menampilkan aplikasi saat membuka ulang:', err);
          showToast('Ada masalah saat menampilkan data. Tekan tombol muat ulang 🔄.');
        }
        scheduleSync(200);
      } else {
        localStorage.removeItem(SESSION_KEY); // sesi versi lama: login ulang sekali
      }
    }
  }

  const chipBtn = document.getElementById('sync-chip');
  if (chipBtn) chipBtn.addEventListener('click', () => refreshNow());

  // Tarik data terbaru saat aplikasi dibuka lagi, saat online, dan tiap 60 detik
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleSync(150);
  });
  window.addEventListener('online', () => scheduleSync(150));
  // tetap menarik data saat jendela tidak aktif (agar notifikasi perangkat muncul); lebih jarang supaya hemat
  let bgTick = 0;
  setInterval(() => {
    // jeda acak kecil: perangkat tim tidak menyinkron persis bersamaan
    const j = Math.floor(Math.random() * 8000);
    if (document.visibilityState === 'visible') scheduleSync(j);
    else if (++bgTick % 2 === 0) scheduleSync(j);
  }, 60000);
  // klik notifikasi perangkat → buka kartu
  const openFromNotif = (d) => {
    if (!d || !currentUser) return;
    const card = (appState.wfCards || []).find((c) => c.id === d.card);
    if (card) { switchTab('workflow'); openCardModal(card, d.tab || ''); }
  };
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'notif-open') openFromNotif(e.data.data); });
  setTimeout(() => {
    const h = location.hash;
    if (/^#card=/.test(h)) openFromNotif({ card: decodeURIComponent(h.slice(6)) });
    if (h) history.replaceState(null, '', location.pathname + location.search);
  }, 1500);
  document.addEventListener('click', () => {
    if (needsRender && !isUserBusy()) safeRenderAfterSync();
  });

  // Timeline
  document.getElementById('tl-date').addEventListener('change', (e) => {
    setTlDate(e.target.value || getTodayISO());
    renderTimeline();
  });
  document.getElementById('tl-prev').addEventListener('click', () => { setTlDate(addDaysISO(tlDate || getTodayISO(), -1)); renderTimeline(); });
  document.getElementById('tl-next').addEventListener('click', () => { setTlDate(addDaysISO(tlDate || getTodayISO(), 1)); renderTimeline(); });
  document.getElementById('tl-today').addEventListener('click', () => { setTlDate(getTodayISO()); renderTimeline(); });
  const shiftMonth = (n) => {
    const [yy, mm] = (tlMonth || getTodayISO().slice(0, 7)).split('-').map(Number);
    const dt = new Date(yy, mm - 1 + n, 1);
    tlMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    renderCalendar();
  };
  document.getElementById('cal-prev').addEventListener('click', () => shiftMonth(-1));
  document.getElementById('cal-next').addEventListener('click', () => shiftMonth(1));
  document.getElementById('cal-label').addEventListener('click', () => { setTlDate(getTodayISO()); renderTimeline(); });
  document.getElementById('tl-add-btn').addEventListener('click', () => {
    const d = tlDate && tlDate > getTodayISO() ? tlDate : addDaysISO(getTodayISO(), 1);
    openWeeklyModal(null, null, '', d);
  });

  // Jam & pengingat
  tickClock();
  setInterval(tickClock, 1000);
  setInterval(checkReminders, 15000);
  setTimeout(checkReminders, 3000);
  document.getElementById('reminder-later-btn').addEventListener('click', hideReminder);
  document.getElementById('reminder-open-btn').addEventListener('click', () => {
    hideReminder();
    if (!currentUser) return;
    openDiscordModal('task');
    if (activeReminder && allowedGreetings().includes(activeReminder.greeting)) {
      reportGreeting = activeReminder.greeting;
      renderGreetingPills();
      refreshDiscordPreview();
    }
  });
  document.getElementById('reminder-enabled').addEventListener('change', (e) => {
    localStorage.setItem(REMINDER_KEY, e.target.checked ? 'on' : 'off');
    showToast(e.target.checked ? 'Pengingat aktif' : 'Pengingat dimatikan di perangkat ini');
  });
  document.getElementById('notif-permission-btn').addEventListener('click', async () => {
    if (!('Notification' in window)) return showToast('Browser ini tidak mendukung notifikasi');
    await Notification.requestPermission();
    renderReminderSettings();
  });
  document.getElementById('reminder-test-btn').addEventListener('click', () => showReminder(REMINDERS[new Date().getHours() < 14 ? 0 : 1]));
  document.getElementById('notif-test-btn')?.addEventListener('click', () => {
    if (!('Notification' in window)) return showToast('Browser ini tidak mendukung notifikasi');
    if (Notification.permission !== 'granted') return showToast('Izinkan notifikasi dulu (tombol 🔔 Izinkan Notifikasi)');
    showToast('Notifikasi tes dikirim dalam 5 detik — pindah ke jendela lain untuk melihatnya');
    setTimeout(() => osNotify('🔔 Tes notifikasi Studio Task Hub', 'Kalau ini muncul, notifikasi perangkat sudah berjalan.', 'test-' + Date.now()), 5000);
  });

  // Ikon mata di kolom password
  enhancePasswordInputs();
  new MutationObserver(() => enhancePasswordInputs()).observe(document.body, { childList: true, subtree: true });
  document.getElementById('save-my-pass-btn').addEventListener('click', changeMyPassword);

  // Mode Tamu, ganti database tim, akun Koordinator pertama, anggota
  updateTeamLabel();
  document.getElementById('guest-toggle-btn').addEventListener('click', () =>
    document.getElementById('guest-roles').classList.toggle('hidden')
  );
  document.querySelectorAll('[data-guest-role]').forEach((b) =>
    b.addEventListener('click', () => enterGuestMode(b.dataset.guestRole))
  );
  document.getElementById('guest-exit-btn').addEventListener('click', logout);
  document.getElementById('team-toggle-btn').addEventListener('click', () => {
    document.getElementById('team-box').classList.toggle('hidden');
    document.getElementById('team-url-input').value = getSheetsUrl() === defaultSheetsUrl() ? '' : getSheetsUrl();
  });
  document.getElementById('team-save-btn').addEventListener('click', async () => {
    const url = document.getElementById('team-url-input').value.trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
      showToast('URL harus berbentuk https://script.google.com/macros/s/…/exec');
      return;
    }
    await switchTeam(url);
    document.getElementById('team-box').classList.add('hidden');
    showToast('Database tim diganti. Silakan login.');
  });
  document.getElementById('team-default-btn').addEventListener('click', async () => {
    await switchTeam('');
    document.getElementById('team-box').classList.add('hidden');
    showToast('Kembali ke database tim bawaan.');
  });
  document.getElementById('setup-form').addEventListener('submit', createFirstKoordinator);
  document.getElementById('setup-cancel').addEventListener('click', () => showSetupForm(false));
  document.getElementById('add-member-btn').addEventListener('click', addMember);

  // Auth & Theme
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('login-theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);
  document.getElementById('logout-btn').addEventListener('click', logout);

  // Hamburger Drawer
  document.getElementById('menu-toggle-btn').addEventListener('click', openDrawer);
  document.getElementById('close-drawer-btn').addEventListener('click', closeDrawer);
  document.getElementById('drawer-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'drawer-backdrop') closeDrawer();
  });
  document.querySelectorAll('.drawer-item, .side-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // View Style Switcher
  document.getElementById('style-cards-btn').addEventListener('click', () => setViewStyle('cards'));
  document.getElementById('style-poker-btn').addEventListener('click', () => setViewStyle('poker'));

  // Daily Controls
  document.getElementById('daily-date-picker').addEventListener('change', (e) => {
    selectedDate = e.target.value || getTodayISO();
    renderDailyTasks();
    renderMarketAndNotes();
  });

  document.getElementById('open-market-quick-btn').addEventListener('click', () => {
    document.getElementById('daily-options-popover').classList.add('hidden');
    switchTab('market');
  });
  document.getElementById('run-routine-btn').addEventListener('click', () => {
    generateRoutinesForDate(selectedDate, false);
    renderDailyTasks();
  });

  // Non-blocking Popover Card for Opsi & Filter
  const dailyOptionsPopover = document.getElementById('daily-options-popover');
  const openOptionsBtn = document.getElementById('open-daily-options-btn');
  openOptionsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dailyOptionsPopover.classList.toggle('hidden');
  });
  document.getElementById('close-daily-options-modal').addEventListener('click', () => {
    dailyOptionsPopover.classList.add('hidden');
  });
  document.addEventListener('click', (e) => {
    if (
      !dailyOptionsPopover.classList.contains('hidden') &&
      !dailyOptionsPopover.contains(e.target) &&
      e.target !== openOptionsBtn
    ) {
      dailyOptionsPopover.classList.add('hidden');
    }
  });

  document.querySelectorAll('[data-status-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dailyStatusFilter = btn.dataset.statusFilter;
      document.querySelectorAll('[data-status-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderDailyTasks();
    });
  });

  document.getElementById('add-daily-btn').addEventListener('click', () => openDailyModal());
  document.getElementById('add-weekly-btn').addEventListener('click', () => openWeeklyModal());
  document.getElementById('add-kpi-btn').addEventListener('click', () => openKPIModal());
  setupExpandableTextareas();
  setupBell();
  document.getElementById('add-target-btn').addEventListener('click', () => openTargetModal());
  document.getElementById('wf-add-card-btn').addEventListener('click', () => openCardModal());
  document.getElementById('wf-add-stage-btn').addEventListener('click', () => openStageModal());
  document.getElementById('wf-freelancer-btn').addEventListener('click', openFreelancerModal);
  document.getElementById('wf-mine').addEventListener('change', (e) => { wfMine = e.target.checked; renderWorkflow(); });
  document.getElementById('tg-collapse-all').addEventListener('click', () => {
    const vis = (appState.targets || []).filter((tg) => targetVisible(tg));
    const all = vis.every((tg) => tgCollapsed.has(tg.id));
    vis.forEach((tg) => (all ? tgCollapsed.delete(tg.id) : tgCollapsed.add(tg.id)));
    saveTgCollapsed();
    renderKPIs();
  });
  document.getElementById('add-market-quick-btn').addEventListener('click', () => openMarketQuickModal());
  document.getElementById('wk-prev').addEventListener('click', () => { wkWeekStart = addDaysISO(wkWeekStart || weekStartOf(getTodayISO()), -7); renderWeeklyTasks(); });
  document.getElementById('wk-next').addEventListener('click', () => { wkWeekStart = addDaysISO(wkWeekStart || weekStartOf(getTodayISO()), 7); renderWeeklyTasks(); });
  document.getElementById('wk-label').addEventListener('click', () => { wkWeekStart = weekStartOf(getTodayISO()); renderWeeklyTasks(); });
  document.getElementById('add-routine-btn').addEventListener('click', () => openRoutineModal());

  // Market: simpan & tombol kembali (atas & bawah)
  document.getElementById('save-market-btn').addEventListener('click', saveMarket);
  document.getElementById('save-market-btn-bottom').addEventListener('click', saveMarket);
  document.getElementById('back-to-tasks-btn').addEventListener('click', () => switchTab('daily'));
  document.getElementById('back-to-tasks-btn-bottom').addEventListener('click', () => switchTab('daily'));

  // Pengaturan Market
  document.getElementById('add-market-btn').addEventListener('click', () => {
    const used = marketConfigDraft.map((m) => m.color);
    const color = MARKET_COLOR_PRESETS.find((c) => !used.includes(c)) || MARKET_COLOR_PRESETS[0];
    marketConfigDraft.push({ id: uid('mk'), name: '', url: '', color, type: 'toko', icon: '🛒', ownerId: '' });
    renderMarketConfigList();
    const inputs = document.querySelectorAll('#market-config-list .cfg-name');
    if (inputs.length) inputs[inputs.length - 1].focus();
  });
  document.getElementById('save-market-config-btn').addEventListener('click', saveMarketConfig);
  document.getElementById('add-storage-btn')?.addEventListener('click', () => { storageDraft.push({ id: uid('stg'), name: '', storageUrl: '', storageToken: '' }); renderStorageList(); });
  document.getElementById('save-storage-btn')?.addEventListener('click', saveStorageConfig);
  document.getElementById('storage-import-btn')?.addEventListener('click', () => {
    // pakai penyimpanan market yang sudah terpasang sebagai Drive 1, 2, … (tanpa pasang ulang)
    const seen = new Set();
    getMarkets().filter((m) => m.storageUrl && !seen.has(m.storageUrl) && seen.add(m.storageUrl)).forEach((m) => storageDraft.push({ id: uid('stg'), name: `Drive ${m.name}`, storageUrl: m.storageUrl, storageToken: m.storageToken || '' }));
    renderStorageList(); showToast('Diisi dari penyimpanan market. Klik 💾 Simpan Penyimpanan.');
  });

  // Entity Modal
  document.getElementById('close-entity-modal').addEventListener('click', closeEntityModal);
  document.getElementById('cancel-entity-modal').addEventListener('click', closeEntityModal);
  document.getElementById('delete-entity-btn').addEventListener('click', deleteFromEntityModal);
  document.getElementById('entity-form').addEventListener('submit', (e) => {
    e.preventDefault();
    let keepOpen = false;
    if (editingContext) {
      const ctx = editingContext;
      keepOpen = ctx(new FormData(e.target)) === false; // callback boleh mengembalikan false → modal tetap terbuka
      if (keepOpen && editingContext !== ctx) keepOpen = false;
    }
    if (!keepOpen) closeEntityModal();
  });

  // Laporan Discord: task, market, order masuk, template (per orang)
  document.getElementById('open-discord-hero-btn').addEventListener('click', () => openDiscordModal('auto'));
  document.getElementById('copy-timeline-btn').addEventListener('click', () => copyReport(buildTimelineReport(), 'Timeline tim', 'timeline'));
  document.getElementById('copy-mentor-btn').addEventListener('click', () => copyReport(buildMarketReport(), 'Laporan untuk mentor', 'mentor'));
  document.getElementById('save-channels-btn').addEventListener('click', saveChannels);
  document.getElementById('discord-app-mode').addEventListener('change', (e) => {
    localStorage.setItem(DISCORD_APP_KEY, e.target.checked ? 'on' : 'off');
    showToast(e.target.checked ? 'Discord dibuka lewat aplikasi desktop' : 'Discord dibuka lewat browser / aplikasi HP');
  });
  document.getElementById('open-discord-btn').addEventListener('click', () => {
    document.getElementById('daily-options-popover').classList.add('hidden');
    openDiscordModal('template');
  });
  document.getElementById('market-report-btn').addEventListener('click', () => {
    saveMarket();
    openDiscordModal('market');
  });
  const discordModal = document.getElementById('discord-modal');
  document.getElementById('close-discord-modal').addEventListener('click', () => discordModal.classList.add('hidden'));
  discordModal.addEventListener('click', (e) => {
    if (e.target === discordModal) discordModal.classList.add('hidden');
  });
  document.querySelectorAll('[data-report-tab]').forEach((b) =>
    b.addEventListener('click', () => setReportTab(b.dataset.reportTab))
  );
  ['side-notes', 'side-challenge'].forEach((id) => document.getElementById(id).addEventListener('input', onSideNotesInput));
  document.getElementById('side-market-open').addEventListener('click', () => switchTab('market'));
  wideMQ.addEventListener('change', () => currentUser && renderDailyTasks());
  ['daily-notes-input', 'daily-challenge-input'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => {
      appState.notesByDate[notesKey(selectedDate)] = {
        catatan: document.getElementById('daily-notes-input').value,
        challenge: document.getElementById('daily-challenge-input').value,
      };
      saveLocalState();
      refreshDiscordPreview();
      renderDailySide();
    });
  });
  // Deskripsi task panjang dipotong 2 baris; ketuk untuk lihat lengkap (tanpa mencentang task)
  document.addEventListener('click', (e) => {
    const d = e.target.closest('.task-desc, .poker-item-sub');
    if (!d) return;
    if (d.classList.contains('expanded') || d.scrollHeight > d.clientHeight + 2) {
      e.preventDefault();
      d.classList.toggle('expanded');
    }
  }, true);
  ['order-market', 'order-service', 'order-nominal'].forEach((id) =>
    document.getElementById(id).addEventListener('input', refreshDiscordPreview)
  );
  document.getElementById('save-notes-btn').addEventListener('click', () => {
    saveNotes();
    showToast('Catatan tersimpan 💾');
  });
  document.getElementById('copy-task-btn').addEventListener('click', async () => {
    saveNotes();
    if (await copyReport(buildTaskReport(), 'Laporan task', 'task')) discordModal.classList.add('hidden');
    else document.querySelector('.discord-preview-details').open = true;
  });
  document.getElementById('copy-market-btn').addEventListener('click', () => copyReport(buildMarketReport(), 'Laporan market', 'market'));
  document.getElementById('goto-market-btn').addEventListener('click', () => {
    discordModal.classList.add('hidden');
    switchTab('market');
  });
  document.getElementById('copy-order-btn').addEventListener('click', () => {
    if (document.getElementById('order-nominal').value === '') {
      showToast('Isi nominalnya dulu');
      document.getElementById('order-nominal').focus();
      return;
    }
    copyReport(buildOrderReport(), 'Pengumuman order', 'order');
  });
  document.getElementById('save-services-btn').addEventListener('click', () => {
    const list = document.getElementById('order-services-input').value
      .split('\n').map((x) => x.trim()).filter(Boolean);
    appState.discordTemplates[`services:${currentUser.id}`] = list.length ? list : DEFAULT_ORDER_SERVICES.slice();
    syncToCloudIfConfigured();
    fillOrderSelects();
    refreshDiscordPreview();
    showToast('Pilihan layanan disimpan');
  });
  document.getElementById('template-kind').addEventListener('change', showTemplateEditor);
  document.getElementById('save-discord-template-btn').addEventListener('click', () => {
    const kind = document.getElementById('template-kind').value;
    appState.discordTemplates[templateKey(kind)] = document.getElementById('discord-template-input').value;
    syncToCloudIfConfigured();
    showToast('Template disimpan (khusus milikmu)');
  });
  document.getElementById('reset-discord-template-btn').addEventListener('click', () => {
    document.getElementById('discord-template-input').value = DEFAULT_REPORT_TEMPLATES[document.getElementById('template-kind').value];
  });

  // Google Sheets & Demo Reset Settings
  document.getElementById('copy-invite-btn').addEventListener('click', async () => {
    const ok = await copyText(document.getElementById('invite-link-input').value);
    showToast(ok ? 'Link anggota di-copy 📋' : 'Gagal copy, salin manual dari kolomnya');
  });

  document.getElementById('sync-now-btn').addEventListener('click', () => runSync({ quiet: false }));

  document.getElementById('reset-demo-btn').addEventListener('click', async () => {
    if (getSheetsUrl() && !guestMode) {
      saveSnapshot(null);
      await runSync({ quiet: false });
      renderAll();
      return;
    }
    appState = await createDefaultState();
    saveLocalState();
    renderAll();
    showToast('Data demo lokal di-reset ke awal');
  });
}

// Tunggu brief.js, workflow2.js, dll. termuat: renderAll memakai fungsinya
document.addEventListener('DOMContentLoaded', init);

// PWA: supaya bisa dipasang di HP ("Tambahkan ke Layar Utama")
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
