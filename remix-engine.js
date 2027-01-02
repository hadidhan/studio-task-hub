'use strict';
/*
 * Mesin rig PNGTuber Remix (meniru logika v1.4.5) untuk companion.
 * Membaca model.json hasil ekspor dari file .pngRemix, lalu menjalankan:
 *  - follow posisi/rotasi ke arah kursor (follow_type / follow_type2 = 0)
 *  - fisika: drag, rotational drag (rdragStr), stretch, wobble, auto-rotate
 *  - kedip (should_blink/open_eyes), bicara (should_talk/open_mouth)
 *  - aset bertombol (ekspresi & pose), clip children
 * Satuan "model" = piksel asli di Remix. Fisika berjalan tetap 60 Hz seperti Godot.
 */
(function () {
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrapAngle = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
  const lerpAngle = (a, b, t) => a + wrapAngle(b - a) * t;
  const deg = (d) => d * Math.PI / 180;

  // matriks afine [a b c d e f]: x' = a x + c y + e, y' = b x + d y + f
  const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]
  ];
  const trs = (x, y, r, sx, sy) => {
    const c = Math.cos(r), s = Math.sin(r);
    return [c * sx, s * sx, -s * sy, c * sy, x, y];
  };
  const I = [1, 0, 0, 1, 0, 0];

  class RemixRig {
    constructor(model, baseUrl) {
      this.model = model;
      this.base = baseUrl;
      this.nodes = [];
      this.byId = new Map();
      for (const s of model.sprites) {
        const n = {
          s, children: [], parent: null, img: null,
          fpos: { x: 0, y: 0 }, tpos: { x: 0, y: 0 }, frot: 0,
          apos: { x: 0, y: 0 }, arot: 0, autoRot: 0, mscale: { x: 1, y: 1 },
          dragger: null, shadow: { x: 0, y: 0 }, calcLength: 0,
          vis2D: s.asset ? !!s.activeBefore : true,
          ex: { x: 0, y: 0, r: 0, sx: 1, sy: 1 },     // gerak tambahan (napas, kaki bergoyang)
          M: I, Mobj: I, order: 0
        };
        this.nodes.push(n); this.byId.set(s.id, n);
      }
      this.roots = [];
      for (const n of this.nodes) {
        const p = this.byId.get(n.s.parent);
        if (p) { n.parent = p; p.children.push(n); } else this.roots.push(n);
      }
      let k = 0;
      const walk = (n) => { n.order = k++; n.children.forEach(walk); };
      this.roots.forEach(walk);
      this.post = [];   // urutan pasca (anak dulu) seperti urutan proses Godot
      const pw = (n) => { n.children.forEach(pw); this.post.push(n); };
      this.roots.forEach(pw);

      this.tick = 0;            // detik (should_delta)
      this.acc = 0;
      this.blinking = false; this.blinkUntil = 0; this.nextBlinkRoll = 0;
      this.speaking = false;
      this.eyesClosed = false;   // paksa mata terpejam (mis. merem senang saat dielus)
      this.held = new Set();
      this.cursor = { x: -1e6, y: -1e6 };   // posisi kursor di layar
      this.screenW = 1920;
      this.toScreen = (x, y) => ({ x, y }); // diisi pemakai: model -> layar
      this.rootMotion = { x: 0, y: 0 };     // pergeseran dunia (satuan model) untuk fisika
      this.clipCanvas = [];
    }

    async load() {
      await Promise.all(this.nodes.filter((n) => n.s.img).map((n) => new Promise((res) => {
        const im = new Image();
        im.onload = () => res(); im.onerror = () => res();
        im.src = typeof this.base === 'string' ? this.base + n.s.img : this.base[n.s.img]; n.img = im;
      })));
      this.computeTransforms();
      for (const n of this.nodes) n.dragger = null;
    }

    /* ---------- aset bertombol ---------- */
    press(key) {
      for (const n of this.nodes) {
        const s = n.s;
        if (s.asset && !s.hold && s.key === key) n.vis2D = s.showOnly ? true : !n.vis2D;
      }
      for (const n of this.nodes) {
        const s = n.s;
        if (!s.hold && s.disKeys && s.disKeys.includes(key) && s.key !== key) {
          n.vis2D = false;
          if (!s.asset) n.vis2D = true;
        }
      }
    }
    hold(key, down) {
      if (down) this.held.add(key); else this.held.delete(key);
      for (const n of this.nodes) if (n.s.asset && n.s.hold && n.s.key === key) n.vis2D = !!down;
    }
    show(key, on) {   // paksa aset dengan tombol tertentu tampil/sembunyi
      for (const n of this.nodes) if (n.s.asset && n.s.key === key && !n.s.hold) n.vis2D = on;
    }

    /* ---------- transformasi ---------- */
    computeTransforms() {
      const go = (n, P) => {
        const s = n.s;
        const e = n.ex;
        const Mobj = mul(P, trs(s.pos[0] + e.x, s.pos[1] + e.y, s.rot + e.r, s.scale[0] * e.sx, s.scale[1] * e.sy));
        const M1 = mul(Mobj, trs(n.fpos.x, n.fpos.y, n.frot, 1, 1));
        const Mmod = mul(M1, trs(n.apos.x, n.apos.y, n.arot + n.autoRot, n.mscale.x, n.mscale.y));
        const M = mul(Mmod, trs(s.off[0], s.off[1], 0, s.flipH ? -1 : 1, s.flipV ? -1 : 1));
        n.Mobj = Mobj; n.Mmod = Mmod; n.M = M;
        for (const c of n.children) go(c, M);
      };
      for (const r of this.roots) go(r, I);
    }
    find(name) { return this.nodes.find((n) => n.s.name === name); }
    origin(n) { return { x: n.M[4], y: n.M[5] }; }   // titik pusat gambar (satuan model)
    modGlobal(n) {   // posisi global node Modifier (satuan model) + gerak dunia
      return { x: n.Mmod[4] + this.rootMotion.x, y: n.Mmod[5] + this.rootMotion.y };
    }

    /* ---------- langkah fisika 60 Hz ---------- */
    step(dt) {
      this.acc += Math.min(dt, 0.25);
      const h = 1 / 60;
      while (this.acc >= h) { this.acc -= h; this.physics(h); }
    }
    physics(h) {
      this.tick += h;
      // kedip: tiap blinkSpeed detik, peluang 1/blinkChance, lama 0.2*blinkSpeed
      const bs = this.model.blinkSpeed || 1;
      if (this.tick >= this.nextBlinkRoll) {
        this.nextBlinkRoll = this.tick + bs;
        if (Math.floor(Math.random() * Math.max(1, this.model.blinkChance)) === 0) { this.blinking = true; this.blinkUntil = this.tick + 0.2 * bs; }
      }
      if (this.blinking && this.tick >= this.blinkUntil) this.blinking = false;

      const half = this.screenW / 2;
      for (const n of this.post) {
        const s = n.s;
        // titik asal aktor di layar (untuk hitungan kursor)
        const o = this.toScreen(n.Mobj[4], n.Mobj[5]);
        const mx = this.cursor.x - o.x, my = this.cursor.y - o.y;

        // follow posisi (follow_component.gd v1.4.5)
        if (s.ft === 0) {
          const dist = Math.hypot(mx, my);
          const dx = dist > 1e-4 ? mx / dist : 0, dy = dist > 1e-4 ? my / dist : 0;
          let x = 0, y = 0;
          const { pxmin: minx, pxmax: maxx, pymin: miny, pymax: maxy } = s;
          if (minx !== 0 && maxx === 0) { if (dx <= 0) x = dx * Math.min(dist, Math.abs(minx)); }
          else if (minx === 0 && maxx !== 0) { if (dx >= 0) x = dx * Math.min(dist, maxx); }
          else { x = Math.abs(Math.max(minx, Math.sign(dx) * dist)); x = dx * Math.min(maxx, x); }
          if (miny !== 0 && maxy === 0) { if (dy >= 0) y = dy * clamp(dist, 0, Math.abs(miny)); }
          else if (miny === 0 && maxy !== 0) { if (dy <= 0) y = dy * clamp(dist, 0, maxy); }
          else { y = Math.abs(Math.max(-maxy, Math.sign(dy) * dist)); y = dy * Math.min(Math.abs(miny), y); }
          n.tpos.x = lerp(n.tpos.x, x, s.delay); n.tpos.y = lerp(n.tpos.y, y, s.delay);
          n.fpos.x = n.tpos.x; n.fpos.y = n.tpos.y;
        } else { n.fpos.x = 0; n.fpos.y = 0; }

        // follow rotasi (follow_rotation.gd)
        if (s.ft2 === 0) {
          const nm = clamp(mx / half, -1, 1);
          let target = lerpAngle(s.rmin, s.rmax, Math.max((nm + 1) / 2, 0));
          target = s.rmin > s.rmax ? clamp(target, s.rmax, s.rmin) : clamp(target, s.rmin, s.rmax);
          n.frot = lerpAngle(n.frot, target, clamp(s.delay, 0, 1));
        } else n.frot = 0;

        // movements.gd
        n.autoRot = s.autorot ? n.autoRot + s.autorotSpeed : 0;
        let ax = n.fpos.x, ay = n.fpos.y;
        const wx = s.xFrq ? Math.sin(this.tick * s.xFrq) * s.xAmp : 0;
        const wy = s.yFrq ? Math.sin(this.tick * s.yFrq) * s.yAmp : 0;
        ax += wx; ay += wy;
        const g = this.modGlobal(n);
        const target = { x: g.x + wx, y: g.y + wy };
        if (!n.dragger) n.dragger = { ...target };
        const old = { ...n.dragger };
        if (s.dragSpeed > 0) {
          const t = 1 / s.dragSpeed;
          n.dragger.x = lerp(n.dragger.x, target.x, t); n.dragger.y = lerp(n.dragger.y, target.y, t);
          n.shadow.x = lerp(n.shadow.x, n.dragger.x - target.x, 0.85);
          n.shadow.y = lerp(n.shadow.y, n.dragger.y - target.y, 0.85);
          ax += n.shadow.x; ay += n.shadow.y;
        } else { n.dragger.x = target.x; n.dragger.y = target.y; }
        const lx = old.x - n.dragger.x, ly = old.y - n.dragger.y;
        let length = lx + ly;
        if (s.physics && n.parent) length += n.parent.calcLength;
        n.calcLength = length;
        const eff = (s.physEff || 25) / 200;
        // stretch
        const sv = length * s.stretch * 0.01 * eff;
        n.mscale.x = lerp(n.mscale.x, 1 - sv, 0.15); n.mscale.y = lerp(n.mscale.y, 1 + sv, 0.15);
        // rotational drag
        const lastRot = s.rotFrq ? Math.sin(this.tick * s.rotFrq) * deg(s.rdrag) : 0;
        n.arot = lerpAngle(n.arot, lastRot, 0.15);
        const yv = clamp(length * s.rdrag * eff, s.rlmin, s.rlmax);
        n.arot = lerpAngle(n.arot, deg(yv), 0.15);
        n.apos.x = ax; n.apos.y = ay;
        if (!isFinite(n.arot)) n.arot = 0;
        if (!isFinite(n.mscale.x) || !isFinite(n.mscale.y)) n.mscale = { x: 1, y: 1 };
      }
      this.computeTransforms();
    }

    /* ---------- gambar ---------- */
    collect(n, zAcc, out) {
      const s = n.s;
      if (!s.visible) return;
      const z = zAcc + s.z;
      const closed = this.blinking || this.eyesClosed;
      if (s.blink && (s.openEyes ? closed : !closed)) return;     // Modifier1 tersembunyi
      if (s.talk && (s.openMouth ? !this.speaking : this.speaking)) return;     // Modifier tersembunyi
      if (!n.vis2D) return;                                                    // Sprite2D tersembunyi
      const item = { n, z, order: n.order, kids: null };
      if (s.clip && n.img) {
        item.kids = [];
        for (const c of n.children) this.collect(c, z, item.kids);
        out.push(item);
      } else {
        out.push(item);
        for (const c of n.children) this.collect(c, z, out);
      }
    }
    sortItems(list) { list.sort((a, b) => a.z - b.z || a.order - b.order); }
    drawImg(ctx, n, base) {
      const s = n.s, im = n.img;
      if (!im || !im.complete || !im.naturalWidth) return;
      const m = mul(base, n.M);
      ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      ctx.globalAlpha = s.alpha;
      const hf = Math.max(1, s.hframes || 1);
      const fw = s.iw / hf, fh = s.ih;
      if (hf > 1) {
        const f = Math.floor(this.tick * Math.max(1, s.animSpeed) * 2) % hf;
        const sw = im.naturalWidth / hf;
        ctx.drawImage(im, f * sw, 0, sw, im.naturalHeight, -fw / 2, -fh / 2, fw, fh);
      } else ctx.drawImage(im, -fw / 2, -fh / 2, fw, fh);
    }
    draw(ctx, base, w, h) {
      const list = [];
      for (const r of this.roots) this.collect(r, 0, list);
      this.sortItems(list);
      let ci = 0;
      for (const it of list) {
        if (!it.kids) { this.drawItem(ctx, it, base); continue; }
        // clip children: gambar induk + anak di kanvas terpisah, anak dipotong alfa induk
        let oc = this.clipCanvas[ci];
        if (!oc) { oc = document.createElement('canvas'); this.clipCanvas[ci] = oc; }
        ci++;
        if (oc.width !== w || oc.height !== h) { oc.width = w; oc.height = h; }
        const o = oc.getContext('2d');
        o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, w, h);
        o.globalCompositeOperation = 'source-over';
        this.drawImg(o, it.n, base);
        this.sortItems(it.kids);
        o.globalCompositeOperation = 'source-atop';
        for (const k of it.kids) this.drawItem(o, k, base);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
        const blend = it.n.s.blend;
        ctx.globalCompositeOperation = blend === 'HardMix' || blend === 'Screen' ? 'screen' : 'source-over';
        ctx.drawImage(oc, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    }
    drawItem(ctx, it, base) {
      if (it.kids) {   // clip bersarang: sederhanakan, gambar tanpa potong
        this.drawImg(ctx, it.n, base);
        this.sortItems(it.kids);
        for (const k of it.kids) this.drawItem(ctx, k, base);
        return;
      }
      const b = it.n.s.blend;
      if (b === 'HardMix' || b === 'Screen') ctx.globalCompositeOperation = 'screen';
      this.drawImg(ctx, it.n, base);
      ctx.globalCompositeOperation = 'source-over';
    }

    /* kotak batas pose saat ini (satuan model) */
    bounds() {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const list = [];
      for (const r of this.roots) this.collect(r, 0, list);
      const visit = (it) => {
        const n = it.n;
        if (n.img) {
          const fw = n.s.iw / Math.max(1, n.s.hframes), fh = n.s.ih;
          for (const [px, py] of [[-fw / 2, -fh / 2], [fw / 2, -fh / 2], [-fw / 2, fh / 2], [fw / 2, fh / 2]]) {
            const x = n.M[0] * px + n.M[2] * py + n.M[4], y = n.M[1] * px + n.M[3] * py + n.M[5];
            x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
          }
        }
        if (it.kids) it.kids.forEach(visit);
      };
      list.forEach(visit);
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
  }
  window.RemixRig = RemixRig;
})();
