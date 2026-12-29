// GCSE Biology (CCEA Single Award Unit 1, Double Award B1 and B2): simulations, part 1.
// The kit (BK) follows Apple's "fluid interface" rules: feedback on pointer-down, 1:1 dragging that keeps the grab
// offset, and spring motion that starts from the current value and keeps its velocity when re-targeted, so every
// animation can be grabbed and reversed mid-flight. prefers-reduced-motion makes springs jump instead of travel.
//  bcell     animal, plant and bacterial cells: tap any structure
//  bscope    making a temporary slide and using a light microscope; magnification
//  bstem     stem cells, specialisation and levels of organisation; stem-cell ethics
//  bfoodtest the four food tests, with the real colour changes
//  bcalor    the energy in food by burning it; energy needs by age, sex and activity
//  bnutri    a balanced plate: nutrients, deficiencies and the big molecules
'use strict';
const BK = (() => {
  const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  // a critically damped spring by default (damping 1, response 0.35 s), re-targetable without a velocity jump
  class Spring {
    constructor(v = 0, o = {}) { this.v = v; this.t = v; this.vel = 0; this.tune(o); }
    tune({ response = 0.35, damping = 1 } = {}) { const w = 2 * Math.PI / response; this.k = w * w; this.c = 2 * damping * w; return this; }
    to(t, vel) { this.t = t; if (vel !== undefined) this.vel = vel; if (RM.matches) { this.v = t; this.vel = 0; } return this; }
    jump(v) { this.v = this.t = v; this.vel = 0; return this; }
    step(dt) { const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; for (let i = 0; i < n; i++) { const a = -this.k * (this.v - this.t) - this.c * this.vel; this.vel += a * h; this.v += this.vel * h; } return this.v; }
    get done() { return Math.abs(this.v - this.t) < 1e-3 && Math.abs(this.vel) < 1e-3; }
  }
  // pointer handling: down → (optional) target; drag keeps the grab offset; tap = press and release within 8 px
  function pointer(cv, hd) {
    let act = null, sx = 0, sy = 0, moved = 0, hist = [];
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.style.touchAction = hd.touch || 'pan-y';
    cv.addEventListener('pointerdown', e => {
      const [x, y] = pos(e); sx = x; sy = y; moved = 0; hist = [[x, y, performance.now()]];
      act = hd.down ? hd.down(x, y, e) : null;
      if (act) { try { cv.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); } else act = { tapOnly: true };
    });
    cv.addEventListener('pointermove', e => {
      const [x, y] = pos(e);
      if (!act) { if (hd.hover) hd.hover(x, y); if (hd.cursor) cv.style.cursor = hd.cursor(x, y) || 'default'; return; }
      moved = Math.max(moved, Math.hypot(x - sx, y - sy)); hist.push([x, y, performance.now()]); if (hist.length > 6) hist.shift();
      if (!act.tapOnly && hd.drag) hd.drag(act, x, y);
    });
    const end = (e, cancel) => {
      if (!act) return; const [x, y] = pos(e), a = hist[0], b = hist[hist.length - 1], dt = Math.max(16, b[2] - a[2]);
      const v = { vx: (b[0] - a[0]) / dt * 1000, vy: (b[1] - a[1]) / dt * 1000 };
      if (!act.tapOnly && hd.up) hd.up(act, x, y, v);
      if (!cancel && moved < 8 && hd.tap) hd.tap(x, y, act);
      act = null;
    };
    cv.addEventListener('pointerup', e => end(e)); cv.addEventListener('pointercancel', e => end(e, true));
  }
  // text with an optional pill background, sized in CSS px
  function txt(c, s, x, y, o = {}) {
    c.save(); c.font = `${o.w || 500} ${o.size || 12}px ${o.mono ? 'ui-monospace, Menlo, monospace' : '-apple-system, system-ui, sans-serif'}`;
    c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'middle';
    if (o.bg) { const m = c.measureText(s).width, pw = m + 12, ph = (o.size || 12) + 8, lx = o.align === 'center' ? x - pw / 2 : o.align === 'right' ? x - pw + 6 : x - 6;
      c.fillStyle = o.bg; rr(c, lx, y - ph / 2, pw, ph, ph / 2); c.fill(); }
    c.fillStyle = o.color || COL().fg; c.globalAlpha *= o.alpha == null ? 1 : o.alpha; c.fillText(s, x, y); c.restore();
  }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // a segmented control (the iOS pattern): instant pressed state, one tap to switch
  function seg(parent, label, options, on, value) {
    const wrap = h('div', { class: 'ctl' }); if (label) wrap.append(h('span', { class: 'lab' }, label));
    const row = h('div', { class: 'seg bseg' }); wrap.append(row); parent.append(wrap);
    const btns = options.map(([v, t]) => { const b = h('button', { type: 'button' }, t); b.dataset.v = v; b.onclick = () => { set(v); on(v); }; row.append(b); return b; });
    const set = v => btns.forEach(b => b.classList.toggle('on', b.dataset.v === String(v)));
    set(value); return { set, el: wrap };
  }
  const isDark = () => { const th = document.documentElement.dataset.theme; return th ? th === 'dark' : !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); };
  const mix = (a, b, t) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  // a frame loop that hands every sim dt in seconds (capped) and stops cleanly
  function run(fn) { let last = performance.now(); return loop(t => { const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t / 1000); }); }
  // a callout line from a point to a label pill, faded/scaled by a spring value a in [0, 1]
  function callout(c, x, y, lx, ly, s, a, col) {
    if (a < 0.02) return; c.save(); c.font = '700 13px -apple-system, system-ui, sans-serif'; const tw = c.measureText(s).width + 16, W = c.canvas.width / (window.devicePixelRatio || 1);
    let left = lx < x; if (left && lx - tw < 6) left = false; if (!left && lx + tw > W - 6) left = true;
    if (left) lx = Math.max(lx, tw + 6); else lx = Math.min(lx, W - tw - 6);
    c.globalAlpha = a; c.strokeStyle = col || COL().fg; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(lx, ly); c.stroke();
    c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fillStyle = col || COL().fg; c.fill(); c.restore();
    txt(c, s, lx, ly, { size: 13, w: 700, align: left ? 'right' : 'left', bg: isDark() ? 'rgba(44,44,46,.92)' : 'rgba(255,255,255,.92)', alpha: a });
  }
  const info = (title, body, extra = '') => `<p class="bio-h">${title}</p><p>${body}</p>${extra}`;
  // a bar/line chart frame: returns X(t), Y(v) for a box, with axes and labels drawn
  function chart(c, x, y, w, hh, o) {
    const C = COL(); c.save(); c.strokeStyle = C.axis; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + hh); c.lineTo(x + w, y + hh); c.stroke();
    if (o.xl) txt(c, o.xl, x + w / 2, y + hh + (o.xt ? 26 : 12), { size: 11, align: 'center', color: C.text });
    if (o.yl) txt(c, o.yl, x + 4, y - 8, { size: 11, color: C.text });
    (o.yt || []).forEach(v => { const Y = y + hh - (v - o.y0) / (o.y1 - o.y0) * hh; c.strokeStyle = C.grid; c.beginPath(); c.moveTo(x, Y); c.lineTo(x + w, Y); c.stroke(); txt(c, String(v), x - 4, Y, { size: 10, align: 'right', color: C.text }); });
    (o.xt || []).forEach(v => { const X = x + (v - o.x0) / (o.x1 - o.x0) * w; txt(c, String(v), X, y + hh + 12, { size: 10, align: 'center', color: C.text }); });
    c.restore();
    return { X: t => x + (t - o.x0) / (o.x1 - o.x0) * w, Y: v => y + hh - (v - o.y0) / (o.y1 - o.y0) * hh };
  }
  function plot(c, pts, col, w = 2.5, dash) { if (pts.length < 2) return; c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; if (dash) c.setLineDash(dash); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); }
  const glass = () => isDark() ? 'rgba(44,44,46,.92)' : 'rgba(255,255,255,.92)';
  // a hit-test list: register shapes while drawing, query on tap
  function hits() { const L = []; return { add: (k, test) => L.push([k, test]), at: (x, y) => { for (let i = L.length - 1; i >= 0; i--) if (L[i][1](x, y)) return L[i][0]; return null; }, clear: () => { L.length = 0; } }; }
  const inR = (x0, y0, w, hh) => (x, y) => x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + hh;
  const inC = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // Apple's momentum projection: where a flick at v px/s comes to rest
  const project = (v, d = 0.998) => v / 1000 * d / (1 - d);
  const rubber = (over, dim, k = 0.55) => over * dim * k / (dim + k * Math.abs(over));
  return { Spring, pointer, txt, rr, seg, isDark, mix, clamp, lerp, run, callout, info, RM, chart, plot, glass, hits, inR, inC, rnd, project, rubber };
})();

