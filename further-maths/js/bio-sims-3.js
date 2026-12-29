// GCSE Biology simulations, part 3: respiration, gas exchange, enzymes and photosynthesis.
//  bresp     aerobic vs anaerobic respiration in muscle; respiration of yeast (practical)
//  bsurface  adaptations of respiratory surfaces: area, thickness, moisture, blood supply, gradient
//  benzyme   lock and key; temperature, pH, concentration and inhibitors; PP B3; digestion; washing powders
//  bphoto    photosynthesis: limiting factors with pondweed and a lamp you drag
//  bstarch   testing a leaf for starch: destarching, light, chlorophyll (variegated), CO₂ (sodium hydroxide)
//  bhci      hydrogencarbonate indicator and the compensation point
//  bleaf     the mesophytic leaf in section: tissues, gas exchange, transpiration path
'use strict';
(() => {
const { Spring, pointer, txt, rr, seg, isDark, mix, clamp, lerp, run, info, chart, plot, glass, hits, inR, inC, rnd } = BK;

/* ============================ Respiration ============================ */
SIMS.bresp = {
  title: 'Respiration: aerobic, anaerobic and yeast', desc: 'Push a muscle harder than its oxygen supply and watch it switch to anaerobic respiration and build up lactic acid. Or warm a flask of yeast and count the bubbles of carbon dioxide.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = opt === 'yeast' ? 'yeast' : 'muscle', work = 0.2, temp = 30, sugar = true, oil = true, tm = 0, bubbles = [], count = 0, countT = 0, table = {};
    const lactic = new Spring(0, { response: 3 }), o2 = new Spring(1, { response: 1.5 }), milk = new Spring(0, { response: 6 });
    seg(S.ctrls, 'Organism', [['muscle', 'Human muscle'], ['yeast', 'Yeast (practical)']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() {
      box.innerHTML = '';
      if (mode === 'muscle') slider(box, 'How hard the muscle works', 0, 1, 0.01, work, v => { work = v; }, v => v < 0.3 ? 'resting' : v < 0.6 ? 'moderate' : v < 0.85 ? 'hard' : 'flat out');
      else {
        slider(box, 'Water bath temperature (°C)', 0, 70, 5, temp, v => { temp = v; count = 0; countT = 0; }, v => v + ' °C');
        check(box, 'Glucose added (yeast has food)', sugar, v => { sugar = v; });
        check(box, 'Layer of oil on top (keeps air out → anaerobic)', oil, v => { oil = v; });
        const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, 'Record bubbles per minute', () => { table[temp] = Math.round(rate() * 60); }, 'btn small primary'); button(bb, 'Clear table', () => { table = {}; });
      }
    }
    ui();
    // yeast enzyme activity: optimum about 35–40 °C, denatures above ~55 °C
    const rate = () => sugar ? Math.max(0, Math.exp(-(((temp - 37) / 13) ** 2)) * (temp > 50 ? Math.max(0, 1 - (temp - 50) / 12) : 1)) * 2.2 : 0;
    const stop = run(dt => {
      tm += dt;
      if (mode === 'muscle') { const supply = 0.6; const anaer = Math.max(0, work - supply); o2.to(clamp(1 - work * 0.9, 0.1, 1)); lactic.to(anaer * 2.5 + (lactic.v > 0.05 && work < 0.4 ? -0.05 : 0)); if (work < 0.4) lactic.to(0); lactic.step(dt); o2.step(dt); }
      else { const r = rate(); if (Math.random() < r * dt * 3) bubbles.push({ x: rnd(-6, 6), y: 0 }); bubbles.forEach(b => b.y += dt * 60); bubbles = bubbles.filter(b => b.y < 120); countT += dt; if (Math.random() < r * dt * 3) count++; milk.to(clamp(count / 60, 0, 1)); milk.step(dt); }
      draw();
    });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      if (mode === 'muscle') {
        const anaer = Math.max(0, work - 0.6), aer = Math.min(work, 0.6), total = aer + anaer;
        // muscle fibre cell with mitochondria
        const cx = W * 0.3, cy = Hh * 0.45, cw = W * 0.4, chh = Hh * 0.42;
        c.fillStyle = dark ? '#4a2326' : '#f7c9c9'; rr(c, cx - cw / 2, cy - chh / 2, cw, chh, chh / 2); c.fill();
        for (let i = 0; i < 6; i++) { const x = cx - cw * 0.35 + i * cw * 0.14, y = cy + (i % 2 ? 1 : -1) * chh * 0.2; c.save(); c.translate(x, y); c.rotate(i); c.beginPath(); c.ellipse(0, 0, 18, 9, 0, 0, 7); c.fillStyle = `rgba(255,112,67,${0.5 + 0.5 * aer / 0.6})`; c.fill(); c.restore(); }
        txt(c, 'mitochondria (aerobic respiration)', cx, cy - chh / 2 - 12, { size: 11, align: 'center', color: C.text });
        // molecules flowing
        const dots = (n, col, x0, x1, y, sp) => { for (let i = 0; i < n; i++) { const u = (i / n + tm * sp) % 1; c.beginPath(); c.arc(lerp(x0, x1, u), y + Math.sin(i * 2.3) * 8, 4, 0, 7); c.fillStyle = col; c.fill(); } };
        dots(Math.round(4 + 10 * work), '#ffcc00', 10, cx - cw / 2 + 10, cy - 18, 0.25); dots(Math.round(10 * o2.v * (0.3 + work)), '#5ac8fa', 10, cx - cw / 2 + 10, cy + 18, 0.3);
        dots(Math.round(10 * aer), '#8e8e93', cx + cw / 2 - 10, W * 0.6, cy - 12, 0.3);
        txt(c, 'glucose', 12, cy - 38, { size: 11, color: '#c69c00' }); txt(c, 'oxygen', 12, cy + 38, { size: 11, color: '#1d8fbf' }); txt(c, 'CO₂ + water', W * 0.52, cy - 34, { size: 11, color: C.text });
        // bars
        const bx = W * 0.66, bw = W * 0.08, by = Hh * 0.12, bh = Hh * 0.62;
        const bar = (i, v, col, lab) => { const x = bx + i * (bw + 14); c.fillStyle = dark ? '#2c2c2e' : '#ececf0'; rr(c, x, by, bw, bh, 8); c.fill(); c.fillStyle = col; rr(c, x, by + bh * (1 - clamp(v, 0, 1)), bw, bh * clamp(v, 0, 1), 8); c.fill(); txt(c, lab, x + bw / 2, by + bh + 14, { size: 11, align: 'center' }); };
        bar(0, total / 1.0, '#34c759', 'energy'); bar(1, o2.v, '#5ac8fa', 'oxygen'); bar(2, lactic.v / 1, '#ff9500', 'lactic acid');
        txt(c, anaer > 0.01 ? 'Not enough oxygen: anaerobic respiration as well' : 'Enough oxygen: aerobic respiration only', 12, 18, { size: 13, w: 700, color: anaer > 0.01 ? '#ff9500' : '#34c759' });
        setRead(S.read, `<p class="bio-h">${anaer > 0.01 ? 'Aerobic + anaerobic' : 'Aerobic'} respiration</p>
          <p><b>Aerobic</b> (in mitochondria): glucose + oxygen → carbon dioxide + water + energy<br>C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + energy</p>
          <p><b>Anaerobic in muscle</b> (no oxygen needed): glucose → lactic acid + energy</p>
          ${lactic.v > 0.1 ? '<p class="hl">Lactic acid is building up: it causes muscle fatigue (cramp). After exercise you keep breathing hard to supply the oxygen needed to break it down.</p>' : ''}
          <table class="tbl small"><tr><th></th><th>Aerobic</th><th>Anaerobic (muscle)</th></tr><tr><td>Oxygen needed?</td><td>yes</td><td>no</td></tr><tr><td>Products</td><td>CO₂ + water</td><td>lactic acid</td></tr><tr><td>Energy released per glucose</td><td>a lot</td><td>much less</td></tr><tr><td>Where</td><td>mitochondria</td><td>cytoplasm</td></tr></table>
          <p class="muted small">Respiration is <b>exothermic</b>: it releases energy continuously in all living cells, used for movement, heat, growth, reproduction and active uptake.</p>`);
      } else {
        const r = rate(), fx = W * 0.25, fy = Hh * 0.55, fw = W * 0.2, fh = Hh * 0.42;
        // water bath
        c.fillStyle = `rgba(${temp > 45 ? '255,120,80' : '90,170,255'},.15)`; rr(c, fx - fw * 0.9, fy - fh * 0.35, fw * 1.8, fh * 0.9, 16); c.fill(); txt(c, `water bath ${temp} °C`, fx, fy + fh * 0.62, { size: 12, align: 'center', color: C.text });
        // flask
        c.fillStyle = sugar ? 'rgba(240,220,170,.85)' : 'rgba(230,230,220,.8)'; c.beginPath(); c.moveTo(fx - 12, fy - fh * 0.5); c.lineTo(fx - 12, fy - fh * 0.2); c.lineTo(fx - fw / 2, fy + fh * 0.4); c.lineTo(fx + fw / 2, fy + fh * 0.4); c.lineTo(fx + 12, fy - fh * 0.2); c.lineTo(fx + 12, fy - fh * 0.5); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 2; c.stroke();
        if (oil) { c.fillStyle = '#e6c229'; c.fillRect(fx - fw * 0.33, fy - fh * 0.02, fw * 0.66, 6); }
        // delivery tube to limewater
        const lx = W * 0.55, ly = fy + fh * 0.1;
        c.strokeStyle = C.fg; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy - fh * 0.5); c.lineTo(fx, fy - fh * 0.62); c.lineTo(lx, fy - fh * 0.62); c.lineTo(lx, ly + 20); c.stroke();
        c.fillStyle = mix('#dff1ff', '#f4f4f4', milk.v); rr(c, lx - 22, ly - 30, 44, 90, 10); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 2; c.stroke();
        bubbles.forEach(b => { c.beginPath(); c.arc(lx + b.x, ly + 50 - b.y * 0.6, 3.5, 0, 7); c.strokeStyle = '#5ac8fa'; c.lineWidth = 1.5; c.stroke(); });
        txt(c, milk.v > 0.5 ? 'limewater turning milky' : 'limewater', lx, ly + 76, { size: 11, align: 'center', color: C.text });
        // results table / graph
        const gx = W * 0.68, gw = W * 0.29, gy = 30, gh = Hh * 0.55; const ch = chart(c, gx, gy, gw, gh, { x0: 0, x1: 70, y0: 0, y1: 140, xt: [0, 35, 70], yt: [0, 70, 140], xl: '°C', yl: 'bubbles/min' });
        const pts = Object.entries(table).map(([k, v]) => [+k, v]).sort((a, b) => a[0] - b[0]);
        plot(c, pts.map(([k, v]) => [ch.X(k), ch.Y(v)]), '#ff9500'); pts.forEach(([k, v]) => { c.beginPath(); c.arc(ch.X(k), ch.Y(v), 4, 0, 7); c.fillStyle = '#ff9500'; c.fill(); });
        txt(c, `${Math.round(r * 60)} bubbles per minute`, 12, 18, { size: 14, w: 700 });
        setRead(S.read, `<p class="bio-h">Anaerobic respiration in yeast</p><p>glucose → alcohol (ethanol) + carbon dioxide + energy</p>
          <p>${!sugar ? 'No glucose: nothing to respire, so no carbon dioxide.' : temp < 10 ? 'Cold: the enzymes work slowly, so few bubbles.' : temp > 55 ? 'Too hot: the enzymes in the yeast are denatured, so respiration stops.' : temp >= 30 && temp <= 45 ? 'Near the optimum temperature: fastest respiration.' : 'Respiration rate depends on temperature.'}</p>
          <p class="small"><b>Method:</b> mix yeast with glucose solution; add oil to keep oxygen out; keep in a water bath at a set temperature; count bubbles of CO₂ in a set time (or time how long limewater takes to go milky). Repeat at other temperatures. Control: boiled (dead) yeast.</p>
          ${pts.length ? `<table class="tbl small"><tr><th>°C</th>${pts.map(p => `<td>${p[0]}</td>`).join('')}</tr><tr><th>bubbles/min</th>${pts.map(p => `<td>${p[1]}</td>`).join('')}</tr></table>` : '<p class="muted small">Record readings at several temperatures to build the graph.</p>'}`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Respiratory surfaces ============================ */
SIMS.bsurface = {
  title: 'Gas exchange surfaces: what makes them fast?', desc: 'Oxygen diffuses across the surface into the blood. Change each adaptation and watch the rate of diffusion.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let area = 0.7, thick = 0.2, moist = true, blood = true, ex = opt === 'leaf' ? 'leaf' : 'alv';
    const rateS = new Spring(0, { response: 0.6 });
    seg(S.ctrls, 'Example', [['alv', 'Alveoli (lungs)'], ['leaf', 'Leaf (spongy mesophyll)'], ['gill', 'Fish gills']], v => { ex = v; }, ex);
    slider(S.ctrls, 'Surface area', 0.1, 1, 0.01, area, v => { area = v; }, v => v < 0.35 ? 'small' : v < 0.7 ? 'medium' : 'large');
    slider(S.ctrls, 'Thickness of the surface', 0.05, 1, 0.01, thick, v => { thick = v; }, v => v < 0.25 ? 'very thin' : v < 0.6 ? 'thin' : 'thick');
    check(S.ctrls, 'Moist (gases dissolve first)', true, v => { moist = v; });
    check(S.ctrls, 'Good blood supply / air flow (keeps the gradient steep)', true, v => { blood = v; });
    const mol = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random() * 0.45, vx: rnd(-1, 1), vy: rnd(-1, 1), side: 0 }));
    let crossed = 0, tm = 0, cnt = [];
    const stop = run(dt => {
      tm += dt; const perm = area * (moist ? 1 : 0.15) / (0.15 + thick * 1.6);
      mol.forEach(m => { m.x += m.vx * dt * 0.25; m.y += m.vy * dt * 0.25; if (m.x < 0 || m.x > 1) m.vx *= -1, m.x = clamp(m.x, 0, 1);
        if (m.side === 0) { if (m.y < 0) { m.vy *= -1; m.y = 0; } if (m.y > 0.47) { const gate = (m.x < area) && Math.random() < perm * 0.5; if (gate) { m.side = 1; m.y = 0.55; crossed++; } else { m.vy *= -1; m.y = 0.47; } } }
        else { if (m.y > 1) { if (blood) { m.side = 0; m.y = Math.random() * 0.1; m.x = Math.random(); } else { m.vy *= -1; m.y = 1; } } if (m.y < 0.55) { if (!blood && Math.random() < 0.3) { m.side = 0; m.y = 0.45; crossed--; } else { m.vy *= -1; m.y = 0.55; } } } });
      if (blood) mol.forEach(m => { if (m.side === 1) m.y += dt * 0.15; });
      cnt.push([tm, crossed]); while (cnt.length && tm - cnt[0][0] > 4) cnt.shift();
      rateS.to(cnt.length > 1 ? Math.max(0, (cnt[cnt.length - 1][1] - cnt[0][1]) / (cnt[cnt.length - 1][0] - cnt[0][0])) : 0); rateS.step(dt); draw();
    });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      const gw = W * 0.7, top = Hh * 0.47, th = 6 + thick * 26;
      c.fillStyle = dark ? 'rgba(90,200,250,.10)' : 'rgba(90,200,250,.12)'; c.fillRect(0, 0, gw, top);
      c.fillStyle = blood ? 'rgba(229,56,59,.18)' : 'rgba(229,56,59,.08)'; c.fillRect(0, top + th, gw, Hh - top - th);
      c.fillStyle = moist ? '#f0a3a8' : '#d8b4a0'; c.fillRect(0, top, gw * area, th); c.fillStyle = dark ? '#48484a' : '#c7c7cc'; c.fillRect(gw * area, top, gw * (1 - area), th + 4);
      if (moist) { c.fillStyle = 'rgba(90,200,250,.5)'; c.fillRect(0, top - 3, gw * area, 3); }
      mol.forEach(m => { const y = m.side === 0 ? m.y * top / 0.47 : top + th + (m.y - 0.55) / 0.45 * (Hh - top - th); c.beginPath(); c.arc(m.x * gw, y, 3.5, 0, 7); c.fillStyle = m.side ? '#e5383b' : '#0a84ff'; c.fill(); });
      const lab = ex === 'alv' ? ['air in alveolus', 'blood in capillary', 'alveolus wall + capillary wall'] : ex === 'leaf' ? ['air space in leaf', 'inside mesophyll cells', 'cell wall + membrane'] : ['water flowing over gills', 'blood in gill capillaries', 'gill filament wall'];
      txt(c, lab[0], 10, 16, { size: 12, w: 600 }); txt(c, lab[1], 10, Hh - 14, { size: 12, w: 600 }); txt(c, lab[2], gw * area / 2, top + th / 2, { size: 11, w: 700, align: 'center', color: '#fff' });
      // meter
      const mx = W * 0.78, mw = W * 0.16, mh = Hh * 0.7, my = Hh * 0.12, v = clamp(rateS.v / 25, 0, 1);
      c.fillStyle = dark ? '#2c2c2e' : '#ececf0'; rr(c, mx, my, mw, mh, 12); c.fill(); c.fillStyle = '#34c759'; rr(c, mx, my + mh * (1 - v), mw, mh * v, 12); c.fill(); txt(c, 'rate of diffusion', mx + mw / 2, my + mh + 14, { size: 11, align: 'center' });
      const bad = [area < 0.35 && 'small area', thick > 0.5 && 'thick surface', !moist && 'dry', !blood && 'gradient not maintained'].filter(Boolean);
      setRead(S.read, `<p class="bio-h">${bad.length ? 'Slowed by: ' + bad.join(', ') : 'Well adapted: fast diffusion'}</p>
        <ul class="small"><li><b>Large surface area</b>: more gas crosses at once (millions of alveoli; flattened leaves; many gill filaments).</li><li><b>Thin</b>: short diffusion distance (alveolus and capillary walls are each one cell thick).</li><li><b>Moist</b>: gases dissolve before they diffuse across.</li><li><b>Permeable</b>: lets gases through.</li><li><b>Good blood supply</b>: carries oxygen away as soon as it arrives, keeping a <b>steep diffusion gradient</b> (breathing keeps fresh air coming too).</li></ul>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Enzymes ============================ */
SIMS.benzyme = {
  title: 'Enzymes: lock and key', desc: 'Drag a substrate into the active site: only the matching shape fits. Change temperature, pH, enzyme concentration and inhibitors and watch the rate. Heat it too far and the active site changes shape for good.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let mode = ['digest', 'wash', 'pp'].includes(opt) ? opt : 'lock', enz = 'amylase', temp = 37, pH = 7, nEnz = 3, inhib = false, dmg = 0, done = 0, tm = 0, held = null;
    const E = { amylase: { sub: 'starch', prod: 'maltose (sugar)', opt: 7, where: 'saliva and small intestine', col: '#ff9500', shape: 0 }, protease: { sub: 'protein', prod: 'amino acids', opt: 2, where: 'stomach (pepsin); small intestine', col: '#af52de', shape: 1 }, lipase: { sub: 'fats (lipids)', prod: 'fatty acids and glycerol', opt: 8, where: 'small intestine', col: '#34c759', shape: 2 } };
    seg(S.ctrls, 'Show', [['lock', 'Lock & key'], ['pp', 'Practical: temperature'], ['digest', 'Digestion'], ['wash', 'Washing powder']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    let ppT = 40, ppRun = null, ppRes = {};
    function ui() {
      box.innerHTML = '';
      if (mode === 'lock') {
        seg(box, 'Enzyme', [['amylase', 'Amylase'], ['protease', 'Protease'], ['lipase', 'Lipase']], v => { enz = v; pH = E[v].opt; phS.set(pH); }, enz);
        slider(box, 'Temperature (°C)', 0, 80, 1, temp, v => { temp = v; }, v => v + ' °C');
        const phS = slider(box, 'pH', 1, 13, 0.5, pH, v => { pH = v; }, v => v);
        slider(box, 'Enzyme molecules', 1, 6, 1, nEnz, v => { nEnz = v; build(); }, v => v);
        check(box, 'Add an inhibitor (Higher Tier)', inhib, v => { inhib = v; });
        const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, 'Fresh enzyme (undo denaturing)', () => { dmg = 0; });
      } else if (mode === 'pp') {
        slider(box, 'Water bath (°C)', 10, 70, 10, ppT, v => { ppT = v; }, v => v + ' °C');
        const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '▶ Mix starch + amylase and start the clock', () => { ppRun = { t: 0, T: ppT, spots: [] }; }, 'btn small primary'); button(bb, 'Clear results', () => { ppRes = {}; });
      }
    }
    // activity vs temperature (enzyme in the human body: optimum ~37 °C) and vs pH
    const fT = T => T <= 40 ? Math.exp(0.065 * (T - 40)) : Math.max(0, 1 - ((T - 40) / 18) ** 2);
    const fpH = (p, o) => Math.exp(-(((p - o) / 1.6) ** 2));
    const enzymes = [], subs = [];
    function build() { enzymes.length = 0; for (let i = 0; i < nEnz; i++) enzymes.push({ x: 0.15 + 0.7 * (i + 0.5) / nEnz, y: 0.6, busy: 0, occ: null }); }
    build();
    for (let i = 0; i < 14; i++) subs.push(mkSub(i % 4 === 3 ? 'wrong' : 'right'));
    function mkSub(kind) { return { kind, x: Math.random(), y: rnd(0.05, 0.4), vx: rnd(-0.1, 0.1), vy: rnd(-0.1, 0.1), sx: new Spring(0, { response: 0.25 }), sy: new Spring(0, { response: 0.25 }), state: 'free', split: 0 }; }
    subs.forEach(s => { s.sx.jump(s.x); s.sy.jump(s.y); });
    const geo = () => ({ W: P.w, Hh: P.h * (mode === 'lock' ? 0.62 : 1) });
    const rateNow = () => fT(temp) * fpH(pH, E[enz].opt) * (1 - dmg) * (inhib ? 0.35 : 1);
    pointer(P.cv, {
      down: (x, y) => { if (mode !== 'lock') return null; const { W, Hh } = geo(); const s = subs.find(q => q.state === 'free' && Math.hypot(q.sx.v * W - x, q.sy.v * Hh - y) < 22); if (!s) return null; s.state = 'held'; held = s; return { s, dx: s.sx.v * W - x, dy: s.sy.v * Hh - y }; },
      drag: (a, x, y) => { const { W, Hh } = geo(); a.s.sx.jump((x + a.dx) / W); a.s.sy.jump((y + a.dy) / Hh); },
      up: (a, x, y, v) => { const { W, Hh } = geo(); held = null; const s = a.s; const e = enzymes.find(e2 => !e2.occ && Math.hypot(e2.x * W - s.sx.v * W, (e2.y - 0.1) * Hh - s.sy.v * Hh) < 40);
        if (e && s.kind === 'right' && dmg < 0.6 && !(inhib && e.inh)) { s.state = 'bound'; e.occ = s; e.busy = 0; s.sx.to(e.x, v.vx / W); s.sy.to(e.y - 0.1, v.vy / Hh); }
        else { s.state = 'free'; s.vx = v.vx / W * 0.3; s.vy = v.vy / Hh * 0.3; if (e && s.kind === 'wrong') bounce = { t: 1, x: e.x }; } },
      touch: 'none',
    });
    let bounce = null;
    const stop = run(dt => {
      tm += dt; const r = rateNow();
      if (temp > 45) dmg = Math.min(1, dmg + dt * (temp - 45) / 60);
      enzymes.forEach((e, i) => { e.inh = inhib && i % 2 === 0;
        if (e.occ) { e.busy += dt * r * 1.5; if (e.busy > 1) { const s = e.occ; s.state = 'prod'; s.split = 0.01; e.occ = null; done++; s.vy = -0.15; } }
        else if (!e.inh && mode === 'lock' && Math.random() < dt * r * 0.6) { const s = subs.find(q => q.state === 'free' && q.kind === 'right' && Math.hypot(q.sx.v - e.x, q.sy.v - (e.y - 0.1)) < 0.25); if (s && dmg < 0.6) { s.state = 'bound'; e.occ = s; e.busy = 0; s.sx.to(e.x); s.sy.to(e.y - 0.1); } } });
      const speed = 0.4 + temp / 60;
      subs.forEach(s => { if (s.state === 'free' || s.state === 'prod') { s.x = s.sx.v + s.vx * dt * speed; s.y = s.sy.v + s.vy * dt * speed; if (s.x < 0.03 || s.x > 0.97) s.vx *= -1; if (s.y < 0.04 || s.y > 0.45) s.vy *= -1; s.vx += rnd(-0.2, 0.2) * dt; s.vy += rnd(-0.2, 0.2) * dt; s.sx.jump(clamp(s.x, 0.03, 0.97)); s.sy.jump(clamp(s.y, 0.04, 0.45)); if (s.state === 'prod') { s.split = Math.min(1, s.split + dt); if (s.split >= 1 && Math.random() < dt * 0.2) Object.assign(s, mkSub(Math.random() < 0.25 ? 'wrong' : 'right'), { x: Math.random(), y: 0.05 }); } }
        else { s.sx.step(dt); s.sy.step(dt); } });
      if (bounce) bounce.t = Math.max(0, bounce.t - dt * 2);
      if (ppRun && !ppRun.done) { ppRun.t += dt * 30; const tEnd = 60 / Math.max(0.02, fT(ppRun.T) * (ppRun.T > 45 ? Math.max(0, 1 - (ppRun.T - 45) / 20) : 1));
        while (ppRun.spots.length < Math.floor(ppRun.t / 30)) { const k = ppRun.spots.length + 1, left = Math.max(0, 1 - k * 30 / tEnd); ppRun.spots.push(left); if (left <= 0 || k >= 12) { ppRes[ppRun.T] = left <= 0 ? k * 30 : null; ppRun.done = true; break; } } }
      draw();
    });
    function enzymeShape(c, x, y, R, col, dmgv, shape, inh) {
      c.save(); c.translate(x, y); c.beginPath();
      // body with a notch (active site) whose outline warps with damage
      const notch = a => { const w = shape === 0 ? 0.42 : shape === 1 ? 0.35 : 0.5; return Math.abs(a + Math.PI / 2) < w; };
      for (let i = 0; i <= 90; i++) { const a = -Math.PI + i / 90 * 2 * Math.PI, wob = dmgv * 0.25 * Math.sin(a * 5 + 1.3); let r = R * (1 + wob); if (notch(a) && dmgv < 0.6) r *= shape === 1 ? 0.55 : 0.62; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fillStyle = dmgv > 0.6 ? '#8e8e93' : col; c.fill(); c.restore();
      if (inh) { c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(x, y - R * 0.62, R * 0.28, 0, 7); c.fill(); }
    }
    function subShape(c, x, y, r, kind, col, split, shape) {
      c.save(); c.translate(x, y); const off = split * r * 1.2;
      const one = dx => { c.beginPath(); if (kind === 'wrong') { c.rect(dx - r * 0.5, -r * 0.5, r, r); } else if (shape === 1) { c.moveTo(dx - r * 0.6, r * 0.4); c.lineTo(dx, -r * 0.6); c.lineTo(dx + r * 0.6, r * 0.4); c.closePath(); } else c.arc(dx, 0, r * 0.55, 0, 7); c.fill(); };
      c.fillStyle = kind === 'wrong' ? '#8e8e93' : mix(col, '#ffffff', 0.35);
      if (split > 0) { c.globalAlpha = 0.9; c.save(); c.scale(0.6, 0.6); one(-off / 0.6); one(off / 0.6); c.restore(); } else one(0);
      c.restore();
    }
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear();
      if (mode === 'lock') {
        const g = geo(), e = E[enz], R = Math.min(46, W / (nEnz * 2.6));
        enzymes.forEach(q => enzymeShape(c, q.x * W, q.y * g.Hh + R * 0.4, R, e.col, dmg, e.shape, q.inh));
        subs.forEach(s => subShape(c, s.sx.v * W, s.sy.v * g.Hh, 16, s.kind, e.col, s.split, e.shape));
        if (bounce && bounce.t > 0) txt(c, 'Wrong shape: does not fit', bounce.x * W, g.Hh * 0.45, { size: 12, w: 700, align: 'center', color: '#ff3b30', alpha: bounce.t, bg: glass() });
        // graphs
        const gy = g.Hh + 16, gh = Hh - gy - 34, gw = W / 2 - 40;
        const c1 = chart(c, 30, gy, gw, gh, { x0: 0, x1: 80, y0: 0, y1: 1.1, xt: [0, 40, 80], xl: 'temperature (°C)', yl: 'rate' });
        const pts = []; for (let T = 0; T <= 80; T++) pts.push([c1.X(T), c1.Y(fT(T) * fpH(pH, e.opt))]); plot(c, pts, e.col);
        c.beginPath(); c.arc(c1.X(temp), c1.Y(rateNow()), 6, 0, 7); c.fillStyle = '#ff3b30'; c.fill();
        const c2 = chart(c, W / 2 + 20, gy, gw, gh, { x0: 1, x1: 13, y0: 0, y1: 1.1, xt: [1, 7, 13], xl: 'pH', yl: 'rate' });
        const p2 = []; for (let p = 1; p <= 13; p += 0.1) p2.push([c2.X(p), c2.Y(fpH(p, e.opt) * fT(temp))]); plot(c, p2, e.col);
        c.beginPath(); c.arc(c2.X(pH), c2.Y(rateNow()), 6, 0, 7); c.fillStyle = '#ff3b30'; c.fill();
        txt(c, `Drag a substrate (${e.sub}) into an active site`, 10, 14, { size: 12, w: 600, color: C.text });
        txt(c, `products made: ${done}`, W - 10, 14, { size: 12, w: 700, align: 'right' });
        setRead(S.read, `<p class="bio-h">${enz[0].toUpperCase() + enz.slice(1)}: ${e.sub} → ${e.prod}</p><p class="small">Made in: ${e.where}. Optimum pH ${e.opt}.</p>
          <p>${dmg > 0.6 ? '<b>Denatured.</b> High temperature has changed the shape of the active site <b>permanently</b>: the substrate no longer fits, so the reaction stops. Cooling it down does not fix it.' : temp < 15 ? '<b>Cold:</b> molecules move slowly, so substrate and enzyme collide less often: slow, but the enzyme is not damaged.' : Math.abs(temp - 40) <= 4 && Math.abs(pH - e.opt) < 1 ? '<b>Optimum:</b> the maximum rate of reaction.' : temp > 45 ? '<b>Above the optimum:</b> the enzyme is denaturing; the rate falls.' : Math.abs(pH - e.opt) >= 2 ? 'The pH is far from this enzyme’s optimum, so its active site is the wrong shape and it works slowly.' : 'Rising temperature gives more frequent collisions, so a faster rate.'}</p>
          ${inhib ? '<p class="hl"><b>Inhibitor:</b> a molecule that fits the active site but is not broken down, so it blocks the substrate.</p>' : ''}
          <p class="muted small">Enzymes are <b>proteins</b> that act as <b>biological catalysts</b>: they speed up reactions without being used up. Each has an <b>active site</b> that fits only one substrate (lock and key), which is why they are <b>specific</b>. More enzyme (with plenty of substrate) means more active sites, so a faster rate.</p>`);
      } else if (mode === 'pp') {
        txt(c, 'Spotting tile: a drop of the mixture is added to iodine every 30 s', 12, 16, { size: 12, w: 600 });
        const spots = (ppRun && ppRun.spots) || [];
        for (let i = 0; i < 12; i++) { const x = 40 + (i % 6) * (W * 0.55 - 40) / 5.5, y = 60 + Math.floor(i / 6) * 70; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fillStyle = dark ? '#3a3a3c' : '#f2f2f7'; c.fill(); if (i < spots.length) { c.beginPath(); c.arc(x, y, 17, 0, 7); c.fillStyle = mix('#c58a22', '#151530', spots[i]); c.fill(); } txt(c, `${(i + 1) * 30} s`, x, y + 32, { size: 10, align: 'center', color: C.text }); }
        const res = Object.entries(ppRes).map(([k, v]) => [+k, v]).sort((a, b) => a[0] - b[0]);
        const ch = chart(c, W * 0.62, 30, W * 0.34, Hh * 0.6, { x0: 0, x1: 75, y0: 0, y1: 0.05, xt: [0, 35, 70], xl: '°C', yl: 'rate = 1/time (s⁻¹)' });
        const pts = res.filter(r => r[1]).map(([k, v]) => [ch.X(k), ch.Y(1 / v)]); plot(c, pts, '#ff9500'); pts.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = '#ff9500'; c.fill(); });
        setRead(S.read, `<p class="bio-h">Prescribed practical: effect of temperature on amylase</p>
          <p class="small">Starch + amylase in a water bath. Every 30 s, drop a sample onto iodine. Blue-black = starch still there; when it stays <b>yellow-brown</b> the starch has all been digested. Record that time.</p>
          ${ppRun && !ppRun.done ? `<p class="hl">Running at ${ppRun.T} °C… ${Math.round(ppRun.t)} s</p>` : ''}
          <table class="tbl small"><tr><th>Temperature (°C)</th><th>Time for starch to go (s)</th><th>Rate (1/time)</th></tr>${res.map(([k, v]) => `<tr><td>${k}</td><td>${v || 'never (denatured / too slow)'}</td><td>${v ? (1 / v).toFixed(4) : 0}</td></tr>`).join('')}</table>
          <p class="muted small">Control variables: same volumes and concentrations of starch and amylase, same pH (buffer). Let both solutions reach the temperature before mixing.</p>`);
      } else if (mode === 'digest') {
        const gx = W * 0.1, gw = W * 0.8, wy = Hh * 0.55;
        c.fillStyle = dark ? '#3a2a22' : '#f4e1d2'; c.fillRect(gx, wy - 6, gw, 12); c.fillStyle = 'rgba(229,56,59,.18)'; c.fillRect(gx, wy + 6, gw, Hh * 0.3);
        txt(c, 'inside the small intestine', gx, 18, { size: 12, w: 600 }); txt(c, 'blood', gx, Hh * 0.9, { size: 12, w: 600, color: '#e5383b' }); txt(c, 'gut wall', gx + gw + 4, wy, { size: 11, color: C.text });
        for (let i = 0; i < 6; i++) { const x = gx + 30 + i * gw / 6, y = Hh * 0.25 + Math.sin(tm + i) * 10; c.strokeStyle = '#ff9500'; c.lineWidth = 4; c.beginPath(); for (let k = 0; k < 7; k++) { const px = x + k * 9, py = y + (k % 2 ? 6 : -6); k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
        for (let i = 0; i < 18; i++) { const u = (i / 18 + tm * 0.08) % 1, x = gx + 20 + (i * 47 % (gw - 40)), y = lerp(Hh * 0.4, Hh * 0.85, u); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = '#ffcc00'; c.fill(); }
        setRead(S.read, `<p class="bio-h">Why we digest food</p><p>Food molecules such as starch, proteins and fats are <b>large and insoluble</b>: they cannot pass through the gut wall. Enzymes break them down into <b>small, soluble</b> molecules that can be <b>absorbed into the bloodstream</b>.</p>
          <table class="tbl small"><tr><th>Enzyme</th><th>Substrate</th><th>Products</th></tr><tr><td>Carbohydrase (amylase)</td><td>starch</td><td>sugars (maltose → glucose)</td></tr><tr><td>Protease</td><td>protein</td><td>amino acids</td></tr><tr><td>Lipase</td><td>fats/lipids</td><td>fatty acids + glycerol</td></tr></table>`);
      } else {
        const temps = [20, 30, 40, 60]; temps.forEach((T, i) => { const x = W * (0.15 + i * 0.23), y = Hh * 0.45, clean = T === 60 ? 0.15 : fT(T); c.fillStyle = dark ? '#3a3a3c' : '#fff'; rr(c, x - 50, y - 60, 100, 120, 14); c.fill(); c.fillStyle = `rgba(150,90,40,${0.85 * (1 - clean * Math.min(1, tm / 4))})`; c.beginPath(); c.ellipse(x, y, 30, 22, 0.3, 0, 7); c.fill(); txt(c, `${T} °C`, x, y + 78, { size: 13, w: 700, align: 'center' }); });
        setRead(S.read, `<p class="bio-h">Biological washing powders</p><p>They contain <b>proteases</b> and <b>lipases</b> that digest protein and fat stains (blood, egg, grease) into small soluble molecules that wash away.</p><p>They work best at <b>low temperatures (about 30–40 °C)</b>, which saves energy and money. At 60 °C the enzymes are <b>denatured</b> and the stain stays.</p><p class="muted small">Other commercial uses of enzymes include making baby foods (pre-digested proteins) and syrups for food.</p>`);
      }
    }
    P.onresize = draw; ui(); draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Photosynthesis: limiting factors ============================ */
SIMS.bphoto = {
  title: 'Photosynthesis: pondweed, light and limiting factors', desc: 'Drag the lamp towards the pondweed and count the oxygen bubbles. Then raise the carbon dioxide or the temperature to find which factor is limiting the rate.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let co2 = 0.4, temp = 25, show = opt === 'graph' ? 'graph' : 'both', bubbles = [], tm = 0, counts = [];
    const lamp = new Spring(0.55, { response: 0.35 }), rateS = new Spring(0, { response: 0.6 });
    slider(S.ctrls, 'Carbon dioxide (sodium hydrogencarbonate added)', 0.05, 1, 0.01, co2, v => { co2 = v; }, v => v < 0.2 ? 'low' : v < 0.6 ? 'medium' : 'high');
    slider(S.ctrls, 'Temperature (°C)', 5, 50, 1, temp, v => { temp = v; }, v => v + ' °C');
    seg(S.ctrls, 'View', [['both', 'Experiment + graph'], ['graph', 'Graph only']], v => { show = v; }, show);
    const LMAX = 1.0;
    const light = d => clamp(0.02 / Math.max(0.03, d) ** 2, 0, LMAX * 1.5); // inverse square, normalised
    const fTemp = T => T <= 30 ? Math.exp(0.07 * (T - 30)) : Math.max(0, 1 - ((T - 30) / 15) ** 2);
    const rate = (L, Cc, T) => Math.min(L, Cc * 1.1) * fTemp(T);
    const geo = () => ({ ex: show === 'both' ? P.w * 0.46 : 0, bx: P.w * 0.08, by: P.h * 0.5 });
    pointer(P.cv, {
      down: (x, y) => { const g = geo(); if (show !== 'both') return null; const lx = g.bx + 70 + lamp.v * (g.ex - 140); return Math.abs(x - lx) < 40 && Math.abs(y - g.by) < 60 ? { dx: lx - x } : null; },
      drag: (a, x) => { const g = geo(); lamp.jump(clamp((x + a.dx - g.bx - 70) / (g.ex - 140), 0.08, 1)); },
      up: (a, x, y, v) => { const g = geo(); lamp.to(clamp(lamp.v + BK.project(v.vx) / (g.ex - 140), 0.08, 1), v.vx / (g.ex - 140)); },
      cursor: (x, y) => { const g = geo(); const lx = g.bx + 70 + lamp.v * (g.ex - 140); return Math.abs(x - lx) < 40 && Math.abs(y - g.by) < 60 ? 'grab' : 'default'; }, touch: 'pan-y',
    });
    const stop = run(dt => { tm += dt; lamp.step(dt); const d = 0.1 + lamp.v * 0.4, r = rate(light(d), co2, temp); rateS.to(r); rateS.step(dt);
      if (Math.random() < rateS.v * dt * 6) { bubbles.push({ y: 0, x: rnd(-4, 4) }); counts.push(tm); }
      bubbles.forEach(b => b.y += dt * 80); bubbles = bubbles.filter(b => b.y < P.h * 0.4); counts = counts.filter(t => tm - t < 10); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear(); const g = geo(), d = 0.1 + lamp.v * 0.4, L = light(d);
      if (show === 'both') {
        const bx = g.bx, by = g.by, bw = 90, bh = Hh * 0.55;
        c.fillStyle = 'rgba(90,200,250,.18)'; rr(c, bx - bw / 2, by - bh / 2, bw, bh, 10); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 2; c.stroke();
        c.strokeStyle = '#2e7d32'; c.lineWidth = 4; c.beginPath(); c.moveTo(bx, by + bh * 0.4); c.quadraticCurveTo(bx + 8, by, bx, by - bh * 0.2); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(bx + (i % 2 ? 9 : -9), by + bh * 0.3 - i * bh * 0.09, 9, 3, i % 2 ? 0.5 : -0.5, 0, 7); c.fillStyle = '#43a047'; c.fill(); }
        bubbles.forEach(b => { c.beginPath(); c.arc(bx + b.x, by - bh * 0.2 - b.y * 0.5, 3, 0, 7); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); });
        const lx = bx + 70 + lamp.v * (g.ex - 140);
        const grad = c.createRadialGradient(lx, by, 5, lx, by, 260); grad.addColorStop(0, `rgba(255,214,10,${0.35})`); grad.addColorStop(1, 'rgba(255,214,10,0)'); c.fillStyle = grad; c.fillRect(0, 0, g.ex, Hh);
        c.fillStyle = '#ffd60a'; c.beginPath(); c.arc(lx, by, 18, 0, 7); c.fill(); c.fillStyle = dark ? '#8e8e93' : '#3a3a3c'; rr(c, lx - 6, by + 16, 12, 50, 4); c.fill();
        txt(c, `${Math.round(d * 100)} cm`, (bx + lx) / 2, by + bh / 2 + 18, { size: 12, w: 700, align: 'center' });
        txt(c, '↔ drag the lamp', lx, by - 34, { size: 11, align: 'center', color: C.text });
        txt(c, `${counts.length * 6} bubbles per minute`, 10, 16, { size: 13, w: 700 });
      }
      const gx = show === 'both' ? g.ex + 40 : 50, gw = W - gx - 20, ch = chart(c, gx, 30, gw, Hh - 80, { x0: 0, x1: 1.2, y0: 0, y1: 1.3, xl: 'light intensity →', yl: 'rate of photosynthesis' });
      [[co2, temp, '#34c759', 'now'], [Math.min(1, co2 * 2), temp, '#007aff', 'more CO₂'], [co2, Math.min(30, temp + 10), '#ff9500', '+10 °C']].forEach(([cc, T, col, lab], i) => { if (i && ((i === 1 && co2 >= 0.99) || (i === 2 && temp >= 30))) return; const pts = []; for (let x = 0; x <= 1.2; x += 0.01) pts.push([ch.X(x), ch.Y(rate(x, cc, T))]); plot(c, pts, col, i ? 1.8 : 3, i ? [5, 4] : null); txt(c, lab, ch.X(1.2) - 2, ch.Y(rate(1.2, cc, T)) - 8, { size: 11, align: 'right', color: col }); });
      c.beginPath(); c.arc(ch.X(Math.min(1.2, L)), ch.Y(rate(Math.min(1.2, L), co2, temp)), 7, 0, 7); c.fillStyle = '#ff3b30'; c.fill();
      const lim = fTemp(temp) < 0.6 && temp < 30 ? 'temperature' : temp > 35 ? 'temperature (too hot: enzymes denaturing)' : L < co2 * 1.1 ? 'light intensity' : 'carbon dioxide concentration';
      setRead(S.read, `<p class="bio-h">Limiting factor now: ${lim}</p><p>${lim === 'light intensity' ? 'On the rising part of the curve: more light gives a faster rate.' : lim.startsWith('carbon') ? 'On the plateau: more light makes no difference. Raise the CO₂ to lift the curve.' : 'Temperature affects the enzymes that control photosynthesis.'}</p>
        <p class="small">carbon dioxide + water → glucose + oxygen (light energy, absorbed by chlorophyll)<br>6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂</p>
        <p class="muted small">A <b>limiting factor</b> is the one in shortest supply: it holds the rate back. Photosynthesis is <b>endothermic</b>: it takes in light energy, in the <b>chloroplasts</b>, to make sugars, which are stored as starch. Light intensity falls as distance² increases.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Testing a leaf for starch ============================ */
SIMS.bstarch = {
  title: 'Testing a leaf for starch', desc: 'Pick an experiment, then work through the method step by step. Try skipping the destarching to see why it matters.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let exp = ['light', 'chloro', 'co2'].includes(opt) ? opt : 'light', step = 0, destarch = true;
    const STEPS = [
      ['Destarch the plant', 'Keep it in the dark for 48 hours so it uses up the starch already in its leaves. Then any starch found must have been made during the experiment.'],
      ['Set up and leave in light', ''],
      ['Boil the leaf in water', 'Kills the cells and stops enzymes; breaks down the cell membranes so iodine can get in.'],
      ['Boil in ethanol (in a water bath)', 'Removes the chlorophyll so the colour change can be seen. Ethanol is flammable, so heat it in a hot water bath, never over a flame.'],
      ['Dip in warm water', 'Ethanol makes the leaf brittle; water softens it again so it can be spread flat.'],
      ['Add iodine solution', 'Blue-black where starch is present; stays yellow-brown where there is none.'],
    ];
    const SETUP = { light: 'Cover part of a leaf with black paper or foil, then leave the plant in bright light for several hours.', chloro: 'Use a variegated leaf (green and white parts). The white parts have no chlorophyll. Leave in light.', co2: 'Seal one leaf in a flask with sodium hydroxide, which absorbs carbon dioxide; another leaf in a flask with water as a control. Leave in light.' };
    seg(S.ctrls, 'Investigating', [['light', 'Is light needed?'], ['chloro', 'Is chlorophyll needed?'], ['co2', 'Is CO₂ needed?']], v => { exp = v; step = 0; ui(); }, exp);
    check(S.ctrls, 'Destarch first', true, v => { destarch = v; step = 0; });
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, '◀ Back', () => { step = Math.max(0, step - 1); }); button(bb, 'Next step ▶', () => { step = Math.min(STEPS.length, step + 1); }, 'btn small primary'); button(bb, 'Restart', () => { step = 0; });
    function ui() { }
    const anim = new Spring(0, { response: 0.6 });
    let lastStep = -1;
    const stop = run(dt => { if (step !== lastStep) { anim.jump(0).to(1); lastStep = step; } anim.step(dt); draw(); });
    function leafPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y - s); c.bezierCurveTo(x + s * 0.9, y - s * 0.6, x + s * 0.8, y + s * 0.6, x, y + s); c.bezierCurveTo(x - s * 0.8, y + s * 0.6, x - s * 0.9, y - s * 0.6, x, y - s); }
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      const k = anim.v, s = Math.min(W, Hh) * 0.3, lx = W * 0.5, ly = Hh * 0.52;
      const stained = step >= 6, decol = step >= 4, boiled = step >= 3;
      const regions = exp === 'light' ? [[0, 0.33, 'covered'], [0.33, 1, 'light']] : exp === 'chloro' ? [[0, 1, 'variegated']] : [[0, 1, 'co2']];
      const leaves = exp === 'co2' ? [[lx - s * 0.75, 'NaOH (no CO₂)', false], [lx + s * 0.75, 'water (control)', true]] : [[lx, '', true]];
      leaves.forEach(([x, lab, hasCO2]) => {
        const sc = exp === 'co2' ? 0.7 : 1, ss = s * sc;
        c.save(); leafPath(c, x, ly, ss); c.clip();
        for (let yy = ly - ss; yy < ly + ss; yy += 2) {
          const u = (yy - (ly - ss)) / (2 * ss);
          for (let xx = x - ss; xx < x + ss; xx += 2) {
            const white = exp === 'chloro' && (Math.abs(xx - x) > ss * 0.45 || Math.sin((yy + xx) * 0.04) > 0.75);
            const covered = exp === 'light' && u > 0.33 && u < 0.62;
            const starch = !destarch ? true : exp === 'co2' ? hasCO2 : exp === 'light' ? !covered : !white;
            let col;
            if (stained) col = starch ? '#141432' : '#c58a22'; else if (decol) col = '#e8e2c8'; else col = white ? '#f1f5e8' : boiled ? '#4b7d39' : '#3f9b3a';
            c.fillStyle = col; c.fillRect(xx, yy, 2, 2);
          }
        }
        c.restore();
        leafPath(c, x, ly, ss); c.strokeStyle = '#2e5d2a'; c.lineWidth = 2; c.stroke();
        if (exp === 'light' && step >= 2 && step < 3) { c.fillStyle = 'rgba(30,30,30,.85)'; c.fillRect(x - ss, ly - ss + 0.33 * 2 * ss, 2 * ss, 0.29 * 2 * ss); }
        if (lab) txt(c, lab, x, ly + ss + 16, { size: 12, w: 700, align: 'center' });
      });
      if (step === 1 || step === 2) { const sun = step === 2; c.fillStyle = sun ? 'rgba(255,214,10,.15)' : 'rgba(0,0,0,.35)'; c.globalAlpha = k; c.fillRect(0, 0, W, Hh); c.globalAlpha = 1; txt(c, sun ? '☀ in light' : '☾ 48 hours in the dark', 14, 20, { size: 14, w: 700 }); }
      if (step >= 3 && step <= 5) { const lab = ['boiling water', 'hot ethanol', 'warm water'][step - 3]; c.fillStyle = step === 4 ? 'rgba(255,236,150,.18)' : 'rgba(90,200,250,.15)'; c.fillRect(0, Hh * 0.75, W, Hh * 0.25); txt(c, lab, 14, Hh * 0.8, { size: 13, w: 600 }); }
      const conc = exp === 'light' ? 'Only the parts that had light turned blue-black: <b>light is needed</b> for photosynthesis.' : exp === 'chloro' ? 'Only the green parts turned blue-black: <b>chlorophyll is needed</b>.' : 'The leaf with no CO₂ (sodium hydroxide) has no starch: <b>carbon dioxide is needed</b>.';
      const cur = step === 0 ? ['Ready', 'Press Next step to begin.'] : step === 2 ? [STEPS[1][0], SETUP[exp]] : step === 1 ? (destarch ? STEPS[0] : ['Destarching skipped', 'The leaf still contains starch made before the experiment.']) : STEPS[step - 1] || ['Result', destarch ? conc : 'The whole leaf turned blue-black: the starch was already there before the experiment, so the result proves nothing. This is why the plant must be destarched.'];
      setRead(S.read, `<p class="bio-h">${step}. ${cur[0]}</p><p>${cur[1]}</p>${stained ? `<p class="hl">${destarch ? conc : 'Invalid: the leaf was not destarched.'}</p>` : ''}
        <ol class="steps small">${['Destarch', 'Set up in light', 'Boil in water', 'Boil in ethanol', 'Soften in water', 'Iodine'].map((s2, i) => `<li class="${i + 1 < step ? 'done' : i + 1 === step ? 'now' : 'todo'}">${s2}</li>`).join('')}</ol>
        <p class="muted small">Oxygen production can be shown separately: pondweed in light gives off bubbles of a gas that relights a glowing splint.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Hydrogencarbonate indicator & compensation point ============================ */
SIMS.bhci = {
  title: 'Hydrogencarbonate indicator and the compensation point', desc: 'Four sealed tubes of indicator. Change the light and wait: the colour shows whether carbon dioxide is being taken in or given out.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let light = 0.6;
    slider(S.ctrls, 'Light intensity', 0, 1, 0.01, light, v => { light = v; }, v => v < 0.05 ? 'dark' : v < 0.35 ? 'dim' : v < 0.7 ? 'medium' : 'bright');
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, 'Reset tubes (fresh indicator)', () => tubes.forEach(t => t.co2.jump(0.5)));
    const R = 0.25, Pmax = 0.9; const ps = L => Pmax * L / (L + 0.25) * (1 + 0.25); // plant photosynthesis rate
    const TUBES = [['Control (empty)', 0, 0], ['Leaf', 1, 0], ['Snail', 0, 1], ['Leaf + snail', 1, 1]];
    const tubes = TUBES.map(() => ({ co2: new Spring(0.5, { response: 3 }) }));
    const colour = v => v > 0.62 ? BK.mix('#d63a2f', '#f2c400', clamp((v - 0.62) / 0.3, 0, 1)) : v < 0.38 ? BK.mix('#d63a2f', '#7b2b8c', clamp((0.38 - v) / 0.3, 0, 1)) : '#d63a2f';
    const nameOf = v => v > 0.62 ? 'yellow (more CO₂)' : v < 0.38 ? 'purple (less CO₂)' : 'red (normal CO₂)';
    const stop = run(dt => { TUBES.forEach(([, leaf, snail], i) => { const net = (leaf ? R - ps(light) : 0) + (snail ? 0.3 : 0); tubes[i].co2.to(clamp(0.5 + net * 0.9, 0, 1)); tubes[i].co2.step(dt); }); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      c.fillStyle = `rgba(255,214,10,${0.25 * light})`; c.fillRect(0, 0, W * 0.55, Hh);
      TUBES.forEach(([n, leaf, snail], i) => { const x = W * (0.08 + i * 0.12), y = Hh * 0.2, tw = 34, th = Hh * 0.55; c.fillStyle = colour(tubes[i].co2.v); rr(c, x, y + th * 0.25, tw, th * 0.75, 14); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 2; rr(c, x, y, tw, th, 14); c.stroke(); c.fillStyle = '#8e8e93'; c.fillRect(x - 3, y - 10, tw + 6, 12);
        if (leaf) { c.beginPath(); c.ellipse(x + tw / 2, y + th * 0.14, 8, 16, 0.3, 0, 7); c.fillStyle = '#43a047'; c.fill(); }
        if (snail) { c.beginPath(); c.arc(x + tw / 2, y + th * 0.18 + (leaf ? 18 : 0), 7, 0, 7); c.fillStyle = '#a1887f'; c.fill(); }
        txt(c, n, x + tw / 2, y + th + 16, { size: 11, w: 600, align: 'center' }); });
      // rates graph
      const ch = chart(c, W * 0.6, 30, W * 0.36, Hh * 0.62, { x0: 0, x1: 1, y0: 0, y1: 1.1, xl: 'light intensity', yl: 'rate (leaf)' });
      const p1 = [], p2 = []; for (let L = 0; L <= 1; L += 0.01) { p1.push([ch.X(L), ch.Y(ps(L))]); p2.push([ch.X(L), ch.Y(R)]); }
      plot(c, p1, '#34c759'); plot(c, p2, '#ff9500', 2, [5, 4]);
      const Lc = 0.25 * R / (Pmax * 1.25 - R); c.beginPath(); c.arc(ch.X(Lc), ch.Y(R), 6, 0, 7); c.fillStyle = '#ff3b30'; c.fill(); txt(c, 'compensation point', ch.X(Lc) + 8, ch.Y(R) - 14, { size: 11, w: 700 });
      txt(c, 'photosynthesis', ch.X(1) - 4, ch.Y(ps(1)) + 14, { size: 11, align: 'right', color: '#34c759' }); txt(c, 'respiration', ch.X(1) - 4, ch.Y(R) - 8, { size: 11, align: 'right', color: '#ff9500' });
      c.beginPath(); c.moveTo(ch.X(light), ch.Y(0)); c.lineTo(ch.X(light), ch.Y(1.1)); c.strokeStyle = '#ff3b30'; c.lineWidth = 1.5; c.stroke();
      const leafNet = R - ps(light);
      setRead(S.read, `<p class="bio-h">Leaf tube: ${nameOf(tubes[1].co2.v)}</p>
        <p>${Math.abs(leafNet) < 0.03 ? 'At the <b>compensation point</b>: photosynthesis and respiration happen at the same rate, so there is no net gas exchange and the indicator stays red.' : leafNet > 0 ? 'Respiration is faster than photosynthesis: the leaf gives out CO₂, so the indicator turns towards <b>yellow</b>.' : 'Photosynthesis is faster than respiration: the leaf takes in CO₂, so the indicator turns towards <b>purple</b>.'}</p>
        <table class="tbl small"><tr><th>CO₂ level</th><th>Colour</th></tr><tr><td>high</td><td>yellow</td></tr><tr><td>normal (air)</td><td>red</td></tr><tr><td>low</td><td>purple</td></tr></table>
        <p class="muted small">Plants respire all the time, day and night. In the dark they only respire, so they give out CO₂. The snail only respires, so its tube always turns yellow. The empty control shows the indicator does not change on its own.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Leaf structure ============================ */
SIMS.bleaf = {
  title: 'Inside a leaf', desc: 'A cross-section of a leaf. Tap any tissue to see how it is adapted. Turn up the light to open the stomata and watch carbon dioxide, oxygen and water vapour move.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.45), H = hits();
    let sel = null, light = 0.7, show = opt === 'transpire' ? 'water' : 'gas';
    const st = new Spring(0.7, { response: 0.8 });
    slider(S.ctrls, 'Light', 0, 1, 0.01, light, v => { light = v; st.to(v > 0.15 ? 0.3 + 0.7 * v : 0.05); }, v => v < 0.15 ? 'dark' : v < 0.6 ? 'dim' : 'bright');
    seg(S.ctrls, 'Show', [['gas', 'Gas exchange'], ['water', 'Transpiration']], v => { show = v; }, show);
    const INFO = {
      cut: ['Waxy cuticle', 'Waterproof, so it reduces water loss, and transparent so light passes through; also a physical defence.'],
      ue: ['Upper epidermis', 'One layer of cells with transparent walls: lets light through to the cells below and acts as a physical defence.'],
      pal: ['Palisade mesophyll', 'Tall cells, tightly packed, end-on to the upper surface, with many chloroplasts: most photosynthesis happens here.'],
      spg: ['Spongy mesophyll', 'Rounded, loosely packed cells with a few chloroplasts and a large surface area for gas exchange.'],
      air: ['Intercellular air spaces', 'Allow gases to diffuse through the leaf to and from every cell.'],
      le: ['Lower epidermis', 'Contains most of the stomata.'],
      sto: ['Stoma (guard cells)', 'A pore between two guard cells. Opens to let CO₂ diffuse in and O₂ and water vapour diffuse out; closes (for example in the dark) to save water.'],
      vb: ['Vein (xylem and phloem)', 'Xylem brings water and minerals; phloem carries sugars away.'],
    };
    const mol = Array.from({ length: 40 }, (_, i) => ({ u: Math.random(), k: i % 3 }));
    pointer(P.cv, { tap: (x, y) => { sel = H.at(x, y); }, cursor: (x, y) => H.at(x, y) ? 'pointer' : 'default' });
    let tm = 0;
    const stop = run(dt => { tm += dt; st.step(dt); mol.forEach(m => m.u = (m.u + dt * 0.12 * (0.2 + st.v)) % 1); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, dark = isDark(); P.clear(); H.clear();
      const L = 20, R = W - 20, y0 = Hh * 0.1, cut = 7, ueH = Hh * 0.07, palH = Hh * 0.26, spH = Hh * 0.3, leH = Hh * 0.07;
      const yU = y0 + cut, yP = yU + ueH, yS = yP + palH, yL = yS + spH, yE = yL + leH;
      const hl = k => sel === k ? '#ff9f0a' : null;
      c.fillStyle = hl('cut') || '#d4e157'; c.fillRect(L, y0, R - L, cut); H.add('cut', inR(L, y0 - 4, R - L, cut + 6));
      const n = Math.floor((R - L) / 34); for (let i = 0; i < n; i++) { c.fillStyle = hl('ue') || (dark ? '#c5d6b0' : '#eef5e4'); c.strokeStyle = '#7a9a5a'; c.lineWidth = 1; rr(c, L + i * (R - L) / n, yU, (R - L) / n - 1, ueH - 1, 4); c.fill(); c.stroke(); } H.add('ue', inR(L, yU, R - L, ueH));
      const pn = Math.floor((R - L) / 20); for (let i = 0; i < pn; i++) { const x = L + i * (R - L) / pn; c.fillStyle = hl('pal') || '#a5d6a7'; rr(c, x + 1, yP + 2, (R - L) / pn - 3, palH - 4, 8); c.fill(); c.fillStyle = '#2e7d32'; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(x + 4 + (k % 2) * 7, yP + 10 + k * (palH - 18) / 6, 3, 2.2, 0, 0, 7); c.fill(); } } H.add('pal', inR(L, yP, R - L, palH));
      c.fillStyle = hl('air') || (dark ? '#1f2a1f' : '#f4fbf4'); c.fillRect(L, yS, R - L, spH); H.add('air', inR(L, yS, R - L, spH));
      const sp = []; for (let i = 0; i < 26; i++) { const x = L + 20 + (i * 97 % (R - L - 40)), y = yS + 14 + (i * 53 % (spH - 28)); sp.push([x, y]); }
      sp.forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 17, 12, (x * y) % 3, 0, 7); c.fillStyle = hl('spg') || '#c8e6c9'; c.fill(); c.fillStyle = '#43a047'; c.beginPath(); c.arc(x + 5, y - 3, 2.2, 0, 7); c.fill(); H.add('spg', inC(x, y, 14)); });
      const vx = L + (R - L) * 0.62, vy = yS + spH * 0.25; c.beginPath(); c.arc(vx, vy, 22, 0, 7); c.fillStyle = hl('vb') || '#bcaaa4'; c.fill(); c.fillStyle = '#795548'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(vx - 10 + i * 5, vy - 6, 3, 0, 7); c.fill(); } H.add('vb', inC(vx, vy, 24));
      for (let i = 0; i < n; i++) { c.fillStyle = hl('le') || (dark ? '#c5d6b0' : '#eef5e4'); c.strokeStyle = '#7a9a5a'; rr(c, L + i * (R - L) / n, yL, (R - L) / n - 1, leH - 1, 4); c.fill(); c.stroke(); } H.add('le', inR(L, yL, R - L, leH));
      c.fillStyle = '#d4e157'; c.fillRect(L, yE, R - L, cut * 0.6);
      const stomata = [0.22, 0.5, 0.8].map(f => L + (R - L) * f), gap = 2 + st.v * 9;
      stomata.forEach(sx => { c.fillStyle = dark ? '#1c1c1e' : '#fff'; c.fillRect(sx - gap, yL, gap * 2, leH + cut); [[-1], [1]].forEach(([s]) => { c.beginPath(); c.ellipse(sx + s * (gap + 7), yL + leH / 2, 8, leH / 2 + 2, 0, 0, 7); c.fillStyle = hl('sto') || '#66bb6a'; c.fill(); }); H.add('sto', inR(sx - 22, yL - 2, 44, leH + 10)); });
      // molecules: CO₂ in, O₂ & water out through stomata
      mol.forEach((m, i) => { const sx = stomata[i % 3]; let x, y, col;
        if (show === 'gas') { if (m.k === 0) { x = sx + Math.sin(i) * 10; y = lerp(Hh - 6, yP + palH * 0.6, m.u); col = '#8e8e93'; } else { x = sx + Math.cos(i) * 10; y = lerp(yP + palH * 0.6, Hh - 6, m.u); col = '#0a84ff'; } }
        else { const k = m.u; x = lerp(vx, sx, Math.min(1, k * 1.4)) + Math.sin(i * 2) * 6; y = k < 0.7 ? lerp(vy, yL, k / 0.7) : lerp(yL, Hh - 4, (k - 0.7) / 0.3); col = '#5ac8fa'; }
        if (st.v < 0.12 && y > yL) return; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fillStyle = col; c.fill(); });
      txt(c, show === 'gas' ? '● CO₂ in   ● O₂ out' : '● water vapour', R, Hh - 6, { size: 11, align: 'right', color: C.text, base: 'bottom' });
      setRead(S.read, `${sel ? info(INFO[sel][0], INFO[sel][1]) : '<p class="muted">Tap a layer of the leaf.</p>'}
        ${show === 'water' ? '<p class="hl"><b>Transpiration</b> = evaporation of water from the mesophyll cells, followed by diffusion of the water vapour through the air spaces and out through the stomata.</p>' : `<p class="hl">Stomata ${st.v < 0.12 ? 'closed: little gas exchange' : 'open: CO₂ diffuses in for photosynthesis; O₂ (and water vapour) diffuse out'}.</p>`}
        <p class="muted small">The leaf is broad and flat (large surface area to absorb light) and thin (short diffusion distance).</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};
})();
