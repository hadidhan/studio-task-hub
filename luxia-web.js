/* Luxia untuk web: rig dari aplikasi Luxia Companion, duduk di ambang jendela.
   Satuan "model" = piksel asli PNGTuber Remix. Posisi memakai koordinat halaman (px CSS). */
window.buatLuxia = async function (cv, hit, tip, fx) {
  const EX = { biasa: '1', senang: '2', sedih: '3', malu: '4', kaget: '5', sewot: '8' };
  const PO = { duduk: 'Q', hati: 'W', hai: 'E', peace: 'R', tutup: 'T', game: 'Y', anoo: 'U', kucing: 'O' };
  const SEAT = 325, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const rig = new RemixRig(LUXIA.model, LUXIA.images); await rig.load();
  const RB = rig.bounds(), U = { ...RB };
  for (const k of Object.values(PO)) { rig.press(k); rig.computeTransforms(); const b = rig.bounds(), x = Math.max(U.x + U.w, b.x + b.w), y = Math.max(U.y + U.h, b.y + b.h); U.x = Math.min(U.x, b.x); U.y = Math.min(U.y, b.y); U.w = x - U.x; U.h = y - U.y }
  const cx = RB.x + RB.w / 2, half = Math.max(cx - U.x, U.x + U.w - cx) + RB.w * .14; U.x = cx - half; U.w = half * 2; U.y -= RB.h * .05; U.h += RB.h * .12;
  rig.press('Q'); rig.press('1'); rig.computeTransforms();
  const head = rig.find('Base Head'), leg = Object.fromEntries(['Torso', 'Neck', 'Right Thigh', 'Left Thigh', 'Right Leg', 'Left Leg'].map(n => [n, rig.find(n)]));

  const c = cv.getContext('2d'), fig = document.createElement('canvas'), f = fig.getContext('2d'), sil = document.createElement('canvas'), s = sil.getContext('2d');
  let K = .3, D = 1, P = 8, ox = 0, oy = 0, m = 1, ready = false;           // ox, oy = titik duduk di halaman
  let face = 'biasa', pose = 'duduk', act = null, talk = 0, look = null, ptr = null, last = performance.now(), input = last, nextPlay = last + 5000, play = null;
  let sc = 1, hop = 0, putar = 1, D0 = ['biasa', 'duduk'], gerak = -9e9, tamu = false; const d = { x: 0, y: 0, vx: 0, vy: 0 }; let drag = null, prev = null, ph = 0, amp = 1, kick = 1.5, pat = { n: 0 }, pet = 0, petAt = 0, heart = 0;

  const page = (x, y) => ({ x: ox + d.x + (x - cx) * K * sc * m, y: oy + d.y + (y - SEAT) * K * sc });
  const headAt = () => { const o = rig.origin(head); return page(o.x, o.y) };
  function wear(a, b) { if (a !== face) { rig.press(EX[a]); face = a } if (b !== pose) { rig.press(PO[b]); pose = b } }
  let tipT; function bilang(t) { tip.textContent = t; tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 1900) }
  function lepas(ch, x, y, far) {                                            // hati atau not yang melayang
    if (calm) return; const e = document.createElement('i'); e.textContent = ch; e.style.cssText = `left:${x}px;top:${y}px;font-size:${rnd(16, far ? 34 : 24)}px`; fx.append(e);
    const a = rnd(0, 6.28), r = far ? rnd(90, 260) : 0, X = far ? Math.cos(a) * r : rnd(-24, 24), Y = far ? Math.sin(a) * r * .8 - 40 : -rnd(50, 90);
    e.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, offset: .2 }, { opacity: 0, transform: `translate(calc(-50% + ${X}px),calc(-50% + ${Y}px)) rotate(${rnd(-40, 40)}deg)` }], { duration: far ? rnd(1100, 1900) : 1700, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => e.remove();
  }
  const aksi = (a, b, ms, o = {}) => { act = { a, b, end: performance.now() + ms, ...o }; play = null; nextPlay = act.end + 5000 };

  function decide(n) {
    if (pet && n - petAt > 900) { pet = 0; nextPlay = n + 5000 }
    if (pet) { const t = n - pet; wear(t > 2600 ? 'malu' : 'senang', t > 5200 ? 'tutup' : 'duduk'); if (t > 2600 && n > heart) { const h = headAt(); lepas('♥', h.x + rnd(-40, 40), h.y - 20); heart = n + 320 } return }
    if (act && n > act.end) { const t = act.then; act = null; if (t) aksi(...t) }
    if (act) return wear(act.a, act.b);
    if (play && n > play.end) { play = null; nextPlay = n + rnd(2500, 5000) }
    if (!tamu && !play && n > nextPlay && n - input > 4500) {                          // sedang tidak diajak: asyik sendiri
      const k = Luxia.main = pick(['kaki', 'kaki', 'game', 'lihat'].filter(x => (x !== Luxia.main || x === 'kaki') && (x !== 'game' || D0[1] === 'duduk'))); play = { k, end: n + rnd(6000, 9000) }; heart = n + 600;
    }
    if (play?.k === 'game') return wear('biasa', 'game');
    if (play?.k === 'kaki') { if (n > heart) { const h = headAt(); lepas(pick(['♪', '♫']), h.x - 40 * m, h.y - 30); heart = n + 1300 } return wear('senang', D0[1]) }
    wear(...D0);
  }
  function gaze(n) {
    const h = headAt();
    if (look && n > look.end) look = null;
    let t = look?.el ? (r => ({ x: r.x + scrollX + Math.min(r.width / 2, 90), y: r.y + scrollY + r.height / 2 }))(look.el.getBoundingClientRect()) : null;
    if (!t && !act?.you && !pet) t = play ? play.k === 'game' ? { x: h.x - 10 * m, y: h.y + 160 } : play.k === 'lihat' ? { x: h.x - (190 + Math.sin(n / 1100) * 120) * m, y: h.y - 90 } : null : n - gerak < 2200 ? ptr : null;   // kursor diam: kembali menatap kamera
    const see = !!t; if (rig.held.has('Shift') !== see) rig.hold('Shift', see);   // lapisan mata "Shift" = melirik, tanpa itu menatap kamu
    t ??= h; rig.cursor = { x: m < 0 ? 2 * (ox + d.x) - t.x : t.x, y: t.y };
  }
  function idle(n, dt) {
    const on = play && play.k !== 'lihat', A = calm ? 0 : on ? 3 : 1.2, V = play?.k === 'kaki' ? 4 : 2;
    amp += (A - amp) * Math.min(1, dt * 2.5); kick += (V - kick) * Math.min(1, dt * 2); ph += dt * kick;
    const b = calm ? 0 : Math.sin(n / 1000 * 1.38), set = (k, e) => { if (leg[k]) Object.assign(leg[k].ex, e) }, sway = play?.k === 'kaki' && !calm ? Math.sin(ph * .5) * .025 : 0;
    set('Torso', { sy: 1 + b * .012, sx: 1 - b * .004, r: sway }); set('Neck', { y: -b * 4 });
    set('Right Thigh', { r: Math.sin(ph) * .03 * amp }); set('Right Leg', { r: Math.sin(ph - .7) * .085 * amp });
    set('Left Thigh', { r: Math.sin(ph + 3) * .024 * amp }); set('Left Leg', { r: Math.sin(ph + 2.3) * .075 * amp });
  }
  function draw() {
    const W = cv.width, H = cv.height, k = K * D; f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, W, H);
    rig.draw(f, [k * m, 0, 0, k, W / 2 - cx * k * m, P * D - U.y * k], W, H);
    // garis tepi putih supaya rambut dan baju gelap tetap terbaca di malam hari
    const w = sil.width, h = sil.height; s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, w, h); s.drawImage(fig, 0, 0, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, w, h);
    c.clearRect(0, 0, W, H); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.drawImage(sil, Math.cos(a) * 2.2 * D, Math.sin(a) * 2.2 * D, W, H) } c.drawImage(fig, 0, 0);
  }
  function frame(n) {
    const dt = Math.min(.05, (n - last) / 1000); last = n;
    if (ready) {
      for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) for (let i = 0; i < 4; i++) { d[v] += (hop ? -d[p] * 70 - d[v] * 14 : -d[p] * 210 - d[v] * 17) * dt / 4; d[p] += d[v] * dt / 4 }
      if (hop && Math.hypot(d.x, d.y, d.vx, d.vy) < 1) hop = 0; putar += (1 - putar) * Math.min(1, dt * 9); if (Math.abs(1 - putar) < .005) putar = 1; sc += (1 - sc) * Math.min(1, dt * 5); if (Math.abs(1 - sc) < .002) sc = 1;
      decide(n); rig.eyesClosed = !!pet && n - pet < 2600 || play?.k === 'kaki'; idle(n, dt); gaze(n);
      const x = ox + d.x, y = oy + d.y; if (prev) { rig.rootMotion.x += lim((x - prev.x) / K * .08, -4, 4) * m; rig.rootMotion.y += lim((y - prev.y) / K * .08, -4, 4) } prev = { x, y };
      rig.screenW = innerWidth; rig.toScreen = (a, b) => ({ x: ox + d.x + (a - cx) * K * sc, y: oy + d.y + (b - SEAT) * K * sc });
      rig.speaking = n < talk && Math.floor(n / 110) % 3 !== 0; rig.step(dt); draw();
      const tr = `translate(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px)`; hit.style.transform = tip.style.transform = tr; cv.style.transform = tr + (sc === 1 && putar === 1 ? '' : ` scale(${(sc * putar).toFixed(4)},${sc.toFixed(4)})`);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- sentuhan ---------- */
  const seen = e => { if (ptr && Math.hypot(e.pageX - ptr.x, e.pageY - ptr.y) > 2) gerak = performance.now(); ptr = { x: e.pageX, y: e.pageY }; input = performance.now(); if (play) { play = null } nextPlay = input + 5000 };
  addEventListener('pointermove', seen, { passive: true }); addEventListener('pointerdown', seen, { passive: true }); addEventListener('keydown', () => { input = performance.now(); play = null });
  const onHead = e => { const h = headAt(); return Math.abs(e.pageX - h.x) < RB.w * K * .3 && e.pageY < h.y + RB.h * K * .06 };
  function stroke(e) {                                                        // dielus = bolak-balik di kepala
    const n = performance.now(); if (pat.x === undefined || n - pat.t > 700) pat = { x: e.pageX, from: e.pageX, dir: 0, n: 0, t: n };
    const v = Math.sign(e.pageX - pat.x); if (!v) return; pat.t = n;
    if (v !== pat.dir) { if (Math.abs(pat.x - pat.from) > 12) { pat.n++; if (pet) petAt = n; if (!pet && pat.n >= 2) { pet = petAt = n; act = play = null; bilang(pick(['Hehe~', 'Mmm~ enak...', 'Elus lagi~'])) } } pat.from = pat.x; pat.dir = v }
    pat.x = e.pageX;
  }
  function colek() { aksi('kaget', 'duduk', 550, { you: 1, then: ['sewot', 'duduk', 1100, { you: 1, then: ['senang', 'peace', 1600, { you: 1 }] }] }); d.vy = -190; bilang(pick(['Hei!', 'Kaget tau!', 'Ih, ngagetin!'])) }
  hit.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); hit.setPointerCapture(e.pointerId); drag = { sx: e.pageX, sy: e.pageY } });
  hit.addEventListener('pointermove', e => {
    // Luxia terkunci di tempat duduknya: bisa dielus dan dicolek, tidak bisa diseret
    if (onHead(e)) stroke(e); if (drag && Math.hypot(e.pageX - drag.sx, e.pageY - drag.sy) > 8) drag.moved = 1;
  });
  const up = e => { if (!drag) return; const g = drag; drag = null; if (!g.moved && e.type === 'pointerup' && !pet) colek() };
  hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up); hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); colek() } });

  const Luxia = {
    /* x, y: titik duduk; atas: tinggi badan di atas ambang (px); balik: menghadap kanan; kepala: x adalah titik tengah kepala */
    taruh(x, y, atas, balik, lompat, kepala) {
      const k0 = K * sc, x0 = ox + d.x, y0 = oy + d.y, m0 = m;
      K = atas / (SEAT - RB.y); m = balik ? -1 : 1; if (kepala) x -= (rig.origin(head).x - cx) * K * m; ox = x; oy = y; if (m !== m0 && lompat && ready && !calm) putar = -1;
      D = Math.min(2, devicePixelRatio || 1, Math.sqrt(2e6 / ((U.w * K + P * 2) * (U.h * K + P * 2))));
      if (lompat && ready && !calm) { d.x = x0 - x; d.y = y0 - y; d.vx = 0; d.vy = -420; sc = k0 / K; hop = 1 } else { prev = null; if (!hop) sc = 1 }
      const w = Math.ceil(U.w * K + P * 2), h = Math.ceil(U.h * K + P * 2); cv.width = fig.width = Math.round(w * D); cv.height = fig.height = Math.round(h * D); sil.width = cv.width >> 1; sil.height = cv.height >> 1;
      cv.style.cssText += `;width:${w}px;height:${h}px;left:${x - w / 2}px;top:${y - (SEAT - U.y) * K - P}px;transform-origin:50% ${(SEAT - U.y) * K + P}px`;
      const o = rig.origin(head), hx = x + (o.x - cx) * K * m, hw = RB.w * K * .5; hit.style.cssText += `;left:${hx - hw / 2 + 6 * m}px;top:${y - atas}px;width:${hw}px;height:${atas}px`; tip.style.cssText += `;left:${hx}px;top:${y - atas - 8}px`; ready = true;
      return { kiri: x - RB.w / 2 * K, kaki: y + (RB.y + RB.h - SEAT) * K };
    },
    dasar(a, b, diam) { D0 = [a, b]; tamu = !!diam; if (diam) play = null; drag = null; pet = 0 }, aksi, bilang, bicara: ms => { talk = performance.now() + ms }, lihat: (el, ms) => { look = { el, end: performance.now() + ms } },
    pesta() { const h = headAt(); for (let i = 0; i < 30; i++)lepas(pick(['♥', '♥', '✦', '♪']), h.x, h.y + 40, true) },
    main: '', get keadaan() { return { face, pose, play: play?.k || '', pet: !!pet, d: { ...d }, shift: rig.held.has('Shift'), amp } }
  };
  requestAnimationFrame(frame); return Luxia;
};