/* ============================ Cells: animal, plant, bacterial ============================ */
SIMS.bcell = {
  title: 'Inside a cell: animal, plant and bacterial', desc: 'Tap any structure to name it and see its job. Switch cell type to compare; the readout lists what each type has and lacks.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.45);
    let type = ['animal', 'plant', 'bacteria'].includes(opt) ? opt : 'animal', sel = null, showChr = true;
    const fade = new BK.Spring(1), pick = new BK.Spring(0, { response: 0.3 }), seed = [0.3, 1.7, 2.9, 4.2, 5.4];
    const ORG = {
      membrane: ['Cell membrane', 'Controls what enters and leaves the cell. It is partially permeable.'],
      cytoplasm: ['Cytoplasm', 'A jelly-like fluid where most of the cell’s chemical reactions take place.'],
      nucleus: ['Nucleus', 'Contains the chromosomes (made of DNA) that carry the genes controlling the cell. It is surrounded by the nuclear membrane.'],
      nuclear: ['Nuclear membrane', 'Surrounds the nucleus and separates the chromosomes from the cytoplasm.'],
      chromosomes: ['Chromosomes', 'Long strands of DNA in the nucleus. Body cells hold them in pairs; each chromosome carries many genes.'],
      mito: ['Mitochondrion', 'The site of aerobic respiration, which releases energy for the cell. (Double Award: name it as the site of respiration.)'],
      wall: ['Cellulose cell wall', 'Plant cells only: a tough outer layer of cellulose that supports the cell and stops it bursting when it takes in water.'],
      vacuole: ['Large permanent vacuole', 'Plant cells: filled with cell sap. When full it pushes the cytoplasm against the wall and keeps the cell firm (turgid).'],
      chloro: ['Chloroplast', 'Plant cells: contains the green pigment chlorophyll, which absorbs light energy for photosynthesis.'],
      bwall: ['Cell wall (not cellulose)', 'Bacteria have a cell wall too, but it is not made of cellulose.'],
      dna: ['DNA loop (no nucleus)', 'Bacteria have no nucleus: their main DNA is one loop floating free in the cytoplasm.'],
      plasmid: ['Plasmids', 'Small extra rings of DNA found in bacteria. They are used in genetic engineering to carry genes into bacteria.'],
      flag: ['Flagellum', 'A tail-like structure some bacteria use to swim. (Not required by the specification.)'],
    };
    seg(S.ctrls, 'Cell', [['animal', 'Animal'], ['plant', 'Plant'], ['bacteria', 'Bacterium']], v => { type = v; sel = null; fade.jump(0).to(1); draw(); }, type);
    check(S.ctrls, 'Show chromosomes in the nucleus', true, v => { showChr = v; });
    function seg(...a) { return BK.seg(...a); }
    // geometry in "cell units"; s = px per unit
    const geo = () => { const s = Math.min(P.w / 3.0, P.h / 2.0), cx = P.w / 2, cy = P.h / 2; return { s, cx, cy }; };
    const animalR = th => 1 + 0.06 * Math.sin(3 * th + 0.4) + 0.04 * Math.cos(5 * th);
    function parts() {
      const { s, cx, cy } = geo(), L = [];
      if (type === 'animal') {
        L.push({ k: 'chromosomes', x: cx - 0.25 * s, y: cy - 0.05 * s, r: 0.22 * s, small: true, show: showChr });
        L.push({ k: 'nucleus', x: cx - 0.25 * s, y: cy - 0.05 * s, r: 0.36 * s });
        seed.slice(0, 4).forEach((a, i) => L.push({ k: 'mito', x: cx + Math.cos(a) * 0.68 * s * 1.15, y: cy + Math.sin(a) * 0.45 * s, r: 0.13 * s, small: true, ang: a }));
      } else if (type === 'plant') {
        L.push({ k: 'chromosomes', x: cx - 0.95 * s, y: cy - 0.42 * s, r: 0.14 * s, small: true, show: showChr });
        L.push({ k: 'nucleus', x: cx - 0.95 * s, y: cy - 0.42 * s, r: 0.22 * s });
        for (let i = 0; i < 7; i++) { const t = i / 7; L.push({ k: 'chloro', x: cx + (-1.05 + 2.1 * ((t * 1.7) % 1)) * s, y: cy + (i % 2 ? 0.66 : -0.66) * s * (i % 3 ? 1 : 0.98), r: 0.11 * s, small: true }); }
        L.push({ k: 'mito', x: cx + 1.05 * s, y: cy + 0.25 * s, r: 0.09 * s, small: true, ang: 1.2 });
        L.push({ k: 'vacuole', x: cx + 0.08 * s, y: cy, rw: 0.85 * s, rh: 0.42 * s });
      } else {
        L.push({ k: 'plasmid', x: cx + 0.62 * s, y: cy - 0.12 * s, r: 0.09 * s, small: true }, { k: 'plasmid', x: cx + 0.85 * s, y: cy + 0.14 * s, r: 0.07 * s, small: true });
        L.push({ k: 'dna', x: cx - 0.2 * s, y: cy, r: 0.32 * s });
      }
      return L;
    }
    function hit(x, y) {
      const { s, cx, cy } = geo(), dx = (x - cx) / s, dy = (y - cy) / s;
      for (const p of parts()) {
        if (p.show === false) continue;
        if (p.rw ? ((x - p.x) / p.rw) ** 2 + ((y - p.y) / p.rh) ** 2 < 1 : Math.hypot(x - p.x, y - p.y) < p.r + (p.small ? 8 : 0)) {
          if (p.k === 'nucleus' && Math.hypot(x - p.x, y - p.y) > p.r - 7) return 'nuclear';
          return p.k;
        }
      }
      if (type === 'animal') { const th = Math.atan2(dy / 0.72, dx), R = animalR(th) * 1.25, d = Math.hypot(dx / 1.25, dy / 0.72 / 1.25 * 1.25); const rr = Math.hypot(dx / (1.25), dy / 0.9); if (Math.abs(rr - animalR(th)) < 0.09) return 'membrane'; if (rr < animalR(th)) return 'cytoplasm'; return null; }
      if (type === 'plant') { const ax = Math.abs(dx), ay = Math.abs(dy); if (ax < 1.42 && ay < 0.92) { if (ax > 1.3 || ay > 0.8) return 'wall'; if (ax > 1.22 || ay > 0.72) return 'membrane'; return 'cytoplasm'; } return null; }
      const ax = Math.abs(dx), ay = Math.abs(dy), inside = ax < 1.0 ? ay < 0.42 : Math.hypot(ax - 1.0, ay) < 0.42;
      if (dx < -1.3 && dx > -1.95 && ay < 0.25) return 'flag';
      if (inside) { const edge = ax < 1.0 ? 0.42 - ay : 0.42 - Math.hypot(ax - 1.0, ay); return edge < 0.05 ? 'bwall' : edge < 0.1 ? 'membrane' : 'cytoplasm'; }
      return null;
    }
    BK.pointer(P.cv, { down: () => null, tap: (x, y) => { const k = hit(x, y); sel = k; pick.jump(0).to(1); }, cursor: (x, y) => hit(x, y) ? 'pointer' : 'default' });
    const stop = BK.run(dt => { fade.step(dt); pick.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, { s, cx, cy } = geo(), dark = BK.isDark(); P.clear();
      c.save(); c.globalAlpha = BK.clamp(fade.v, 0, 1);
      const glow = k => sel === k ? 0.35 + 0.25 * pick.v : 0;
      const memCol = '#7a9cc6', cyto = dark ? 'rgba(120,170,220,.16)' : 'rgba(150,195,240,.28)';
      if (type === 'animal') {
        c.beginPath(); for (let i = 0; i <= 120; i++) { const th = i / 120 * Math.PI * 2, r = animalR(th); const x = cx + Math.cos(th) * r * 1.25 * s, y = cy + Math.sin(th) * r * 0.9 * s; i ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.closePath(); c.fillStyle = sel === 'cytoplasm' ? `rgba(0,122,255,${0.15 + glow('cytoplasm')})` : cyto; c.fill(); c.lineWidth = sel === 'membrane' ? 6 : 3; c.strokeStyle = memCol; c.stroke();
      } else if (type === 'plant') {
        c.fillStyle = sel === 'wall' ? '#8bc34a' : '#a5d6a7'; BK.rr(c, cx - 1.42 * s, cy - 0.92 * s, 2.84 * s, 1.84 * s, 0.12 * s); c.fill();
        c.fillStyle = sel === 'cytoplasm' ? 'rgba(0,122,255,.3)' : (dark ? '#22303a' : '#e8f4fb'); BK.rr(c, cx - 1.3 * s, cy - 0.8 * s, 2.6 * s, 1.6 * s, 0.08 * s); c.fill();
        c.lineWidth = sel === 'membrane' ? 5 : 2; c.strokeStyle = memCol; c.stroke();
      } else {
        c.beginPath(); c.moveTo(cx - 1.0 * s, cy - 0.42 * s); c.lineTo(cx + 1.0 * s, cy - 0.42 * s); c.arc(cx + 1.0 * s, cy, 0.42 * s, -Math.PI / 2, Math.PI / 2); c.lineTo(cx - 1.0 * s, cy + 0.42 * s); c.arc(cx - 1.0 * s, cy, 0.42 * s, Math.PI / 2, Math.PI * 1.5); c.closePath();
        c.fillStyle = sel === 'cytoplasm' ? 'rgba(0,122,255,.3)' : cyto; c.fill(); c.lineWidth = sel === 'bwall' ? 9 : 6; c.strokeStyle = '#c9a26b'; c.stroke(); c.lineWidth = sel === 'membrane' ? 4 : 2; c.strokeStyle = memCol;
        c.save(); c.translate(cx, cy); c.scale(0.9, 0.82); c.translate(-cx, -cy); c.stroke(); c.restore();
        c.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; c.lineTo(cx - 1.42 * s - t * 0.5 * s, cy + Math.sin(t * 12 + performance.now() / 160) * 0.06 * s); } c.strokeStyle = sel === 'flag' ? '#ff9500' : '#a1887f'; c.lineWidth = 2.5; c.stroke();
      }
      for (const p of parts()) {
        if (p.k === 'nucleus') { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fillStyle = sel === 'nucleus' ? '#b39ddb' : (dark ? '#4a3f6b' : '#d1c4e9'); c.fill(); c.lineWidth = sel === 'nuclear' ? 5 : 2.5; c.strokeStyle = '#7e57c2'; c.stroke(); }
        else if (p.k === 'chromosomes' && p.show !== false) { for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4, x = p.x + Math.cos(a) * p.r * 0.5, y = p.y + Math.sin(a) * p.r * 0.5, L = p.r * 0.45; c.strokeStyle = sel === 'chromosomes' ? '#ff2d55' : ['#e53935', '#1e88e5', '#e53935', '#1e88e5'][i]; c.lineWidth = 3; c.beginPath(); c.moveTo(x - L * 0.5, y - L * 0.4); c.lineTo(x + L * 0.5, y + L * 0.4); c.moveTo(x + L * 0.5, y - L * 0.4); c.lineTo(x - L * 0.5, y + L * 0.4); c.stroke(); } }
        else if (p.k === 'mito') { c.save(); c.translate(p.x, p.y); c.rotate(p.ang || 0); c.beginPath(); c.ellipse(0, 0, p.r * 1.5, p.r * 0.8, 0, 0, 7); c.fillStyle = sel === 'mito' ? '#ff7043' : '#ffab91'; c.fill(); c.strokeStyle = '#d84315'; c.lineWidth = 1.5; c.stroke(); c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * p.r * 0.45, -p.r * 0.6); c.lineTo(i * p.r * 0.45 + p.r * 0.2, p.r * 0.6); } c.stroke(); c.restore(); }
        else if (p.k === 'chloro') { c.beginPath(); c.ellipse(p.x, p.y, p.r * 1.5, p.r * 0.9, 0, 0, 7); c.fillStyle = sel === 'chloro' ? '#2e7d32' : '#43a047'; c.fill(); c.strokeStyle = '#1b5e20'; c.lineWidth = 1.2; c.stroke(); }
        else if (p.k === 'vacuole') { c.beginPath(); c.ellipse(p.x, p.y, p.rw, p.rh, 0, 0, 7); c.fillStyle = sel === 'vacuole' ? 'rgba(255,214,10,.55)' : (dark ? 'rgba(255,214,10,.18)' : 'rgba(255,236,150,.6)'); c.fill(); c.strokeStyle = '#c9a227'; c.lineWidth = 2; c.stroke(); }
        else if (p.k === 'dna') { c.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * Math.PI * 2, r = p.r * (1 + 0.25 * Math.sin(a * 5)); c.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.7); } c.strokeStyle = sel === 'dna' ? '#ff2d55' : '#7e57c2'; c.lineWidth = sel === 'dna' ? 4 : 2.5; c.stroke(); }
        else if (p.k === 'plasmid') { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.strokeStyle = sel === 'plasmid' ? '#ff2d55' : '#9c27b0'; c.lineWidth = sel === 'plasmid' ? 4 : 2.5; c.stroke(); }
      }
      c.restore();
      if (sel) { const p = parts().find(q => q.k === sel) || { x: P.w / 2, y: P.h * 0.15 }, right = p.x < P.w / 2; BK.callout(c, p.x, p.y, right ? P.w * 0.08 + 0 : P.w * 0.92, Math.max(24, p.y - P.h * 0.32), ORG[sel][0], pick.v); }
      else BK.txt(c, 'Tap any part of the cell', P.w / 2, 20, { size: 13, align: 'center', color: C.text });
      const has = { animal: ['membrane', 'cytoplasm', 'nucleus', 'mito'], plant: ['wall', 'membrane', 'cytoplasm', 'nucleus', 'vacuole', 'chloro', 'mito'], bacteria: ['bwall', 'membrane', 'cytoplasm', 'dna', 'plasmid'] };
      const rows = [['Cell membrane', 1, 1, 1], ['Cytoplasm', 1, 1, 1], ['Nucleus', 1, 1, 0], ['Mitochondria', 1, 1, 0], ['Cell wall', 0, 'cellulose', 'non-cellulose'], ['Large permanent vacuole', 0, 1, 0], ['Chloroplasts', 0, 1, 0], ['Plasmids', 0, 0, 1]];
      const tick = v => v === 1 ? '✓' : v === 0 ? '<span class="muted">–</span>' : v;
      setRead(S.read, `${sel ? BK.info(ORG[sel][0], ORG[sel][1]) : `<p class="muted">Tap a structure. It springs into a label and its job appears here.</p>`}<table class="tbl small"><tr><th></th><th>Animal</th><th>Plant</th><th>Bact.</th></tr>${rows.map(r => `<tr><td>${r[0]}</td>${r.slice(1).map(tick).map((t, i) => `<td${['animal', 'plant', 'bacteria'][i] === type ? ' class="hl"' : ''}>${t}</td>`).join('')}</tr>`).join('')}</table><p class="muted small">Not every plant cell has chloroplasts: root cells, for example, are underground and have none.</p>`);
      void has;
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Light microscope and temporary slides ============================ */
SIMS.bscope = {
  title: 'Light microscope: make a slide, focus, magnify', desc: 'Prepare a temporary slide step by step, then turn the focus and change the objective lens. The total magnification and the size of what you see update as you go.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.35);
    let spec = 'onion', obj = 10, eye = 10, stain = true, step = 5, focus = 0.35;
    const zoom = new BK.Spring(10, { response: 0.45 }), blur = new BK.Spring(0.35);
    const STEPS = {
      onion: ['Peel a thin layer of epidermis from an onion scale (one cell thick).', 'Lay it flat on a drop of water on a clean slide; avoid folds.', 'Add a drop of iodine solution to stain it (nuclei show up yellow-brown).', 'Lower a coverslip at an angle with a mounted needle to avoid air bubbles.', 'Start on the lowest-power objective, focus with the coarse knob, then the fine knob.'],
      cheek: ['Gently scrape the inside of your cheek with a clean cotton bud.', 'Smear it onto a clean slide.', 'Add a drop of methylene blue to stain the nuclei.', 'Lower a coverslip at an angle to avoid air bubbles.', 'Start on the lowest-power objective, focus with the coarse knob, then the fine knob.'],
    };
    BK.seg(S.ctrls, 'Specimen', [['onion', 'Onion epidermis'], ['cheek', 'Cheek cells']], v => { spec = v; draw(); }, spec);
    BK.seg(S.ctrls, 'Objective lens', [['4', '×4'], ['10', '×10'], ['40', '×40']], v => { obj = +v; zoom.to(obj); }, '10');
    slider(S.ctrls, 'Focus knob', 0, 1, 0.01, focus, v => { focus = v; blur.to(Math.abs(v - 0.62)); }, v => (+v).toFixed(2));
    check(S.ctrls, 'Stain', true, v => { stain = v; });
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb);
    button(bb, '↺ Make the slide step by step', () => { step = 0; }); button(bb, '◀', () => { step = Math.max(0, step - 1); }); button(bb, 'Next step ▶', () => { step = Math.min(STEPS[spec].length, step + 1); }, 'btn small primary');
    // a field of cells generated once per specimen
    const cells = { onion: [], cheek: [] };
    for (let r = 0; r < 9; r++) for (let q = 0; q < 6; q++) cells.onion.push({ x: q * 1.0 + (r % 2) * 0.5, y: r * 0.42, w: 1.0, hgt: 0.42, nx: 0.3 + Math.random() * 0.4, ny: 0.4 + Math.random() * 0.2 });
    for (let i = 0; i < 26; i++) cells.cheek.push({ x: Math.random() * 6, y: Math.random() * 3.6, r: 0.28 + Math.random() * 0.08, a: Math.random() * 6 });
    blur.jump(Math.abs(focus - 0.62));
    const stop = BK.run(dt => { zoom.step(dt); blur.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, H = P.h, R = Math.min(W, H) * 0.42, cx = W / 2, cy = H / 2, dark = BK.isDark(); P.clear();
      const ready = step >= STEPS[spec].length - 1;
      // eyepiece circle
      c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fillStyle = '#fdfdf7'; c.fill(); c.clip();
      if (ready) {
        const k = zoom.v * 2.4, bl = Math.min(14, blur.v * 40);
        c.filter = bl > 0.4 ? `blur(${bl.toFixed(1)}px)` : 'none';
        c.translate(cx, cy); c.scale(k, k); c.translate(-3, -1.9);
        if (spec === 'onion') for (const q of cells.onion) { c.strokeStyle = '#8d8d60'; c.lineWidth = 0.035; c.strokeRect(q.x, q.y, q.w, q.hgt); c.fillStyle = stain ? 'rgba(214,180,60,.25)' : 'rgba(220,220,200,.2)'; c.fillRect(q.x, q.y, q.w, q.hgt); c.beginPath(); c.ellipse(q.x + q.nx * q.w, q.y + q.ny * q.hgt, 0.07, 0.055, 0, 0, 7); c.fillStyle = stain ? '#8d5b00' : 'rgba(150,150,140,.35)'; c.fill(); }
        else for (const q of cells.cheek) { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, r = q.r * (1 + 0.12 * Math.sin(a * 3 + q.a)); c.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } c.fillStyle = stain ? 'rgba(80,140,230,.22)' : 'rgba(200,210,220,.25)'; c.fill(); c.strokeStyle = stain ? '#3f6fc0' : '#aab'; c.lineWidth = 0.02; c.stroke(); c.beginPath(); c.arc(q.x, q.y, 0.06, 0, 7); c.fillStyle = stain ? '#1a3f99' : 'rgba(150,150,170,.4)'; c.fill(); }
        c.filter = 'none';
      } else { c.fillStyle = '#eceadf'; c.fillRect(cx - R, cy - R, 2 * R, 2 * R); }
      c.restore();
      c.beginPath(); c.arc(cx, cy, R, 0, 7); c.lineWidth = 10; c.strokeStyle = dark ? '#3a3a3c' : '#1d1d1f'; c.stroke();
      if (!ready) BK.txt(c, 'Prepare the slide first: press Next step', cx, cy, { size: 14, w: 600, align: 'center', color: '#555' });
      const total = obj * eye, fov = 2000 / total; // field of view diameter in µm (×100 ≈ 2 mm at ×10 total? scaled)
      const realCell = spec === 'onion' ? 250 : 60;
      setRead(S.read, `<p class="bio-h">Making the slide</p><ol class="steps">${STEPS[spec].map((s, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : 'todo'}">${s}</li>`).join('')}</ol>
        <p class="hl">Total magnification = eyepiece × objective = ${eye} × ${obj} = <b>×${total}</b></p>
        <p>A ${spec === 'onion' ? 'onion epidermis' : 'cheek'} cell is about ${realCell} µm long, so its image is ${realCell} × ${total} = ${(realCell * total / 1000).toFixed(realCell * total >= 10000 ? 0 : 1)} mm.</p>
        <p class="muted small">image size = actual size × magnification. ${blur.v > 0.08 && ready ? 'Turn the focus knob until the cells are sharp.' : ready ? 'In focus.' : ''} Field of view ≈ ${Math.round(fov * 10) / 10 * 10} µm across.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Stem cells, specialisation, organisation ============================ */
