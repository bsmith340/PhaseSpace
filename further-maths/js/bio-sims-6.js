// GCSE Biology simulations, part 6: ecology, cycles and plant transport.
//  bfoodweb  build a food web; producers, consumers, trophic levels; energy from the Sun; remove a species
//  bquadrat  random sampling and a belt transect with quadrats; abiotic readings
//  bcompete  competition: planting density and seedling growth; an invasive species
//  bdecay    decomposition: temperature, water, oxygen; saprophytes and humus
//  bcycles   the carbon cycle and the nitrogen cycle (waterlogging)
//  beutro    eutrophication: fertiliser run-off to fish kill
//  broot     root hair cells: diffusion vs active uptake of minerals
//  bosmosis  osmosis: potato cylinders, Visking tubing, plasmolysed and turgid cells
//  btranspire transpiration: bubble potometer and the washing-line method
//  bhuman    monitoring the environment (lichens, abiotic data) and positive human impact
//  bterms    ecological terms by zooming out
'use strict';
(() => {
const { Spring, pointer, txt, rr, seg, isDark, mix, clamp, lerp, run, info, chart, plot, glass, hits, inR, inC, rnd } = BK;

/* ============================ Food web ============================ */
SIMS.bfoodweb = {
  title: 'Food chains and webs', desc: 'Every arrow shows what eats what, and the direction energy (and carbon and nitrogen) flows. Drag the organisms to rearrange; tap one to remove it and see who is affected.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.4);
    const O = [['grass', 'Grass', 0, 0.2, 0.86], ['oak', 'Oak tree', 0, 0.7, 0.86], ['rabbit', 'Rabbit', 1, 0.12, 0.6], ['cater', 'Caterpillar', 1, 0.55, 0.62], ['mouse', 'Mouse', 1, 0.35, 0.62], ['bird', 'Blue tit', 2, 0.7, 0.38], ['fox', 'Fox', 3, 0.25, 0.14], ['hawk', 'Hawk', 3, 0.7, 0.12]];
    const E = [['grass', 'rabbit'], ['grass', 'mouse'], ['oak', 'cater'], ['oak', 'mouse'], ['cater', 'bird'], ['rabbit', 'fox'], ['mouse', 'fox'], ['mouse', 'hawk'], ['bird', 'hawk']];
    const N = {}; O.forEach(([k, n, lv, x, y]) => N[k] = { n, lv, x: new Spring(x, { response: 0.35 }), y: new Spring(y, { response: 0.35 }), pop: new Spring(1, { response: 1.5 }), gone: false });
    let sel = null, showSun = true, view = opt === 'chain' ? 'chain' : 'web';
    seg(S.ctrls, 'Show', [['web', 'Food web'], ['chain', 'Energy along a chain']], v => { view = v; }, view);
    check(S.ctrls, 'Show the Sun as the energy source', true, v => { showSun = v; });
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, 'Restore all', () => { Object.values(N).forEach(o => { o.gone = false; }); sel = null; });
    const at = (x, y) => Object.keys(N).find(k => Math.hypot(N[k].x.v * P.w - x, N[k].y.v * P.h - y) < 30);
    pointer(P.cv, {
      down: (x, y) => { if (view !== 'web') return null; const k = at(x, y); return k ? { k, dx: N[k].x.v * P.w - x, dy: N[k].y.v * P.h - y } : null; },
      drag: (a, x, y) => { N[a.k].x.jump(clamp((x + a.dx) / P.w, 0.05, 0.95)); N[a.k].y.jump(clamp((y + a.dy) / P.h, 0.06, 0.94)); },
      up: (a, x, y, v) => { N[a.k].x.to(clamp(N[a.k].x.v + BK.project(v.vx, 0.99) / P.w, 0.05, 0.95), v.vx / P.w); N[a.k].y.to(clamp(N[a.k].y.v + BK.project(v.vy, 0.99) / P.h, 0.06, 0.94), v.vy / P.h); },
      tap: (x, y) => { if (view !== 'web') return; const k = at(x, y); if (k) { N[k].gone = !N[k].gone; sel = k; } }, cursor: (x, y) => at(x, y) ? 'grab' : 'default', touch: 'none',
    });
    const stop = run(dt => {
      Object.entries(N).forEach(([k, o]) => { o.x.step(dt); o.y.step(dt);
        const food = E.filter(e => e[1] === k).map(e => N[e[0]]), preds = E.filter(e => e[0] === k).map(e => N[e[1]]);
        let target = o.gone ? 0 : 1; if (!o.gone && food.length) { const avail = food.filter(f => !f.gone).length / food.length; target = avail === 0 ? 0 : 0.4 + 0.6 * avail; } if (!o.gone && preds.length && preds.every(p => p.gone)) target = Math.min(1.6, target * 1.5);
        o.pop.to(target); o.pop.step(dt); });
      draw(); });
    const EMO = { grass: '🌱', oak: '🌳', rabbit: '🐇', cater: '🐛', mouse: '🐁', bird: '🐦', fox: '🦊', hawk: '🦅' };
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (view === 'chain') {
        const ch = [['Sun', 1e6, '☀'], ['Grass (producer)', 10000, '🌱'], ['Rabbit (primary consumer)', 1000, '🐇'], ['Fox (secondary consumer)', 100, '🦊']];
        ch.forEach(([n, e, em], i) => { const x = W * (0.12 + i * 0.26), y = Hh * 0.4, s = i ? 0.35 + 0.65 * Math.log10(e) / 4 : 1; c.font = `${Math.round(40 * s)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(em, x, y); txt(c, n, x, y + 46, { size: 11, w: 700, align: 'center' }); if (i) txt(c, `${e.toLocaleString()} kJ`, x, y + 64, { size: 12, align: 'center', color: '#ff9500', w: 700 }); if (i < ch.length - 1) { c.strokeStyle = '#ff9500'; c.lineWidth = 2 + 6 * (1 - i / 4); c.beginPath(); c.moveTo(x + 30, y); c.lineTo(x + W * 0.26 - 34, y); c.stroke(); c.beginPath(); c.moveTo(x + W * 0.26 - 30, y); c.lineTo(x + W * 0.26 - 42, y - 7); c.lineTo(x + W * 0.26 - 42, y + 7); c.fillStyle = '#ff9500'; c.fill(); } });
        setRead(S.read, `<p class="bio-h">Energy flow along a food chain</p><p>The <b>Sun</b> is the source of energy for most ecosystems. <b>Green plants</b> (producers) capture light energy by photosynthesis and make it available to other organisms as food.</p><p class="small">At each <b>trophic level</b> much of the energy is lost (respiration, movement, heat, waste, parts not eaten), so only about 10% passes on. That is why food chains are short and there are fewer animals at the top.</p>`);
        return;
      }
      if (showSun) { txt(c, '☀', 24, 24, { size: 28 }); c.strokeStyle = 'rgba(255,204,0,.6)'; c.lineWidth = 2; c.setLineDash([4, 4]); ['grass', 'oak'].forEach(k => { c.beginPath(); c.moveTo(40, 36); c.lineTo(N[k].x.v * W, N[k].y.v * Hh - 28); c.stroke(); }); c.setLineDash([]); }
      E.forEach(([a, b]) => { const A = N[a], B = N[b], x1 = A.x.v * W, y1 = A.y.v * Hh, x2 = B.x.v * W, y2 = B.y.v * Hh, ang = Math.atan2(y2 - y1, x2 - x1), ex = x2 - Math.cos(ang) * 28, ey = y2 - Math.sin(ang) * 28; c.globalAlpha = A.gone || B.gone ? 0.2 : 0.9; c.strokeStyle = C.fg; c.lineWidth = 2; c.beginPath(); c.moveTo(x1 + Math.cos(ang) * 26, y1 + Math.sin(ang) * 26); c.lineTo(ex, ey); c.stroke(); c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - Math.cos(ang - 0.4) * 10, ey - Math.sin(ang - 0.4) * 10); c.lineTo(ex - Math.cos(ang + 0.4) * 10, ey - Math.sin(ang + 0.4) * 10); c.fillStyle = C.fg; c.fill(); c.globalAlpha = 1; });
      Object.entries(N).forEach(([k, o]) => { const x = o.x.v * W, y = o.y.v * Hh, sc = 0.7 + 0.3 * clamp(o.pop.v, 0, 1.6); c.globalAlpha = o.gone ? 0.25 : 1; c.beginPath(); c.arc(x, y, 24, 0, 7); c.fillStyle = ['#34c759', '#ff9500', '#ff3b30', '#5e5ce6'][o.lv] + '33'; c.fill(); c.font = `${Math.round(26 * sc)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(EMO[k], x, y); txt(c, o.n, x, y + 34, { size: 11, w: 600, align: 'center' }); c.globalAlpha = 1; if (!o.gone && Math.abs(o.pop.v - 1) > 0.15) txt(c, o.pop.v > 1 ? '▲' : '▼', x + 22, y - 20, { size: 13, w: 800, color: o.pop.v > 1 ? '#34c759' : '#ff3b30' }); });
      const L = ['producer', 'primary consumer (herbivore)', 'secondary consumer', 'tertiary / top consumer'];
      setRead(S.read, `<p class="bio-h">${sel ? `${N[sel].n} ${N[sel].gone ? 'removed' : 'restored'}` : 'A woodland food web'}</p>${sel ? `<p class="small">${N[sel].n} is a <b>${L[N[sel].lv]}</b>. ▲/▼ show populations that rise or fall as a result: species that eat it lose food; species it ate have fewer predators.</p>` : ''}
        <p class="small"><b>Producers</b> (plants) make their own food. <b>Consumers</b> eat other organisms. Arrows point <b>from the food to the feeder</b>: they show consumption and the transfer of energy, and of substances such as carbon and nitrogen, through the ecosystem.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Quadrats ============================ */
SIMS.bquadrat = {
  title: 'Quadrats: random sampling and a belt transect', desc: 'Tap “throw” to place a quadrat at random coordinates and count the daisies. Or run a belt transect from the hedge into the open field and plot how the plants change with light.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let mode = opt === 'transect' ? 'transect' : 'random', samples = [], tr = [], fieldW = 20, fieldH = 12;
    seg(S.ctrls, 'Method', [['random', 'Random sampling'], ['transect', 'Belt transect']], v => { mode = v; samples = []; tr = []; }, mode);
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, '🎲 Throw a quadrat', () => throwQ(), 'btn small primary'); button(bb, '×10', () => { for (let i = 0; i < 10; i++) throwQ(); }); button(bb, 'Clear', () => { samples = []; tr = []; });
    // plants: daisies everywhere (denser in the open), ferns near the hedge (shade)
    const plants = []; for (let i = 0; i < 900; i++) { const x = Math.random() * fieldW, y = Math.random() * fieldH, light = clamp(x / fieldW * 1.2, 0, 1); if (Math.random() < 0.25 + 0.6 * light) plants.push({ x, y, k: 'daisy' }); if (Math.random() < 0.5 * (1 - light) ** 2) plants.push({ x, y: Math.random() * fieldH, k: 'fern' }); }
    const anim = new Spring(1, { response: 0.4, damping: 0.75 });
    function throwQ() { if (mode === 'random') { const x = Math.floor(Math.random() * (fieldW - 1)), y = Math.floor(Math.random() * (fieldH - 1)); const n = plants.filter(p => p.k === 'daisy' && p.x >= x && p.x < x + 1 && p.y >= y && p.y < y + 1).length; samples.push({ x, y, n }); }
      else { const i = tr.length; if (i >= fieldW) return; const y = fieldH / 2 - 0.5, x = i; const d = plants.filter(p => p.k === 'daisy' && p.x >= x && p.x < x + 1 && p.y >= y && p.y < y + 1).length, f = plants.filter(p => p.k === 'fern' && p.x >= x && p.x < x + 1 && p.y >= y && p.y < y + 1).length; tr.push({ x, d, f, light: Math.round(100 * clamp(x / fieldW * 1.2, 0.05, 1)) }); }
      anim.jump(0.4).to(1, 6); }
    const stop = run(dt => { anim.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      const fw = mode === 'random' ? W * 0.6 : W, fh = mode === 'random' ? Hh * 0.9 : Hh * 0.5, s = Math.min(fw / fieldW, fh / fieldH), ox = 10, oy = 10;
      c.fillStyle = '#9ccc65'; c.fillRect(ox, oy, fieldW * s, fieldH * s); c.fillStyle = '#33691e'; c.fillRect(ox, oy, s * 0.6, fieldH * s); txt(c, 'hedge', ox + 4, oy + fieldH * s + 10, { size: 10, color: C.text });
      plants.forEach(p => { const x = ox + p.x * s, y = oy + p.y * s; if (p.k === 'daisy') { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, Math.max(1.5, s * 0.08), 0, 7); c.fill(); c.fillStyle = '#ffd60a'; c.beginPath(); c.arc(x, y, Math.max(0.8, s * 0.035), 0, 7); c.fill(); } else { c.fillStyle = '#1b5e20'; c.beginPath(); c.arc(x, y, Math.max(1.5, s * 0.08), 0, 7); c.fill(); } });
      if (mode === 'random') {
        samples.forEach((q, i) => { const last = i === samples.length - 1, k = last ? anim.v : 1; c.strokeStyle = last ? '#ff3b30' : 'rgba(255,59,48,.6)'; c.lineWidth = 2; c.strokeRect(ox + q.x * s + (1 - k) * s / 2, oy + q.y * s + (1 - k) * s / 2, s * k, s * k); });
        const mean = samples.length ? samples.reduce((a, b) => a + b.n, 0) / samples.length : 0, est = Math.round(mean * fieldW * fieldH), real = plants.filter(p => p.k === 'daisy').length;
        txt(c, `${samples.length} quadrats`, W * 0.64, 20, { size: 13, w: 700 });
        samples.slice(-10).forEach((q, i) => txt(c, `(${q.x}, ${q.y}): ${q.n} daisies`, W * 0.64, 44 + i * 18, { size: 11, mono: true }));
        setRead(S.read, `<p class="bio-h">Random sampling</p><p class="small">Lay two tape measures at right angles; use random numbers for the coordinates, place a 1 m² quadrat there and count the plants inside. Random placement avoids bias; take many samples for a reliable mean.</p>
          ${samples.length ? `<p class="hl">Mean = ${mean.toFixed(2)} daisies per m². Field = ${fieldW} × ${fieldH} = ${fieldW * fieldH} m². Estimated population = ${mean.toFixed(2)} × ${fieldW * fieldH} ≈ <b>${est}</b> (true value ${real}).</p>` : ''}
          <p class="muted small">Abundance can also be recorded as percentage cover. Use random sampling to compare two areas; a transect to see how organisms change across a habitat.</p>`);
      } else {
        tr.forEach((q, i) => { c.strokeStyle = '#ff3b30'; c.lineWidth = 2; c.strokeRect(ox + q.x * s, oy + (fieldH / 2 - 0.5) * s, s, s); });
        c.strokeStyle = '#ff9500'; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(ox, oy + fieldH / 2 * s); c.lineTo(ox + fieldW * s, oy + fieldH / 2 * s); c.stroke(); c.setLineDash([]);
        const ch = chart(c, 50, Hh * 0.58, W - 80, Hh * 0.32, { x0: 0, x1: fieldW, y0: 0, y1: 12, xt: [0, 5, 10, 15, 20], yt: [0, 6, 12], xl: 'distance from hedge (m)', yl: 'number per quadrat' });
        plot(c, tr.map(q => [ch.X(q.x + 0.5), ch.Y(q.d)]), '#ff9500'); plot(c, tr.map(q => [ch.X(q.x + 0.5), ch.Y(q.f)]), '#1b5e20');
        txt(c, 'daisies', W - 40, Hh * 0.6, { size: 11, color: '#ff9500', align: 'right' }); txt(c, 'ferns', W - 40, Hh * 0.64, { size: 11, color: '#1b5e20', align: 'right' });
        const last = tr[tr.length - 1];
        setRead(S.read, `<p class="bio-h">Belt transect</p><p class="small">Run a tape from the hedge into the field and place quadrats next to each other (or at regular intervals) along it. Count the organisms in each and measure an <b>abiotic factor</b> (here, light) at each point.</p>${last ? `<p class="hl">Quadrat at ${last.x}–${last.x + 1} m: ${last.d} daisies, ${last.f} ferns, light ${last.light}%.</p>` : ''}
          <p class="muted small">Ferns are adapted to shade, daisies need light: the distribution changes with the abiotic factor. Other factors: temperature, pH, water, wind speed.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Competition ============================ */
SIMS.bcompete = {
  title: 'Competition: planting density and invasive species', desc: 'Sow seeds at different densities and grow them: crowded seedlings compete for light, water, space and minerals. Or release grey squirrels into a red squirrel wood.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = opt === 'invasive' ? 'inv' : 'density', n = 30, days = 0, growing = false, res = {}, inv = { red: 100, grey: 0, t: 0, hist: [] }, released = false;
    seg(S.ctrls, 'Show', [['density', 'Planting density'], ['inv', 'Invasive species']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = ''; if (mode === 'density') { slider(box, 'Seeds per tray', 5, 120, 5, n, v => { n = v; days = 0; growing = false; }, v => v); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '▶ Grow for 3 weeks', () => { days = 0; growing = true; }, 'btn small primary'); } else { const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '🐿 Release grey squirrels', () => { released = true; inv.grey = 6; }, 'btn small primary'); button(bb, 'Reset', () => { inv = { red: 100, grey: 0, t: 0, hist: [] }; released = false; }); } }
    ui();
    const seedPos = Array.from({ length: 120 }, () => [Math.random(), Math.random()]);
    const stop = run(dt => { if (growing) { days = Math.min(21, days + dt * 4); if (days >= 21) { growing = false; res[n] = { h: hgt(), m: hgt() * 0.6 }; } }
      if (mode === 'inv' && released) { inv.t += dt; const K = 100; inv.grey += dt * 0.5 * inv.grey * (1 - (inv.grey + 0.5 * inv.red) / K); inv.red += dt * 0.25 * inv.red * (1 - (inv.red + 1.6 * inv.grey) / K) - dt * (inv.grey > 20 ? 0.6 : 0); inv.red = Math.max(0, inv.red); if (!inv.hist.length || inv.t - inv.hist[inv.hist.length - 1][0] > 0.2) inv.hist.push([inv.t, inv.red, inv.grey]); }
      draw(); });
    const hgt = () => 12 * Math.min(1, days / 21) * (1 / (1 + n / 40));
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'density') {
        const tw = W * 0.45, th = Hh * 0.75, tx = 20, ty = Hh * 0.15; c.fillStyle = '#6d4c41'; rr(c, tx, ty + th * 0.8, tw, th * 0.2, 8); c.fill();
        const hh = hgt(); seedPos.slice(0, n).forEach(([u, v]) => { const x = tx + 10 + u * (tw - 20), base = ty + th * 0.8 + v * 6, L = hh / 12 * th * 0.75, thin = 1 + 2 / (1 + n / 30); c.strokeStyle = n > 70 ? '#9ccc65' : '#43a047'; c.lineWidth = thin; c.beginPath(); c.moveTo(x, base); c.lineTo(x + (u - 0.5) * 4, base - L); c.stroke(); if (L > 5) { c.beginPath(); c.ellipse(x + (u - 0.5) * 4 - 4, base - L, 5, 2.5, -0.5, 0, 7); c.ellipse(x + (u - 0.5) * 4 + 4, base - L, 5, 2.5, 0.5, 0, 7); c.fillStyle = '#66bb6a'; c.fill(); } });
        txt(c, `day ${Math.round(days)}`, tx, 16, { size: 13, w: 700 });
        const pts = Object.entries(res).map(([k, v]) => [+k, v.h]).sort((a, b) => a[0] - b[0]);
        const ch = chart(c, W * 0.58, 30, W * 0.38, Hh * 0.7, { x0: 0, x1: 120, y0: 0, y1: 12, xt: [0, 40, 80, 120], yt: [0, 6, 12], xl: 'seeds per tray', yl: 'mean height (cm)' });
        plot(c, pts.map(([x, y]) => [ch.X(x), ch.Y(y)]), '#34c759'); pts.forEach(([x, y]) => { c.beginPath(); c.arc(ch.X(x), ch.Y(y), 4, 0, 7); c.fillStyle = '#34c759'; c.fill(); });
        setRead(S.read, `<p class="bio-h">Competition between seedlings</p><p class="small">Plants compete for <b>water, light, space and minerals</b>. The more crowded the tray, the less of each resource per seedling, so they grow thinner, paler and smaller (and the mean mass is lower).</p>
          <p class="muted small">Keep the same: tray size, compost, water, light, temperature, type of seed. Measure: height or dry mass of seedlings after a set time. Grow several densities to fill in the graph. Animals compete for water, food, territory and mates.</p>`);
      } else {
        const ch = chart(c, 50, 30, W - 80, Hh - 80, { x0: 0, x1: Math.max(30, inv.t), y0: 0, y1: 110, yl: 'population', xl: 'years' });
        plot(c, inv.hist.map(q => [ch.X(q[0]), ch.Y(q[1])]), '#ff3b30'); plot(c, inv.hist.map(q => [ch.X(q[0]), ch.Y(q[2])]), '#8e8e93');
        txt(c, `red ${Math.round(inv.red)}`, W - 40, 40, { size: 12, w: 700, align: 'right', color: '#ff3b30' }); txt(c, `grey ${Math.round(inv.grey)}`, W - 40, 58, { size: 12, w: 700, align: 'right', color: '#8e8e93' });
        setRead(S.read, `<p class="bio-h">An invasive species</p><p class="small">Grey squirrels were introduced to the UK and Ireland from North America. They <b>compete</b> with native red squirrels for food and space more successfully (they digest acorns better) and carry squirrelpox, which kills reds. The red squirrel population falls.</p><p class="muted small">Invasive species often have no natural predators in their new habitat, so their population grows quickly and native species lose out.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Decomposition ============================ */
SIMS.bdecay = {
  title: 'Decomposition: saprophytes at work', desc: 'Set the temperature, water and oxygen and watch fungi and bacteria break down dead leaves into humus. Compare the rate in different conditions.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let temp = 25, water = 0.6, aerobic = true, mass = 100, tm = 0, hist = [];
    slider(S.ctrls, 'Temperature (°C)', 0, 60, 1, temp, v => { temp = v; }, v => v + ' °C');
    slider(S.ctrls, 'Water content', 0, 1, 0.01, water, v => { water = v; }, v => v < 0.15 ? 'dry' : v < 0.85 ? 'moist' : 'waterlogged');
    check(S.ctrls, 'Oxygen available (aerobic)', true, v => { aerobic = v; });
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, 'New leaf litter', () => { mass = 100; tm = 0; hist = []; }, 'btn small primary');
    const rate = () => { const fT = temp < 2 ? 0.02 : temp <= 35 ? Math.exp(0.07 * (temp - 35)) : Math.max(0, 1 - (temp - 35) / 20); const fW = water < 0.1 ? 0.05 : water > 0.9 ? 0.35 : 1; return fT * fW * (aerobic ? 1 : 0.25); };
    const stop = run(dt => { tm += dt; mass = Math.max(0, mass - rate() * dt * 2.5); if (!hist.length || tm - hist[hist.length - 1][0] > 0.25) hist.push([tm, mass]); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear(); const r = rate();
      const bx = 20, by = Hh * 0.2, bw = W * 0.45, bh = Hh * 0.65;
      c.fillStyle = mix('#6d4c41', '#3e2723', 1 - mass / 100); rr(c, bx, by + bh * 0.55, bw, bh * 0.45, 10); c.fill(); txt(c, 'humus', bx + 8, by + bh - 12, { size: 11, color: '#fff' });
      for (let i = 0; i < Math.round(mass / 3); i++) { const x = bx + 10 + (i * 47 % (bw - 20)), y = by + bh * 0.5 - (i * 13 % 50); c.beginPath(); c.ellipse(x, y, 10, 5, i, 0, 7); c.fillStyle = ['#d4a017', '#b5651d', '#8d6e63'][i % 3]; c.fill(); }
      for (let i = 0; i < 8; i++) { const x = bx + 20 + i * bw / 8, y = by + bh * 0.55; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x + Math.sin(tm * r + i + k) * 8, y - k * 6 * r - 4); c.stroke(); }
      if (water > 0.9) { c.fillStyle = 'rgba(90,170,255,.3)'; c.fillRect(bx, by + bh * 0.3, bw, bh * 0.7); }
      const ch = chart(c, W * 0.56, 30, W * 0.4, Hh * 0.7, { x0: 0, x1: Math.max(30, tm), y0: 0, y1: 100, yl: 'mass of leaves (%)', xl: 'time' });
      plot(c, hist.map(q => [ch.X(q[0]), ch.Y(q[1])]), '#8d6e63');
      setRead(S.read, `<p class="bio-h">Rate of decay: ${r > 0.7 ? 'fast' : r > 0.3 ? 'moderate' : 'slow'}</p>
        <p class="small"><b>Saprophytic</b> fungi and bacteria (decomposers) <b>secrete enzymes</b> onto dead material, digest it outside their cells (<b>extracellular digestion</b>) and <b>absorb</b> the small soluble products. This <b>recycles nutrients</b> back into the soil and air and forms <b>humus</b>.</p>
        <p class="small">${temp < 10 ? 'Cold: enzymes work slowly.' : temp > 40 ? 'Too hot: enzymes denature.' : 'Warm: enzymes work well.'} ${water < 0.15 ? 'Too dry: microorganisms need water.' : water > 0.9 ? 'Waterlogged: little oxygen.' : 'Moist: good.'} ${aerobic ? 'Aerobic: decomposers respire fastest with oxygen.' : 'Anaerobic: decay is much slower.'}</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Carbon and nitrogen cycles ============================ */
SIMS.bcycles = {
  title: 'The carbon and nitrogen cycles', desc: 'Tap any arrow to name the process. Watch carbon (or nitrogen) atoms flow round. In the nitrogen cycle, waterlog the soil to see denitrification take over.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.4), H = hits();
    let cyc = opt === 'nitrogen' ? 'n' : 'c', sel = null, wet = false;
    seg(S.ctrls, 'Cycle', [['c', 'Carbon'], ['n', 'Nitrogen']], v => { cyc = v; sel = null; ui(); }, cyc);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = ''; if (cyc === 'n') check(box, 'Waterlogged soil (anaerobic)', wet, v => { wet = v; }); }
    ui();
    const CN = { air: ['CO₂ in the air', 0.5, 0.1], plant: ['Plants', 0.18, 0.5], animal: ['Animals', 0.5, 0.55], dead: ['Dead material & waste', 0.42, 0.86], fossil: ['Fossil fuels', 0.85, 0.85], decomp: ['Decomposers', 0.15, 0.86] };
    const CE = [['air', 'plant', 'Photosynthesis', 'Plants take CO₂ from the air and use it to make glucose: carbon becomes part of the plant.'], ['plant', 'air', 'Respiration (plants)', 'Plants respire, releasing CO₂ back to the air.'], ['plant', 'animal', 'Feeding', 'Animals eat plants: carbon compounds pass along the food chain.'], ['animal', 'air', 'Respiration (animals)', 'Animals respire and release CO₂.'], ['animal', 'dead', 'Death, excretion & egestion', 'Waste (faeces = egestion; urine = excretion) and dead bodies contain carbon.'], ['plant', 'dead', 'Death', 'Dead leaves and plants.'], ['dead', 'decomp', 'Decomposition', 'Decomposers feed on dead material.'], ['decomp', 'air', 'Respiration (decomposers)', 'Decomposers respire, returning CO₂ to the air.'], ['dead', 'fossil', 'Fossilisation', 'Over millions of years, without decay, dead material can become coal, oil and gas.'], ['fossil', 'air', 'Combustion', 'Burning fossil fuels (and wood) releases CO₂.']];
    const NN = { air: ['N₂ in the air', 0.5, 0.1], plant: ['Plants (proteins)', 0.2, 0.42], animal: ['Animals (proteins)', 0.5, 0.42], dead: ['Dead matter & waste', 0.42, 0.72], amm: ['Ammonia / ammonium', 0.72, 0.72], nit: ['Nitrates in soil', 0.85, 0.42] };
    const NE = [['air', 'nit', 'Nitrogen fixation', 'Nitrogen-fixing bacteria (in soil and in root nodules of plants like clover and peas) turn N₂ gas into nitrogen compounds plants can use.'], ['nit', 'plant', 'Absorption', 'Plants absorb nitrates through root hair cells by active uptake and use them to make proteins.'], ['plant', 'animal', 'Feeding', 'Animals eat plants and use the protein.'], ['plant', 'dead', 'Death', ''], ['animal', 'dead', 'Death & excretion', ''], ['dead', 'amm', 'Decomposition', 'Decomposers break down proteins in dead matter and urea in waste into ammonia.'], ['amm', 'nit', 'Nitrification', 'Nitrifying bacteria turn ammonia into nitrites and then nitrates. They need oxygen (aerobic).'], ['nit', 'air', 'Denitrification', 'Denitrifying bacteria turn nitrates back into N₂ gas. They thrive in waterlogged, anaerobic soil, so the soil loses its nitrates.']];
    pointer(P.cv, { tap: (x, y) => { sel = H.at(x, y); }, cursor: (x, y) => H.at(x, y) ? 'pointer' : 'default' });
    let tm = 0;
    const stop = run(dt => { tm += dt; draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear(); H.clear();
      const Nd = cyc === 'c' ? CN : NN, Ed = cyc === 'c' ? CE : NE, pos = k => [Nd[k][1] * W, Nd[k][2] * Hh];
      Ed.forEach(([a, b, name], i) => { const [x1, y1] = pos(a), [x2, y2] = pos(b), back = Ed.some(e => e[0] === b && e[1] === a), off = back ? 14 : 0, ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * off, ny = Math.cos(ang) * off;
        const sx = x1 + Math.cos(ang) * 50 + nx, sy = y1 + Math.sin(ang) * 30 + ny, ex = x2 - Math.cos(ang) * 50 + nx, ey = y2 - Math.sin(ang) * 30 + ny;
        let w = 2.5, col = C.fg; if (cyc === 'n' && name === 'Denitrification') { w = wet ? 7 : 2; col = wet ? '#ff3b30' : C.fg; } if (cyc === 'n' && name === 'Nitrification') { w = wet ? 1 : 4; }
        if (sel === name) col = '#ff9f0a';
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke(); c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - Math.cos(ang - 0.4) * 10, ey - Math.sin(ang - 0.4) * 10); c.lineTo(ex - Math.cos(ang + 0.4) * 10, ey - Math.sin(ang + 0.4) * 10); c.fillStyle = col; c.fill();
        const u = (tm * 0.25 + i * 0.13) % 1; c.beginPath(); c.arc(lerp(sx, ex, u), lerp(sy, ey, u), 4, 0, 7); c.fillStyle = cyc === 'c' ? '#3a3a3c' : '#5e5ce6'; if (!(cyc === 'n' && name === 'Nitrification' && wet)) c.fill();
        H.add(name, (x, y) => { const dx = ex - sx, dy = ey - sy, t = clamp(((x - sx) * dx + (y - sy) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - sx - t * dx, y - sy - t * dy) < 12; });
        txt(c, name, (sx + ex) / 2 + nx * 1.6, (sy + ey) / 2 + ny * 1.6, { size: 10, w: 600, align: 'center', bg: glass() }); });
      Object.entries(Nd).forEach(([k, [n, x, y]]) => { const X = x * W, Y = y * Hh; c.fillStyle = cyc === 'c' ? '#34c759' : '#5e5ce6'; rr(c, X - 52, Y - 18, 104, 36, 18); c.fill(); txt(c, n, X, Y, { size: 11, w: 700, align: 'center', color: '#fff' }); });
      const e = Ed.find(q => q[2] === sel);
      setRead(S.read, `${e ? info(e[2], e[3] || 'Nitrogen in living things returns to the soil when they die or excrete.') : `<p class="muted">Tap an arrow to name the process.</p>`}
        ${cyc === 'c' ? '<p class="small">Carbon is constantly removed from the air (photosynthesis) and returned to it (respiration, combustion, decomposition). Burning fossil fuels returns carbon that was locked away for millions of years, raising CO₂ levels.</p>' : `<p class="small">Microorganisms drive the nitrogen cycle: <b>fixation</b>, <b>decomposition</b>, <b>nitrification</b> and <b>denitrification</b>. ${wet ? '<b>Waterlogged:</b> no oxygen, so nitrifying bacteria stop and denitrifying bacteria increase: the soil loses nitrates and plants grow poorly. Farmers drain and plough soil to aerate it.' : 'In well-aerated soil, nitrification keeps nitrates high.'}</p>`}`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Eutrophication ============================ */
SIMS.beutro = {
  title: 'Eutrophication: from fertiliser to fish kill', desc: 'Add fertiliser run-off or sewage to the lake and scrub through the weeks. Watch the algae bloom, die, and the bacteria use up the oxygen.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let input = 0.8, t = 0, playing = true;
    const tS = new Spring(0, { response: 0.2 });
    slider(S.ctrls, 'Fertiliser run-off / sewage', 0, 1, 0.01, input, v => { input = v; t = 0; }, v => v < 0.1 ? 'none' : v < 0.5 ? 'some' : 'lots');
    const sl = slider(S.ctrls, 'Weeks (drag to scrub)', 0, 1, 0.001, 0, v => { t = v; playing = false; tS.to(v); }, v => Math.round(v * 20) + ' wk');
    const bb = h('div', { class: 'btnrow' }); S.ctrls.append(bb); button(bb, '▶ Play / pause', () => { playing = !playing; });
    // state curves vs t (0..1) scaled by input
    const nit = u => 0.2 + input * 0.8 * Math.max(0, 1 - u * 2.2);
    const algae = u => 0.1 + input * 0.9 * Math.exp(-(((u - 0.3) / 0.13) ** 2));
    const dead = u => input * clamp((u - 0.35) / 0.2, 0, 1) * Math.max(0.2, 1 - (u - 0.6) * 1.5);
    const bact = u => 0.05 + input * 0.9 * Math.exp(-(((u - 0.6) / 0.15) ** 2));
    const oxy = u => clamp(1 - bact(u) * 1.05 + (u < 0.3 ? algae(u) * 0.1 : 0), 0.02, 1);
    const fish = u => { let f = 1; for (let k = 0; k <= u; k += 0.01) if (oxy(k) < 0.35) f *= 0.9; return f; };
    const stop = run(dt => { if (playing) { t = Math.min(1, t + dt * 0.04); tS.jump(t); sl.set(t); if (t >= 1) playing = false; } else tS.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, u = tS.v; P.clear();
      const lw = W * 0.5, top = Hh * 0.22, bot = Hh * 0.92;
      c.fillStyle = '#8bc34a'; c.fillRect(0, top - 30, lw, 30); if (input > 0.05) { c.fillStyle = 'rgba(255,214,10,.6)'; for (let i = 0; i < 8 * input; i++) c.fillRect(20 + i * 18, top - 10 + Math.sin(u * 40 + i) * 3, 6, 6); }
      c.fillStyle = mix('#4fc3f7', '#2e7d32', algae(u) * 0.8); c.fillRect(0, top, lw, bot - top);
      c.fillStyle = `rgba(56,142,60,${algae(u)})`; c.fillRect(0, top, lw, 14 * algae(u) + 2);
      c.fillStyle = `rgba(93,64,55,${dead(u)})`; c.fillRect(0, bot - 20 * dead(u) - 2, lw, 20 * dead(u) + 2);
      const fi = fish(u); for (let i = 0; i < 8; i++) { const alive = i / 8 < fi, x = 30 + i * (lw - 60) / 7, y = alive ? top + 60 + Math.sin(u * 30 + i) * 20 + (i % 3) * 30 : top + 6; c.save(); c.translate(x, y); if (!alive) c.rotate(Math.PI); c.fillStyle = alive ? '#ff9500' : '#8e8e93'; c.beginPath(); c.ellipse(0, 0, 12, 6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-10, 0); c.lineTo(-18, -6); c.lineTo(-18, 6); c.fill(); c.restore(); }
      const ch = chart(c, lw + 40, 26, W - lw - 60, Hh - 80, { x0: 0, x1: 20, y0: 0, y1: 1.05, xt: [0, 5, 10, 15, 20], xl: 'weeks', yl: 'level' });
      const series = [[nit, '#ffcc00', 'nitrates'], [algae, '#34c759', 'algae'], [bact, '#8d6e63', 'bacteria'], [oxy, '#0a84ff', 'oxygen']];
      series.forEach(([f, col, lab], i) => { const pts = []; for (let k = 0; k <= u + 1e-6; k += 0.01) pts.push([ch.X(k * 20), ch.Y(f(k))]); plot(c, pts, col); txt(c, lab, W - 24, 40 + i * 14, { size: 10, align: 'right', color: col, w: 700 }); });
      const st = u < 0.15 ? ['Nitrates arrive', 'Fertiliser run-off (or sewage) washes nitrates into the water.'] : u < 0.35 ? ['Algal bloom', 'Nitrates stimulate rapid growth of algae and aquatic plants. The water turns green.'] : u < 0.5 ? ['Plants die', 'The algae block light from plants below (shading) and the nitrates are used up, so plants and algae die.'] : u < 0.75 ? ['Decomposition', 'Aerobic bacteria decompose the dead material. They multiply and their respiration uses up the oxygen in the water.'] : ['Oxygen depletion', 'With so little oxygen, fish and other aquatic animals (vertebrates and invertebrates) die.'];
      setRead(S.read, `<p class="bio-h">${st[0]}</p><p>${st[1]}</p><p class="muted small">nitrates → algae grow → shading & nitrate depletion → algae die → aerobic bacteria decompose them → oxygen used up → fish die. Prevent it: apply fertiliser efficiently (not before rain), leave field margins, treat sewage.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Root hair: active uptake ============================ */
SIMS.broot = {
  title: 'Root hair cells: taking in minerals', desc: 'Nitrate ions are often more concentrated inside the root hair cell than in the soil. Watch active uptake move them against the gradient, then cut off the oxygen and see it stop.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let o2 = true, soil = 0.25, ions = [], inside = 0;
    check(S.ctrls, 'Oxygen in the soil (for respiration)', true, v => { o2 = v; });
    slider(S.ctrls, 'Nitrate concentration in soil', 0.05, 1, 0.01, soil, v => { soil = v; }, v => v < 0.3 ? 'low' : v < 0.7 ? 'medium' : 'high');
    for (let i = 0; i < 60; i++) ions.push({ x: Math.random(), y: Math.random(), inn: i < 30 });
    const energy = new Spring(1, { response: 1 });
    const stop = run(dt => { energy.to(o2 ? 1 : 0.05); energy.step(dt); const nOut = Math.round(10 + soil * 40); const outs = ions.filter(i => !i.inn); while (outs.length < nOut) { const n = { x: Math.random(), y: Math.random(), inn: false }; ions.push(n); outs.push(n); } while (outs.length > nOut) { const r = outs.pop(); ions.splice(ions.indexOf(r), 1); }
      ions.forEach(i => { i.x = clamp(i.x + rnd(-0.08, 0.08) * dt * 3, 0, 1); i.y = clamp(i.y + rnd(-0.08, 0.08) * dt * 3, 0, 1); if (!i.inn && i.x > 0.85 && Math.random() < dt * energy.v * 1.2) { i.inn = true; i.x = 0.05; inside++; } });
      if (ions.filter(i => i.inn).length > 90) { const k = ions.findIndex(i => i.inn); ions.splice(k, 1); }
      draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear(); const mid = W * 0.48;
      c.fillStyle = '#a1887f'; c.fillRect(0, 0, mid, Hh); txt(c, 'soil water', 10, 16, { size: 12, w: 700, color: '#fff' });
      c.fillStyle = 'rgba(200,230,201,.8)'; c.fillRect(mid, 0, W - mid, Hh); txt(c, 'root hair cell cytoplasm', mid + 12, 16, { size: 12, w: 700 });
      c.fillStyle = '#558b2f'; c.fillRect(mid - 4, 0, 8, Hh);
      for (let i = 0; i < 4; i++) { const y = Hh * (0.2 + i * 0.2); c.beginPath(); c.arc(mid, y, 12, 0, 7); c.fillStyle = energy.v > 0.5 ? '#ff9500' : '#8e8e93'; c.fill(); txt(c, 'P', mid, y, { size: 10, w: 800, align: 'center', color: '#fff' }); }
      ions.forEach(i => { const x = i.inn ? mid + 10 + i.x * (W - mid - 20) : 6 + i.x * (mid - 16), y = 6 + i.y * (Hh - 12); c.beginPath(); c.arc(x, y, 4, 0, 7); c.fillStyle = '#5e5ce6'; c.fill(); });
      for (let i = 0; i < 6; i++) { const x = mid + 40 + i * 40, y = Hh * 0.85; c.beginPath(); c.ellipse(x, y, 12, 6, 0.4, 0, 7); c.fillStyle = `rgba(255,112,67,${0.3 + 0.7 * energy.v})`; c.fill(); }
      txt(c, 'mitochondria: respiration releases energy', mid + 20, Hh * 0.95, { size: 10, color: C.text });
      const nIn = ions.filter(i => i.inn).length, nOut = ions.length - nIn;
      setRead(S.read, `<p class="bio-h">${energy.v > 0.5 ? 'Active uptake working' : 'No oxygen: uptake stops'}</p><p class="small">Soil: ${nOut} ions · cell: ${nIn} ions. ${nIn > nOut ? 'The concentration is higher inside, so diffusion alone would carry ions <b>out</b>. ' : ''}<b>Active uptake (active transport)</b> uses <b>energy from respiration</b> to move minerals <b>against a concentration gradient</b>, through carrier proteins (P) in the membrane.</p>
        <p class="small">Plants absorb <b>nitrates</b> to make <b>proteins</b>. Root hair cells are <b>specialised</b>: their long, extended shape gives a large surface area for absorbing water and minerals.</p>
        <p class="muted small">Without oxygen the cells cannot respire aerobically, so there is too little energy: one reason waterlogged plants suffer.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Osmosis ============================ */
SIMS.bosmosis = {
  title: 'Osmosis: potato cylinders, Visking tubing and plant cells', desc: 'Put potato cylinders in a range of sugar solutions and record the % change in mass; read off the concentration with no change. Or watch a plant cell become turgid or plasmolysed.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = ['cell', 'visking'].includes(opt) ? opt : 'potato', conc = 0.1, soaked = 0, results = [], vconc = 0.6;
    const turg = new Spring(0.7, { response: 1.2 }), vis = new Spring(0, { response: 2 });
    seg(S.ctrls, 'Show', [['potato', 'Potato cylinders'], ['visking', 'Visking tubing'], ['cell', 'Plant cell']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = '';
      if (mode === 'potato') { slider(box, 'Sucrose concentration (mol/dm³)', 0, 1, 0.1, conc, v => { conc = v; soaked = 0; }, v => (+v).toFixed(1)); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '⏱ Soak for 30 min and record', () => { soaked = 0.001; }, 'btn small primary'); button(bb, 'Clear results', () => { results = []; }); }
      else if (mode === 'visking') { slider(box, 'Sucrose inside the tubing (mol/dm³)', 0, 1, 0.05, vconc, v => { vconc = v; vis.jump(0); }, v => (+v).toFixed(2)); }
      else slider(box, 'Concentration of the solution outside', 0, 1, 0.01, conc, v => { conc = v; }, v => v < 0.1 ? 'pure water' : v < 0.3 ? 'dilute' : v < 0.5 ? 'same as cell sap' : 'concentrated');
    }
    ui();
    const pc = c0 => 22 * (0.3 - c0) / (0.3 + c0 * 0.6); // % change in mass; zero at 0.3 mol/dm³
    const stop = run(dt => { if (soaked > 0 && soaked < 1) { soaked = Math.min(1, soaked + dt / 2); if (soaked >= 1) { const r = pc(conc) + rnd(-1, 1); results = results.filter(q => q[0] !== conc); results.push([conc, +r.toFixed(1)]); } }
      turg.to(clamp(1 - conc * 1.6, -0.6, 1)); turg.step(dt); vis.to(vconc * 30); vis.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'potato') {
        const tx = W * 0.16, ty = Hh * 0.2, tw = 70, th = Hh * 0.6; c.fillStyle = 'rgba(90,200,250,.2)'; rr(c, tx - tw / 2, ty, tw, th, 12); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 2; c.stroke();
        const ch0 = soaked > 0 ? pc(conc) * Math.min(1, soaked) / 100 : 0, L = th * 0.5 * (1 + ch0), w2 = 18 * (1 + ch0 * 0.5); c.fillStyle = '#f3e5ab'; rr(c, tx - w2 / 2, ty + th * 0.3, w2, L, 4); c.fill(); c.strokeStyle = '#c9a227'; c.stroke();
        txt(c, `${conc.toFixed(1)} mol/dm³`, tx, ty + th + 16, { size: 12, w: 700, align: 'center' });
        const ch = chart(c, W * 0.38, 30, W * 0.56, Hh - 80, { x0: 0, x1: 1, y0: -20, y1: 25, xt: [0, 0.2, 0.4, 0.6, 0.8, 1], yt: [-20, -10, 0, 10, 20], xl: 'sucrose (mol/dm³)', yl: '% change in mass' });
        c.strokeStyle = C.axis; c.beginPath(); c.moveTo(ch.X(0), ch.Y(0)); c.lineTo(ch.X(1), ch.Y(0)); c.stroke();
        const pts = results.slice().sort((a, b) => a[0] - b[0]); plot(c, pts.map(([x, y]) => [ch.X(x), ch.Y(y)]), '#ff9500'); pts.forEach(([x, y]) => { c.beginPath(); c.arc(ch.X(x), ch.Y(y), 4, 0, 7); c.fillStyle = '#ff9500'; c.fill(); });
        let cross = null; for (let i = 1; i < pts.length; i++) if (pts[i - 1][1] >= 0 && pts[i][1] <= 0) cross = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * pts[i - 1][1] / (pts[i - 1][1] - pts[i][1]);
        if (cross != null) { c.beginPath(); c.arc(ch.X(cross), ch.Y(0), 6, 0, 7); c.strokeStyle = '#ff3b30'; c.lineWidth = 2; c.stroke(); }
        setRead(S.read, `<p class="bio-h">Prescribed practical: osmosis in potato</p><p class="small">Cut equal cylinders, blot and weigh, place each in a different sucrose concentration for the same time, blot and reweigh. % change in mass = (final − initial) ÷ initial × 100 (lets you compare cylinders of different starting mass).</p>
          ${cross != null ? `<p class="hl">The line crosses zero at about <b>${cross.toFixed(2)} mol/dm³</b>: this is roughly the concentration of the potato cells’ cytoplasm (no net movement of water).</p>` : '<p class="muted small">Record several concentrations to draw the graph.</p>'}
          <p class="small">Dilute solutions: water enters the potato by osmosis, so it gains mass. Concentrated solutions: water leaves, so it loses mass.</p>`);
      } else if (mode === 'visking') {
        const bx = W * 0.3, by = Hh * 0.15, bw = 120, bh = Hh * 0.7; c.fillStyle = 'rgba(90,200,250,.2)'; rr(c, bx - bw / 2, by, bw, bh, 14); c.fill(); c.strokeStyle = C.fg; c.lineWidth = 2; c.stroke();
        const rise = vis.v; c.strokeStyle = C.fg; c.lineWidth = 2; c.strokeRect(bx - 4, by - 40 - rise * 2, 8, bh * 0.4 + rise * 2); c.fillStyle = 'rgba(255,214,10,.6)'; c.fillRect(bx - 3, by - 40 - rise * 2 + 2, 6, bh * 0.4 + rise * 2);
        c.beginPath(); c.ellipse(bx, by + bh * 0.55, 30 + rise * 0.15, 50, 0, 0, 7); c.fillStyle = 'rgba(255,214,10,.5)'; c.fill(); c.strokeStyle = '#c9a227'; c.stroke();
        for (let i = 0; i < 14; i++) { const a = i * 0.45 + performance.now() / 900, x = bx + Math.cos(a) * 48, y = by + bh * 0.55 + Math.sin(a) * 60; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fillStyle = '#0a84ff'; c.fill(); }
        txt(c, `level rose ${Math.round(rise * 2)} mm`, bx + 80, by - 20, { size: 13, w: 700 });
        setRead(S.read, `<p class="bio-h">Visking tubing: a model cell</p><p class="small">Visking tubing is <b>selectively (partially) permeable</b>: small water molecules pass through but large sucrose molecules cannot. With sucrose solution inside and water outside, water moves <b>in</b> by osmosis and the liquid rises up the capillary tube. The more concentrated the sugar inside, the faster it rises.</p>`);
      } else {
        const t = turg.v, cx = W * 0.35, cy = Hh * 0.5, cw = Math.min(W * 0.28, Hh * 0.6), ch = cw * 0.7, shr = t < 0 ? -t : 0;
        c.fillStyle = conc < 0.3 ? 'rgba(90,200,250,.15)' : conc > 0.5 ? 'rgba(255,214,10,.15)' : 'rgba(150,150,150,.08)'; c.fillRect(0, 0, W * 0.7, Hh);
        c.strokeStyle = '#8bc34a'; c.lineWidth = 8; rr(c, cx - cw / 2, cy - ch / 2, cw, ch, 12); c.stroke();
        const iw = cw * (1 - shr * 0.8) - 14, ih = ch * (1 - shr * 0.7) - 14; c.fillStyle = 'rgba(165,214,167,.8)'; rr(c, cx - iw / 2, cy - ih / 2, iw, ih, 10 + shr * 30); c.fill(); c.strokeStyle = '#7a9cc6'; c.lineWidth = 2; c.stroke();
        const vw = iw * (0.75 * (0.6 + 0.4 * Math.max(0, t))), vh = ih * (0.7 * (0.6 + 0.4 * Math.max(0, t))); c.beginPath(); c.ellipse(cx, cy, vw / 2, vh / 2, 0, 0, 7); c.fillStyle = 'rgba(255,236,150,.85)'; c.fill();
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + performance.now() / 1500, r = cw * 0.62, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.75, inw = conc < 0.3; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fillStyle = '#0a84ff'; c.fill(); if (Math.abs(conc - 0.4) > 0.08) { c.strokeStyle = '#0a84ff'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (cx - x) * (inw ? 0.12 : -0.12), y + (cy - y) * (inw ? 0.12 : -0.12)); c.stroke(); } }
        const state = t > 0.6 ? 'Turgid' : t < -0.05 ? 'Plasmolysed' : 'Flaccid';
        txt(c, state, cx, cy + ch / 2 + 22, { size: 15, w: 800, align: 'center' });
        setRead(S.read, `<p class="bio-h">${state}</p><p class="small">${state === 'Turgid' ? 'Water has moved <b>into</b> the cell by osmosis; the vacuole swells and pushes the cytoplasm against the cell wall. The <b>cell wall</b> is strong and stops the cell bursting, limiting the entry of water. Turgid cells support the plant.' : state === 'Plasmolysed' ? 'Water has moved <b>out</b> by osmosis; the vacuole shrinks and the cytoplasm and membrane pull away from the cell wall.' : 'No net water movement: the cell is soft (flaccid) and the plant wilts.'}</p>
          <p class="hl"><b>Osmosis</b> is the diffusion of water molecules from a dilute solution to a more concentrated solution through a selectively permeable membrane.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Transpiration & potometer ============================ */
SIMS.btranspire = {
  title: 'Transpiration: the potometer and the washing line', desc: 'Change light, temperature, wind, humidity and leaf area and time the air bubble moving along the capillary tube. Or hang leaves on a washing line and weigh them.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = opt === 'line' ? 'line' : 'pot', f = { light: 0.6, temp: 20, wind: 0.2, hum: 0.5, area: 1 }, bub = 0, tm = 0, lineT = 0, linePlay = false;
    seg(S.ctrls, 'Method', [['pot', 'Bubble potometer'], ['line', 'Washing line'], ['uses', 'Uses of water']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    function ui() { box.innerHTML = '';
      if (mode === 'pot') { slider(box, 'Light intensity', 0, 1, 0.01, f.light, v => { f.light = v; }, v => v < 0.1 ? 'dark' : v < 0.6 ? 'dim' : 'bright'); slider(box, 'Temperature (°C)', 5, 35, 1, f.temp, v => { f.temp = v; }, v => v + ' °C'); slider(box, 'Wind (fan)', 0, 1, 0.01, f.wind, v => { f.wind = v; }, v => v < 0.1 ? 'still' : v < 0.6 ? 'breeze' : 'windy'); slider(box, 'Humidity (plastic bag)', 0, 1, 0.01, f.hum, v => { f.hum = v; }, v => v < 0.3 ? 'dry air' : v < 0.7 ? 'normal' : 'very humid'); slider(box, 'Leaf surface area (leaves removed)', 0.2, 1, 0.05, f.area, v => { f.area = v; }, v => Math.round(v * 100) + '%'); const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, 'Reset bubble (reservoir tap)', () => { bub = 0; }); }
      else if (mode === 'line') { const bb = h('div', { class: 'btnrow' }); box.append(bb); button(bb, '▶ Leave for 3 days', () => { lineT = 0; linePlay = true; }, 'btn small primary'); }
    }
    ui();
    const rate = () => (0.15 + 0.85 * (f.light > 0.05 ? 0.4 + 0.6 * f.light : 0.1)) * Math.exp(0.05 * (f.temp - 20)) * (1 + 1.5 * f.wind) * (1.4 - f.hum) * f.area;
    const stop = run(dt => { tm += dt; if (mode === 'pot') { bub += dt * rate() * 0.06; if (bub > 1) bub = 1; } if (linePlay) { lineT = Math.min(1, lineT + dt / 6); if (lineT >= 1) linePlay = false; } draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'pot') {
        const sx = W * 0.25, sy = Hh * 0.45;
        c.strokeStyle = '#4e342e'; c.lineWidth = 5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy - Hh * 0.3); c.stroke();
        for (let i = 0; i < Math.round(8 * f.area); i++) { const y = sy - Hh * 0.05 - i * Hh * 0.03, s = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(sx + s * 22, y, 22, 8, s * 0.4 + Math.sin(tm * 6 * f.wind + i) * 0.15 * f.wind, 0, 7); c.fillStyle = '#43a047'; c.fill(); }
        if (f.hum > 0.7) { c.strokeStyle = 'rgba(200,200,220,.8)'; c.lineWidth = 2; rr(c, sx - 60, sy - Hh * 0.36, 120, Hh * 0.36, 30); c.stroke(); }
        // capillary tube
        const ty = Hh * 0.72, x0 = W * 0.12, x1 = W * 0.9; c.strokeStyle = C.fg; c.lineWidth = 2; c.strokeRect(x0, ty - 6, x1 - x0, 12); c.fillStyle = 'rgba(90,200,250,.4)'; c.fillRect(x0, ty - 5, x1 - x0, 10);
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, ty - 6); c.stroke();
        for (let i = 0; i <= 10; i++) { const x = lerp(x0 + 60, x1, i / 10); c.beginPath(); c.moveTo(x, ty + 6); c.lineTo(x, ty + 12); c.stroke(); txt(c, String(i * 10), x, ty + 22, { size: 9, align: 'center', color: C.text }); }
        const bx = lerp(x1, x0 + 60, bub); c.beginPath(); c.ellipse(bx, ty, 9, 4, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#0a84ff'; c.lineWidth = 1.5; c.stroke();
        txt(c, '← bubble moves as the shoot takes up water', (x0 + x1) / 2, ty - 20, { size: 11, align: 'center', color: C.text });
        txt(c, `rate ≈ ${(rate() * 6).toFixed(1)} mm per minute`, W * 0.55, 30, { size: 15, w: 800 });
        setRead(S.read, `<p class="bio-h">Bubble potometer</p><p class="small">Measures the <b>rate of water uptake</b> by a leafy shoot (almost all of which is lost by transpiration). Set it up under water so no air gets in; time how far the bubble moves; reset it from the reservoir.</p>
          <ul class="small"><li><b>Light</b> ↑: stomata open, faster.</li><li><b>Temperature</b> ↑: water evaporates and diffuses faster.</li><li><b>Wind</b> ↑: blows away water vapour, keeping a steep diffusion gradient.</li><li><b>Humidity</b> ↑: less steep gradient, slower.</li><li><b>Surface area</b> ↑: more stomata, faster.</li></ul>
          <p class="muted small">A weight potometer instead measures the mass of water lost from the whole set-up on a balance.</p>`);
      } else if (mode === 'line') {
        const L = [['No grease (control)', 1], ['Upper surface greased', 0.85], ['Lower surface greased', 0.2], ['Both surfaces greased', 0.05]];
        c.strokeStyle = C.fg; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 40); c.lineTo(W - 20, 40); c.stroke();
        L.forEach(([n, k], i) => { const x = W * (0.14 + i * 0.24), wilt = lineT * k; c.save(); c.translate(x, 40); c.rotate(0.15 * wilt); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 20); c.stroke(); c.beginPath(); c.ellipse(0, 70, 30 * (1 - 0.35 * wilt), 50 * (1 - 0.2 * wilt), 0.2 * wilt, 0, 7); c.fillStyle = mix('#43a047', '#a1887f', wilt * 0.8); c.fill(); c.restore(); txt(c, n, x, 150, { size: 11, w: 600, align: 'center' }); txt(c, `−${Math.round(lineT * k * 35)}% mass`, x, 168, { size: 12, w: 700, align: 'center', color: '#ff9500' }); });
        setRead(S.read, `<p class="bio-h">Washing-line method</p><p class="small">Identical leaves are weighed, treated with petroleum jelly (grease) on different surfaces, hung on a line, and reweighed after a few days. Grease blocks the stomata.</p><p class="hl">Leaves with the <b>lower surface</b> greased lose least mass: most stomata are on the lower surface, so most water is lost from there.</p>`);
      } else {
        const U = [['Support', 'Water keeps cells turgid, holding the plant upright (non-woody plants wilt without it).'], ['Transport', 'Dissolved minerals travel up the xylem in the water.'], ['Transpiration', 'Evaporation cools the leaf and pulls the water stream up the plant.'], ['Photosynthesis', 'Water is a raw material: carbon dioxide + water → glucose + oxygen.']];
        U.forEach(([n, d], i) => { const y = 20 + i * (Hh - 30) / 4; c.fillStyle = ['#34c759', '#0a84ff', '#5ac8fa', '#ff9500'][i]; rr(c, 20, y, W - 40, (Hh - 30) / 4 - 10, 16); c.fill(); txt(c, n, 36, y + 20, { size: 14, w: 800, color: '#fff' }); txt(c, d, 36, y + 40, { size: 11, color: '#fff' }); });
        setRead(S.read, '<p class="bio-h">Why plants need water</p><p>Plants use water for <b>support</b>, <b>transport</b>, <b>transpiration</b> and <b>photosynthesis</b>.</p>');
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Monitoring & human impact ============================ */
SIMS.bhuman = {
  title: 'Monitoring the environment and human impact', desc: 'Move along a transect away from a city: sulfur dioxide falls and more kinds of lichen survive. Then switch on conservation measures and watch biodiversity recover.',
  mount(el, opt) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.6);
    let mode = opt === 'positive' ? 'pos' : opt === 'abiotic' ? 'abio' : 'lichen', dist = 0.2, on = {};
    const bio = new Spring(0.35, { response: 1.5 });
    seg(S.ctrls, 'Show', [['lichen', 'Lichens (biotic)'], ['abio', 'Abiotic data'], ['pos', 'Positive impact']], v => { mode = v; ui(); }, mode);
    const box = h('div'); S.ctrls.append(box);
    const POS = [['hedge', 'Replant hedgerows', 'Habitats and corridors for birds, insects and small mammals.'], ['margin', 'Manage field margins for wildlife', 'Wildflower strips support pollinators.'], ['fert', 'Use fertilisers efficiently', 'Less run-off, less eutrophication.'], ['brown', 'Build on brown-field sites; reclaim industrial land', 'Saves green-field habitats.'], ['wood', 'Plant sustainable woodlands', 'Trees replanted as they are cut.'], ['fish', 'Fish quotas, bans, net-size limits', 'Young fish survive to breed; stocks recover.'], ['reserve', 'Nature reserves', 'Protect habitats and rare species.'], ['treaty', 'International treaties on pollution', 'Countries agree to cut pollution such as CO₂ and CFCs.']];
    function ui() { box.innerHTML = ''; if (mode === 'lichen') slider(box, 'Distance from the city centre', 0, 1, 0.01, dist, v => { dist = v; }, v => Math.round(v * 30) + ' km'); if (mode === 'pos') POS.forEach(([k, l]) => check(box, l, !!on[k], v => { on[k] = v; })); }
    ui();
    const stop = run(dt => { bio.to(0.3 + Object.values(on).filter(Boolean).length * 0.085); bio.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h; P.clear();
      if (mode === 'lichen') {
        const so2 = Math.max(0, 1 - dist * 1.3), kinds = [['Crusty (tolerant)', 0, '#9e9d24'], ['Leafy', 0.35, '#7cb342'], ['Bushy (sensitive)', 0.7, '#4db6ac']];
        c.fillStyle = mix('#cfd8dc', '#e8f5e9', dist); c.fillRect(0, 0, W, Hh);
        c.fillStyle = '#795548'; rr(c, W * 0.42, 20, W * 0.16, Hh - 40, 20); c.fill();
        kinds.forEach(([n, need, col], i) => { const ok = dist >= need; for (let k = 0; k < (ok ? 10 : 0); k++) { const x = W * 0.44 + (k * 37 + i * 11) % (W * 0.12), y = 40 + i * (Hh - 80) / 3 + (k * 17 % ((Hh - 80) / 3 - 20)); c.save(); c.translate(x, y); c.fillStyle = col; if (i === 0) { c.beginPath(); c.ellipse(0, 0, 9, 6, 0, 0, 7); c.fill(); } else if (i === 1) { for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(Math.cos(j * 1.6) * 5, Math.sin(j * 1.6) * 5, 6, 3, j, 0, 7); c.fill(); } } else { c.strokeStyle = col; c.lineWidth = 2; for (let j = 0; j < 5; j++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(j * 1.2) * 10, Math.sin(j * 1.2) * 10 - 4); c.stroke(); } } c.restore(); } txt(c, `${n}: ${ok ? 'present' : 'absent'}`, W * 0.62, 50 + i * (Hh - 80) / 3, { size: 12, w: 600, color: ok ? '#34c759' : '#ff3b30' }); });
        txt(c, `SO₂ pollution: ${Math.round(so2 * 100)}%`, 16, 20, { size: 13, w: 700 });
        setRead(S.read, `<p class="bio-h">Lichens as pollution monitors</p><p class="small">Lichens are sensitive to <b>sulfur dioxide</b> in the air. Bushy lichens only grow in clean air; crusty ones tolerate pollution. The number and types present are a <b>biotic</b> indicator of air quality: a cheap way to monitor change over time.</p>`);
      } else if (mode === 'abio') {
        const ch = chart(c, 50, 26, W * 0.42, Hh - 80, { x0: 1960, x1: 2025, y0: 310, y1: 430, xt: [1960, 1990, 2020], yt: [320, 360, 400, 420], xl: 'year', yl: 'CO₂ (ppm)' });
        const pts = []; for (let y = 1960; y <= 2025; y++) pts.push([ch.X(y), ch.Y(316 + 0.012 * (y - 1960) ** 2 + 0.75 * (y - 1960))]); plot(c, pts, '#ff3b30');
        const ch2 = chart(c, W * 0.58, 26, W * 0.38, Hh - 80, { x0: 1980, x1: 2025, y0: 3, y1: 8, xt: [1980, 2000, 2020], yt: [4, 6, 8], xl: 'year', yl: 'Arctic sea ice in Sept (million km²)' });
        const p2 = []; for (let y = 1980; y <= 2025; y++) p2.push([ch2.X(y), ch2.Y(7.4 - 0.075 * (y - 1980) + 0.3 * Math.sin(y * 1.7))]); plot(c, p2, '#0a84ff');
        setRead(S.read, `<p class="bio-h">Abiotic factors as monitors</p><p class="small">Non-living factors can be measured to track environmental change: <b>CO₂ levels</b> (rising), <b>pH</b> (e.g. acid rain, ocean acidification), <b>temperature</b>, <b>water levels</b>, and <b>decreasing ice fields</b>. Long-term data show the trend through year-to-year variation.</p><p class="muted small">Graphs are illustrative of the real trends.</p>`);
      } else {
        const v = clamp(bio.v, 0, 1); c.fillStyle = mix('#d7ccc8', '#a5d6a7', v); c.fillRect(0, 0, W, Hh);
        for (let i = 0; i < Math.round(v * 60); i++) { const x = 14 + ((i * 0.618034 + 0.31) % 1) * (W - 28), y = 46 + ((i * 0.7548777 + 0.17) % 1) * (Hh - 66); c.font = '18px system-ui'; c.textAlign = 'center'; c.fillText(['🌼', '🐝', '🐦', '🦋', '🌳', '🐟'][i % 6], x, y); }
        txt(c, `Biodiversity index ${Math.round(v * 100)}`, 16, 24, { size: 15, w: 800, bg: glass() });
        const chosen = POS.filter(([k]) => on[k]);
        setRead(S.read, `<p class="bio-h">Human activity can increase biodiversity</p>${chosen.length ? `<ul class="small">${chosen.map(([, l, d]) => `<li><b>${l}:</b> ${d}</li>`).join('')}</ul>` : '<p class="muted">Tick the measures on the left.</p>'}<p class="muted small">Agriculture, land use and management, seas, nature reserves and international treaties.</p>`);
      }
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};

/* ============================ Ecological terms ============================ */
SIMS.bterms = {
  title: 'Ecological terms: zoom out', desc: 'Drag the slider (or swipe) from one animal to the whole ecosystem. Each level adds a new word.',
  mount(el) {
    const S = simShell(el), P = makeCanvas(S.stage, 1.5);
    let lv = 0; const z = new Spring(0, { response: 0.5 });
    const L = [['Organism', 'A single living thing: one rabbit.'], ['Population', 'All the organisms of one species living in an area: all the rabbits in the field.'], ['Community', 'All the populations of different species living together in a habitat: rabbits, foxes, grass, daisies, worms…'], ['Habitat', 'The place where an organism lives: the meadow.'], ['Ecosystem', 'The community of organisms together with the non-living (abiotic) environment they interact with: soil, water, air, light.'], ['Biodiversity', 'The variety of different species (and the variety within them) in an area. High biodiversity makes an ecosystem more stable.']];
    const sl = slider(S.ctrls, 'Level', 0, 5, 1, 0, v => { lv = v; z.to(v); }, v => L[v][0]);
    pointer(P.cv, { down: (x) => ({ x0: x, l0: z.v }), drag: (a, x) => { const v = clamp(a.l0 - (x - a.x0) / (P.w * 0.2), 0, 5); z.jump(v); }, up: (a, x, y, v) => { const t = clamp(Math.round(z.v - BK.project(v.vx, 0.99) / (P.w * 0.2)), 0, 5); z.to(t, -v.vx / (P.w * 0.2)); lv = t; sl.set(t); }, touch: 'pan-y' });
    const stop = run(dt => { z.step(dt); draw(); });
    function draw() {
      const C = COL(), c = P.ctx, W = P.w, Hh = P.h, t = z.v; P.clear();
      const k = Math.round(clamp(t, 0, 5));
      c.fillStyle = `rgba(165,214,167,${clamp(t - 2, 0, 1) * 0.6})`; c.fillRect(0, 0, W, Hh);
      if (t > 3.5) { c.fillStyle = `rgba(90,200,250,${clamp(t - 3.5, 0, 1) * 0.3})`; c.fillRect(0, 0, W, Hh * 0.2); c.fillStyle = `rgba(121,85,72,${clamp(t - 3.5, 0, 1) * 0.5})`; c.fillRect(0, Hh * 0.85, W, Hh * 0.15); txt(c, '☀', W - 40, 30, { size: 28, alpha: clamp(t - 3.5, 0, 1) }); }
      const sc = 1 / (1 + t * 0.6), n = Math.round(1 + clamp(t, 0, 1) * 9);
      const emo = (e, x, y, s) => { c.font = `${Math.round(s)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, x, y); };
      for (let i = 0; i < n; i++) emo('🐇', W / 2 + (i ? Math.cos(i * 2.4) * (40 + i * 14) * (1 + t * 0.3) : 0), Hh / 2 + (i ? Math.sin(i * 2.4) * (30 + i * 8) : 0), 60 * sc + 10);
      if (t > 1.5) { const a = clamp(t - 1.5, 0, 1); c.globalAlpha = a; ['🦊', '🌼', '🌾', '🐛', '🐦', '🌼', '🌾', '🍄'].forEach((e, i) => emo(e, (i * 131 + 40) % W, (i * 71 + 60) % (Hh - 80) + 40, 26)); c.globalAlpha = 1; }
      if (t > 4.5) { const a = clamp(t - 4.5, 0, 1); c.globalAlpha = a; ['🦔', '🐞', '🦉', '🌸', '🐝', '🌿', '🦡', '🐌'].forEach((e, i) => emo(e, (i * 97 + 80) % W, (i * 53 + 90) % (Hh - 100) + 50, 22)); c.globalAlpha = 1; }
      txt(c, L[k][0], 16, 24, { size: 20, w: 800, bg: glass() });
      setRead(S.read, `<p class="bio-h">${L[k][0]}</p><p>${L[k][1]}</p><p class="muted small">organism → population → community → (in its habitat) → ecosystem. Swipe the picture to move between levels.</p>`);
    }
    P.onresize = draw; draw();
    return () => { stop(); P.destroy(); };
  },
};
})();
