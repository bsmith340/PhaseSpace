// GCSE Biology simulations, part 2: the circulatory system.
//  bheart   the heart as a one-way pump: chambers, valves, wall thickness, coronary vessels
//  bcirc    double circulation: heart, lungs, liver, kidneys and intestine, with every vessel named
//  bvessel  arteries, veins and capillaries: structure ↔ function, valves stopping backflow
//  bpulse   exercise and pulse rate (and breathing); trained vs untrained heart; cardiac output
//  bblood   a blood smear; red cells in water (lysis); clotting
//  bcvd     cholesterol, clots, heart attacks and strokes; stents, statins, aspirin; risk; costs to society
'use strict';
(() => {
const { Spring, pointer, txt, rr, seg, isDark, mix, clamp, lerp, run, callout, info, chart, plot, glass, hits, inR, inC, rnd } = BK;
const RED = '#e5383b', BLUE = '#3a6fd8', PURP = '#7b5cc4';

/* ============================ The heart ============================ */
SIMS.bheart = {
  title: 'The heart: a one-way pump', desc: 'Watch blood move through the four chambers as the heart beats. Tap any chamber, valve or vessel to name it. Slow it right down to see each valve open and shut.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.25), H = hits();
    let bpm = 40, phase = 0, sel = null, labels = true, flow = true;
    const pick = new Spring(0, { response: 0.3 });
    slider(S.ctrls, 'Heart rate (beats per minute)', 10, 180, 1, bpm, v => { bpm = v; }, v => v);
    check(S.ctrls, 'Show labels', true, v => { labels = v; });
    check(S.ctrls, 'Show blood flow', true, v => { flow = v; });
    const INFO = {
      ra: ['Right atrium', 'Receives deoxygenated blood from the body through the vena cava. Thin wall: it only pushes blood down into the right ventricle.'],
      rv: ['Right ventricle', 'Pumps deoxygenated blood to the lungs through the pulmonary artery. Its wall is thicker than an atrium’s but thinner than the left ventricle’s, because the lungs are close by.'],
      la: ['Left atrium', 'Receives oxygenated blood from the lungs through the pulmonary vein.'],
      lv: ['Left ventricle', 'Pumps oxygenated blood to the whole body through the aorta. It has the thickest muscle wall because it must create the highest pressure.'],
      tv: ['Valve between right atrium and ventricle (tricuspid)', 'Opens to let blood into the ventricle, then snaps shut when the ventricle contracts, so blood cannot flow back into the atrium.'],
      bv: ['Valve between left atrium and ventricle (bicuspid)', 'Stops backflow from the left ventricle into the left atrium when the ventricle contracts.'],
      sp: ['Semilunar valve (pulmonary)', 'At the base of the pulmonary artery. Shuts when the ventricle relaxes so blood cannot fall back into it.'],
      sa: ['Semilunar valve (aortic)', 'At the base of the aorta. Stops blood flowing back into the left ventricle.'],
      vc: ['Vena cava', 'The main vein: brings deoxygenated blood from the body back to the right atrium.'],
      pa: ['Pulmonary artery', 'Carries deoxygenated blood from the right ventricle to the lungs. The only artery carrying deoxygenated blood.'],
      pv: ['Pulmonary vein', 'Carries oxygenated blood from the lungs to the left atrium. The only vein carrying oxygenated blood.'],
      ao: ['Aorta', 'The main artery: carries oxygenated blood at high pressure from the left ventricle to the body.'],
      co: ['Coronary arteries', 'Branch off the aorta and run over the surface of the heart, supplying the heart muscle itself with oxygen and glucose for respiration. A blockage here causes a heart attack.'],
      sep: ['Septum', 'The wall between the left and right sides. It keeps oxygenated and deoxygenated blood apart.'],
    };
    // particles: [side, s]
    const parts = []; for (let i = 0; i < 70; i++) parts.push({ side: i % 2, s: Math.random() * 3 });
    function geo() {
      const W = P.w, Hh = P.h, w = Math.min(W * 0.6, Hh * 0.78), x0 = (W - w) / 2, y0 = Hh * 0.24, h = Hh * 0.6, mid = x0 + w / 2, ha = h * 0.34, ch = w * 0.12;
      return { W, Hh, w, h, x0, y0, mid, aY: y0 + ha, ha, ch, rx: (x0 + mid - ch) / 2, lx: (mid + ch + x0 + w) / 2 };
    }
    // squeeze: atria contract in 0–0.15, ventricles in 0.15–0.5
    const atSq = ph => ph < 0.15 ? Math.sin(ph / 0.15 * Math.PI) : 0;
    const vSq = ph => ph >= 0.15 && ph < 0.5 ? Math.sin((ph - 0.15) / 0.35 * Math.PI) : 0;
    const avOpen = ph => !(ph >= 0.15 && ph < 0.5);
    const slOpen = ph => ph >= 0.18 && ph < 0.48;
    // side 0 = right side of the heart (drawn on the left, as in a textbook diagram); 8 points: vein (0-2), atrium→ventricle (2-4), ventricle→artery (4-7)
    function paths(g) {
      const { x0, y0, w, h, mid, aY, ha, ch, rx, lx } = g;
      return [
        [[x0 - w * 0.14, y0 - h * 0.14], [rx - w * 0.06, y0 + ha * 0.25], [rx, y0 + ha * 0.6], [rx, aY + 4], [rx, y0 + h * 0.82], [mid - ch * 0.5, aY + h * 0.14], [mid - ch * 0.5, y0 - h * 0.08], [mid - w * 0.36, y0 - h * 0.22]],
        [[x0 + w + w * 0.14, y0 - h * 0.08], [lx + w * 0.06, y0 + ha * 0.25], [lx, y0 + ha * 0.6], [lx, aY + 4], [lx, y0 + h * 0.84], [mid + ch * 0.5, aY + h * 0.14], [mid + ch * 0.5, y0 - h * 0.1], [mid + w * 0.36, y0 - h * 0.2]],
      ];
    }
    const segOf = s => s < 1 ? 0 : s < 2 ? 1 : 2; // 0 vein→atrium, 1 atrium→ventricle, 2 ventricle→artery
    function posOn(path, s) {
      // map s∈[0,3) onto polyline: [0,1) → pts 0-2, [1,2) → pts 2-4, [2,3) → pts 4-7
      const ranges = [[0, 2], [2, 4], [4, 7]], k = Math.min(2, Math.floor(s)), f = s - k, [a, b] = ranges[k];
      const n = b - a, u = f * n, i = Math.min(n - 1, Math.floor(u)), t = u - i, A = path[a + i], B = path[a + i + 1];
      return [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
    }
    BK.pointer(P.cv, { tap: (x, y) => { sel = H.at(x, y); pick.jump(0).to(1); }, cursor: (x, y) => H.at(x, y) ? 'pointer' : 'default' });
    const stop = run(dt => {
      phase = (phase + dt * bpm / 60) % 1; pick.step(dt);
      const gates = [avOpen(phase) ? 0.55 : 0.25, avOpen(phase) ? (phase < 0.15 ? 1.6 : 0.7) : 0, slOpen(phase) ? 2.6 : 0];
      for (const p of parts) { const k = segOf(p.s); let v = gates[k] * bpm / 60; const nxt = p.s + v * dt; if (k < 2 && segOf(nxt) > k && gates[k + 1] === 0) p.s = Math.min(nxt, k + 0.999); else p.s = nxt; if (p.s >= 3) p.s -= 3; }
      draw();
    });
    function draw() {
      const C = COL(), c = P.ctx, g = geo(), { x0, y0, w, h, mid, aY, ha, ch, rx, lx } = g; P.clear(); H.clear();
      const a = atSq(phase), v = vSq(phase), dark = isDark(), PP = paths(g);
      const wallCol = dark ? '#b24a4a' : '#c9545a', inner = dark ? '#2a1a1d' : '#fdeeee';
      const segD = (x, y, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - A[0] - t * dx, y - A[1] - t * dy); };
      const tube = (pts, col, wd, key) => { c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = sel === key ? '#ff9f0a' : col; c.lineWidth = wd; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); H.add(key, (x, y) => pts.some((p, i) => i && segD(x, y, pts[i - 1], p) < wd / 2 + 6)); };
      // veins enter the atria; arteries rise from the ventricles through the channel between the atria
      tube(PP[0].slice(0, 2), BLUE, 24, 'vc'); tube(PP[1].slice(0, 2), RED, 20, 'pv');
      const box = (key, X, Y, W2, H2, wall, sq) => { const ins = sq * Math.min(W2, H2) * 0.08; c.fillStyle = sel === key ? mix(inner, '#ff9f0a', 0.25 + 0.2 * pick.v) : inner; rr(c, X + ins, Y + ins, W2 - 2 * ins, H2 - 2 * ins, 18); c.fill(); c.lineWidth = wall * (1 + sq * 0.5); c.strokeStyle = wallCol; c.stroke(); H.add(key, inR(X, Y, W2, H2)); };
      box('ra', x0, y0, mid - ch - x0 - 4, ha - 4, 5, a); box('la', mid + ch + 4, y0, x0 + w - mid - ch - 4, ha - 4, 5, a);
      box('rv', x0 + 5, aY + 5, mid - x0 - 16, h - ha - 5, 10, v); box('lv', mid + 11, aY + 5, x0 + w - mid - 16, h - ha - 5, 20, v);
      c.fillStyle = sel === 'sep' ? '#ff9f0a' : wallCol; c.fillRect(mid - 6, aY + 4, 12, h - ha - 4); H.add('sep', inR(mid - 9, aY + 4, 18, h - ha - 4));
      tube(PP[0].slice(5), BLUE, 22, 'pa'); tube(PP[1].slice(5), RED, 26, 'ao');
      // valves: flaps between atrium and ventricle hang open, then snap shut as the ventricle contracts
      const flap = (key, cx, half, open) => { const ang = open ? 1.2 : 0.06, L = half * 0.95; c.save(); c.strokeStyle = sel === key ? '#ff9f0a' : (dark ? '#f2f2f7' : '#fff'); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - half, aY + 2); c.lineTo(cx - half + Math.cos(ang) * L, aY + 2 + Math.sin(ang) * L); c.moveTo(cx + half, aY + 2); c.lineTo(cx + half - Math.cos(ang) * L, aY + 2 + Math.sin(ang) * L); c.stroke(); c.restore(); H.add(key, inR(cx - half - 6, aY - 12, 2 * half + 12, 34)); };
      flap('tv', rx, (mid - ch - x0) * 0.3, avOpen(phase)); flap('bv', lx, (x0 + w - mid - ch) * 0.3, avOpen(phase));
      const semi = (key, cx, open) => { const Y = aY - 2; c.save(); c.strokeStyle = sel === key ? '#ff9f0a' : '#fff'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); if (open) { c.moveTo(cx - 9, Y); c.lineTo(cx - 9, Y - 12); c.moveTo(cx + 9, Y); c.lineTo(cx + 9, Y - 12); } else { c.moveTo(cx - 9, Y); c.quadraticCurveTo(cx - 4, Y - 2, cx, Y - 8); c.moveTo(cx + 9, Y); c.quadraticCurveTo(cx + 4, Y - 2, cx, Y - 8); } c.stroke(); c.restore(); H.add(key, inR(cx - 14, Y - 18, 28, 26)); };
      semi('sp', mid - ch * 0.5, slOpen(phase)); semi('sa', mid + ch * 0.5, slOpen(phase));
      // coronary arteries: branch from the aorta and run over the outer surface of the ventricles
      const corL = [[mid + ch * 0.5 + 8, aY - 4], [mid + ch + 10, aY + 6], [x0 + w - 16, aY + 16], [x0 + w - 16, y0 + h * 0.86]], corD = [[mid + ch + 10, aY + 6], [mid + 22, aY + h * 0.2], [mid + 24, y0 + h * 0.9]], corR = [[mid - ch * 0.5 - 8, aY - 4], [mid - ch - 10, aY + 6], [x0 + 16, aY + 16], [x0 + 16, y0 + h * 0.82]];
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; [corL, corD, corR].forEach(L => { c.strokeStyle = dark ? 'rgba(28,28,30,.8)' : 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.strokeStyle = sel === 'co' ? '#ff9f0a' : '#ff6b3d'; c.lineWidth = 2.5; c.stroke(); }); c.restore();
      H.add('co', (x, y) => [corL, corD, corR].some(L => L.some((p, i) => i && segD(x, y, L[i - 1], p) < 8)));
      if (flow) for (const p of parts) { const [x, y] = posOn(PP[p.side], p.s); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = p.side ? RED : BLUE; c.globalAlpha = 0.92; c.fill(); c.globalAlpha = 1; }
      if (labels) {
        const narrow = P.w < 480, L = (s2, x, y, al = 'center') => txt(c, s2, x, y, { size: narrow ? 10.5 : 12, w: 600, align: al, bg: glass() });
        L('right atrium', rx, y0 + ha * 0.32); L('left atrium', lx, y0 + ha * 0.32); L('right ventricle', rx, aY + (h - ha) * 0.5); L('left ventricle', lx, aY + (h - ha) * 0.5);
        L(narrow ? 'vena cava' : 'vena cava', Math.max(34, PP[0][0][0]), PP[0][0][1] - 16); L(narrow ? 'pulm. artery' : 'pulmonary artery', PP[0][7][0], PP[0][7][1] - 16); L('aorta', PP[1][7][0], PP[1][7][1] - 18); L(narrow ? 'pulm. vein' : 'pulmonary vein', Math.min(P.w - 34, PP[1][0][0]), PP[1][0][1] - 16);
      }
      txt(c, 'right side', rx, y0 + h + 14, { size: 11, align: 'center', color: C.text }); txt(c, 'left side', lx, y0 + h + 14, { size: 11, align: 'center', color: C.text });
      const narrowS = P.w < 560, stage = phase < 0.15 ? (narrowS ? 'Atria contract' : 'Atria contract: blood is pushed into the ventricles') : phase < 0.5 ? (narrowS ? 'Ventricles contract' : 'Ventricles contract: valves between atria and ventricles shut; semilunar valves open') : (narrowS ? 'Heart relaxes, atria fill' : 'Heart relaxes: atria fill; semilunar valves shut');
      txt(c, stage, P.w / 2, P.h - 12, { size: 12, w: 600, align: 'center', color: C.fg });
      const sv = 70;
      setRead(S.read, `${sel ? info(INFO[sel][0], INFO[sel][1]) : '<p class="muted">Tap a chamber, valve or blood vessel.</p>'}
        <p class="hl"><b>Why a one-way pump?</b> Valves only open one way, so blood always flows atria → ventricles → arteries. Blue = deoxygenated, red = oxygenated.</p>
        <p>Cardiac output = heart rate × stroke volume = ${bpm} × ${sv} cm³ = <b>${(bpm * sv / 1000).toFixed(1)} litres per minute</b>.</p>
        <p class="muted small">The diagram is drawn as if you are facing the person, so their left side is on your right.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Double circulation ============================ */
SIMS.bcirc = {
  title: 'Double circulation: follow the blood', desc: 'Every vessel in and out of the heart, lungs, liver, kidneys and intestine. Tap a vessel to name it, or drag the journey slider to follow one red blood cell all the way round.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.05), H = hits();
    let route = ['liver', 'gut', 'kidney'].includes(opt) ? opt : 'gut', sel = null, journey = 0, playing = true;
    const jS = new Spring(0, { response: 0.25 });
    seg(S.ctrls, 'Body route', [['gut', 'Via intestine'], ['liver', 'Via liver'], ['kidney', 'Via kidneys']], v => { route = v; }, route);
    const js = slider(S.ctrls, 'Journey (drag to follow one cell)', 0, 1, 0.001, 0, v => { journey = v; playing = false; jS.to(v); }, v => Math.round(v * 100) + '%');
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, '▶ Play / pause', () => { playing = !playing; });
    // node positions in unit coordinates
    const N = { ra: [0.36, 0.42], rv: [0.36, 0.53], la: [0.64, 0.42], lv: [0.64, 0.53], lungs: [0.5, 0.1], liver: [0.42, 0.7], gut: [0.58, 0.83], kid: [0.5, 0.96] };
    const V = {
      pa: { n: 'Pulmonary artery', from: 'right ventricle', to: 'lungs', ox: false, p: 'high', note: 'The only artery that carries deoxygenated blood.', pts: [[0.36, 0.5], [0.3, 0.3], [0.38, 0.12]] },
      pv: { n: 'Pulmonary vein', from: 'lungs', to: 'left atrium', ox: true, p: 'low', note: 'The only vein that carries oxygenated blood.', pts: [[0.62, 0.12], [0.7, 0.3], [0.64, 0.42]] },
      ao: { n: 'Aorta', from: 'left ventricle', to: 'body', ox: true, p: 'high', note: 'The largest artery. Blood leaves the heart a second time, now pumped to the body.', pts: [[0.64, 0.55], [0.8, 0.5], [0.86, 0.62], [0.86, 0.96]] },
      vc: { n: 'Vena cava', from: 'body', to: 'right atrium', ox: false, p: 'low', note: 'The largest vein, returning blood to the heart.', pts: [[0.14, 0.96], [0.14, 0.6], [0.22, 0.44], [0.36, 0.42]] },
      ha: { n: 'Hepatic artery', from: 'aorta', to: 'liver', ox: true, p: 'high', note: 'Brings oxygenated blood to the liver cells.', pts: [[0.86, 0.68], [0.48, 0.68]] },
      hpv: { n: 'Hepatic portal vein', from: 'intestine', to: 'liver', ox: false, p: 'low', note: 'Carries blood rich in absorbed, digested food from the intestine to the liver, which processes it (for example storing glucose as glycogen).', pts: [[0.52, 0.83], [0.42, 0.83], [0.42, 0.73]] },
      hv: { n: 'Hepatic vein', from: 'liver', to: 'vena cava', ox: false, p: 'low', note: 'Takes deoxygenated blood away from the liver.', pts: [[0.36, 0.7], [0.14, 0.7]] },
      ma: { n: 'Mesenteric artery', from: 'aorta', to: 'intestine', ox: true, p: 'high', note: 'Supplies the intestine wall with oxygenated blood.', pts: [[0.86, 0.83], [0.64, 0.83]] },
      ra2: { n: 'Renal artery', from: 'aorta', to: 'kidneys', ox: true, p: 'high', note: 'Brings blood (with urea) to the kidneys for filtering.', pts: [[0.86, 0.93], [0.56, 0.93]] },
      rnv: { n: 'Renal vein', from: 'kidneys', to: 'vena cava', ox: false, p: 'low', note: 'Takes filtered blood away: it has the least urea of any vessel.', pts: [[0.44, 0.93], [0.14, 0.93]] },
    };
    const ORG = { lungs: ['Lungs', 'Blood picks up oxygen and loses carbon dioxide in the capillaries round the alveoli.'], liver: ['Liver', 'Processes absorbed food (stores glucose as glycogen), breaks down alcohol and makes urea.'], gut: ['Small intestine', 'Digested food is absorbed into the blood here.'], kid: ['Kidneys', 'Filter the blood: remove urea and control water balance.'], ra: ['Right atrium', ''], rv: ['Right ventricle', ''], la: ['Left atrium', ''], lv: ['Left ventricle', ''] };
    const ROUTES = { gut: ['lv', 'ao', 'ma', 'gut', 'hpv', 'liver', 'hv', 'vc', 'ra', 'rv', 'pa', 'lungs', 'pv', 'la'], liver: ['lv', 'ao', 'ha', 'liver', 'hv', 'vc', 'ra', 'rv', 'pa', 'lungs', 'pv', 'la'], kidney: ['lv', 'ao', 'ra2', 'kid', 'rnv', 'vc', 'ra', 'rv', 'pa', 'lungs', 'pv', 'la'] };
    const toPx = ([x, y]) => { const m = 24, W = P.w - 2 * m, Hh = P.h - 2 * m; return [m + x * W, m + y * Hh]; };
    // a route becomes one polyline; the aorta and vena cava are trimmed to the branch actually used
    function routePts(r) {
      const out = [], push = p => { const q = toPx(p); const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.5) out.push(q); };
      const seq = ROUTES[r];
      for (let i = 0; i < seq.length; i++) {
        const k = seq[i], nxt = seq[i + 1];
        if (V[k]) {
          let pts = V[k].pts;
          if (k === 'ao') { const by = V[nxt].pts[0][1]; pts = [[0.64, 0.55], [0.8, 0.5], [0.86, 0.62], [0.86, by]]; }
          if (k === 'vc') { const prev = V[seq[i - 1]]; const by = prev.pts[prev.pts.length - 1][1]; pts = [[0.14, by], [0.14, 0.6], [0.22, 0.44], [0.36, 0.42]]; }
          pts.forEach(push);
        } else if (N[k]) push(N[k]);
      }
      push(N.lv); return out;
    }
    function along(pts, t) { let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; } let s = t * L; for (let i = 0; i < seg.length; i++) { if (s <= seg[i]) { const f = seg[i] ? s / seg[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), i]; } s -= seg[i]; } return [...pts[pts.length - 1], seg.length - 1]; }
    // which vessel/organ is the cell in at journey t?
    function where(t) { const seq = ROUTES[route], pts = routePts(route), [x, y] = along(pts, t); let best = null, bd = 1e9; seq.forEach(k => { const L = V[k] ? (k === 'ao' || k === 'vc' ? routePts(route) : V[k].pts.map(toPx)) : [toPx(N[k])]; if (V[k] && (k === 'ao' || k === 'vc')) return; const d = L.length === 1 ? Math.hypot(x - L[0][0], y - L[0][1]) - 18 : Math.min(...L.slice(1).map((p, i) => dSeg(x, y, L[i], p))); if (d < bd) { bd = d; best = k; } }); if (bd > 14) { const vcD = dPoly(x, y, V.vc.pts.map(toPx)), aoD = dPoly(x, y, V.ao.pts.map(toPx)); best = vcD < aoD ? 'vc' : 'ao'; } return best; }
    const dSeg = (x, y, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - A[0] - t * dx, y - A[1] - t * dy); };
    const dPoly = (x, y, L) => Math.min(...L.slice(1).map((p, i) => dSeg(x, y, L[i], p)));
    const cells = Array.from({ length: 36 }, (_, i) => ({ r: ['gut', 'liver', 'kidney'][i % 3], t: Math.random() }));
    BK.pointer(P.cv, { tap: (x, y) => { sel = H.at(x, y); }, cursor: (x, y) => H.at(x, y) ? 'pointer' : 'default' });
    const stop = run(dt => { if (playing) { journey = (journey + dt * 0.05) % 1; jS.jump(journey); js.set(journey); } else jS.step(dt); cells.forEach(q => q.t = (q.t + dt * 0.06) % 1); draw(); });
    function draw() {
      const C = COL(), c = P.ctx; P.clear(); H.clear();
      const vesselCol = k => V[k].ox ? RED : BLUE;
      const active = new Set(ROUTES[route]);
      // organs
      const organ = (k, col, w, hh) => { const [x, y] = toPx(N[k]); c.fillStyle = sel === k ? '#ff9f0a' : col; rr(c, x - w / 2, y - hh / 2, w, hh, 12); c.fill(); txt(c, ORG[k][0], x, y, { size: 12, w: 700, align: 'center', color: '#fff' }); H.add(k, inR(x - w / 2, y - hh / 2, w, hh)); };
      for (const k in V) { const pts = V[k].pts.map(toPx); c.save(); c.globalAlpha = active.has(k) ? 1 : 0.35; c.strokeStyle = vesselCol(k); c.lineWidth = sel === k ? 11 : 7; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); H.add(k, (x, y) => dPoly(x, y, pts) < 9); }
      organ('lungs', '#ff8fa3', P.w * 0.34, 36); organ('liver', '#8d4b3a', 96, 34); organ('gut', '#d98e04', 110, 30); organ('kid', '#7a3e8e', 96, 26);
      ['ra', 'rv', 'la', 'lv'].forEach(k => { const [x, y] = toPx(N[k]); c.fillStyle = sel === k ? '#ff9f0a' : (k[0] === 'r' ? BLUE : RED); rr(c, x - 32, y - 20, 64, 40, 10); c.fill(); txt(c, k.toUpperCase(), x, y, { size: 12, w: 800, align: 'center', color: '#fff' }); H.add(k, inR(x - 32, y - 20, 64, 40)); });
      // flowing cells (each follows its own route)
      cells.forEach(q => { const pts = routePts(q.r), [x, y] = along(pts, q.t), k = whereFast(q.r, q.t); c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fillStyle = k ? RED : BLUE; c.globalAlpha = 0.75; c.fill(); c.globalAlpha = 1; });
      // the traced cell
      const pts = routePts(route), [x, y] = along(pts, jS.v), here = where(jS.v), ox = whereFast(route, jS.v);
      c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = ox ? RED : BLUE; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
      const lab = V[here] ? V[here].n : ORG[here] ? ORG[here][0] : ''; if (lab) txt(c, lab, x + 14, y - 14, { size: 13, w: 700, bg: glass() });
      const show = sel || here, sv = V[show], so = ORG[show];
      const seqHtml = ROUTES[route].map(k => `<span class="${k === here ? 'chip on' : 'chip'}">${V[k] ? V[k].n : ORG[k][0]}</span>`).join(' → ');
      setRead(S.read, `${sv ? info(sv.n, `${sv.from} → ${sv.to}. Carries <b>${sv.ox ? 'oxygenated' : 'deoxygenated'}</b> blood at <b>${sv.p}</b> pressure. ${sv.note}`) : so ? info(so[0], so[1] || 'A chamber of the heart.') : ''}
        <p class="small">${seqHtml}</p>
        <p class="hl"><b>Double circulation:</b> on one trip round the body the blood passes through the heart <b>twice</b>: once to be pumped to the lungs (pulmonary circulation), once to be pumped to the body (systemic circulation). This keeps the pressure high for the body.</p>`);
    }
    // oxygenated while between lungs→pv→la→lv→ao→artery; deoxygenated after the organ
    function whereFast(r, t) { const seq = ROUTES[r], pts = routePts(r), [, , i] = along(pts, t); const organIdx = pts.findIndex(p => { const o = toPx(N[seq[3]]); return Math.hypot(p[0] - o[0], p[1] - o[1]) < 1; }); const lungIdx = pts.findIndex(p => { const o = toPx(N.lungs); return Math.hypot(p[0] - o[0], p[1] - o[1]) < 1; }); return i < organIdx || i >= lungIdx; }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Blood vessels ============================ */
SIMS.bvessel = {
  title: 'Arteries, veins and capillaries', desc: 'Compare the three vessels side by side as the pulse passes. Below, drag the blood left or right: the valves in the vein swing shut against backflow.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.2), H = hits();
    let sel = null, t = 0, drag = 0;
    const flowS = new Spring(0.4, { response: 0.3 }), pick = new Spring(0, { response: 0.3 });
    const INFO = {
      artery: ['Artery', 'Thick wall with lots of <b>muscle and elastic fibres</b> to withstand and even out the <b>high pressure</b> from the heart; a <b>narrow lumen</b> keeps the pressure up. Carries blood <b>away from the heart</b> (usually oxygenated). No valves (except where they leave the heart).'],
      vein: ['Vein', 'Thin wall with little muscle or elastic tissue because the blood is at <b>low pressure</b>; a <b>wide lumen</b> lets blood flow easily; <b>valves</b> stop blood flowing backwards. Carries blood <b>towards the heart</b> (usually deoxygenated).'],
      cap: ['Capillary', 'Wall only <b>one cell thick</b> and <b>permeable</b>, so substances (oxygen, glucose, carbon dioxide, urea) are exchanged with the tissues by diffusion. Lumen just wide enough for red cells to squeeze through in single file.'],
      valve: ['Valve in a vein', 'Flaps that open when blood flows towards the heart and are pushed shut by blood flowing backwards.'],
    };
    BK.pointer(P.cv, {
      down: (x, y) => y > P.h * 0.56 ? { x0: x, f0: flowS.v } : null,
      drag: (a, x) => { drag = clamp(a.f0 + (x - a.x0) / (P.w * 0.3), -1.2, 1.2); flowS.jump(drag); },
      up: (a, x, y, v) => { flowS.to(0.4, v.vx / (P.w * 0.3)); },
      tap: (x, y) => { const k = H.at(x, y); if (k) { sel = k; pick.jump(0).to(1); } }, touch: 'pan-y',
    });
    const pts = Array.from({ length: 60 }, () => ({ x: Math.random(), y: rnd(-0.7, 0.7) }));
    const stop = run(dt => { t += dt; flowS.step(dt); pick.step(dt); const f = flowS.v; pts.forEach(p => { let nx = p.x + f * dt * 0.25; // valves at x = 0.3, 0.7 block backward flow
      if (f < 0) for (const vx of [0.33, 0.68]) if (p.x >= vx && nx < vx) nx = vx + 0.002; p.x = nx > 1 ? nx - 1 : nx < 0 ? nx + 1 : nx; }); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear(); H.clear();
      const pulse = Math.max(0, Math.sin(t * 6.28 * 1.1)) ** 3, top = Hh * 0.28, r0 = Math.min(W / 7.5, Hh * 0.2);
      const xs = [W * 0.18, W * 0.5, W * 0.82];
      // artery
      const ring = (cx, R, wall, lumenScale, layers, key) => { const out = R, lum = R * lumenScale; c.beginPath(); c.arc(cx, top, out, 0, 7); c.fillStyle = layers[2]; c.fill(); c.beginPath(); c.arc(cx, top, lum + wall * 0.55, 0, 7); c.fillStyle = layers[1]; c.fill(); c.beginPath(); c.arc(cx, top, lum + 3, 0, 7); c.fillStyle = layers[0]; c.fill(); c.beginPath(); c.arc(cx, top, lum, 0, 7); c.fillStyle = key === 'artery' ? RED : BLUE; c.fill(); if (sel === key) { c.beginPath(); c.arc(cx, top, out + 5, 0, 7); c.strokeStyle = '#ff9f0a'; c.lineWidth = 3; c.stroke(); } H.add(key, inC(cx, top, out + 6)); };
      ring(xs[0], r0 * (1 + 0.06 * pulse), r0 * 0.55, 0.32 + 0.05 * pulse, ['#f3c6c6', '#d46a6a', '#e9a1a1'], 'artery');
      ring(xs[1], r0 * 0.95, r0 * 0.2, 0.72, ['#c9d4f2', '#9fb0e0', '#b8c6ee'], 'vein');
      c.beginPath(); c.arc(xs[2], top, r0 * 0.28, 0, 7); c.strokeStyle = '#d98e8e'; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(xs[2], top, r0 * 0.24, 0, 7); c.fillStyle = mix(RED, BLUE, 0.5); c.fill(); if (sel === 'cap') { c.beginPath(); c.arc(xs[2], top, r0 * 0.4, 0, 7); c.strokeStyle = '#ff9f0a'; c.lineWidth = 3; c.stroke(); } H.add('cap', inC(xs[2], top, r0 * 0.5));
      ['Artery', 'Vein', 'Capillary (enlarged)'].forEach((s, i) => txt(c, s, xs[i], top + r0 + 18, { size: 13, w: 700, align: 'center' }));
      txt(c, 'wall: thick, muscle + elastic', xs[0], top + r0 + 34, { size: 11, align: 'center', color: C.text });
      txt(c, 'wall: thin; wide lumen', xs[1], top + r0 + 34, { size: 11, align: 'center', color: C.text });
      txt(c, 'one cell thick', xs[2], top + r0 + 34, { size: 11, align: 'center', color: C.text });
      // vein, long section
      const y0 = Hh * 0.62, y1 = Hh * 0.92, cy = (y0 + y1) / 2, L = 30, R = W - 30;
      c.fillStyle = dark ? '#22304a' : '#e6ecfb'; rr(c, L, y0, R - L, y1 - y0, 14); c.fill(); c.strokeStyle = '#9fb0e0'; c.lineWidth = 6; c.beginPath(); c.moveTo(L, y0); c.lineTo(R, y0); c.moveTo(L, y1); c.lineTo(R, y1); c.stroke();
      const f = flowS.v;
      pts.forEach(p => { c.beginPath(); c.arc(L + p.x * (R - L), cy + p.y * (y1 - y0) * 0.42, 4, 0, 7); c.fillStyle = BLUE; c.fill(); });
      for (const vx of [0.33, 0.68]) { const X = L + vx * (R - L), open = f >= 0, ang = open ? 0.35 : 1.25, len = (y1 - y0) * 0.48; c.save(); c.strokeStyle = sel === 'valve' ? '#ff9f0a' : (dark ? '#f2f2f7' : '#3a3a3c'); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, y0 + 3); c.lineTo(X + Math.cos(ang) * len * 0.9, y0 + Math.sin(ang) * len); c.moveTo(X, y1 - 3); c.lineTo(X + Math.cos(ang) * len * 0.9, y1 - Math.sin(ang) * len); c.stroke(); c.restore(); H.add('valve', inR(X - 10, y0, 40, y1 - y0)); }
      txt(c, f >= 0 ? 'towards the heart →  valves open' : '← backflow: valves pushed shut', W / 2, y0 - 14, { size: 13, w: 700, align: 'center', color: f >= 0 ? '#34c759' : '#ff3b30' });
      txt(c, 'Drag the blood ←→', R, y1 + 14, { size: 11, align: 'right', color: C.text });
      setRead(S.read, `${sel ? info(INFO[sel][0], INFO[sel][1]) : '<p class="muted">Tap a vessel or a valve for details.</p>'}
        <table class="tbl small"><tr><th></th><th>Artery</th><th>Vein</th><th>Capillary</th></tr><tr><td>Wall</td><td>thick</td><td>thin</td><td>one cell</td></tr><tr><td>Muscle & elastic fibres</td><td>lots</td><td>little</td><td>none</td></tr><tr><td>Lumen</td><td>narrow</td><td>wide</td><td>very narrow</td></tr><tr><td>Valves</td><td>no</td><td>yes</td><td>no</td></tr><tr><td>Pressure</td><td>high</td><td>low</td><td>falling</td></tr></table>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Exercise, pulse, breathing ============================ */
SIMS.bpulse = {
  title: 'Exercise: pulse rate and breathing', desc: 'Choose an activity and watch the pulse rate (and breathing) respond, then recover. Compare a trained and an untrained heart. Take the pulse yourself with the 15-second count.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let level = 0, trained = false, show = opt === 'breath' ? 'breath' : 'pulse', tm = 0, hist = [], counting = null;
    const LV = [['Rest', 0], ['Walk', 0.3], ['Jog', 0.65], ['Sprint', 1]];
    const hr = new Spring(72, { response: 6 }), br = new Spring(12, { response: 5 }), depth = new Spring(0.5, { response: 4 });
    seg(S.ctrls, 'Activity', LV.map((l, i) => [i, l[0]]), v => { level = +v; }, 0);
    seg(S.ctrls, 'Heart', [['u', 'Untrained'], ['t', 'Trained athlete']], v => { trained = v === 't'; }, 'u');
    seg(S.ctrls, 'Graph', [['pulse', 'Pulse'], ['breath', 'Breathing']], v => { show = v; }, show);
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, '⏱ Take pulse (15 s count)', () => { counting = { t: 0, n: 0, last: 0 }; }, 'btn small primary'); button(bb, 'Clear graph', () => { hist = []; tm = 0; });
    const rest = () => trained ? 58 : 72, max = 195, sv = () => (trained ? 92 : 70) + LV[level][1] * (trained ? 40 : 25);
    let beat = 0, flash = 0, breathPh = 0;
    const stop = run(dt => {
      const k = LV[level][1]; hr.to(rest() + (max - rest()) * k * (trained ? 0.85 : 1)); br.to(12 + 30 * k); depth.to(0.45 + 0.5 * k);
      hr.step(dt); br.step(dt); depth.step(dt); tm += dt;
      beat += dt * hr.v / 60; if (beat >= 1) { beat -= 1; flash = 1; if (counting && counting.t < 15) counting.n++; }
      flash = Math.max(0, flash - dt * 5); breathPh += dt * br.v / 60 * Math.PI * 2;
      if (counting) { counting.t += dt; if (counting.t >= 15.5) counting.done = true; }
      if (!hist.length || tm - hist[hist.length - 1][0] > 0.25) { hist.push([tm, hr.v, br.v, Math.sin(breathPh) * depth.v]); if (hist.length > 480) hist.shift(); }
      draw();
    });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      // runner + heart
      const k = LV[level][1], gx = W * 0.14, gy = Hh * 0.45, s = Math.min(W, Hh) * 0.11, ph = tm * (2 + 8 * k);
      c.save(); c.strokeStyle = C.fg; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.arc(gx, gy - s * 1.6, s * 0.35, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(gx, gy - s * 1.2); c.lineTo(gx + k * s * 0.2, gy); c.stroke();
      const leg = (a) => { c.beginPath(); c.moveTo(gx + k * s * 0.2, gy); c.lineTo(gx + k * s * 0.2 + Math.sin(a) * s * 0.6 * (0.3 + k), gy + s); c.stroke(); };
      leg(ph); leg(ph + Math.PI);
      const arm = (a) => { c.beginPath(); c.moveTo(gx + k * s * 0.1, gy - s * 0.95); c.lineTo(gx + Math.sin(a) * s * 0.5 * (0.3 + k), gy - s * 0.35); c.stroke(); };
      arm(ph + Math.PI); arm(ph); c.restore();
      const hs = s * (0.55 + 0.12 * flash); c.save(); c.translate(gx, gy + s * 1.9); c.scale(hs / 20, hs / 20); c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-18, -6, -10, -20, 0, -10); c.bezierCurveTo(10, -20, 18, -6, 0, 6); c.fillStyle = RED; c.fill(); c.restore();
      txt(c, `${Math.round(hr.v)} bpm`, gx, gy + s * 2.9, { size: 16, w: 700, align: 'center', mono: true, color: RED });
      // graph
      const gx0 = W * 0.32, gw = W * 0.64, gy0 = 26, gh = Hh - 70, span = 60, t1 = Math.max(span, tm), t0 = t1 - span;
      if (show === 'pulse') {
        const ch = chart(c, gx0, gy0, gw, gh, { x0: t0, x1: t1, y0: 40, y1: 200, yt: [60, 100, 140, 180], yl: 'pulse rate (beats per minute)', xl: 'time (s)' });
        plot(c, hist.filter(p => p[0] >= t0).map(p => [ch.X(p[0]), ch.Y(p[1])]), RED);
        c.save(); c.setLineDash([5, 5]); c.strokeStyle = C.text; c.beginPath(); c.moveTo(gx0, ch.Y(rest())); c.lineTo(gx0 + gw, ch.Y(rest())); c.stroke(); c.restore(); txt(c, 'resting rate', gx0 + gw - 4, ch.Y(rest()) - 8, { size: 10, align: 'right', color: C.text });
      } else {
        const ch = chart(c, gx0, gy0, gw, gh, { x0: t0, x1: t1, y0: -1.1, y1: 1.1, yl: 'volume of air in lungs (relative)', xl: 'time (s)' });
        plot(c, hist.filter(p => p[0] >= t0).map(p => [ch.X(p[0]), ch.Y(p[3])]), BLUE);
      }
      if (counting && !counting.done) txt(c, `Counting… ${counting.n} beats in ${counting.t.toFixed(1)} s`, gx0 + 8, gy0 + 12, { size: 13, w: 700, bg: glass() });
      const co = hr.v * sv() / 1000;
      setRead(S.read, `<p class="bio-h">${LV[level][0]} · ${trained ? 'trained' : 'untrained'} heart</p>
        <p>Pulse <b>${Math.round(hr.v)}</b> bpm · breathing <b>${Math.round(br.v)}</b> breaths/min, ${depth.v > 0.7 ? 'deep' : depth.v > 0.55 ? 'deeper' : 'shallow'}</p>
        <p>Cardiac output = heart rate × stroke volume = ${Math.round(hr.v)} × ${Math.round(sv())} cm³ = <b>${co.toFixed(1)} L/min</b></p>
        ${counting && counting.done ? `<p class="hl">You counted <b>${counting.n}</b> beats in 15 s → pulse = ${counting.n} × 4 = <b>${counting.n * 4} bpm</b>.</p>` : ''}
        <p class="muted small"><b>Why it rises:</b> working muscles respire faster, so they need more oxygen and glucose and produce more carbon dioxide. The heart beats faster (and harder) and you breathe faster and deeper. <b>Regular exercise</b> strengthens the heart muscle, so each beat pumps more blood: a lower resting pulse and an increased cardiac output at rest, and a faster recovery.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Blood smear, lysis, clotting ============================ */
SIMS.bblood = {
  title: 'Blood under the microscope', desc: 'Tap the cells in a stained blood smear. Then put red cells in water and watch them burst (lysis), or cut a vessel and watch platelets make a clot.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.4);
    let mode = ['smear', 'lysis', 'clot'].includes(opt) ? opt : 'smear', sel = null, conc = 0.9, cut = false, clotT = 0;
    seg(S.ctrls, 'Show', [['smear', 'Blood smear'], ['lysis', 'Red cells in solutions'], ['clot', 'Clotting']], v => { mode = v; sel = null; cut = false; clotT = 0; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() {
      box.innerHTML = '';
      if (mode === 'lysis') slider(box, 'Salt concentration of the solution', 0, 3, 0.05, conc, v => { conc = v; }, v => v < 0.1 ? 'pure water' : Math.abs(v - 0.9) < 0.15 ? 'same as plasma' : v > 1.05 ? 'concentrated' : 'dilute');
      if (mode === 'clot') { const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '✂ Cut the skin', () => { cut = true; clotT = 0; }, 'btn small primary'); button(bb, 'Reset', () => { cut = false; clotT = 0; }); }
    }
    ui();
    const cells = []; for (let i = 0; i < 80; i++) cells.push({ x: Math.random(), y: Math.random(), r: rnd(0.028, 0.034), k: 'rbc', v: new Spring(1, { response: 1.2 }), burst: 0 });
    cells.push({ x: 0.3, y: 0.4, r: 0.06, k: 'phag' }, { x: 0.72, y: 0.65, r: 0.045, k: 'lymph' }, { x: 0.55, y: 0.2, r: 0.055, k: 'phag' });
    for (let i = 0; i < 18; i++) cells.push({ x: Math.random(), y: Math.random(), r: 0.008, k: 'plt' });
    const INFO = { rbc: ['Red blood cell', 'Specialised to carry oxygen: <b>biconcave</b> disc (large surface area for diffusion), <b>no nucleus</b> (more room), packed with <b>haemoglobin</b>, which contains <b>iron</b> and joins with oxygen.'], phag: ['White blood cell: phagocyte', 'Defends against disease by engulfing and digesting microorganisms. Lobed nucleus.'], lymph: ['White blood cell: lymphocyte', 'Defends against disease by making antibodies. Large round nucleus.'], plt: ['Platelets', 'Fragments of cells. At a wound they help convert the soluble protein <b>fibrinogen</b> into insoluble <b>fibrin</b> threads, which trap red cells to form a clot and then a scab.'], plasma: ['Plasma', 'The straw-coloured liquid part of blood. It transports blood cells, dissolved food molecules (glucose, amino acids), carbon dioxide, hormones and urea.'] };
    BK.pointer(P.cv, { tap: (x, y) => { if (mode !== 'smear') return; const s = Math.min(P.w, P.h); const hit = cells.slice().reverse().find(q => Math.hypot(x - q.x * P.w, y - q.y * P.h) < Math.max(q.r * s, 10)); sel = hit ? hit.k : 'plasma'; } });
    let t = 0;
    const stop = run(dt => { t += dt; if (cut) clotT = Math.min(1, clotT + dt / 8);
      const target = conc < 0.6 ? 1 + (0.6 - conc) * 0.9 : conc > 1.2 ? 1 - Math.min(0.32, (conc - 1.2) * 0.22) : 1;
      cells.forEach(q => { if (q.k !== 'rbc') return; q.v.to(target); q.v.step(dt); if (mode === 'lysis' && q.v.v > 1.42) q.burst = Math.min(1, q.burst + dt * (0.5 + (q.x * 7 % 1))); if (conc > 0.5) q.burst = Math.max(0, q.burst - dt * 0); }); draw(); });
    function rbc(c, x, y, r, sq, burst, shrink) {
      if (burst >= 1) { c.beginPath(); c.arc(x, y, r * 1.2, 0, 7); c.strokeStyle = 'rgba(229,56,59,.25)'; c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]); return; }
      const R = r * sq; c.beginPath();
      if (shrink) { for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, rr2 = R * (1 + 0.15 * Math.sin(a * 9)); c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } } else c.arc(x, y, R, 0, 7);
      c.fillStyle = `rgba(214,62,66,${0.85 - burst * 0.6})`; c.fill();
      if (sq < 1.25 && !shrink) { c.beginPath(); c.arc(x, y, R * 0.45, 0, 7); c.fillStyle = 'rgba(255,205,205,.55)'; c.fill(); }
    }
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, s = Math.min(W, Hh); P.clear();
      if (mode === 'smear') {
        c.fillStyle = '#fbf3e4'; c.fillRect(0, 0, W, Hh);
        cells.forEach(q => { const x = q.x * W, y = q.y * Hh, r = q.r * s;
          if (q.k === 'rbc') rbc(c, x, y, r, 1, 0);
          else if (q.k === 'plt') { c.beginPath(); c.arc(x, y, Math.max(2.5, r), 0, 7); c.fillStyle = '#9c6fb6'; c.fill(); }
          else { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#dcd3f0'; c.fill(); c.fillStyle = '#5a3fa0'; if (q.k === 'phag') for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + (i - 1) * r * 0.42, y + (i % 2 ? -1 : 1) * r * 0.18, r * 0.3, 0, 7); c.fill(); } else { c.beginPath(); c.arc(x, y, r * 0.78, 0, 7); c.fill(); } }
          if (sel === q.k) { c.beginPath(); c.arc(x, y, Math.max(r, 6) + 4, 0, 7); c.strokeStyle = '#ff9f0a'; c.lineWidth = 2.5; c.stroke(); } });
        txt(c, 'Tap a cell (or the background for plasma)', 12, 16, { size: 12, w: 600, bg: glass() });
        setRead(S.read, sel ? info(INFO[sel][0], INFO[sel][1]) : `<p class="muted">Tap any cell. Red cells are the most common by far; white cells are larger with a stained nucleus; platelets are tiny purple fragments.</p>`);
      } else if (mode === 'lysis') {
        c.fillStyle = conc < 0.1 ? 'rgba(120,180,255,.15)' : 'rgba(255,240,200,.25)'; c.fillRect(0, 0, W, Hh);
        cells.filter(q => q.k === 'rbc').slice(0, 40).forEach((q, i) => rbc(c, (0.08 + (i % 8) * 0.12) * W, (0.14 + Math.floor(i / 8) * 0.18) * Hh, s * 0.045, Math.min(q.v.v, 1.45), q.burst, conc > 1.2));
        const nB = cells.filter(q => q.k === 'rbc').slice(0, 40).filter(q => q.burst >= 1).length;
        setRead(S.read, `<p class="bio-h">${conc < 0.1 ? 'Pure water' : Math.abs(conc - 0.9) < 0.15 ? 'Same concentration as plasma' : conc < 0.9 ? 'Dilute solution' : 'Concentrated solution'}</p>
          <p>${conc < 0.6 ? `Water moves <b>into</b> the cells by osmosis (from the dilute solution outside to the more concentrated cytoplasm). Animal cells have <b>no cell wall</b> to resist, so they swell and <b>burst</b>: this is <b>lysis</b>. ${nB} of 40 have burst.` : conc > 1.2 ? 'Water moves <b>out</b> of the cells by osmosis, so they shrink and look crinkled.' : 'No net movement of water: the cells keep their shape. This is why blood plasma must stay at the right concentration (osmoregulation).'}</p>
          <p class="muted small">Compare plant cells: the cellulose cell wall stops them bursting; they just become turgid.</p>`);
      } else {
        const y = Hh * 0.55; c.fillStyle = '#f4c7a6'; c.fillRect(0, 0, W, y - 30); c.fillStyle = '#f7d7c1'; c.fillRect(0, 0, W, 18);
        c.fillStyle = 'rgba(214,62,66,.15)'; c.fillRect(0, y - 30, W, 60);
        const gap = cut ? 40 * (1 - clotT * 0.2) : 0;
        if (cut) { c.fillStyle = C.bg; c.fillRect(W / 2 - gap / 2, 0, gap, y - 30); }
        for (let i = 0; i < 40; i++) { const x = ((i * 0.137 + t * 0.05) % 1) * W, yy = y + Math.sin(i * 3.1) * 22; rbc(c, cut && clotT > 0.3 && Math.abs(x - W / 2) < 50 ? W / 2 + (x - W / 2) * 0.3 : x, yy, 7, 1, 0); }
        if (cut) {
          const n = Math.floor(clotT * 25); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 10 + i * 1.3; c.beginPath(); c.arc(W / 2 + Math.cos(a) * r * 0.6, y - 30 + Math.sin(a) * r * 0.4, 3, 0, 7); c.fillStyle = '#9c6fb6'; c.fill(); }
          if (clotT > 0.35) { c.save(); c.strokeStyle = `rgba(250,240,220,${Math.min(1, (clotT - 0.35) * 2)})`; c.lineWidth = 1.5; for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(W / 2 - 45 + (i * 37 % 90), y - 70 + (i * 13 % 50)); c.lineTo(W / 2 - 45 + (i * 53 % 90), y - 20 + (i * 7 % 30)); c.stroke(); } c.restore(); }
          if (clotT > 0.8) { c.fillStyle = `rgba(110,40,30,${(clotT - 0.8) * 4})`; rr(c, W / 2 - 34, 0, 68, 26, 10); c.fill(); }
        }
        const stage = !cut ? 'Intact skin: the first barrier against microorganisms.' : clotT < 0.35 ? 'Platelets collect at the wound.' : clotT < 0.8 ? 'Platelets convert soluble <b>fibrinogen</b> into insoluble <b>fibrin</b> threads, which trap red cells: a <b>clot</b>.' : 'The clot dries into a <b>scab</b>, sealing the wound so microorganisms cannot get in while new skin grows.';
        setRead(S.read, `<p class="bio-h">Blood clotting</p><p>${stage}</p><p class="muted small">Clotting stops blood loss and keeps pathogens out: part of the body’s first line of defence, with the skin and mucous membranes.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Cardiovascular disease ============================ */
SIMS.bcvd = {
  title: 'Heart attacks and strokes: cause, risk and treatment', desc: 'Set a lifestyle and age the artery. Cholesterol builds up, a clot can form and the tissue beyond starves of oxygen and glucose. Then treat it: drag in a balloon and stent, or prescribe statins and aspirin.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = opt === 'cost' ? 'cost' : 'artery', where = 'heart', age = 30, f = { fat: true, smoke: false, stress: false, inactive: true, salt: false }, statin = false, aspirin = false, stent = 0, clot = false, dead = 0;
    const plaque = new Spring(0, { response: 0.6 }), balloon = new Spring(0, { response: 0.35, damping: 0.8 });
    seg(S.ctrls, 'Show', [['artery', 'Inside the artery'], ['cost', 'Costs to society']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() {
      box.innerHTML = ''; if (mode !== 'artery') return;
      seg(box, 'Artery', [['heart', 'Coronary (heart)'], ['brain', 'To the brain']], v => { where = v; dead = 0; }, where);
      slider(box, 'Age (years)', 20, 85, 1, age, v => { age = v; }, v => v);
      const g = h('div', { class: 'chkgrid' }); box.append(g);
      [['fat', 'Diet high in saturated fat & cholesterol'], ['salt', 'High salt diet'], ['smoke', 'Smoking'], ['stress', 'High stress'], ['inactive', 'Little exercise']].forEach(([k, l]) => check(g, l, f[k], v => { f[k] = v; }));
      const t = h('div', { class: 'chkgrid' }); box.append(t); check(t, 'Statins (lower blood cholesterol)', statin, v => { statin = v; }); check(t, 'Aspirin (fewer clots)', aspirin, v => { aspirin = v; });
      const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '🎈 Angioplasty + stent', () => { balloon.to(1); setTimeout(() => { stent = 1; balloon.to(0); clot = false; dead = Math.min(dead, 0.999); }, 1400); }, 'btn small primary'); button(bb, 'Remove stent / reset', () => { stent = 0; clot = false; dead = 0; });
    }
    ui();
    const nRisk = () => ['fat', 'salt', 'smoke', 'stress', 'inactive'].filter(k => f[k]).length;
    let t = 0;
    const stop = run(dt => {
      t += dt; const rate = (0.15 + 0.3 * f.fat + 0.15 * f.smoke + 0.1 * f.stress + 0.12 * f.inactive + 0.08 * f.salt) * (statin ? 0.45 : 1);
      const target = stent ? 0.12 : clamp((age - 20) / 65 * rate * 1.25, 0, 0.92); plaque.to(target); plaque.step(dt); balloon.step(dt);
      if (!stent && plaque.v > 0.6 && !clot && Math.random() < dt * (aspirin ? 0.04 : 0.25) * (plaque.v - 0.55) * 4) clot = true;
      if (clot) dead = Math.min(1, dead + dt * 0.2); draw();
    });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      if (mode === 'cost') {
        const items = [['Hospital treatment (operations, stents, drugs)', 0.95, '#ff3b30'], ['GP visits & prescriptions (e.g. statins)', 0.55, '#ff9500'], ['Lost working days & income', 0.85, '#5e5ce6'], ['Care at home / carers (often family)', 0.6, '#34c759'], ['Emotional cost to families', 0.7, '#ff2d55']];
        txt(c, 'Costs of circulatory disease (relative size, illustrative)', 16, 20, { size: 13, w: 700 });
        items.forEach(([n, v, col], i) => { const y = 50 + i * (Hh - 70) / items.length, bw = (W - 40) * v * 0.6; c.fillStyle = col; rr(c, 20, y, bw, 22, 11); c.fill(); txt(c, n, 28 + bw, y + 11, { size: 12, w: 600 }); });
        setRead(S.read, `<p class="bio-h">The costs to society</p><ul><li><b>Medical costs:</b> the NHS pays for ambulances, operations (bypass, stents), long courses of drugs and rehabilitation.</li><li><b>Wider costs:</b> lost working days and income; family members may give up work to become carers; emotional strain on families; early deaths.</li></ul><p class="muted small">Prevention (healthy diet, exercise, not smoking) is far cheaper than treatment, which is why governments fund public health campaigns. Many people are slow to change their lifestyle because the effects are long-term, the habits are enjoyable or addictive, and they feel it “won’t happen to me”.</p>`);
        return;
      }
      // longitudinal artery
      const y0 = Hh * 0.22, y1 = Hh * 0.62, cy = (y0 + y1) / 2, L = 20, R = W * 0.68, wall = 10, half = (y1 - y0) / 2 - wall;
      c.fillStyle = dark ? '#3a1e22' : '#f7d4d4'; c.fillRect(L, y0, R - L, y1 - y0); c.fillStyle = '#c9545a'; c.fillRect(L, y0, R - L, wall); c.fillRect(L, y1 - wall, R - L, wall);
      const pk = plaque.v * (1 - 0.65 * balloon.v), px = (L + R) / 2, pw = (R - L) * 0.45;
      const prof = x => { const u = (x - px) / (pw / 2); return Math.abs(u) < 1 ? pk * half * (0.5 + 0.5 * Math.cos(u * Math.PI)) : 0; };
      c.fillStyle = '#f2d16b'; c.beginPath(); c.moveTo(L, y0 + wall); for (let x = L; x <= R; x += 3) c.lineTo(x, y0 + wall + prof(x)); c.lineTo(R, y0 + wall); c.fill();
      c.beginPath(); c.moveTo(L, y1 - wall); for (let x = L; x <= R; x += 3) c.lineTo(x, y1 - wall - prof(x)); c.lineTo(R, y1 - wall); c.fill();
      if (clot && !stent) { c.fillStyle = '#7a1f1f'; c.beginPath(); c.ellipse(px, cy, 18, half * (1 - pk) + 3, 0, 0, 7); c.fill(); }
      if (stent) { c.save(); c.strokeStyle = '#8e939b'; c.lineWidth = 2.5; [y0 + wall + 5, y1 - wall - 5].forEach((yy, k) => { c.beginPath(); for (let i = 0; i <= 22; i++) { const x = px - pw / 2 + i * pw / 22; c.lineTo(x, yy + (i % 2 ? 1 : -1) * 4 * (k ? -1 : 1)); } c.stroke(); }); c.restore(); }
      if (balloon.v > 0.02) { c.fillStyle = 'rgba(0,122,255,.45)'; c.beginPath(); c.ellipse(px, cy, pw * 0.45, (half - pk * half * 0.4) * balloon.v + 2, 0, 0, 7); c.fill(); c.strokeStyle = '#007aff'; c.lineWidth = 2; c.beginPath(); c.moveTo(L, cy); c.lineTo(px - pw * 0.45, cy); c.stroke(); }
      const open = clot && !stent ? 0 : 1 - pk * 0.98, flow = open ** 2;
      for (let i = 0; i < 26; i++) { const x = L + ((i * 0.193 + t * 0.12 * (0.15 + flow)) % 1) * (R - L), lim = half - prof(x); if (clot && !stent && x > px - 18) continue; c.beginPath(); c.arc(x, cy + Math.sin(i * 2.7) * Math.max(0, lim - 6) * 0.8, 4, 0, 7); c.fillStyle = RED; c.fill(); }
      // downstream tissue
      const tx = W * 0.72, tw = W * 0.26, ty = Hh * 0.16, th = Hh * 0.52;
      c.fillStyle = dark ? '#2c2c2e' : '#f2f2f7'; rr(c, tx, ty, tw, th, 14); c.fill();
      const nC = 24; for (let i = 0; i < nC; i++) { const x = tx + 14 + (i % 4) * (tw - 28) / 3, y = ty + 16 + Math.floor(i / 4) * (th - 32) / 5, d = i / nC < dead; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = d ? '#3a3a3c' : where === 'heart' ? '#e57373' : '#c5a3e0'; c.fill(); if (d) { c.strokeStyle = '#8e8e93'; c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); c.stroke(); } }
      txt(c, where === 'heart' ? 'heart muscle cells' : 'brain cells', tx + tw / 2, ty + th + 14, { size: 12, w: 600, align: 'center' });
      txt(c, 'cholesterol (fatty) deposit', px, y0 - 10, { size: 11, align: 'center', color: '#b7950b' });
      const narrowing = Math.round(pk * 100);
      txt(c, `artery ${narrowing}% narrowed · blood flow ${Math.round(flow * 100)}%`, L, Hh * 0.72, { size: 14, w: 700 });
      const status = dead > 0.05 ? (where === 'heart' ? '<b>Heart attack.</b> The blocked coronary artery stops blood reaching part of the heart muscle; without oxygen and glucose the cells cannot respire, so they die.' : '<b>Stroke.</b> A blocked artery to the brain stops oxygen and glucose reaching brain cells; they die and brain function is reduced (speech, movement).') : clot ? 'A clot has formed on the deposit.' : pk > 0.5 ? 'Flow is restricted: less oxygen and glucose reaches the cells, so they respire less.' : 'Blood flows freely.';
      setRead(S.read, `<p class="bio-h">${where === 'heart' ? 'Coronary artery' : 'Artery to the brain'} · age ${age} · ${nRisk()} lifestyle risk factor${nRisk() === 1 ? '' : 's'}</p><p>${status}</p>
        <p class="small"><b>Sequence:</b> cholesterol deposits build up → clot forms → blood flow restricted → less oxygen and glucose → less respiration → cell death.</p>
        <ul class="small"><li><b>Angioplasty:</b> a balloon on a catheter is inflated inside the narrowed artery to widen it; a <b>stent</b> (mesh tube) is left to hold it open.</li><li><b>Statins:</b> lower cholesterol in the blood, so deposits build up more slowly.</li><li><b>Aspirin:</b> thins the blood, making clots less likely.</li></ul>
        <p class="muted small">Reduce the risk: more exercise, less stress, stop smoking, and a diet low in salt, saturated fat and cholesterol.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};
})();