SIMS.bstem = {
  title: 'Stem cells and specialisation', desc: 'Tap the stem cell to make it divide, then choose what it becomes. Drag the organisation slider to zoom out from one cell to a whole organ system.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let mode = opt === 'ethics' ? 'ethics' : opt === 'levels' ? 'levels' : 'divide', fate = null, level = 0, bloom = 0;
    const cells = [{ x: 0, y: 0, s: new BK.Spring(1), px: new BK.Spring(0), py: new BK.Spring(0) }];
    const lv = new BK.Spring(0, { response: 0.5 }), morph = new BK.Spring(0, { response: 0.6 });
    const FATES = { nerve: ['Nerve cell', 'Long axon and branched endings carry impulses a long way.', '#7e57c2'], muscle: ['Muscle cell', 'Packed with protein fibres that contract; many mitochondria for energy.', '#e53935'], rbc: ['Red blood cell', 'Biconcave, no nucleus, full of haemoglobin to carry oxygen.', '#ff3b30'], palisade: ['Palisade cell (plant)', 'Many chloroplasts near the leaf surface for photosynthesis.', '#34c759'], root: ['Root hair cell (plant)', 'A long extension gives a large surface area to absorb water and minerals.', '#a1887f'] };
    const LEVELS = [['Cell', 'A muscle cell.'], ['Tissue', 'Many similar cells working together: muscle tissue.'], ['Organ', 'Several tissues working together: the heart (muscle, nerve and connective tissue).'], ['Organ system', 'Organs working together: the circulatory system (heart, blood vessels, blood).'], ['Organism', 'All the organ systems working together: a person.']];
    BK.seg(S.ctrls, 'Mode', [['divide', 'Divide & specialise'], ['levels', 'Levels of organisation'], ['ethics', 'Medicine: benefits & risks']], v => { mode = v; draw(); }, mode);
    const fs = h('div', { class: 'btnrow' }); S.ctrls.append(fs);
    Object.entries(FATES).forEach(([k, f]) => button(fs, f[0].replace(' (plant)', ''), () => { fate = k; morph.jump(0).to(1); }));
    slider(S.ctrls, 'Organisation level', 0, 4, 1, 0, v => { level = v; lv.to(v); }, v => LEVELS[v][0]);
    BK.pointer(P.cv, { tap: (x, y) => { if (mode !== 'divide' || cells.length >= 8) return; const n = cells.length; for (let i = 0; i < n; i++) { const a = cells[i], b = { x: a.x, y: a.y, s: new BK.Spring(0.6), px: new BK.Spring(a.px.v), py: new BK.Spring(a.py.v) }; b.s.to(1); cells.push(b); }
      cells.forEach((q, i) => { const ang = i / cells.length * Math.PI * 2, r = cells.length > 1 ? 0.9 + cells.length * 0.08 : 0; q.px.to(Math.cos(ang) * r, (Math.random() - 0.5) * 2); q.py.to(Math.sin(ang) * r * 0.7); }); bloom = 1; } });
    const stop = BK.run(dt => { cells.forEach(q => { q.s.step(dt); q.px.step(dt); q.py.step(dt); }); lv.step(dt); morph.step(dt); bloom = Math.max(0, bloom - dt * 2); draw(); });
    function cellShape(c, x, y, r, k, t) {
      c.save(); c.translate(x, y);
      const col = k ? BK.mix('#b0bec5', FATES[k][2], t) : '#90a4ae';
      c.fillStyle = col + ''; c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5;
      if (!k || t < 0.05) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.38, 0, 7); c.fillStyle = '#5e35b1'; c.fill(); }
      else if (k === 'nerve') { c.beginPath(); c.arc(0, 0, r * 0.6, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = col; c.beginPath(); c.moveTo(r * 0.5, 0); c.lineTo(r * (0.5 + 2 * t), 0); for (let i = -1; i <= 1; i++) { c.moveTo(r * (0.5 + 2 * t), 0); c.lineTo(r * (0.8 + 2 * t), i * r * 0.4 * t); } for (let i = 0; i < 5; i++) { const a = i * 1.26 + 1.2; c.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); c.lineTo(Math.cos(a) * r * (0.6 + 0.5 * t), Math.sin(a) * r * (0.6 + 0.5 * t)); } c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.25, 0, 7); c.fillStyle = '#5e35b1'; c.fill(); }
      else if (k === 'muscle') { const L = r * (1 + 1.3 * t), Hh = r * (1 - 0.5 * t); BK.rr(c, -L, -Hh, 2 * L, 2 * Hh, Hh); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * L / 7, -Hh * 0.8); c.lineTo(i * L / 7, Hh * 0.8); c.stroke(); } }
      else if (k === 'rbc') { c.beginPath(); c.ellipse(0, 0, r, r * (1 - 0.15 * t), 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 0, r * 0.45, r * 0.4, 0, 0, 7); c.fillStyle = 'rgba(120,0,0,.25)'; c.fill(); if (t < 0.5) { c.beginPath(); c.arc(0, 0, r * 0.38 * (1 - 2 * t), 0, 7); c.fillStyle = '#5e35b1'; c.fill(); } }
      else if (k === 'palisade') { const Hh = r * (1 + 0.8 * t), W = r * (1 - 0.35 * t); BK.rr(c, -W, -Hh, 2 * W, 2 * Hh, W * 0.4); c.fillStyle = '#c8e6c9'; c.fill(); c.stroke(); c.fillStyle = '#2e7d32'; for (let i = 0; i < Math.round(10 * t); i++) { c.beginPath(); c.ellipse((i % 2 ? 0.45 : -0.45) * W, -Hh * 0.8 + i * Hh * 0.17, W * 0.22, W * 0.14, 0, 0, 7); c.fill(); } }
      else if (k === 'root') { c.beginPath(); c.moveTo(-r, -r * 0.7); c.lineTo(r * 0.3, -r * 0.7); c.quadraticCurveTo(r * (0.6 + 1.6 * t), -r * 0.9, r * (0.8 + 2.2 * t), -r * 0.55); c.quadraticCurveTo(r * (0.6 + 1.6 * t), -r * 0.2, r * 0.6, -r * 0.1); c.lineTo(r * 0.6, r * 0.7); c.lineTo(-r, r * 0.7); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(-r * 0.3, 0.1 * r, r * 0.25, 0, 7); c.fillStyle = '#5e35b1'; c.fill(); }
      c.restore();
    }
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, H = P.h; P.clear();
      if (mode === 'divide') {
        const s = Math.min(W, H) * 0.12;
        cells.forEach(q => cellShape(c, W / 2 + q.px.v * s * 1.3, H / 2 + q.py.v * s * 1.3, s * 0.55 * q.s.v, fate, BK.clamp(morph.v, 0, 1)));
        BK.txt(c, cells.length < 8 ? 'Tap to make every cell divide' : 'Now choose a fate below', W / 2, 20, { size: 13, align: 'center', color: C.text });
        setRead(S.read, `<p class="bio-h">${cells.length} cell${cells.length > 1 ? 's' : ''}${fate ? ' → ' + FATES[fate][0] : ''}</p><p>A <b>stem cell</b> is an unspecialised cell that can divide to form more cells of the same type, and can go on to become specialised.</p>${fate ? `<p class="hl">${FATES[fate][1]}</p>` : '<p class="muted">Each division copies the cell exactly. Choose a fate to watch it specialise.</p>'}`);
      } else if (mode === 'levels') {
        const t = lv.v, base = Math.min(W, H) * 0.3, z = Math.pow(0.42, t), cx = W / 2, cy = H / 2;
        c.save(); c.translate(cx, cy);
        // cell → tissue → heart → circulatory → person, drawn nested and revealed by the zoom
        const fadeIn = k => BK.clamp(t - k + 1, 0, 1);
        c.globalAlpha = BK.clamp(1.6 - t, 0.15, 1); for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { if (i * i + j * j > 1 && t < 0.3) continue; cellShape(c, i * base * 0.5 * z * 1.9, j * base * 0.28 * z * 1.9, base * 0.25 * z, 'muscle', 1); }
        c.globalAlpha = fadeIn(2); if (c.globalAlpha > 0) { c.beginPath(); c.fillStyle = 'rgba(229,57,53,.75)'; const hs = base * 2.2 * z * 2.4; c.moveTo(0, hs * 0.35); c.bezierCurveTo(-hs * 0.9, -hs * 0.1, -hs * 0.45, -hs * 0.75, 0, -hs * 0.35); c.bezierCurveTo(hs * 0.45, -hs * 0.75, hs * 0.9, -hs * 0.1, 0, hs * 0.35); c.fill(); }
        c.globalAlpha = fadeIn(3); if (c.globalAlpha > 0) { const hs = base * 2.2 * z * 2.4; c.strokeStyle = '#e53935'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(i) * hs * 3, Math.sin(i) * hs * 3, Math.cos(i + 0.6) * hs * 5, Math.sin(i + 0.6) * hs * 5); c.stroke(); } }
        c.globalAlpha = fadeIn(4); if (c.globalAlpha > 0) { const p = base * 1.3; c.fillStyle = 'rgba(255,149,0,.25)'; c.strokeStyle = '#ff9500'; c.lineWidth = 2; c.beginPath(); c.arc(0, -p * 1.1, p * 0.35, 0, 7); c.fill(); c.stroke(); BK.rr(c, -p * 0.4, -p * 0.75, p * 0.8, p * 1.3, p * 0.2); c.fill(); c.stroke(); }
        c.restore();
        const L = LEVELS[Math.round(BK.clamp(t, 0, 4))];
        BK.txt(c, L[0], 16, 22, { size: 18, w: 700 });
        setRead(S.read, `<p class="bio-h">${L[0]}</p><p>${L[1]}</p><p class="muted small">cell → tissue → organ → organ system → organism. In multicellular organisms cells are organised into specialised tissues, organs and organ systems.</p>`);
      } else {
        const items = [['+', 'Bone marrow transplants', 'Stem cells in donated bone marrow replace a patient’s blood-forming cells, used to treat leukaemia.'], ['+', 'Replacing damaged cells', 'In future they may repair damaged tissue such as nerves or heart muscle.'], ['−', 'Pre-treatment', 'The patient’s own marrow must first be destroyed with radiotherapy or chemotherapy, which is harsh.'], ['−', 'Viruses and disease', 'Viruses or diseases could be transferred from other animals or donors.'], ['−', 'Tumours', 'Cells that keep dividing could form tumours.'], ['−', 'Wrong cell type', 'Stem cells might develop into unwanted cell types.'], ['?', 'Ethics', 'Using embryos as a source of stem cells raises ethical objections for some people.']];
        c.save(); items.forEach(([k, t], i) => { const y = 30 + i * (H - 40) / items.length; c.fillStyle = k === '+' ? 'rgba(52,199,89,.18)' : k === '−' ? 'rgba(255,59,48,.16)' : 'rgba(255,149,0,.18)'; BK.rr(c, 16, y - 14, W - 32, 30, 15); c.fill(); BK.txt(c, `${k}  ${t}`, 30, y + 1, { size: 14, w: 600 }); }); c.restore();
        setRead(S.read, `<p class="bio-h">Stem cells in medicine (Higher Tier)</p><ul>${items.map(([k, t, d]) => `<li><b>${k === '+' ? 'Benefit' : k === '−' ? 'Risk' : 'Issue'}: ${t}.</b> ${d}</li>`).join('')}</ul><p class="muted small">A balanced evaluation weighs the benefits against the risks and the ethical concerns.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Food tests ============================ */
SIMS.bfoodtest = {
  title: 'Food test bench', desc: 'Pick a food, then tap a reagent to add it. Benedict’s only works once the tube is heated in a water bath. Colours change to the real end points.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    const FOODS = { glucose: ['Glucose solution', { s: 1, st: 0, p: 0, f: 0 }], starch: ['Starch suspension', { s: 0, st: 1, p: 0, f: 0 }], egg: ['Egg white', { s: 0, st: 0, p: 1, f: 0 }], oil: ['Vegetable oil', { s: 0, st: 0, p: 0, f: 1 }], milk: ['Milk', { s: 0.6, st: 0, p: 1, f: 0.7 }], bread: ['Bread', { s: 0.15, st: 1, p: 0.4, f: 0.1 }], water: ['Water (control)', { s: 0, st: 0, p: 0, f: 0 }] };
    const TESTS = [
      { k: 'ben', n: 'Benedict’s', key: 's', from: '#2f6fd6', to: '#b5471b', mid: '#7aa33a', heat: true, what: 'reducing sugar', end: 'brick-red precipitate' },
      { k: 'iod', n: 'Iodine', key: 'st', from: '#c58a22', to: '#151530', what: 'starch', end: 'blue-black' },
      { k: 'biu', n: 'Biuret', key: 'p', from: '#2f6fd6', to: '#8a4fbf', what: 'protein / amino acids', end: 'lilac (purple)' },
      { k: 'eth', n: 'Ethanol', key: 'f', from: '#e9eef2', to: '#f7f7f2', what: 'fat', end: 'white emulsion (when poured into water)' },
    ];
    let food = 'milk';
    const tubes = TESTS.map(() => ({ added: false, heated: false, c: new BK.Spring(0, { response: 0.9 }), lvl: new BK.Spring(0, { response: 0.4 }), press: new BK.Spring(0, { response: 0.15 }) }));
    const sel = h('select', {}); Object.entries(FOODS).forEach(([k, v]) => sel.append(h('option', { value: k }, v[0]))); sel.value = food;
    sel.onchange = () => { food = sel.value; reset(); }; S.ctrls.append(h('label', { class: 'ctl' }, h('span', { class: 'lab' }, 'Food sample'), sel));
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb);
    button(bb, '🔥 Heat in water bath (~80 °C)', () => { tubes.forEach((t, i) => { if (TESTS[i].heat && t.added) { t.heated = true; target(i); } }); }, 'btn small primary'); button(bb, 'Reset tubes', () => reset());
    function reset() { tubes.forEach(t => { t.added = t.heated = false; t.c.jump(0); t.lvl.to(0); }); }
    function target(i) { const t = tubes[i], T = TESTS[i], amt = FOODS[food][1][T.key]; t.c.to(T.heat && !t.heated ? 0 : amt); }
    const geo = i => { const W = P.w, H = P.h, gap = W / 5; return { x: gap * (i + 1), y: H * 0.58, w: Math.min(46, gap * 0.45), h: H * 0.5 }; };
    BK.pointer(P.cv, {
      down: (x, y) => { for (let i = 0; i < 4; i++) { const g = geo(i); if (Math.abs(x - g.x) < g.w && y > g.y - g.h / 2 - 40 && y < g.y + g.h / 2) { tubes[i].press.to(1); return { i }; } } return null; },
      up: a => { tubes[a.i].press.to(0); }, tap: (x, y, a) => { if (a && a.i != null) { const t = tubes[a.i]; t.added = true; t.lvl.to(1); target(a.i); } },
    });
    const stop = BK.run(dt => { tubes.forEach(t => { t.c.step(dt); t.lvl.step(dt); t.press.step(dt); }); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, H = P.h; P.clear();
      if (tubes.some(t => t.heated)) { c.fillStyle = 'rgba(255,149,0,.10)'; BK.rr(c, W * 0.08, H * 0.36, W * 0.84, H * 0.56, 18); c.fill(); BK.txt(c, 'water bath', W * 0.1, H * 0.89, { size: 12, color: '#ff9500' }); }
      TESTS.forEach((T, i) => {
        const g = geo(i), t = tubes[i], s = 1 - 0.04 * t.press.v, k = BK.clamp(t.c.v, 0, 1);
        c.save(); c.translate(g.x, g.y); c.scale(s, s);
        const top = -g.h / 2, bot = g.h / 2, liq = top + g.h * 0.35;
        let col = T.k === 'ben' ? (k < 0.5 ? BK.mix(T.from, T.mid, k * 2) : BK.mix(T.mid, T.to, (k - 0.5) * 2)) : BK.mix(T.from, T.to, k);
        if (!t.added) col = '#f4efe2';
        c.fillStyle = col; c.beginPath(); c.moveTo(-g.w / 2, liq + (1 - t.lvl.v) * g.h * 0.2); c.lineTo(g.w / 2, liq + (1 - t.lvl.v) * g.h * 0.2); c.lineTo(g.w / 2, bot - g.w / 2); c.arc(0, bot - g.w / 2, g.w / 2, 0, Math.PI); c.closePath(); c.fill();
        if (T.k === 'eth' && t.added && k > 0.2) { c.fillStyle = `rgba(255,255,255,${0.75 * k})`; c.fill(); }
        if (T.k === 'ben' && t.heated && k > 0.6) { c.fillStyle = '#8f3316'; c.beginPath(); c.ellipse(0, bot - g.w * 0.35, g.w * 0.36, g.w * 0.18, 0, 0, 7); c.fill(); }
        c.strokeStyle = BK.isDark() ? '#aaa' : '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(-g.w / 2, top); c.lineTo(-g.w / 2, bot - g.w / 2); c.arc(0, bot - g.w / 2, g.w / 2, Math.PI, 0, true); c.lineTo(g.w / 2, top); c.stroke();
        c.restore();
        BK.txt(c, T.n, g.x, g.y - g.h / 2 - 28, { size: 13, w: 700, align: 'center' });
        BK.txt(c, t.added ? (T.heat && !t.heated ? 'heat it!' : 'tap = add more') : 'tap to add', g.x, g.y - g.h / 2 - 11, { size: 11, align: 'center', color: C.text });
      });
      const res = TESTS.map((T, i) => { const t = tubes[i], amt = FOODS[food][1][T.key], done = t.added && (!T.heat || t.heated); return `<tr><td>${T.n}</td><td>${T.what}</td><td>${done ? (amt > 0.05 ? `<b>${T.end}</b> ✓ present` : 'no change ✗ absent') : '<span class="muted">not done</span>'}</td></tr>`; }).join('');
      setRead(S.read, `<p class="bio-h">${FOODS[food][0]}</p><table class="tbl small"><tr><th>Reagent</th><th>Tests for</th><th>Result</th></tr>${res}</table>
        <p class="muted small">Starting colours: Benedict’s and biuret are blue, iodine solution is yellow-brown, ethanol is colourless. Benedict’s goes green → orange → brick red as more sugar is present.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Energy in food (burning) and energy needs ============================ */
SIMS.bcalor = {
  title: 'Burning food to measure its energy', desc: 'Burn a food sample under a boiling tube of water and watch the temperature climb. The readout works out the energy per gram and compares it with the label.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    const FOOD = { crisp: ['Crisp', 22.0], peanut: ['Peanut', 25.6], bread: ['Dry bread', 11.0], marsh: ['Marshmallow', 13.5], pasta: ['Dry pasta', 15.0] }; // kJ per g (label values)
    let mode = opt === 'needs' ? 'needs' : 'burn', food = 'crisp', mass = 0.5, vol = 20, eff = 0.35, burning = false, burnt = 0, T0 = 20;
    const temp = new BK.Spring(20, { response: 1.2 });
    BK.seg(S.ctrls, 'Show', [['burn', 'Burning food'], ['needs', 'Energy needs']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    let needs = { age: 15, sex: 'm', act: 1.6 };
    function ui() {
      box.innerHTML = '';
      if (mode === 'burn') {
        const sel = h('select', {}); Object.entries(FOOD).forEach(([k, v]) => sel.append(h('option', { value: k }, v[0]))); sel.value = food; sel.onchange = () => { food = sel.value; reset(); }; box.append(h('label', { class: 'ctl' }, h('span', { class: 'lab' }, 'Food'), sel));
        slider(box, 'Mass of food (g)', 0.2, 1.5, 0.05, mass, v => { mass = v; reset(); });
        slider(box, 'Volume of water (cm³)', 10, 50, 1, vol, v => { vol = v; reset(); }, v => v);
        BK.seg(box, 'Set-up', [['0.35', 'Basic (lots lost)'], ['0.75', 'Improved (draught shield, close)']], v => { eff = +v; reset(); }, String(eff));
        const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '🔥 Light it and hold under the tube', () => { reset(); burning = true; }, 'btn small primary'); button(bb, 'Reset', reset);
      } else {
        slider(box, 'Age (years)', 1, 80, 1, needs.age, v => { needs.age = v; }, v => v);
        BK.seg(box, 'Sex', [['m', 'Male'], ['f', 'Female']], v => { needs.sex = v; }, needs.sex);
        BK.seg(box, 'Activity', [['1.4', 'Low'], ['1.6', 'Moderate'], ['1.9', 'High']], v => { needs.act = +v; }, String(needs.act));
      }
    }
    function reset() { burning = false; burnt = 0; temp.jump(T0); }
    ui();
    const bars = [0, 1, 2, 3, 4].map(() => new BK.Spring(0, { response: 0.5 }));
    // estimated daily energy need (kJ): basal metabolic rate (Schofield-style, simplified) × activity
    const bmr = (age, sex) => { const wt = age < 18 ? 10 + age * (sex === 'm' ? 3.4 : 3.0) : sex === 'm' ? 75 : 63; if (age < 10) return (22.7 * wt + 495) * 4.184; if (age < 18) return (sex === 'm' ? 17.5 * wt + 651 : 12.2 * wt + 746) * 4.184; if (age < 60) return (sex === 'm' ? 15.3 * wt + 679 : 14.7 * wt + 496) * 4.184; return (sex === 'm' ? 11.6 * wt + 879 : 9.1 * wt + 659) * 4.184; };
    const stop = BK.run(dt => {
      if (mode === 'burn' && burning) { burnt = Math.min(1, burnt + dt / 6); const E = FOOD[food][1] * 1000 * mass * burnt * eff; temp.to(T0 + E / (vol * 4.2)); if (burnt >= 1) burning = false; }
      temp.step(dt); bars.forEach(b => b.step(dt)); draw();
    });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, H = P.h; P.clear();
      if (mode === 'burn') {
        const cx = W * 0.4, tubeT = H * 0.08, tubeB = H * 0.52, tw = 40;
        c.fillStyle = 'rgba(0,122,255,.25)'; const wl = tubeB - (tubeB - tubeT) * BK.clamp(vol / 60, 0.2, 0.8); BK.rr(c, cx - tw / 2, wl, tw, tubeB - wl, 8); c.fill();
        c.strokeStyle = C.fg; c.lineWidth = 2; BK.rr(c, cx - tw / 2, tubeT, tw, tubeB - tubeT, 10); c.stroke();
        // thermometer
        c.strokeStyle = '#d32f2f'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 8, tubeT - 20); c.lineTo(cx + 8, tubeB - 10); c.stroke();
        BK.txt(c, `${temp.v.toFixed(1)} °C`, cx + 36, tubeT + 10, { size: 18, w: 700, mono: true, color: '#d32f2f' });
        // food on mounted needle + flame
        const fy = H * 0.68; c.strokeStyle = C.axis; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 80, fy + 30); c.lineTo(cx, fy); c.stroke();
        c.fillStyle = BK.mix('#d7a35a', '#2b2b2b', burnt); c.beginPath(); c.ellipse(cx, fy, 14 * (1 - 0.4 * burnt), 9, 0, 0, 7); c.fill();
        if (burning) { const t = performance.now() / 90; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - 10 + i * 10, fy - 6); c.quadraticCurveTo(cx - 14 + i * 10 + Math.sin(t + i) * 4, fy - 40, cx - 6 + i * 6, fy - 64 - Math.sin(t * 1.3 + i) * 6); c.quadraticCurveTo(cx + i * 4, fy - 30, cx + 8 - i * 4, fy - 6); c.fillStyle = i === 1 ? 'rgba(255,204,0,.8)' : 'rgba(255,90,0,.7)'; c.fill(); } }
        if (eff > 0.5) { c.strokeStyle = 'rgba(142,142,147,.7)'; c.lineWidth = 3; c.strokeRect(cx - 70, H * 0.3, 140, H * 0.5); BK.txt(c, 'draught shield', cx, H * 0.83, { size: 11, align: 'center', color: C.text }); }
        const dT = temp.v - T0, E = vol * 4.2 * dT, per = E / 1000 / mass;
        setRead(S.read, `<p class="bio-h">${FOOD[food][0]}: ${mass} g</p><p>Energy = mass of water × 4.2 × temperature rise</p>
          <p class="hl">= ${vol} × 4.2 × ${dT.toFixed(1)} = <b>${Math.round(E)} J</b></p><p>Energy per gram = ${Math.round(E)} ÷ ${mass} = <b>${(per).toFixed(1)} kJ/g</b> (1 cm³ of water has a mass of 1 g)</p>
          <p class="muted small">The label says about ${FOOD[food][1]} kJ/g. The measurement is ${burnt >= 1 ? `${Math.round(per / FOOD[food][1] * 100)}% of that` : 'lower'} because heat is lost to the air and the glass, the food may not burn completely, and some energy goes into light. Improve it with a draught shield, holding the food closer, and stirring the water.</p>`);
      } else {
        const groups = [['Child (8)', 8, needs.sex], ['Teen (15)', 15, needs.sex], ['You', needs.age, needs.sex], ['Adult (35)', 35, needs.sex], ['Older (70)', 70, needs.sex]];
        const vals = groups.map(([, a, s]) => bmr(a, s) * needs.act); const max = 18000;
        bars.forEach((b, i) => b.to(vals[i] / max));
        const bw = (W - 80) / groups.length;
        groups.forEach(([n], i) => { const x = 50 + i * bw, hgt = (H - 80) * BK.clamp(bars[i].v, 0, 1.2); c.fillStyle = n === 'You' ? '#34c759' : 'rgba(52,199,89,.45)'; BK.rr(c, x + 8, H - 40 - hgt, bw - 16, hgt, 8); c.fill(); BK.txt(c, n, x + bw / 2, H - 24, { size: 12, align: 'center' }); BK.txt(c, `${Math.round(vals[i] / 100) / 10} MJ`, x + bw / 2, H - 50 - hgt, { size: 12, w: 700, align: 'center' }); });
        BK.txt(c, 'Estimated energy needed per day', 16, 18, { size: 13, w: 600 });
        setRead(S.read, `<p class="bio-h">Energy needs differ</p><ul><li><b>Age:</b> teenagers need a lot for growth; older people need less as metabolism slows and activity falls.</li><li><b>Sex:</b> males usually need more: on average they are larger with more muscle.</li><li><b>Activity:</b> the more active you are, the more energy your muscles use.</li></ul><p class="muted small">Estimates from basal metabolic rate × an activity factor. Pregnancy and breastfeeding also raise energy needs.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Nutrients and a balanced plate ============================ */
SIMS.bnutri = {
  title: 'Build a meal: nutrients and what they do', desc: 'Tap foods to add them to the plate (tap again to remove). Each bar fills with what that nutrient provides; the readout explains its job and what happens if you go short.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    const N = [['carb', 'Carbohydrate', 'energy (and storage as glycogen/starch)', 'tiredness'], ['fat', 'Fat', 'energy store and insulation', 'feeling cold, low energy reserve'], ['prot', 'Protein', 'growth and repair', 'poor growth, muscle loss'], ['water', 'Water', 'solvent and transport', 'dehydration'], ['fibre', 'Fibre', 'keeps food moving: prevents constipation', 'constipation'], ['vitC', 'Vitamin C', 'healthy skin and gums', 'scurvy (bleeding gums)'], ['vitD', 'Vitamin D', 'helps absorb calcium for bones', 'rickets (soft bones)'], ['ca', 'Calcium', 'strong bones and teeth', 'weak bones and teeth'], ['fe', 'Iron', 'makes haemoglobin in red blood cells', 'anaemia (tiredness)']];
    const F = { 'Bread': { carb: .35, fibre: .25, prot: .1 }, 'Pasta': { carb: .45, prot: .1 }, 'Chicken': { prot: .45, fat: .1 }, 'Fish': { prot: .35, vitD: .45, fat: .1 }, 'Milk': { ca: .45, prot: .12, vitD: .1, water: .25 }, 'Cheese': { ca: .4, fat: .3, prot: .2 }, 'Orange': { vitC: .6, water: .2, fibre: .1 }, 'Broccoli': { vitC: .4, fibre: .25, fe: .15, ca: .1 }, 'Red meat': { fe: .5, prot: .4, fat: .2 }, 'Spinach': { fe: .3, fibre: .15 }, 'Butter': { fat: .45, vitD: .1 }, 'Water': { water: .6 }, 'Beans': { prot: .25, fibre: .35, fe: .2 } };
    const on = new Set(opt === 'empty' ? [] : ['Bread', 'Chicken', 'Water']); let focus = 'carb';
    const bars = N.map(() => new BK.Spring(0, { response: 0.45 })), pop = {}; Object.keys(F).forEach(k => pop[k] = new BK.Spring(on.has(k) ? 1 : 0, { response: 0.3, damping: 0.75 }));
    const geo = () => { const W = P.w, H = P.h, cols = W < 520 ? 3 : 4, cw = Math.min(104, (W * 0.5 - 14) / cols); return { W, H, cw, ch: Math.min(46, (H - 40) / Math.ceil(13 / cols)), cols, x0: 12, y0: 30 }; };
    const chip = i => { const g = geo(); return { x: g.x0 + (i % g.cols) * g.cw, y: g.y0 + Math.floor(i / g.cols) * g.ch, w: g.cw - 8, hh: g.ch - 10 }; };
    const barRow = i => { const g = geo(), bx = g.W * 0.54, bh = (g.H - 20) / N.length; return { x: bx, y: 12 + i * bh, w: g.W - bx - 14, hh: bh - 4 }; };
    BK.pointer(P.cv, {
      tap: (x, y) => {
        Object.keys(F).forEach((k, i) => { const r = chip(i); if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.hh) { if (on.has(k)) on.delete(k); else on.add(k); pop[k].to(on.has(k) ? 1 : 0, on.has(k) ? 6 : 0); } });
        N.forEach((n, i) => { const r = barRow(i); if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.hh) focus = n[0]; });
      }, cursor: () => 'pointer',
    });
    const stop = BK.run(dt => { const tot = {}; on.forEach(k => Object.entries(F[k]).forEach(([n, v]) => tot[n] = (tot[n] || 0) + v)); N.forEach((n, i) => bars[i].to(Math.min(1.2, tot[n[0]] || 0))); bars.forEach(b => b.step(dt)); Object.values(pop).forEach(p => p.step(dt)); draw(); });
    function draw() {
      const C = COL(), c = P.ctx; P.clear(); const g = geo();
      BK.txt(c, 'Tap foods to add or remove', g.x0, 16, { size: 12, color: C.text });
      Object.keys(F).forEach((k, i) => { const r = chip(i), s = 0.92 + 0.08 * pop[k].v; c.save(); c.translate(r.x + r.w / 2, r.y + r.hh / 2); c.scale(s, s); c.fillStyle = on.has(k) ? 'rgba(52,199,89,.9)' : (BK.isDark() ? '#2c2c2e' : '#f2f2f7'); BK.rr(c, -r.w / 2, -r.hh / 2, r.w, r.hh, r.hh / 2); c.fill(); BK.txt(c, k, 0, 0, { size: r.w < 70 ? 10 : 12, w: 600, align: 'center', color: on.has(k) ? '#fff' : C.fg }); c.restore(); });
      N.forEach((n, i) => { const r = barRow(i), v = BK.clamp(bars[i].v, 0, 1.2), bh = Math.max(6, r.hh - 14), by = r.y + r.hh - bh; BK.txt(c, n[1], r.x + 2, r.y + 5, { size: 11, w: focus === n[0] ? 800 : 600, color: focus === n[0] ? C.fg : C.text }); c.fillStyle = BK.isDark() ? '#2c2c2e' : '#ececf0'; BK.rr(c, r.x, by, r.w, bh, bh / 2); c.fill(); c.fillStyle = v >= 0.5 ? '#34c759' : v > 0.2 ? '#ff9f0a' : '#ff3b30'; BK.rr(c, r.x, by, Math.max(bh, r.w * Math.min(1, v)), bh, bh / 2); c.fill(); });
      const n = N.find(q => q[0] === focus), i = N.indexOf(n), v = bars[i].v;
      setRead(S.read, `<p class="bio-h">${n[1]}</p><p><b>Job:</b> ${n[2]}.</p><p><b>Short of it:</b> ${n[3]}.</p><p class="${v < 0.2 ? 'badm' : 'hl'}">${v < 0.2 ? 'Your plate is short of this one. Which food would fix it?' : v < 0.5 ? 'Some, but not much.' : 'Well covered.'}</p>
        <p class="muted small">Big molecules: <b>carbohydrates</b> (starch, glycogen, cellulose) are made of sugars such as glucose; <b>proteins</b> are chains of amino acids; <b>fats/lipids</b> are made of fatty acids and glycerol. Tap a nutrient name to see its job.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};
